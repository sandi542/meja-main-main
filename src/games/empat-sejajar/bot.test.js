import { describe, it, expect } from "vitest";
import { createInitialState, applyAction, validateAction, getResult, COLS } from "./logic.js";
import { getBotAction } from "./bot.js";

const BOT = "komputer";
const start = (order = ["me", BOT]) => createInitialState({ playerUids: order });
// Taruh koin pemain `p` di kolom-kolom berikut (tanpa memedulikan giliran).
function place(board, moves) {
  const next = [...board];
  for (const [col, p] of moves) {
    for (let r = 5; r >= 0; r -= 1) {
      if (next[r * COLS + col] === null) {
        next[r * COLS + col] = p;
        break;
      }
    }
  }
  return next;
}

describe("Empat Sejajar: lawan komputer", () => {
  it("tidak bergerak jika bukan gilirannya", () => {
    expect(getBotAction(start(), BOT)).toBeNull();
  });

  it("langkahnya sah dan deterministik untuk seed yang sama", () => {
    for (const level of ["mudah", "sulit"]) {
      const s = start([BOT, "me"]);
      const a = getBotAction(s, BOT, { level, seed: "s" });
      expect(validateAction(s, a.action, BOT).ok).toBe(true);
      expect(getBotAction(s, BOT, { level, seed: "s" })).toEqual(a);
    }
  });

  it("mengambil kemenangan dan menghadang ancaman (kedua tingkat)", () => {
    const winBoard = place(start().board, [[0, 1], [0, 1], [0, 1], [1, 0], [2, 0], [4, 0]]);
    const blockBoard = place(start().board, [[0, 0], [1, 0], [2, 0], [6, 1], [6, 1]]);
    for (const level of ["mudah", "sulit"]) {
      const win = { ...start(), board: winBoard, turnIndex: 1 };
      expect(getBotAction(win, BOT, { level, seed: "w" }).action.col).toBe(0);
      const block = { ...start(), board: blockBoard, turnIndex: 1 };
      expect(getBotAction(block, BOT, { level, seed: "b" }).action.col).toBe(3);
    }
  });

  it("tingkat Sulit mengalahkan tingkat Mudah", () => {
    let hardWins = 0;
    for (let game = 0; game < 6; game += 1) {
      const order = game % 2 ? ["mudah", "sulit"] : ["sulit", "mudah"];
      let s = createInitialState({ playerUids: order });
      let step = 0;
      while (!getResult(s)) {
        const uid = order[s.turnIndex];
        s = applyAction(s, getBotAction(s, uid, { level: uid, seed: `g${game}-${step}` }).action, uid);
        step += 1;
      }
      if (getResult(s).winnerUids[0] === "sulit") hardWins += 1;
    }
    expect(hardWins).toBeGreaterThanOrEqual(5);
  }, 30000); // 6 permainan penuh tingkat Sulit: lambat jika tes lain berjalan bersamaan
});
