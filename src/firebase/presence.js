import { doc, updateDoc, runTransaction, serverTimestamp, Timestamp } from "firebase/firestore";
import { db } from "./init.js";
import { toMillis, leaveRoom } from "./rooms.js";
import { serverNow, isClockSynced, syncServerClock } from "./clock.js";

export const HEARTBEAT_MS = 15_000;
export const DISCONNECT_MS = 45_000;
export const EVICT_MS = 120_000;
const CLOCK_RESYNC_MS = 300_000;

export function analyzePresence(room, myUid, nowMs = serverNow()) {
  const disconnected = [];
  const toEvict = [];

  const order = room?.playerOrder || [];
  const players = room?.players || {};

  for (const uid of order) {
    if (uid === myUid) continue;
    const player = players[uid];
    const lastMs = toMillis(player?.lastSeen) || toMillis(player?.joinedAt);
    if (!lastMs) continue;

    const age = nowMs - lastMs;
    if (age >= EVICT_MS) {
      toEvict.push({ uid, name: player?.name || "Pemain" });
    } else if (age >= DISCONNECT_MS) {
      disconnected.push({ uid, name: player?.name || "Pemain" });
    }
  }

  return { disconnected, toEvict };
}

export async function sendHeartbeat(code, uid) {
  const ref = doc(db, "rooms", code);
  await updateDoc(ref, {
    [`players.${uid}.lastSeen`]: serverTimestamp()
  });
}

export async function syncRoomPauseState(code, shouldPause) {
  const ref = doc(db, "rooms", code);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const room = snap.data();
    if (room.status !== "playing" || !room.round || room.round.result) return;
    if (Boolean(room.round.paused) === Boolean(shouldPause)) return;

    const updates = { "round.paused": Boolean(shouldPause) };
    // Saat permainan lanjut kembali, beri ulang batas waktu giliran agar adil
    if (!shouldPause && room.round.turnUid && Number(room.settings?.turnSeconds || 0) > 0) {
      updates["round.turnDeadline"] = Timestamp.fromMillis(
        serverNow() + Number(room.settings.turnSeconds) * 1000
      );
    }

    tx.update(ref, updates);
  });
}

export function startPresenceMonitor({ code, uid, getRoom, onPresenceChange }) {
  // Samakan jam dengan server dulu; sebelum itu pemain lain tidak dinilai terputus.
  syncServerClock(uid).catch(() => {});
  const resyncId = setInterval(() => {
    syncServerClock(uid).catch(() => {});
  }, CLOCK_RESYNC_MS);

  // Kirim detak pertama segera saat masuk room
  sendHeartbeat(code, uid).catch(() => {});

  const heartbeatId = setInterval(() => {
    sendHeartbeat(code, uid).catch(() => {});
  }, HEARTBEAT_MS);

  // Tab latar di HP dibekukan; saat kembali aktif, kirim detak segera agar tidak dikira terputus.
  const handleVisible = () => {
    if (document.visibilityState === "visible") sendHeartbeat(code, uid).catch(() => {});
  };
  document.addEventListener("visibilitychange", handleVisible);

  const checkId = setInterval(async () => {
    const room = getRoom();
    if (!room || !isClockSynced()) return;

    const { disconnected, toEvict } = analyzePresence(room, uid);

    for (const target of toEvict) {
      await leaveRoom({ code, uid: target.uid }).catch(() => {});
    }

    if (room.status === "playing" && room.round && !room.round.result) {
      const shouldPause = disconnected.length > 0;
      if (Boolean(room.round.paused) !== shouldPause) {
        await syncRoomPauseState(code, shouldPause).catch(() => {});
      }
    }

    if (typeof onPresenceChange === "function") {
      onPresenceChange(disconnected.map((d) => d.name), disconnected);
    }
  }, 5000);

  return () => {
    clearInterval(heartbeatId);
    clearInterval(checkId);
    clearInterval(resyncId);
    document.removeEventListener("visibilitychange", handleVisible);
  };
}
