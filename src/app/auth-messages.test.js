import { describe, it, expect } from "vitest";
import { validateEmailForm, authErrorMessage } from "./auth-messages.js";

describe("validateEmailForm", () => {
  it("menerima isian sah untuk setiap mode", () => {
    expect(validateEmailForm({ mode: "login", email: "a@b.co", password: "x" })).toBe(null);
    expect(validateEmailForm({ mode: "register", name: "Budi", email: " a@b.co ", password: "123456" })).toBe(
      null
    );
    expect(validateEmailForm({ mode: "reset", email: "a@b.co" })).toBe(null);
  });

  it("menolak email salah, kata sandi kosong, dan kata sandi pendek saat daftar", () => {
    expect(validateEmailForm({ mode: "login", email: "budi", password: "x" })).toMatch(/email/);
    expect(validateEmailForm({ mode: "login", email: "a@b.co", password: "" })).toMatch(/kata sandi/);
    expect(validateEmailForm({ mode: "register", name: "Budi", email: "a@b.co", password: "12345" })).toMatch(
      /minimal 6/
    );
    // Saat masuk, panjang kata sandi tidak dicek (akun lama tetap bisa masuk).
    expect(validateEmailForm({ mode: "login", email: "a@b.co", password: "123" })).toBe(null);
  });

  it("memeriksa nama saat daftar", () => {
    expect(validateEmailForm({ mode: "register", name: "  ", email: "a@b.co", password: "123456" })).toMatch(
      /nama/
    );
    expect(
      validateEmailForm({ mode: "register", name: "x".repeat(31), email: "a@b.co", password: "123456" })
    ).toMatch(/maksimal 30/);
  });
});

describe("authErrorMessage", () => {
  it("menyamakan pesan salah email dan salah kata sandi, dan menyertakan kode", () => {
    const a = authErrorMessage({ code: "auth/invalid-credential" }, "login");
    const b = authErrorMessage({ code: "auth/user-not-found" }, "login");
    expect(a.replace(/\(kode.*\)/, "")).toBe(b.replace(/\(kode.*\)/, ""));
    expect(a).toContain("(kode: auth/invalid-credential)");
  });

  it("membedakan metode yang belum diaktifkan dan memakai pesan cadangan", () => {
    expect(authErrorMessage({ code: "auth/operation-not-allowed" }, "google")).toMatch(/Google/);
    expect(authErrorMessage({ code: "auth/operation-not-allowed" }, "register")).toMatch(/email/);
    expect(authErrorMessage({ code: "auth/aneh" }, "reset")).toMatch(/atur ulang/);
    expect(authErrorMessage(null)).toContain("(kode: tidak diketahui)");
  });
});
