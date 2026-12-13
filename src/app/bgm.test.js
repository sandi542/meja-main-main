import { describe, it, expect } from "vitest";
import { BGM_PLAYLIST, BGM_VOLUME, nextTrackIndex } from "./bgm.js";

describe("BGM playlist", () => {
  it("memulai dari bgm-2, lalu bgm-3, lalu bgm-1 secara berulang", () => {
    expect(BGM_PLAYLIST).toEqual([
      "/audio/bgm-2.mp3",
      "/audio/bgm-3.mp3",
      "/audio/bgm-1.mp3"
    ]);
    expect(nextTrackIndex(0)).toBe(1);
    expect(nextTrackIndex(1)).toBe(2);
    expect(nextTrackIndex(2)).toBe(0);
  });

  it("memakai volume lembut di bawah 0.4 agar nyaman saat video call", () => {
    expect(BGM_VOLUME).toBeGreaterThan(0);
    expect(BGM_VOLUME).toBeLessThanOrEqual(0.4);
  });
});
