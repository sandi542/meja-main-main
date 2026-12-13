import { describe, it, expect, vi } from "vitest";
import { withTimeout } from "./with-timeout.js";

describe("withTimeout", () => {
  it("meneruskan hasil jika selesai sebelum batas waktu", async () => {
    await expect(withTimeout(Promise.resolve("ok"), 1000)).resolves.toBe("ok");
  });

  it("meneruskan galat asli", async () => {
    await expect(withTimeout(Promise.reject(new Error("gagal")), 1000)).rejects.toThrow("gagal");
  });

  it("menolak dengan kode timeout jika terlalu lama", async () => {
    vi.useFakeTimers();
    const pending = withTimeout(new Promise(() => {}), 5000);
    const check = expect(pending).rejects.toMatchObject({ code: "timeout" });
    vi.advanceTimersByTime(5000);
    await check;
    vi.useRealTimers();
  });
});
