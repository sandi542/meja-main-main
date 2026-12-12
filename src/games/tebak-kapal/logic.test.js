import { describe, it, expect } from "vitest";
import {
  createInitialState,
  validateAction,
  applyAction,
  respond,
  getTurn,
  getResult,
  onTimeout,
  validateFleet,
  randomFleet,
  shipCells,
  canPlace,
  createSecret
} from "./logic.js";

const fleetA = [[0, 1, 2], [12, 13], [30, 31]];
const fleetB = [[5, 11, 17], [24, 25], [33, 34]];
const secretOf = (fleet) => createSecret({}, { ships: fleet });

function start() {
  let s = createInitialState({ playerUids: ["a", "b"] });
  s = applyAction(s, { type: "lock" }, "a");
  return applyAction(s, { type: "lock" }, "b");
}

// a menembak `index`, b (pemilik fleetB) menjawab otomatis
function shoot(s, index, fleet = fleetB, owner = "b", shooter = "a") {
  s = applyAction(s, { type: "shoot", index }, shooter);
  const ans = respond(s, secretOf(fleet), owner);
  expect(validateAction(s, ans, owner).ok).toBe(true);
  return applyAction(s, ans, owner);
}

describe("Tebak Kapal", () => {
  it("memvalidasi susunan kapal (panjang, lurus, tidak bersentuhan)", () => {
    expect(validateFleet(fleetA)).toBe(true);
    expect(validateFleet([[0, 1, 2], [3, 4], [30, 31]])).toBe(false); // bersentuhan
    expect(validateFleet([[0, 1, 2], [7, 8], [30, 31]])).toBe(false); // bersentuhan diagonal
    expect(validateFleet([[0, 1, 2], [12, 13]])).toBe(false);
    expect(validateFleet([[0, 1, 8], [12, 13], [30, 31]])).toBe(false); // tidak lurus
    expect(validateFleet([[4, 5, 6], [12, 13], [30, 31]])).toBe(false); // membelok baris
    expect(shipCells(4, 3, true)).toBeNull();
    expect(canPlace([0, 1], [[1, 2]])).toBe(false);
  });

  it("susunan acak selalu sah dan deterministik", () => {
    for (let i = 0; i < 30; i += 1) expect(validateFleet(randomFleet(`s${i}`))).toBe(true);
    expect(randomFleet("x")).toEqual(randomFleet("x"));
  });

  it("mulai setelah kedua pemain kunci; giliran pertama pemain 0", () => {
    let s = createInitialState({ playerUids: ["a", "b"] });
    expect(getTurn(s)).toBeNull();
    expect(validateAction(s, { type: "shoot", index: 0 }, "a").ok).toBe(false);
    s = applyAction(s, { type: "lock" }, "a");
    expect(validateAction(s, { type: "lock" }, "a").ok).toBe(false);
    s = applyAction(s, { type: "lock" }, "b");
    expect(getTurn(s)).toBe("a");
  });

  it("menjawab meleset, kena, dan tenggelam; giliran berpindah", () => {
    let s = start();
    s = shoot(s, 0);
    expect(s.shots.a[0]).toEqual({ i: 0, r: "miss" });
    expect(getTurn(s)).toBe("b");
    s = shoot(s, 5, fleetA, "a", "b"); // b menembak kotak 5 milik a: meleset
    s = shoot(s, 24); // a kena kapal 24-25
    expect(s.shots.a[1].r).toBe("hit");
    s = shoot(s, 0, fleetA, "a", "b"); // b menembak kotak 0 milik a: kena
    s = shoot(s, 25); // a menenggelamkan kapal 24-25
    expect(s.shots.a[2]).toEqual({ i: 25, r: "sunk", ship: [24, 25] });
    expect(s.sunk.a).toBe(1);
  });

  it("menolak tembakan tidak sah", () => {
    let s = start();
    expect(validateAction(s, { type: "shoot", index: 0 }, "b").ok).toBe(false);
    expect(validateAction(s, { type: "shoot", index: 36 }, "a").ok).toBe(false);
    s = shoot(s, 0);
    s = shoot(s, 7, fleetA, "a", "b");
    expect(validateAction(s, { type: "shoot", index: 0 }, "a").ok).toBe(false);
    s = applyAction(s, { type: "shoot", index: 9 }, "a");
    expect(validateAction(s, { type: "shoot", index: 10 }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "answer", result: "miss" }, "a").ok).toBe(false);
    expect(validateAction(s, { type: "answer", result: "sunk", ship: [1, 2] }, "b").ok).toBe(false);
  });

  it("menang setelah menenggelamkan semua kapal lawan", () => {
    let s = start();
    const targets = fleetB.flat();
    targets.forEach((cell, k) => {
      s = shoot(s, cell);
      if (k < targets.length - 1) s = shoot(s, 35 - k, fleetA, "a", "b"); // b menembak air
    });
    expect(s.phase).toBe("done");
    expect(getResult(s)).toEqual({ winnerUids: ["a"], draw: false });
  });

  it("waktu habis menghanguskan tembakan, kecuali sedang menunggu jawaban", () => {
    const s = start();
    expect(getTurn(onTimeout(s))).toBe("b");
    const pending = applyAction(s, { type: "shoot", index: 3 }, "a");
    expect(onTimeout(pending)).toBe(pending);
  });
});

describe("Tebak Kapal: isWaiting", () => {
  it("menunggu jawaban hanya saat ada tembakan tertunda", async () => {
    const { isWaiting } = await import("./logic.js");
    const s = start();
    expect(isWaiting(s)).toBe(false);
    expect(isWaiting(applyAction(s, { type: "shoot", index: 3 }, "a"))).toBe(true);
  });
});
