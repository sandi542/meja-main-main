import {
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  updateDoc,
  serverTimestamp
} from "firebase/firestore";
import { db } from "./init.js";
import { updateUserProfile } from "./auth.js";
import { PLAYER_COLORS } from "../app/colors.js";
import { normalizeAvatar } from "../app/avatar.js";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";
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

// gameId boleh null: room dibuat dari Beranda, game dipilih di lobby.
export async function createRoom({ uid, displayName, avatar, gameId = null, settings }) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = generateRoomCode();
    const ref = doc(db, "rooms", code);

    let created = false;
    try {
      created = await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (snap.exists() && !isRoomExpired(snap.data())) {
          return false;
        }

        // Kode room lama dipakai ulang: penghitung ronde dilanjutkan agar catatan pertandingan
        // baru ({kode}_{ronde}_{game}) tidak bentrok dengan catatan room lama yang tak bisa ditimpa.
        const previousRounds = snap.exists() ? Number(snap.data().roundCounter) || 0 : 0;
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
              avatar: normalizeAvatar(avatar, uid),
              order: 0,
              joinedAt: now,
              lastSeen: now
            }
          },
          playerOrder: [uid],
          round: null,
          roundCounter: previousRounds,
          scores: {},
          reactions: {},
          createdAt: now,
          updatedAt: now
        });

        return true;
      });
    } catch (err) {
      // Kode bertabrakan dengan room lama yang belum closed: aturan menolak, coba kode lain.
      if (err?.code !== "permission-denied") throw err;
    }

    if (created) {
      await updateUserProfile(uid, { activeRoom: code });
      return code;
    }
  }

  throw new Error("Gagal membuat kode room unik. Silakan coba lagi.");
}

export async function joinRoom({ code, uid, displayName, avatar }) {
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
        avatar: normalizeAvatar(avatar, uid),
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
      avatar: normalizeAvatar(avatar, uid),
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

// Apakah room aktif milik pemain masih berlaku? Galat jaringan dianggap masih berlaku
// agar profil tidak terhapus hanya karena koneksi putus.
export async function isActiveRoomValid(code, uid) {
  try {
    const snap = await getDoc(doc(db, "rooms", code));
    if (!snap.exists()) return false;
    const room = snap.data();
    return room.status !== "closed" && !isRoomExpired(room) && (room.playerOrder || []).includes(uid);
  } catch {
    return true;
  }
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

export async function changeRoomGame({ code, gameId, settings }) {
  const ref = doc(db, "rooms", code);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error("Room tidak ditemukan.");
    // Tanda siap dan usulan berlaku untuk game sebelumnya, jadi dikosongkan.
    const players = {};
    for (const [id, p] of Object.entries(snap.data().players || {})) {
      players[id] = { ...p, ready: false, suggest: null };
    }
    tx.update(ref, {
      gameId,
      settings: settings || {},
      status: "lobby",
      round: null,
      players,
      updatedAt: serverTimestamp()
    });
  });
}

export async function changeRoomSettings({ code, settings }) {
  await updateDoc(doc(db, "rooms", code), { settings, updatedAt: serverTimestamp() });
}

// Tanda di lobby milik pemain sendiri: { ready?: boolean, suggest?: gameId | null }.
export async function setLobbyFlags({ code, uid, flags }) {
  const patch = { updatedAt: serverTimestamp() };
  for (const [key, value] of Object.entries(flags)) patch[`players.${uid}.${key}`] = value;
  await updateDoc(doc(db, "rooms", code), patch);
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
