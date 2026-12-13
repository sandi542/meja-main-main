// Tebak Urutan (docs/SPEC.md 8.13): satu pemain (Bintang Tamu) mengurutkan 4 hal dari yang paling
// disukai, pemain lain menebak urutannya. Semua mengunci rahasia bersamaan (commit-reveal).
import { createRng } from "../../app/rng.js";
import bank from "../../data/questions/tebak-urutan.json";

export { bank };
export const ITEM_COUNT = 4;

export function createInitialState({ playerUids, seed }) {
  // Setiap pemain menjadi Bintang Tamu sekali; berdua: dua kali agar tidak terlalu singkat.
  const guests = playerUids.length === 2 ? [...playerUids, ...playerUids] : [...playerUids];
  const topics = createRng(seed).shuffle(bank.map((t) => t.id)).slice(0, guests.length);
  return {
    playerUids: [...playerUids],
    guests,
    topics,
    round: 0,
    phase: "rank", // rank -> reveal -> show -> rank … -> done
    ready: {},
    revealed: {}, // uid -> urutan [indeks hal #1..#4]
    points: Object.fromEntries(playerUids.map((uid) => [uid, 0])),
    history: [] // { topic, guest, orders: { uid: [4] } }
  };
}

export const guestOf = (state) => state.guests[state.round];

export function getTurn() {
  return null; // Bintang Tamu dan penebak mengunci bersamaan
}

export function createSecret(_settings, input) {
  return { order: input?.order || null, round: input?.round ?? 0 };
}

export function isOrder(order) {
  return (
    Array.isArray(order) &&
    order.length === ITEM_COUNT &&
    [...order].sort().every((n, i) => n === i)
  );
}

/** Poin penebak: +1 per posisi yang tepat, +1 bonus jika keempatnya tepat. */
export function scoreGuess(truth, guess) {
  const hits = truth.filter((n, i) => guess[i] === n).length;
  return hits + (hits === ITEM_COUNT ? 1 : 0);
}

export function validateAction(state, action, uid) {
  if (!state.playerUids.includes(uid)) return { ok: false, reason: "Kamu bukan pemain di ronde ini." };
  if (state.phase === "done") return { ok: false, reason: "Permainan sudah selesai." };

  if (action?.type === "commit") {
    if (state.phase !== "rank") return { ok: false, reason: "Tahap mengurutkan sudah selesai." };
    if (state.ready[uid]) return { ok: false, reason: "Urutanmu sudah terkunci." };
    return { ok: true };
  }
  if (action?.type === "reveal") {
    if (state.phase !== "reveal") return { ok: false, reason: "Belum waktunya membuka urutan." };
    if (state.revealed[uid]) return { ok: false, reason: "Urutanmu sudah terbuka." };
    if (!isOrder(action.order)) return { ok: false, reason: "Urutan tidak valid." };
    return { ok: true };
  }
  if (action?.type === "next") {
    if (state.phase !== "show") return { ok: false, reason: "Belum waktunya lanjut." };
    return { ok: true };
  }
  return { ok: false, reason: "Aksi tidak dikenali." };
}

export function applyAction(state, action, uid) {
  if (action.type === "commit") {
    const ready = { ...state.ready, [uid]: true };
    const all = state.playerUids.every((id) => ready[id]);
    return { ...state, ready, phase: all ? "reveal" : "rank" };
  }

  if (action.type === "reveal") {
    const revealed = { ...state.revealed, [uid]: [...action.order] };
    if (!state.playerUids.every((id) => revealed[id])) return { ...state, revealed };
    const guest = guestOf(state);
    const points = { ...state.points };
    for (const id of state.playerUids) {
      if (id !== guest) points[id] += scoreGuess(revealed[guest], revealed[id]);
    }
    const history = [...state.history, { topic: state.topics[state.round], guest, orders: revealed }];
    const last = state.round + 1 >= state.guests.length;
    return { ...state, revealed, points, history, phase: last ? "done" : "show" };
  }

  if (action.type === "next") {
    return { ...state, round: state.round + 1, phase: "rank", ready: {}, revealed: {} };
  }
  return state;
}

export function respond(state, mySecret, myUid) {
  if (
    state.phase === "reveal" &&
    !state.revealed[myUid] &&
    mySecret &&
    mySecret.round === state.round &&
    isOrder(mySecret.order)
  ) {
    return { type: "reveal", order: mySecret.order };
  }
  return null;
}

export function onTimeout(state) {
  return state;
}

// Pemenang berbagi jika poinnya sama; seri hanya jika semua pemain sama kuat.
export function getResult(state) {
  if (state.phase !== "done") return null;
  const best = Math.max(...state.playerUids.map((uid) => state.points[uid]));
  const winners = state.playerUids.filter((uid) => state.points[uid] === best);
  if (winners.length === state.playerUids.length) return { winnerUids: [], draw: true };
  return { winnerUids: winners, draw: false };
}

export function turnLabel(state, me, players) {
  if (state.phase === "reveal") return "Membuka urutan…";
  if (state.phase !== "rank") return null;
  const guest = guestOf(state);
  if (guest === me) return "Kamu Bintang Tamu: urutkan favoritmu";
  return `Tebak urutan favorit ${players?.[guest]?.name || "Bintang Tamu"}`;
}
