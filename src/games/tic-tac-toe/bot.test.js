import { describe, it, expect } from "vitest";
import { createInitialState, applyAction, validateAction, getResult } from "./logic.js";
import { getBotAction } from "./bot.js";

const BOT = "komputer";
const withBoard = (board, turnIndex = 1) => ({
  ...createInitialState({ playerUids: ["me", BOT] }),
  board,
  turnIndex
});
const _ = null;

describe("Tic-Tac-Toe: lawan komputer", () => {
  it("tidak bergerak jika bukan gilirannya", () => {
    expect(getBotAction(createInitialState({ playerUids: ["me", BOT] }), BOT)).toBeNull();
  });

  it("langkahnya selalu sah", () => {
    for (const level of ["mudah", "sulit"]) {
      const s = createInitialState({ playerUids: [BOT, "me"] });
      const plan = getBotAction(s, BOT, { level, seed: "x" });
      expect(validateAction(s, plan.action, BOT).ok).toBe(true);
    }
  });

  it("mengambil kemenangan yang tersedia (kedua tingkat)", () => {
    const s = withBoard([1, 1, _, 0, 0, _, _, _, _]);
    expect(getBotAction(s, BOT, { level: "mudah", seed: "a" }).action.index).toBe(2);
    expect(getBotAction(s, BOT, { level: "sulit", seed: "a" }).action.index).toBe(2);
  });

  it("tingkat Sulit menghadang ancaman", () => {
    const s = withBoard([0, 0, _, _, 1, _, _, _, _]);
    expect(getBotAction(s, BOT, { level: "sulit", seed: "b" }).action.index).toBe(2);
  });

  it("tingkat Sulit tidak pernah kalah dari pemain acak", () => {
    for (let game = 0; game < 30; game += 1) {
      const order = game % 2 ? ["me", BOT] : [BOT, "me"];
      let s = createInitialState({ playerUids: order });
      let step = 0;
      while (!getResult(s)) {
        const uid = order[s.turnIndex];
        const action =
          uid === BOT
            ? getBotAction(s, BOT, { level: "sulit", seed: `g${game}-${step}` }).action
            : { type: "place", index: s.board.map((c, i) => (c === null ? i : -1)).filter((i) => i >= 0)[(game * 7 + step * 3) % s.board.filter((c) => c === null).length] };
        s = applyAction(s, action, uid);
        step += 1;
      }
      expect(getResult(s).winnerUids).not.toContain("me");
    }
  });
});
