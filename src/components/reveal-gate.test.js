import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createRevealGate } from "./reveal-gate.js";

const open = { number: 1, result: null };
const done = { number: 1, result: { draw: true } };

describe("createRevealGate", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("menahan hasil selama revealMs lalu melepaskannya", () => {
    const onChange = vi.fn();
    const gate = createRevealGate({ onChange, reduced: () => false });
    expect(gate.observe(open, 2000)).toBe(false);
    expect(gate.observe(done, 2000)).toBe(true);
    vi.advanceTimersByTime(1999);
    expect(gate.observe(done, 2000)).toBe(true);
    vi.advanceTimersByTime(2);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(gate.observe(done, 2000)).toBe(false);
  });

  it("bisa dilewati", () => {
    const onChange = vi.fn();
    const gate = createRevealGate({ onChange, reduced: () => false });
    gate.observe(open);
    gate.observe(done);
    gate.skip();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(gate.observe(done)).toBe(false);
  });

  it("tidak menahan ronde yang sudah selesai saat pertama dilihat", () => {
    const gate = createRevealGate({ reduced: () => false });
    expect(gate.observe(done)).toBe(false);
  });

  it("memakai durasi singkat untuk reduced motion dan membatasi 1–3 detik", () => {
    const onChange = vi.fn();
    const gate = createRevealGate({ onChange, reduced: () => true });
    gate.observe(open);
    gate.observe(done, 3000);
    vi.advanceTimersByTime(400);
    expect(onChange).toHaveBeenCalledTimes(1);

    const gate2 = createRevealGate({ onChange: vi.fn(), reduced: () => false });
    gate2.observe(open);
    gate2.observe(done, 99999);
    expect(gate2.isActive()).toBe(true);
    vi.advanceTimersByTime(3001);
    expect(gate2.isActive()).toBe(false);
  });

  it("membatalkan penahanan jika ronde baru dimulai", () => {
    const gate = createRevealGate({ reduced: () => false });
    gate.observe(open);
    gate.observe(done);
    expect(gate.observe({ number: 2, result: null })).toBe(false);
    expect(gate.isActive()).toBe(false);
  });
});
