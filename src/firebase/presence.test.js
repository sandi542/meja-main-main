import { describe, it, expect } from "vitest";
import { analyzePresence, DISCONNECT_MS, EVICT_MS } from "./presence.js";

describe("analyzePresence", () => {
  it("mengabaikan pemain sendiri dan pemain yang aktif", () => {
    const now = 1_000_000;
    const room = {
      playerOrder: ["u1", "u2"],
      players: {
        u1: { name: "Saya", lastSeen: now - 200_000 },
        u2: { name: "Budi", lastSeen: now - 10_000 }
      }
    };
    const res = analyzePresence(room, "u1", now);
    expect(res.disconnected).toEqual([]);
    expect(res.toEvict).toEqual([]);
  });

  it("menandai terputus jika lewat 45 detik dan keluar jika lewat 2 menit", () => {
    const now = 1_000_000;
    const room = {
      playerOrder: ["u1", "u2", "u3"],
      players: {
        u1: { name: "Saya", lastSeen: now },
        u2: { name: "Budi", lastSeen: now - (DISCONNECT_MS + 1000) },
        u3: { name: "Ani", lastSeen: now - (EVICT_MS + 1000) }
      }
    };
    const res = analyzePresence(room, "u1", now);
    expect(res.disconnected).toEqual([{ uid: "u2", name: "Budi" }]);
    expect(res.toEvict).toEqual([{ uid: "u3", name: "Ani" }]);
  });
});
