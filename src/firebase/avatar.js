import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./init.js";
import { normalizeAvatar } from "../app/avatar.js";

// Simpan avatar ke profil, lalu salin ke room aktif agar teman langsung melihatnya.
// Profil users/{uid} hanya bisa dibaca pemiliknya, jadi salinan di room diperlukan.
// Mengembalikan avatar yang sudah dirapikan.
export async function saveAvatar({ uid, avatar, roomCode = null }) {
  const clean = normalizeAvatar(avatar, uid);
  await updateDoc(doc(db, "users", uid), { avatar: clean, updatedAt: serverTimestamp() });

  if (roomCode) {
    // Room bisa sudah ditutup atau pemain sudah dikeluarkan; profil tetap tersimpan.
    await updateDoc(doc(db, "rooms", roomCode), {
      [`players.${uid}.avatar`]: clean,
      updatedAt: serverTimestamp()
    }).catch(() => {});
  }
  return clean;
}
