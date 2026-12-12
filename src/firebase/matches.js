import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  where
} from "firebase/firestore";
import { db } from "./init.js";

export function buildMatchId(roomCode, roundNumber, gameId) {
  return `${roomCode}_${roundNumber}_${gameId}`;
}

export async function recordMatch({ room, game }) {
  if (!room?.code || !room?.round?.result || !game?.id) return false;

  const round = room.round;
  const result = round.result;
  const matchId = buildMatchId(room.code, round.number, game.id);
  const ref = doc(db, "matches", matchId);

  // Jika klien lain sudah lebih dulu mencatat, tidak perlu menulis ulang.
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) return false;
  } catch {
    // Jika getDoc gagal karena belum ada / aturan, lanjut ke setDoc.
  }

  const playerUids = Array.isArray(room.playerOrder) ? [...room.playerOrder] : [];
  const players = {};
  for (const uid of playerUids) {
    players[uid] = {
      name: room.players?.[uid]?.name || "Pemain"
    };
  }

  const payload = {
    gameId: game.id,
    roomCode: room.code,
    playerUids,
    players,
    kind: game.kind === "coop" ? "coop" : "versus",
    winnerUids: Array.isArray(result.winnerUids) ? [...result.winnerUids] : [],
    draw: Boolean(result.draw),
    coopScore: result.coopScore || null,
    startedAt: round.startedAt || serverTimestamp(),
    endedAt: serverTimestamp()
  };

  try {
    await setDoc(ref, payload);
    return true;
  } catch (err) {
    // Jika dua klien menulis bersamaan, klien kedua kena permission-denied karena update dilarang.
    if (err?.code === "permission-denied") return false;
    throw err;
  }
}

export async function fetchUserMatchesPage({ uid, gameId = "all", pageSize = 20, cursor = null }) {
  const col = collection(db, "matches");
  const constraints = [where("playerUids", "array-contains", uid)];

  if (gameId && gameId !== "all") {
    constraints.push(where("gameId", "==", gameId));
  }

  constraints.push(orderBy("endedAt", "desc"));
  if (cursor) {
    constraints.push(startAfter(cursor));
  }
  constraints.push(limit(pageSize));

  const snap = await getDocs(query(col, ...constraints));
  const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const nextCursor = snap.docs.length === pageSize ? snap.docs[snap.docs.length - 1] : null;

  return { items, nextCursor };
}

export async function fetchAllUserMatches({ uid, gameId = "all" }) {
  const col = collection(db, "matches");
  const constraints = [where("playerUids", "array-contains", uid)];

  if (gameId && gameId !== "all") {
    constraints.push(where("gameId", "==", gameId));
  }
  constraints.push(orderBy("endedAt", "desc"));

  const snap = await getDocs(query(col, ...constraints));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
