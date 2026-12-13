import { describe, it, expect } from "vitest";
import {
  soloSettings,
  soloVariant,
  soloRecordKey,
  variantLabel,
  mergeSoloRecord,
  formatSoloScore,
  listSoloRecords
} from "./solo-records.js";

const memory = {
  id: "kartu-memori",
  solo: { settings: ["size"], unit: "langkah" },
  settings: [
    {
      key: "size",
      options: [
        { value: "4x4", label: "4×4 (8 pasang)" },
        { value: "6x6", label: "6×6 (18 pasang)" }
      ],
      default: "4x4"
    }
  ]
};
const order = {
  id: "urutan-angka",
  solo: { settings: ["count"], unit: "kesalahan" },
  settings: [
    { key: "count", options: [5, 10].map((n) => ({ value: n, label: `${n} kartu` })), default: 10 },
    { key: "turnSeconds", options: [0, 10], default: 10 }
  ]
};
const versusOnly = { id: "suit", settings: [] };

describe("rekor Main sendiri", () => {
  it("pengaturan: hanya yang diizinkan, timer selalu mati", () => {
    expect(soloSettings(memory, { size: "6x6", lain: 1 })).toEqual({ size: "6x6" });
    expect(soloSettings(order, { count: 5, turnSeconds: 10 })).toEqual({ count: 5, turnSeconds: 0 });
    expect(soloSettings(order)).toEqual({ count: 10, turnSeconds: 0 });
  });

  it("varian, kunci, dan label", () => {
    expect(soloVariant(memory, { size: "6x6" })).toBe("6x6");
    expect(soloVariant(order, { count: 5 })).toBe("5");
    expect(soloRecordKey("kartu-memori", "6x6")).toBe("kartu-memori:6x6");
    expect(variantLabel(memory, "6x6")).toBe("6×6 (18 pasang)");
    expect(variantLabel(order, "10")).toBe("10 kartu");
    expect(variantLabel(order, "99")).toBe("99");
    expect(formatSoloScore(memory, 12)).toBe("12 langkah");
  });

  it("menggabungkan skor: rekor pertama, rekor baru, dan tidak lebih baik", () => {
    expect(mergeSoloRecord(undefined, 20)).toEqual({ best: 20, plays: 1, isNewBest: true, previousBest: null });
    expect(mergeSoloRecord({ best: 20, plays: 1 }, 15)).toEqual({
      best: 15,
      plays: 2,
      isNewBest: true,
      previousBest: 20
    });
    expect(mergeSoloRecord({ best: 15, plays: 2 }, 15)).toEqual({
      best: 15,
      plays: 3,
      isNewBest: false,
      previousBest: 15
    });
    expect(mergeSoloRecord({ best: 0, plays: 4 }, 3).best).toBe(0);
  });

  it("daftar rekor urut registry dan pilihan, abaikan yang tidak dikenal", () => {
    const records = {
      "urutan-angka:10": { gameId: "urutan-angka", variant: "10", best: 2, plays: 3 },
      "kartu-memori:6x6": { gameId: "kartu-memori", variant: "6x6", best: 30, plays: 1 },
      "kartu-memori:4x4": { gameId: "kartu-memori", variant: "4x4", best: 12, plays: 5 },
      "game-hilang:1": { gameId: "game-hilang", variant: "1", best: 1, plays: 1 },
      "suit:bawaan": { gameId: "suit", variant: "bawaan", best: 1, plays: 1 },
      rusak: { gameId: "kartu-memori", variant: "4x5", best: "x" }
    };
    const list = listSoloRecords(records, [memory, order, versusOnly]);
    expect(list.map((r) => [r.game.id, r.variant, r.best])).toEqual([
      ["kartu-memori", "4x4", 12],
      ["kartu-memori", "6x6", 30],
      ["urutan-angka", "10", 2]
    ]);
    expect(list[0].label).toBe("4×4 (8 pasang)");
    expect(listSoloRecords(undefined, [memory])).toEqual([]);
  });
});
