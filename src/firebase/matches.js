import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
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
    // Klien lain yang sudah lebih dulu mencatat: penulisan kedua dianggap update sehingga ditolak aturan.
    if (err?.code === "permission-denied") return false;
    throw err;
  }
}

// Batas jumlah pertandingan yang dibaca untuk statistik dan daftar Riwayat.
// Membatasi biaya baca (kuota gratis 50.000/hari) tanpa menghilangkan rekor jangka panjang
// sepenuhnya: yang dihitung selalu pertandingan terbaru.
export const HISTORY_MAX = 200;

export async function fetchRecentMatches({ uid, gameId = "all", max = HISTORY_MAX }) {
  const constraints = [where("playerUids", "array-contains", uid)];

  if (gameId && gameId !== "all") {
    constraints.push(where("gameId", "==", gameId));
  }
  constraints.push(orderBy("endedAt", "desc"), limit(max));

  const snap = await getDocs(query(collection(db, "matches"), ...constraints));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
