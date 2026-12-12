import { doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./init.js";

// Selisih antara jam server Firebase dan jam perangkat ini (milidetik).
// Dipakai agar batas waktu giliran dan deteksi putus koneksi sama di semua perangkat,
// walaupun jam HP salah satu pemain lebih cepat atau lambat.
let offsetMs = 0;
let synced = false;

export function serverNow() {
  return Date.now() + offsetMs;
}

export function isClockSynced() {
  return synced;
}

function toMs(value) {
  if (value && typeof value.toMillis === "function") return value.toMillis();
  return 0;
}

// Menulis cap waktu server ke profil sendiri lalu membacanya kembali,
// dan memperkirakan selisih jam dari titik tengah waktu bolak-balik.
export async function syncServerClock(uid) {
  const ref = doc(db, "users", uid);
  const before = Date.now();
  await updateDoc(ref, { clockProbe: serverTimestamp() });
  const snap = await getDoc(ref);
  const after = Date.now();

  const serverMs = toMs(snap.data()?.clockProbe);
  if (!serverMs) return;

  offsetMs = serverMs - (before + after) / 2;
  synced = true;
}
