import { doc, getDoc, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "./init.js";
import { mergeSoloRecord, soloRecordKey } from "../app/solo-records.js";

// Simpan hasil satu permainan Main sendiri ke users/{uid}.soloRecords (SPEC 3.10, 10).
// Transaksi agar dua perangkat dengan akun yang sama tidak saling menimpa rekor.
export async function saveSoloResult({ uid, gameId, variant, score }) {
  const ref = doc(db, "users", uid);
  const key = soloRecordKey(gameId, variant);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const previous = snap.data()?.soloRecords?.[key];
    const merged = mergeSoloRecord(previous, score);
    const entry = { gameId, variant, best: merged.best, plays: merged.plays };
    tx.set(
      ref,
      { soloRecords: { [key]: { ...entry, updatedAt: serverTimestamp() } }, updatedAt: serverTimestamp() },
      { merge: true }
    );
    return { ...merged, key, entry };
  });
}

// Rekor terbaru dari profil (bisa berubah dari perangkat lain sejak login).
export async function fetchSoloRecords(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.data()?.soloRecords || {};
}