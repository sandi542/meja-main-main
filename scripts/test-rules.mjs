import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, doc, setDoc, getDoc, updateDoc } from "firebase/firestore";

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

// 1. Profil sendiri boleh, profil orang lain ditolak
await setDoc(doc(c1.db, "users", u1), { displayName: "Pemain 1" });
console.log("OK: u1 menulis profil sendiri");
await expectDenied("u2 membaca profil u1", () => getDoc(doc(c2.db, "users", u1)));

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
  roundCounter: 5,
  round: null
});
console.log("OK: u1 membuat room TEST");

await updateDoc(doc(c2.db, "rooms", code), {
  [`players.${u2}`]: { name: "Pemain 2" },
  playerOrder: [u1, u2]
});
console.log("OK: u2 bergabung ke room TEST saat lobby");

// 3. Rahasia: u1 boleh tulis/baca secret miliknya, u2 ditolak membaca/menulis secret u1
await setDoc(doc(c1.db, "rooms", code, "secrets", u1), { choice: "rock" });
console.log("OK: u1 menulis secret miliknya");
await expectDenied("u2 membaca secret u1", () => getDoc(doc(c2.db, "rooms", code, "secrets", u1)));
await expectDenied("u2 menulis secret u1", () => setDoc(doc(c2.db, "rooms", code, "secrets", u1), { choice: "paper" }));

// 4. Pencatatan matches: hanya catatan sah yang boleh dibuat, dan tidak bisa diubah
const c3 = makeClient("u3");
const u3 = (await createUserWithEmailAndPassword(c3.auth, `p3_${ts}@test.local`, "password123")).user.uid;
const validMatch = (extra = {}) => ({
  gameId: "tic-tac-toe",
  roomCode: code,
  playerUids: [u1, u2],
  players: { [u1]: { name: "Pemain 1" }, [u2]: { name: "Pemain 2" } },
  kind: "versus",
  winnerUids: [u1],
  draw: false,
  coopScore: null,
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
await expectDenied("field tambahan di match", () =>
  setDoc(doc(c1.db, "matches", `${code}_4_tic-tac-toe`), validMatch({ bonus: 1 }))
);

console.log("SEMUA UJI FIRESTORE RULES LULUS!");
process.exit(0);
