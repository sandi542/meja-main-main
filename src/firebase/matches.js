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

import { buildMatchId, buildMatchPayload } from "../app/match-payload.js";

export { buildMatchId };

export async function recordMatch({ room, game }) {
  if (!room?.code || !room?.round?.result || !game?.id) return false;

  const round = room.round;
  const result = round.result;
  const matchId = buildMatchId(room.code, round.number, game.id);
  const ref = doc(db, "matches", matchId);

  const payload = buildMatchPayload({ room, game, now: serverTimestamp() });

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
