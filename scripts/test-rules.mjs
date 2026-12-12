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
const code = "TEST";
await setDoc(doc(c1.db, "rooms", code), {
  code,
  hostUid: u1,
  status: "lobby",
  gameId: "suit",
  settings: {},
  players: { [u1]: { name: "Pemain 1" } },
  playerOrder: [u1],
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

console.log("SEMUA UJI FIRESTORE RULES LULUS!");
process.exit(0);
