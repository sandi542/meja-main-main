import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp
} from "firebase/firestore";
import { auth, db, isEmulatorMode } from "./init.js";

const googleProvider = new GoogleAuthProvider();

export const DEFAULT_USER_SETTINGS = {
  theme: "light",
  template: "ceria",
  sound: true
};

export async function loginWithGoogle() {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

// Kode galat yang berarti login tersimpan sudah tidak berlaku (akun dihapus atau emulator
// dimulai ulang sehingga semua akun hilang).
const STALE_SESSION_CODES = new Set([
  "auth/user-not-found",
  "auth/user-token-expired",
  "auth/invalid-user-token",
  "auth/invalid-refresh-token",
  "auth/user-disabled"
]);

// Saat pengembangan, emulator kehilangan semua akun setiap dimulai ulang, tetapi browser masih
// mengingat login lama. Tanpa pengecekan ini Firestore diam-diam tidak tersambung dan
// simpanan/gabung room menunggu tanpa batas. Mengembalikan false jika sesi dikeluarkan.
export async function verifySession(user) {
  if (!isEmulatorMode) return true;
  try {
    await user.getIdToken(true);
    return true;
  } catch (err) {
    if (!STALE_SESSION_CODES.has(err?.code)) return true;
    console.warn("Login tersimpan tidak dikenal emulator; keluar otomatis.", err.code);
    await signOut(auth);
    return false;
  }
}

export async function logout() {
  await signOut(auth);
}

export async function ensureUserProfile(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);

  if (snap.exists()) {
    const data = snap.data();
    return {
      displayName: data.displayName || user.displayName || "Pemain",
      photoURL: data.photoURL || user.photoURL || "",
      settings: {
        ...DEFAULT_USER_SETTINGS,
        ...(data.settings || {})
      },
      activeRoom: data.activeRoom || null,
      // Mentah dari Firestore; dirapikan normalizeAvatar() saat dipakai (null = avatar bawaan).
      avatar: data.avatar || null
    };
  }

  const profile = {
    // Aturan Firestore membatasi nama; input Pengaturan juga maksimal 30 karakter.
    displayName: (user.displayName || "Pemain").slice(0, 30),
    photoURL: user.photoURL || "",
    settings: { ...DEFAULT_USER_SETTINGS },
    activeRoom: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  await setDoc(ref, profile);

  return {
    displayName: profile.displayName,
    photoURL: profile.photoURL,
    settings: { ...DEFAULT_USER_SETTINGS },
    activeRoom: null,
    avatar: null
  };
}

export async function updateUserProfile(uid, updates) {
  const ref = doc(db, "users", uid);
  await updateDoc(ref, {
    ...updates,
    updatedAt: serverTimestamp()
  });
}

export function subscribeAuth(callback) {
  return onAuthStateChanged(auth, callback);
}
