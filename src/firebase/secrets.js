import { doc, setDoc, deleteDoc, onSnapshot, serverTimestamp } from "firebase/firestore";
import { db } from "./init.js";

export async function saveSecret(code, uid, data) {
  const ref = doc(db, "rooms", code, "secrets", uid);
  await setDoc(ref, {
    ...data,
    updatedAt: serverTimestamp()
  });
}

export async function clearSecret(code, uid) {
  const ref = doc(db, "rooms", code, "secrets", uid);
  await deleteDoc(ref).catch(() => {});
}

export function subscribeMySecret(code, uid, callback) {
  const ref = doc(db, "rooms", code, "secrets", uid);
  return onSnapshot(ref, (snap) => {
    callback(snap.exists() ? snap.data() : null);
  });
}
