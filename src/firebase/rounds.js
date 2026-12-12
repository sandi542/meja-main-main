import {
  doc,
  runTransaction,
  serverTimestamp,
  Timestamp
} from "firebase/firestore";
import { db } from "./init.js";
import { serverNow } from "./clock.js";
import { toMillis } from "./rooms.js";

// Mesin ronde: memulai ronde, menjalankan gerakan, dan menangani batas waktu giliran.
// Semua perubahan lewat runTransaction (lihat AGENTS.md).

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
