import { describe, it, expect } from "vitest";
import { diffRoomPresence, diffDisconnected } from "./presence-diff.js";

const room = (order, extra = {}) => ({
  status: "lobby",
  playerOrder: order,
  players: Object.fromEntries(order.map((u) => [u, { name: u.toUpperCase() }])),
  ...extra
});

describe("diffRoomPresence", () => {
  it("memberi tahu pemain yang bergabung, bukan diri sendiri", () => {
    const msgs = diffRoomPresence(room(["a"]), room(["a", "b"]), "a");
    expect(msgs).toEqual(["B bergabung ke room."]);
    expect(diffRoomPresence(room(["b"]), room(["b", "a"]), "a")).toEqual([]);
  });

  it("memberi tahu pemain yang keluar", () => {
    expect(diffRoomPresence(room(["a", "b"]), room(["a"]), "a")).toEqual(["B keluar dari room."]);
  });

  it("membedakan pemain yang dikeluarkan karena terputus lama", () => {
    const msgs = diffRoomPresence(room(["a", "b"]), room(["a"]), "a", {
      nowMs: 500_000,
      lastSeenMs: () => 300_000
    });
    expect(msgs).toEqual(["B dikeluarkan karena terlalu lama terputus."]);
  });

  it("menambah 'Ronde dibatalkan.' jika ronde ikut batal", () => {
    const playing = room(["a", "b"], { status: "playing", round: { result: null } });
    const lobby = room(["a"], { status: "lobby", round: null });
    expect(diffRoomPresence(playing, lobby, "a")).toEqual([
      "B keluar dari room.",
      "Ronde dibatalkan."
    ]);
  });

  it("tidak menghasilkan pesan tanpa perubahan atau tanpa keadaan sebelumnya", () => {
    expect(diffRoomPresence(room(["a"]), room(["a"]), "a")).toEqual([]);
    expect(diffRoomPresence(null, room(["a"]), "a")).toEqual([]);
  });
});

describe("diffDisconnected", () => {
  it("melaporkan terputus dan tersambung kembali", () => {
    const budi = { uid: "u1", name: "Budi" };
    expect(diffDisconnected([], [budi])).toEqual(["Budi terputus. Menunggu tersambung kembali…"]);
    expect(diffDisconnected([budi], [])).toEqual(["Budi tersambung kembali."]);
    expect(diffDisconnected([budi], [budi])).toEqual([]);
  });

  it("tidak tertukar untuk dua pemain bernama sama", () => {
    const a = { uid: "u1", name: "Budi" };
    const b = { uid: "u2", name: "Budi" };
    expect(diffDisconnected([a], [a, b])).toEqual(["Budi terputus. Menunggu tersambung kembali…"]);
    expect(diffDisconnected([a, b], [a])).toEqual(["Budi tersambung kembali."]);
  });
});
