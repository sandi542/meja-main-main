import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword } from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  collection,
  serverTimestamp,
  writeBatch,
  query,
  where
} from "firebase/firestore";

const config = {
  apiKey: "demo-key",
  authDomain: "meja-main-main.firebaseapp.com",
  projectId: "meja-main-main"
};

function makeClient(name) {
  const app = initializeApp(config, name);
  const auth = getAuth(app);
  const db = getFirestore(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  return { app, auth, db };
}

async function expectDenied(label, fn) {
  try {
    await fn();
    throw new Error(`GAGAL: ${label} seharusnya ditolak tapi malah diizinkan!`);
  } catch (err) {
    if (err.code === "permission-denied" || String(err.message).includes("PERMISSION_DENIED")) {
      console.log(`OK (ditolak sesuai aturan): ${label}`);
    } else {
      throw err;
    }
  }
}

const c1 = makeClient("u1");
const c2 = makeClient("u2");
const ts = Date.now();
const u1 = (await createUserWithEmailAndPassword(c1.auth, `p1_${ts}@test.local`, "password123")).user.uid;
const u2 = (await createUserWithEmailAndPassword(c2.auth, `p2_${ts}@test.local`, "password123")).user.uid;

const c3 = makeClient("u3");
const u3 = (await createUserWithEmailAndPassword(c3.auth, `p3_${ts}@test.local`, "password123")).user.uid;

// 1. Profil sendiri boleh, profil orang lain ditolak
await setDoc(doc(c1.db, "users", u1), { displayName: "Pemain 1" });
console.log("OK: u1 menulis profil sendiri");
await expectDenied("u2 membaca profil u1", () => getDoc(doc(c2.db, "users", u1)));


// 1b. Isi profil dibatasi
await updateDoc(doc(c1.db, "users", u1), { activeRoom: null, settings: { theme: "dark", template: "ceria", sound: true } });
console.log("OK: u1 mengubah pengaturan profil yang sah");
await updateDoc(doc(c1.db, "users", u1), { clockProbe: serverTimestamp() });
console.log("OK: u1 menulis clockProbe");
await expectDenied("profil: nama kosong", () => updateDoc(doc(c1.db, "users", u1), { displayName: "" }));
await expectDenied("profil: nama terlalu panjang", () =>
  updateDoc(doc(c1.db, "users", u1), { displayName: "x".repeat(51) })
);
await expectDenied("profil: tema di luar light/dark", () =>
  updateDoc(doc(c1.db, "users", u1), { settings: { theme: "neon" } })
);
await updateDoc(doc(c1.db, "users", u1), { settings: { theme: "light", template: "minimalis", sound: true } });
console.log("OK: u1 memilih template Minimalis");
await expectDenied("profil: template tak dikenal", () =>
  updateDoc(doc(c1.db, "users", u1), { settings: { template: "neon" } })
);
const goodAvatar = { color: "langit", face: "kedip", hat: "mahkota", eyes: null, neck: null, cheek: null, back: null };
await updateDoc(doc(c1.db, "users", u1), { avatar: goodAvatar });
console.log("OK: u1 menyimpan avatar");
await expectDenied("profil: avatar dengan field asing", () =>
  updateDoc(doc(c1.db, "users", u1), { avatar: { ...goodAvatar, sepatu: "merah" } })
);
await expectDenied("profil: avatar dengan id terlalu panjang", () =>
  updateDoc(doc(c1.db, "users", u1), { avatar: { ...goodAvatar, hat: "x".repeat(31) } })
);
await expectDenied("profil: avatar dengan id berisi karakter aneh", () =>
  updateDoc(doc(c1.db, "users", u1), { avatar: { ...goodAvatar, color: "<script>" } })
);
await expectDenied("profil: field asing", () => updateDoc(doc(c1.db, "users", u1), { admin: true }));
await expectDenied("profil: activeRoom bukan 4 karakter", () =>
  updateDoc(doc(c1.db, "users", u1), { activeRoom: "x".repeat(200) })
);
await expectDenied("profil: createdAt diubah", () =>
  updateDoc(doc(c1.db, "users", u1), { createdAt: serverTimestamp() })
);
// Rekor Main sendiri (SPEC 3.10): disimpan dengan set + merge seperti di aplikasi
await setDoc(
  doc(c1.db, "users", u1),
  { soloRecords: { "kartu-memori:4x4": { gameId: "kartu-memori", variant: "4x4", best: 12, plays: 1, updatedAt: serverTimestamp() } } },
  { merge: true }
);
console.log("OK: u1 menyimpan rekor Main sendiri");
await expectDenied("profil: soloRecords bukan peta", () => updateDoc(doc(c1.db, "users", u1), { soloRecords: "curang" }));
await expectDenied("profil: soloRecords lebih dari 50 rekor", () =>
  updateDoc(doc(c1.db, "users", u1), {
    soloRecords: Object.fromEntries(Array.from({ length: 51 }, (_, i) => [`g:${i}`, { best: 1 }]))
  })
);
await expectDenied("u2 menulis rekor di profil u1", () =>
  setDoc(doc(c2.db, "users", u1), { soloRecords: {} }, { merge: true })
);

// 2. Buat room oleh u1 dan gabung oleh u2
// Kode acak agar skrip bisa dijalankan berulang di emulator yang sama
const code = Array.from({ length: 4 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random() * 24)]).join("");
await setDoc(doc(c1.db, "rooms", code), {
  code,
  hostUid: u1,
  status: "lobby",
  gameId: "suit",
  settings: {},
  players: { [u1]: { name: "Pemain 1" } },
  playerOrder: [u1],
  roundCounter: 0,
  round: null
});
console.log("OK: u1 membuat room TEST");
await expectDenied("room: dibuat dengan roundCounter bukan 0", () =>
  setDoc(doc(c3.db, "rooms", "QQQS"), {
    code: "QQQS", hostUid: u3, status: "lobby", round: null, roundCounter: 9,
    players: { [u3]: { name: "P3" } }, playerOrder: [u3]
  })
);
await expectDenied("room: dibuat dengan field asing", () =>
  setDoc(doc(c3.db, "rooms", "QQQT"), {
    code: "QQQT", hostUid: u3, status: "lobby", round: null, admin: true,
    players: { [u3]: { name: "P3" } }, playerOrder: [u3]
  })
);
await expectDenied("room: dibuat dengan nama pemain terlalu panjang", () =>
  setDoc(doc(c3.db, "rooms", "QQQU"), {
    code: "QQQU", hostUid: u3, status: "lobby", round: null,
    players: { [u3]: { name: "x".repeat(51) } }, playerOrder: [u3]
  })
);
await expectDenied("room: mengambil daftar semua room", () => getDocs(collection(c3.db, "rooms")));
await updateDoc(doc(c1.db, "rooms", code), { roundCounter: 5 });

await expectDenied("room: bergabung dengan avatar tidak sah", () =>
  updateDoc(doc(c2.db, "rooms", code), {
    [`players.${u2}`]: { name: "Pemain 2", avatar: { color: "x".repeat(40) } },
    playerOrder: [u1, u2]
  })
);
await updateDoc(doc(c2.db, "rooms", code), {
  [`players.${u2}`]: { name: "Pemain 2", avatar: goodAvatar },
  playerOrder: [u1, u2]
});
console.log("OK: u2 bergabung ke room TEST saat lobby");

// 3. Rahasia: u1 boleh tulis/baca secret miliknya, u2 ditolak membaca/menulis secret u1
await setDoc(doc(c1.db, "rooms", code, "secrets", u1), { choice: "rock" });
console.log("OK: u1 menulis secret miliknya");
await expectDenied("u2 membaca secret u1", () => getDoc(doc(c2.db, "rooms", code, "secrets", u1)));
await expectDenied("u2 menulis secret u1", () => setDoc(doc(c2.db, "rooms", code, "secrets", u1), { choice: "paper" }));
await expectDenied("u3 (bukan anggota) menulis secret di room orang", () =>
  setDoc(doc(c3.db, "rooms", code, "secrets", u3), { choice: "rock" })
);
await deleteDoc(doc(c3.db, "rooms", code, "secrets", u3));
console.log("OK: pemilik boleh menghapus secret miliknya walau bukan anggota");

// (u3 dipakai untuk uji penolakan)
// 4. Pencatatan matches: hanya catatan sah yang boleh dibuat, dan tidak bisa diubah
const validMatch = (extra = {}) => ({
  gameId: "tic-tac-toe",
  roomCode: code,
  playerUids: [u1, u2],
  players: { [u1]: { name: "Pemain 1" }, [u2]: { name: "Pemain 2" } },
  kind: "versus",
  winnerUids: [u1],
  draw: false,
  coopScore: null,
  endedAt: serverTimestamp(),
  ...extra
});
const matchId = `${code}_3_tic-tac-toe`;
await setDoc(doc(c1.db, "matches", matchId), validMatch());
console.log("OK: u1 mencatat hasil ronde ke matches");
const mSnap = await getDoc(doc(c2.db, "matches", matchId));
if (!mSnap.exists()) throw new Error("GAGAL: u2 tidak bisa membaca match yang ia ikuti");
console.log("OK: u2 membaca match yang ia ikuti");
await expectDenied("u2 mengubah match yang sudah dicatat", () =>
  updateDoc(doc(c2.db, "matches", matchId), { draw: true })
);
await expectDenied("u2 menimpa match yang sama dengan hasil lain", () =>
  setDoc(doc(c2.db, "matches", matchId), validMatch({ winnerUids: [u2] }))
);
await expectDenied("u3 (bukan peserta) membaca match u1 & u2", () =>
  getDoc(doc(c3.db, "matches", matchId))
);
await expectDenied("u1 memasukkan uid orang luar ke playerUids", () =>
  setDoc(doc(c1.db, "matches", `${code}_4_tic-tac-toe`), validMatch({ playerUids: [u1, u3] }))
);
await expectDenied("u1 memakai winnerUids di luar peserta", () =>
  setDoc(doc(c1.db, "matches", `${code}_4_tic-tac-toe`), validMatch({ winnerUids: [u3] }))
);
await expectDenied("ID match tidak sesuai pola kodeRoom_ronde_game", () =>
  setDoc(doc(c1.db, "matches", "ASAL_ASALAN"), validMatch())
);
await expectDenied("nomor ronde melebihi roundCounter room", () =>
  setDoc(doc(c1.db, "matches", `${code}_99_tic-tac-toe`), validMatch())
);
await expectDenied("u3 (bukan anggota room) membuat match", () =>
  setDoc(doc(c3.db, "matches", `${code}_4_tic-tac-toe`), validMatch({ playerUids: [u3], winnerUids: [] }))
);
await setDoc(doc(c1.db, "matches", `${code}_4_would-you-rather`), validMatch({
  gameId: "would-you-rather", kind: "coop", winnerUids: [], coopScore: { matched: 3, total: 5 }
}));
console.log("OK: mencatat match coop dengan coopScore { matched, total }");
await expectDenied("coopScore berisi field asing", () =>
  setDoc(doc(c1.db, "matches", `${code}_5_would-you-rather`), validMatch({
    gameId: "would-you-rather", kind: "coop", winnerUids: [], coopScore: { matched: 3, total: 5, bonus: 9 }
  }))
);
await expectDenied("gameId match berisi pola regex", () =>
  setDoc(doc(c1.db, "matches", `${code}_4_xx`), validMatch({ gameId: ".*" }))
);
await expectDenied("endedAt match bukan waktu server", () =>
  setDoc(doc(c1.db, "matches", `${code}_4_tic-tac-toe`), validMatch({ endedAt: "kemarin" }))
);
await expectDenied("field tambahan di match", () =>
  setDoc(doc(c1.db, "matches", `${code}_4_tic-tac-toe`), validMatch({ bonus: 1 }))
);


// 3b. Penjagaan dokumen room
const c4 = makeClient("u4");
const u4 = (await createUserWithEmailAndPassword(c4.auth, `p4_${ts}@test.local`, "password123")).user.uid;
await expectDenied("room: u3 (bukan anggota) mengganti hostUid", () =>
  updateDoc(doc(c3.db, "rooms", code), { hostUid: u3 })
);
await expectDenied("room: u3 (bukan anggota) mengisi round.result", () =>
  updateDoc(doc(c3.db, "rooms", code), { round: { result: { winnerUids: [u3] } } })
);
await expectDenied("room: u3 bergabung sambil menulis pemain lain", () =>
  updateDoc(doc(c3.db, "rooms", code), {
    [`players.${u3}`]: { name: "P3" },
    [`players.${u2}`]: { name: "Dipalsukan" },
    playerOrder: [u1, u2, u3]
  })
);
await expectDenied("room: u3 bergabung sambil mengganti hostUid", () =>
  updateDoc(doc(c3.db, "rooms", code), {
    [`players.${u3}`]: { name: "P3" },
    playerOrder: [u1, u2, u3],
    hostUid: u3
  })
);
await expectDenied("room: u3 memasukkan orang lain (u4) ke playerOrder", () =>
  updateDoc(doc(c3.db, "rooms", code), {
    [`players.${u3}`]: { name: "P3" },
    playerOrder: [u1, u2, u4]
  })
);
await expectDenied("room: anggota memasukkan orang luar ke playerOrder", () =>
  updateDoc(doc(c2.db, "rooms", code), { playerOrder: [u1, u2, u4], [`players.${u4}`]: { name: "P4" } })
);
await expectDenied("room: anggota menjadikan orang luar host", () =>
  updateDoc(doc(c2.db, "rooms", code), { hostUid: u4 })
);
await expectDenied("room: anggota menurunkan roundCounter", () =>
  updateDoc(doc(c2.db, "rooms", code), { roundCounter: 1 })
);
await expectDenied("room: anggota menggandakan uid di playerOrder", () =>
  updateDoc(doc(c2.db, "rooms", code), { playerOrder: [u1, u2, u2] })
);
await expectDenied("room: anggota menambah field asing", () =>
  updateDoc(doc(c2.db, "rooms", code), { admin: true })
);
await expectDenied("room: anggota memakai status tak dikenal", () =>
  updateDoc(doc(c2.db, "rooms", code), { status: "hacked" })
);
await expectDenied("room: anggota mengubah kode room", () =>
  updateDoc(doc(c2.db, "rooms", code), { code: "ZZZZ" })
);
await expectDenied("room: u3 membuat room dengan hostUid orang lain", () =>
  setDoc(doc(c3.db, "rooms", "QQQQ"), {
    code: "QQQQ", hostUid: u1, status: "lobby", round: null, players: { [u3]: { name: "P3" } }, playerOrder: [u3]
  })
);
await expectDenied("room: dibuat langsung berstatus playing", () =>
  setDoc(doc(c3.db, "rooms", "QQQR"), {
    code: "QQQR", hostUid: u3, status: "playing", round: null, players: { [u3]: { name: "P3" } }, playerOrder: [u3]
  })
);
await updateDoc(doc(c2.db, "rooms", code), { [`players.${u2}.lastSeen`]: serverTimestamp(), updatedAt: serverTimestamp() });
console.log("OK: anggota mengirim detak");
await updateDoc(doc(c2.db, "rooms", code), { [`players.${u2}.avatar`]: { ...goodAvatar, hat: null }, updatedAt: serverTimestamp() });
console.log("OK: anggota memperbarui avatar dirinya di room");
await updateDoc(doc(c1.db, "rooms", code), { roundCounter: 6, status: "playing", round: { number: 6 } });
console.log("OK: anggota memulai ronde");
await expectDenied("room: u3 bergabung saat permainan berlangsung", () =>
  updateDoc(doc(c3.db, "rooms", code), { [`players.${u3}`]: { name: "P3" }, playerOrder: [u1, u2, u3] })
);
await updateDoc(doc(c1.db, "rooms", code), { status: "lobby", round: null });
await updateDoc(doc(c3.db, "rooms", code), { [`players.${u3}`]: { name: "P3" }, playerOrder: [u1, u2, u3], updatedAt: serverTimestamp() });
console.log("OK: u3 bergabung saat lobby (hanya menambah dirinya)");
await updateDoc(doc(c1.db, "rooms", code), { hostUid: u2 });
console.log("OK: host dialihkan ke anggota lain");
await updateDoc(doc(c1.db, "rooms", code), {
  playerOrder: [u2, u3],
  players: { [u2]: { name: "Pemain 2" }, [u3]: { name: "P3" } }
});
console.log("OK: anggota keluar dari room");
await updateDoc(doc(c2.db, "rooms", code), { [`reactions.${u2}`]: { kind: "quick", id: "gg", at: serverTimestamp() } });
console.log("OK: anggota mengirim reaksi");
await updateDoc(doc(c2.db, "rooms", code), { gameId: "suit", settings: {}, status: "lobby", round: null, updatedAt: serverTimestamp() });
console.log("OK: anggota mengganti game");
await updateDoc(doc(c2.db, "rooms", code), {
  playerOrder: [u2], players: { [u2]: { name: "Pemain 2" } }, hostUid: u2, status: "lobby", round: null
});
await updateDoc(doc(c2.db, "rooms", code), {
  playerOrder: [], players: {}, hostUid: null, status: "closed", round: null
});
console.log("OK: pemain terakhir keluar, room closed");
await expectDenied("room: ambil ulang kode closed dengan roundCounter direset", () =>
  setDoc(doc(c4.db, "rooms", code), {
    code, hostUid: u4, status: "lobby", gameId: "suit", settings: {}, players: { [u4]: { name: "P4" } },
    playerOrder: [u4], round: null, roundCounter: 0, scores: {}, reactions: {}, createdAt: serverTimestamp()
  })
);
await setDoc(doc(c4.db, "rooms", code), {
  code, hostUid: u4, status: "lobby", gameId: "suit", settings: {}, players: { [u4]: { name: "P4" } },
  playerOrder: [u4], round: null, roundCounter: 6, scores: {}, reactions: {}, createdAt: serverTimestamp()
});
console.log("OK: kode room closed diambil ulang oleh host baru");

// Lobby tanpa game (L1): room dibuat tanpa game, tanda siap/usul game, dan colek.
const lobbyCode = Array.from({ length: 4 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random() * 24)]).join("");
await setDoc(doc(c1.db, "rooms", lobbyCode), {
  code: lobbyCode, hostUid: u1, status: "lobby", gameId: null, settings: {}, players: { [u1]: { name: "P1" } },
  playerOrder: [u1], round: null, roundCounter: 0, scores: {}, reactions: {}, createdAt: serverTimestamp()
});
console.log("OK: room dibuat tanpa game");
await updateDoc(doc(c2.db, "rooms", lobbyCode), { [`players.${u2}`]: { name: "P2" }, playerOrder: [u1, u2], updatedAt: serverTimestamp() });
await updateDoc(doc(c2.db, "rooms", lobbyCode), { [`players.${u2}.ready`]: true, [`players.${u2}.suggest`]: "suit" });
console.log("OK: anggota menandai siap dan mengusulkan game");
await updateDoc(doc(c2.db, "rooms", lobbyCode), { [`reactions.${u2}`]: { kind: "poke", id: u1, at: serverTimestamp() } });
console.log("OK: anggota mencolek pemain lain");
await expectDenied("lobby: bukan anggota menandai siap", () =>
  updateDoc(doc(c3.db, "rooms", lobbyCode), { [`players.${u3}.ready`]: true })
);

// Teman (L2): kode teman, profil publik hanya untuk teman, permintaan, undangan.
const av = { color: "kuning", face: "senyum" };
const fcode = Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
const b1 = writeBatch(c1.db);
b1.set(doc(c1.db, "friendCodes", fcode), { uid: u1, name: "P1", avatar: av });
b1.set(doc(c1.db, "profiles", u1), { name: "P1", avatar: av, friendCode: fcode, inRoom: false, lastSeen: serverTimestamp() });
await b1.commit();
console.log("OK: u1 mengklaim kode teman dan membuat profil publik");
await getDoc(doc(c2.db, "friendCodes", fcode));
console.log("OK: u2 mencari kode teman");
await expectDenied("teman: u2 merebut kode teman u1", () => setDoc(doc(c2.db, "friendCodes", fcode), { uid: u2, name: "P2", avatar: av }));
await expectDenied("teman: profil memakai kode milik orang lain", () =>
  setDoc(doc(c2.db, "profiles", u2), { name: "P2", avatar: av, friendCode: fcode, inRoom: false, lastSeen: serverTimestamp() })
);
await expectDenied("teman: bukan teman membaca profil", () => getDoc(doc(c2.db, "profiles", u1)));
await expectDenied("teman: daftar semua kode teman", () => getDocs(collection(c2.db, "friendCodes")));
const pid = [u1, u2].sort().join("_");
const fRef2 = doc(c2.db, "friendships", pid);
await expectDenied("teman: permintaan atas nama orang lain", () =>
  setDoc(fRef2, { uids: [u1, u2].sort(), from: u1, status: "pending", names: {}, invite: null })
);
await setDoc(fRef2, { uids: [u1, u2].sort(), from: u2, status: "pending", names: { [u1]: "P1", [u2]: "P2" }, invite: null, createdAt: serverTimestamp() });
console.log("OK: u2 mengirim permintaan teman");
await expectDenied("teman: pengirim menerima permintaannya sendiri", () => updateDoc(fRef2, { status: "accepted" }));
await expectDenied("teman: orang ketiga membaca pertemanan", () => getDoc(doc(c3.db, "friendships", pid)));
await expectDenied("teman: orang ketiga mengambil daftar pertemanan orang lain", () =>
  getDocs(query(collection(c3.db, "friendships"), where("uids", "array-contains", u1)))
);
await updateDoc(doc(c1.db, "friendships", pid), { status: "accepted", updatedAt: serverTimestamp() });
console.log("OK: u1 menerima permintaan");
await getDoc(doc(c2.db, "profiles", u1));
console.log("OK: teman membaca profil publik");
const mine = await getDocs(query(collection(c1.db, "friendships"), where("uids", "array-contains", u1)));
if (mine.size < 1) throw new Error("GAGAL: daftar pertemanan u1 kosong");
console.log("OK: u1 mengambil daftar pertemanannya");
await updateDoc(doc(c1.db, "friendships", pid), { invite: { from: u1, room: "ABCD", at: serverTimestamp() } });
console.log("OK: u1 mengundang teman ke room");
await expectDenied("teman: undangan atas nama teman", () =>
  updateDoc(doc(c1.db, "friendships", pid), { invite: { from: u2, room: "ABCD", at: serverTimestamp() } })
);
await updateDoc(fRef2, { invite: null });
console.log("OK: u2 menghapus undangan");
await expectDenied("teman: orang ketiga menghapus pertemanan", () => deleteDoc(doc(c3.db, "friendships", pid)));
await deleteDoc(doc(c1.db, "friendships", pid));
console.log("OK: u1 menghapus teman");
await expectDenied("teman: setelah dihapus profil tak bisa dibaca", () => getDoc(doc(c2.db, "profiles", u1)));

console.log("SEMUA UJI FIRESTORE RULES LULUS!");
process.exit(0);
