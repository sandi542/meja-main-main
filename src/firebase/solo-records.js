import { doc, getDoc, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "./init.js";
import { buildSoloEntry, soloRecordKey } from "../app/solo-records.js";

// Simpan hasil satu permainan Main sendiri ke users/{uid}.soloRecords (SPEC 3.10, 10).
// Mode rekor memakai `score`; lawan komputer memakai `outcome` ("win" | "lose" | "draw").
// Transaksi agar dua perangkat dengan akun yang sama tidak saling menimpa catatan.
export async function saveSoloResult({ uid, gameId, variant, bot = false, score, outcome }) {
  const ref = doc(db, "users", uid);
  const key = soloRecordKey(gameId, variant);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const previous = snap.data()?.soloRecords?.[key];
    const { entry, info } = buildSoloEntry({ gameId, variant, bot, previous, score, outcome });
    tx.set(
      ref,
      { soloRecords: { [key]: { ...entry, updatedAt: serverTimestamp() } }, updatedAt: serverTimestamp() },
      { merge: true }
    );
    return { ...info, key, entry };
  });
}

// Rekor terbaru dari profil (bisa berubah dari perangkat lain sejak login).
export async function fetchSoloRecords(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.data()?.soloRecords || {};
}
