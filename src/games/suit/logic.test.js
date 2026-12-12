import { describe, it, expect } from "vitest";
import {
  createInitialState,
  validateAction,
  applyAction,
  respond,
  getTurn,
  getResult,
  onTimeout,
  commitHash
} from "./logic.js";

const fresh = () => createInitialState({ playerUids: ["a", "b"], settings: {}, seed: "1" });

// Kedua pemain mengunci lalu membuka pilihannya lewat jalur normal (hash + nonce).
function play(choiceA, choiceB) {
  let s = fresh();
  const secrets = { a: { choice: choiceA, nonce: "nonce-a-12345" }, b: { choice: choiceB, nonce: "nonce-b-12345" } };
  for (const uid of ["a", "b"]) {
    const action = { type: "commit", hash: commitHash(secrets[uid].choice, secrets[uid].nonce) };
    expect(validateAction(s, action, uid).ok).toBe(true);
    s = applyAction(s, action, uid);
  }
  for (const uid of ["a", "b"]) {
    const action = respond(s, secrets[uid], uid);
    expect(validateAction(s, action, uid).ok).toBe(true);
    s = applyAction(s, action, uid);
  }
  return s;
}

describe("Suit (commit-reveal) logic", () => {
  it("dimulai di fase choose dengan giliran serentak (null)", () => {
    const s = fresh();
    expect(s.phase).toBe("choose");
    expect(getTurn(s)).toBeNull();
    expect(getResult(s)).toBeNull();
  });

  it("berpindah ke fase reveal setelah kedua pemain commit", () => {
    let s = fresh();
    const hash = commitHash("rock", "n1");
    expect(validateAction(s, { type: "reveal", choice: "rock", nonce: "n1" }, "a").ok).toBe(false);

    s = applyAction(s, { type: "commit", hash }, "a");
    expect(s.phase).toBe("choose");
    expect(validateAction(s, { type: "commit", hash }, "a").ok).toBe(false);

    s = applyAction(s, { type: "commit", hash: commitHash("paper", "n2") }, "b");
    expect(s.phase).toBe("reveal");
    expect(respond(s, { choice: "rock", nonce: "n1" }, "a")).toEqual({ type: "reveal", choice: "rock", nonce: "n1" });
  });

  it("menolak commit tanpa hash yang sah", () => {
    const s = fresh();
    expect(validateAction(s, { type: "commit" }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "commit", hash: "abc" }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "commit", hash: "Z".repeat(64) }, "a").ok).toBe(false);
  });

  it("menolak pembukaan yang tidak sama dengan pilihan terkunci (curang setelah mengintip)", () => {
    let s = fresh();
    s = applyAction(s, { type: "commit", hash: commitHash("rock", "n1") }, "a");
    s = applyAction(s, { type: "commit", hash: commitHash("paper", "n2") }, "b");
    // a membuka jujur; b mencoba mengganti pilihan setelah melihatnya
    s = applyAction(s, { type: "reveal", choice: "rock", nonce: "n1" }, "a");
    expect(validateAction(s, { type: "reveal", choice: "scissors", nonce: "n2" }, "b").ok).toBe(false);
    expect(validateAction(s, { type: "reveal", choice: "paper", nonce: "salah" }, "b").ok).toBe(false);
    expect(validateAction(s, { type: "reveal", choice: "paper" }, "b").ok).toBe(false);
    expect(validateAction(s, { type: "reveal", choice: "paper", nonce: "n2" }, "b").ok).toBe(true);
  });

  it("menolak pilihan tangan tidak valid dan aksi di luar tahap/pemain", () => {
    let s = fresh();
    s = applyAction(s, { type: "commit", hash: commitHash("rock", "n1") }, "a");
    s = applyAction(s, { type: "commit", hash: commitHash("rock", "n2") }, "b");
    expect(validateAction(s, { type: "reveal", choice: "lizard", nonce: "n1" }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "reveal", choice: "rock", nonce: "n1" }, "z").ok).toBe(false);
    expect(validateAction(s, { type: "ngawur" }, "a").ok).toBe(false);
  });

  it("menentukan pemenang dengan benar (batu > gunting > kertas > batu)", () => {
    const cases = [
      ["rock", "scissors", "a"],
      ["scissors", "paper", "a"],
      ["paper", "rock", "a"],
      ["scissors", "rock", "b"]
    ];
    for (const [cA, cB, expectedWinner] of cases) {
      expect(getResult(play(cA, cB))).toEqual({ winnerUids: [expectedWinner], draw: false });
    }
  });

  it("menghasilkan seri jika pilihan sama", () => {
    expect(getResult(play("paper", "paper"))).toEqual({ winnerUids: [], draw: true });
  });

  it("menolak aksi setelah ronde selesai dan timeout tidak mengubah state", () => {
    const s = play("rock", "paper");
    expect(validateAction(s, { type: "commit", hash: commitHash("rock", "x") }, "a").ok).toBe(false);
    expect(onTimeout(s)).toBe(s);
  });
});
