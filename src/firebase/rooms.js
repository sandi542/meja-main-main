import {
  doc,
  onSnapshot,
  runTransaction,
  updateDoc,
  serverTimestamp,
  Timestamp
} from "firebase/firestore";
import { db } from "./init.js";
import { updateUserProfile } from "./auth.js";
import { serverNow } from "./clock.js";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const PLAYER_COLORS = ["#ff6b4a", "#38bdf8", "#22c55e", "#a855f7", "#f59e0b"];
export const MAX_ROOM_PLAYERS = 5;
export const ROOM_EXPIRE_MS = 24 * 60 * 60 * 1000;

export function generateRoomCode() {
  let code = "";
  for (let i = 0; i < 4; i += 1) {
    const idx = Math.floor(Math.random() * CODE_ALPHABET.length);
    code += CODE_ALPHABET[idx];
  }
  return code;
}

export function toMillis(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (typeof ts.seconds === "number") return ts.seconds * 1000;
  if (typeof ts === "number") return ts;
  return 0;
}

export function isRoomExpired(room, nowMs = Date.now()) {
  if (!room) return true;
  if (room.status === "closed") return true;
  const updatedMs = toMillis(room.updatedAt) || toMillis(room.createdAt);
  if (updatedMs && nowMs - updatedMs > ROOM_EXPIRE_MS) return true;
  return false;
}

function pickAvailableColor(players = {}) {
  const used = new Set(Object.values(players).map((p) => p.color));
  return PLAYER_COLORS.find((c) => !used.has(c)) || PLAYER_COLORS[0];
}

export async function createRoom({ uid, displayName, gameId, settings }) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = generateRoomCode();
    const ref = doc(db, "rooms", code);

    const created = await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists() && !isRoomExpired(snap.data())) {
        return false;
      }

      const now = serverTimestamp();
      tx.set(ref, {
        code,
        hostUid: uid,
        status: "lobby",
        gameId,
        settings: settings || {},
        players: {
          [uid]: {
            name: displayName || "Pemain",
            color: PLAYER_COLORS[0],
            order: 0,
            joinedAt: now,
            lastSeen: now
          }
        },
        playerOrder: [uid],
        round: null,
        roundCounter: 0,
        scores: {},
        reactions: {},
        createdAt: now,
        updatedAt: now
      });

      return true;
    });

    if (created) {
      await updateUserProfile(uid, { activeRoom: code });
      return code;
    }
  }

  throw new Error("Gagal membuat kode room unik. Silakan coba lagi.");
}

export async function joinRoom({ code, uid, displayName }) {
  const normalized = String(code || "").trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(normalized)) {
    throw new Error("Kode room harus 4 huruf.");
  }

  const ref = doc(db, "rooms", normalized);

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) {
      throw new Error("Room tidak ditemukan. Periksa kembali kodenya.");
    }

    const room = snap.data();
    if (isRoomExpired(room)) {
      throw new Error("Room ini sudah tidak aktif atau kedaluwarsa.");
    }

    const order = Array.isArray(room.playerOrder) ? [...room.playerOrder] : [];
    const players = { ...(room.players || {}) };
    const now = serverTimestamp();

    if (order.includes(uid)) {
      players[uid] = {
        ...players[uid],
        name: displayName || players[uid]?.name || "Pemain",
        lastSeen: now
      };
      tx.update(ref, { players, updatedAt: now });
      return;
    }

    if (order.length >= MAX_ROOM_PLAYERS) {
      throw new Error("Room sudah penuh (maksimal 5 pemain).");
    }

    if (room.status === "playing") {
      throw new Error("Permainan sedang berlangsung. Tunggu sampai ronde selesai.");
    }

    order.push(uid);
    players[uid] = {
      name: displayName || "Pemain",
      color: pickAvailableColor(players),
      order: order.length - 1,
      joinedAt: now,
      lastSeen: now
    };

    tx.update(ref, {
      players,
      playerOrder: order,
      updatedAt: now
    });
  });

  await updateUserProfile(uid, { activeRoom: normalized });
  return normalized;
}

export function subscribeRoom(code, onData, onError) {
  const ref = doc(db, "rooms", code);
  return onSnapshot(
    ref,
    (snap) => onData(snap.exists() ? snap.data() : null),
    (err) => {
      if (onError) onError(err);
    }
  );
}

// Game dengan pola penjawab boleh menyediakan isWaiting(state): selama menunggu jawaban lawan,
// pemain yang giliran tidak sedang lambat, jadi tidak ada batas waktu.
function buildDeadline(turnUid, settings, game, state) {
  const seconds = Number(settings?.turnSeconds || 0);
  if (!turnUid || seconds <= 0) return null;
  if (typeof game?.isWaiting === "function" && game.isWaiting(state)) return null;
  return Timestamp.fromMillis(serverNow() + seconds * 1000);
}

// Mengembalikan true jika ronde baru dimulai, false jika sudah ada ronde yang berjalan.
export async function startRound({ code, game }) {
  const ref = doc(db, "rooms", code);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error("Room tidak ditemukan.");
    const room = snap.data();
    const order = room.playerOrder || [];

    if (room.gameId !== game.id) {
      throw new Error("Game di room sudah berganti. Coba lagi.");
    }
    if (order.length < game.minPlayers || order.length > game.maxPlayers) {
      throw new Error(`Game ini membutuhkan ${game.minPlayers}–${game.maxPlayers} pemain.`);
    }

    // Ronde yang masih berjalan tidak boleh ditimpa (mis. dua pemain menekan
    // "Main lagi" bersamaan): permintaan kedua diabaikan.
    if (room.status === "playing" && room.round && !room.round.result) {
      return false;
    }

    // Penghitung ronde disimpan di level room agar tidak kembali ke 1 saat ganti game.
    const nextNumber = (room.roundCounter ?? room.round?.number ?? 0) + 1;
    // Pemain yang jalan duluan bergantian setiap ronde
    const shift = (nextNumber - 1) % order.length;
    const rotated = [...order.slice(shift), ...order.slice(0, shift)];
    const seed = `${code}-${nextNumber}-${game.id}`;

    const initialState = game.createInitialState({
      playerUids: rotated,
      settings: room.settings || {},
      seed
    });

    const turnUid = game.getTurn(initialState);
    const turnDeadline = buildDeadline(turnUid, room.settings);

    tx.update(ref, {
      status: "playing",
      roundCounter: nextNumber,
      round: {
        number: nextNumber,
        state: initialState,
        turnUid,
        turnDeadline,
        paused: false,
        result: null,
        startedAt: serverTimestamp()
      },
      updatedAt: serverTimestamp()
    });
    return true;
  });
}

export async function dispatchGameAction({ code, game, action, uid }) {
  const ref = doc(db, "rooms", code);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return { ok: false, reason: "Room tidak ditemukan." };

    const room = snap.data();
    if (room.status !== "playing" || !room.round) {
      return { ok: false, reason: "Tidak ada ronde yang sedang berlangsung." };
    }
    if (room.round.paused) {
      return { ok: false, reason: "Permainan sedang dijeda menunggu pemain kembali." };
    }
    if (room.round.result) {
      return { ok: false, reason: "Ronde sudah selesai." };
    }

    const check = game.validateAction(room.round.state, action, uid);
    if (!check || !check.ok) {
      return { ok: false, reason: check?.reason || "Gerakan tidak sah." };
    }

    const nextState = game.applyAction(room.round.state, action, uid);
    const result = game.getResult(nextState);
    const nextTurn = result ? null : game.getTurn(nextState);
    const nextDeadline = result ? null : buildDeadline(nextTurn, room.settings, game, nextState);

    const scores = { ...(room.scores || {}) };
    if (result && game.kind !== "coop") {
      const gameScores = { ...(scores[game.id] || { draw: 0 }) };
      if (result.draw) {
        gameScores.draw = (gameScores.draw || 0) + 1;
      } else {
        for (const winner of result.winnerUids || []) {
          gameScores[winner] = (gameScores[winner] || 0) + 1;
        }
      }
      scores[game.id] = gameScores;
    }

    tx.update(ref, {
      "round.state": nextState,
      "round.turnUid": nextTurn,
      "round.turnDeadline": nextDeadline,
      "round.result": result,
      scores,
      updatedAt: serverTimestamp()
    });

    return { ok: true, result };
  });
}

export async function handleTurnTimeout({ code, game }) {
  const ref = doc(db, "rooms", code);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return false;

    const room = snap.data();
    if (room.status !== "playing" || !room.round || room.round.paused || room.round.result) {
      return false;
    }

    const deadlineMs = toMillis(room.round.turnDeadline);
    if (!deadlineMs || serverNow() < deadlineMs) {
      return false;
    }

    // Batas lama yang tersisa (mis. setelah jeda) saat menunggu jawaban lawan: cabut saja.
    if (typeof game.isWaiting === "function" && game.isWaiting(room.round.state)) {
      tx.update(ref, { "round.turnDeadline": null, updatedAt: serverTimestamp() });
      return false;
    }

    const nextState = game.onTimeout(room.round.state);
    const result = game.getResult(nextState);
    const nextTurn = result ? null : game.getTurn(nextState);
    const nextDeadline = result ? null : buildDeadline(nextTurn, room.settings, game, nextState);

    tx.update(ref, {
      "round.state": nextState,
      "round.turnUid": nextTurn,
      "round.turnDeadline": nextDeadline,
      "round.result": result,
      updatedAt: serverTimestamp()
    });

    return true;
  });
}

export async function changeRoomGame({ code, gameId, settings }) {
  const ref = doc(db, "rooms", code);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error("Room tidak ditemukan.");
    tx.update(ref, {
      gameId,
      settings: settings || {},
      status: "lobby",
      round: null,
      updatedAt: serverTimestamp()
    });
  });
}

export async function leaveRoom({ code, uid }) {
  const ref = doc(db, "rooms", code);

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;

    const room = snap.data();
    const order = (room.playerOrder || []).filter((id) => id !== uid);
    const players = { ...(room.players || {}) };
    delete players[uid];

    const isOngoing = room.status === "playing" && room.round && !room.round.result;
    const nextStatus = order.length === 0 ? "closed" : isOngoing ? "lobby" : room.status;
    const nextRound = order.length === 0 || isOngoing ? null : room.round;
    const nextHost = room.hostUid === uid ? order[0] || null : room.hostUid;

    tx.update(ref, {
      players,
      playerOrder: order,
      hostUid: nextHost,
      status: nextStatus,
      round: nextRound,
      updatedAt: serverTimestamp()
    });
  });

  await updateUserProfile(uid, { activeRoom: null }).catch(() => {});
}

export async function sendRoomReaction({ code, uid, kind, id }) {
  const ref = doc(db, "rooms", code);
  await updateDoc(ref, {
    [`reactions.${uid}`]: {
      kind,
      id,
      at: serverTimestamp()
    }
  });
}
