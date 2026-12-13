import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  runTransaction,
  collection,
  query,
  where,
  onSnapshot,
  serverTimestamp
} from "firebase/firestore";
import { db } from "./init.js";
import { appState } from "../app/state.js";
import { normalizeAvatar } from "../app/avatar.js";
import { pairId, generateFriendCode, normalizeFriendCode } from "../app/friends.js";

// Teman (SPEC 3.11). Tanpa server: profil publik dan dokumen pertemanan ditulis sendiri oleh
// pemain, dijaga oleh Security Rules.
const PROFILE_BEAT_MS = 60_000;

function myCard(uid) {
  return {
    name: (appState.profile?.displayName || "Pemain").slice(0, 50),
    avatar: normalizeAvatar(appState.profile?.avatar, uid)
  };
}

function randomInt(max) {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % max;
}

// Pastikan pemain punya kode teman; kode diklaim lewat transaksi agar tidak dipakai dua orang.
export async function ensureFriendCode(uid) {
  const profileRef = doc(db, "profiles", uid);
  const existing = await getDoc(profileRef);
  const known = existing.exists() ? existing.data().friendCode : null;
  if (known) {
    await setDoc(doc(db, "friendCodes", known), { uid, ...myCard(uid) });
    return known;
  }

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = generateFriendCode(randomInt);
    const claimed = await runTransaction(db, async (tx) => {
      const codeRef = doc(db, "friendCodes", code);
      if ((await tx.get(codeRef)).exists()) return false;
      tx.set(codeRef, { uid, ...myCard(uid) });
      tx.set(profileRef, { ...myCard(uid), friendCode: code, inRoom: false, lastSeen: serverTimestamp() });
      return true;
    });
    if (claimed) return code;
  }
  throw new Error("Gagal membuat kode teman. Coba lagi.");
}

// Detak online: profil publik diperbarui tiap menit selama aplikasi terbuka.
export function startFriendPresence(uid) {
  let stopped = false;
  let codeReady = ensureFriendCode(uid).catch((err) => {
    console.error("Gagal menyiapkan kode teman:", err);
    return null;
  });

  async function beat() {
    if (stopped || document.visibilityState === "hidden") return;
    if (!(await codeReady)) return;
    await updateDoc(doc(db, "profiles", uid), {
      ...myCard(uid),
      inRoom: Boolean(appState.profile?.activeRoom),
      lastSeen: serverTimestamp()
    }).catch(() => {});
  }

  beat();
  const timer = setInterval(beat, PROFILE_BEAT_MS);
  document.addEventListener("visibilitychange", beat);
  return () => {
    stopped = true;
    clearInterval(timer);
    document.removeEventListener("visibilitychange", beat);
  };
}

export async function lookupFriendCode(input) {
  const code = normalizeFriendCode(input);
  if (!code) throw new Error("Kode teman harus 6 huruf/angka.");
  const snap = await getDoc(doc(db, "friendCodes", code));
  if (!snap.exists()) throw new Error("Kode teman tidak ditemukan.");
  return snap.data();
}

// Kirim permintaan; jika dia sudah lebih dulu meminta, langsung diterima.
// Mengembalikan "sent" | "accepted" | "already-sent" | "already-friend".
export async function sendFriendRequest(me, target) {
  if (!target?.uid || target.uid === me) throw new Error("Tidak bisa berteman dengan diri sendiri.");
  const ref = doc(db, "friendships", pairId(me, target.uid));
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists()) {
      const f = snap.data();
      if (f.status === "accepted") return "already-friend";
      if (f.from === me) return "already-sent";
      tx.update(ref, { status: "accepted", updatedAt: serverTimestamp() });
      return "accepted";
    }
    const mine = myCard(me);
    tx.set(ref, {
      uids: [me, target.uid].sort(),
      from: me,
      status: "pending",
      names: { [me]: mine.name, [target.uid]: String(target.name || "Pemain").slice(0, 50) },
      invite: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return "sent";
  });
}

export function acceptFriend(id) {
  return updateDoc(doc(db, "friendships", id), { status: "accepted", updatedAt: serverTimestamp() });
}

// Tolak permintaan, batalkan permintaan, atau hapus teman.
export function removeFriendship(id) {
  return deleteDoc(doc(db, "friendships", id));
}

export function sendRoomInvite(id, me, room) {
  return updateDoc(doc(db, "friendships", id), {
    invite: { from: me, room, at: serverTimestamp() },
    updatedAt: serverTimestamp()
  });
}

export function clearInvite(id) {
  return updateDoc(doc(db, "friendships", id), { invite: null, updatedAt: serverTimestamp() });
}

export function subscribeFriendships(me, onData, onError) {
  const q = query(collection(db, "friendships"), where("uids", "array-contains", me));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => onError?.(err)
  );
}

export function subscribeProfile(uid, onData, onError) {
  return onSnapshot(
    doc(db, "profiles", uid),
    (snap) => onData(snap.exists() ? snap.data() : null),
    (err) => onError?.(err)
  );
}

export async function fetchProfile(uid) {
  const snap = await getDoc(doc(db, "profiles", uid));
  return snap.exists() ? snap.data() : null;
}
