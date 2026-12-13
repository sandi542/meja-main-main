import { describe, it, expect } from "vitest";
import {
  pairId,
  otherUid,
  generateFriendCode,
  normalizeFriendCode,
  friendStatus,
  isOnline,
  activeInvites,
  presenceLabel,
  INVITE_TTL_MS
} from "./friends.js";

const ms = (n) => ({ toMillis: () => n });
const toMillis = (ts) => ts?.toMillis?.() || 0;

describe("friends", () => {
  it("pairId sama dari kedua arah", () => {
    expect(pairId("b", "a")).toBe("a_b");
    expect(pairId("a", "b")).toBe("a_b");
    expect(otherUid({ uids: ["a", "b"] }, "a")).toBe("b");
  });

  it("kode teman dibuat dan dinormalkan", () => {
    const code = generateFriendCode(() => 0);
    expect(code).toBe("AAAAAA");
    expect(normalizeFriendCode(" ab2c 9z ")).toBe("AB2C9Z");
    expect(normalizeFriendCode("ABCDEO")).toBeNull(); // O tidak dipakai
    expect(normalizeFriendCode("ABC")).toBeNull();
  });

  it("status pertemanan", () => {
    expect(friendStatus(null, "a")).toBe("none");
    expect(friendStatus({ status: "pending", from: "a" }, "a")).toBe("sent");
    expect(friendStatus({ status: "pending", from: "a" }, "b")).toBe("received");
    expect(friendStatus({ status: "accepted", from: "a" }, "b")).toBe("friend");
  });

  it("online jika terlihat dalam 150 detik", () => {
    expect(isOnline(1000, 1000 + 149000)).toBe(true);
    expect(isOnline(1000, 1000 + 151000)).toBe(false);
    expect(isOnline(0, 5)).toBe(false);
    expect(presenceLabel(1000, true, 2000)).toBe("🎲 Sedang di room");
    expect(presenceLabel(1000, false, 2000)).toBe("🟢 Online");
    expect(presenceLabel(0, true, 2000)).toBe("⚪ Offline");
  });

  it("undangan aktif hanya dari teman dan belum kedaluwarsa", () => {
    const now = 10_000_000;
    const list = [
      { id: "a_b", status: "accepted", names: { a: "Ani" }, invite: { from: "a", room: "ABCD", at: ms(now - 1000) } },
      { id: "b_c", status: "accepted", invite: { from: "b", room: "WXYZ", at: ms(now) } }, // dariku sendiri
      { id: "b_d", status: "accepted", invite: { from: "d", room: "QRST", at: ms(now - INVITE_TTL_MS - 1) } },
      { id: "b_e", status: "pending", invite: { from: "e", room: "EFGH", at: ms(now) } }
    ];
    expect(activeInvites(list, "b", now, toMillis)).toEqual([{ id: "a_b", fromUid: "a", room: "ABCD", name: "Ani" }]);
  });
});
