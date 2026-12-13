import { describe, it, expect } from "vitest";
import { parseRoute } from "./router.js";

describe("parseRoute", () => {
  it("mengenali layar utama", () => {
    expect(parseRoute("#/home").name).toBe("home");
    expect(parseRoute("#/avatar").name).toBe("avatar");
    expect(parseRoute("#/games").name).toBe("games");
    expect(parseRoute("#/settings").name).toBe("settings");
    expect(parseRoute("#/room/abcd")).toEqual({ name: "room", params: { code: "ABCD" } });
    expect(parseRoute("#/solo/kartu-memori")).toEqual({ name: "solo", params: { gameId: "kartu-memori" } });
  });

  it("alamat tak dikenal kembali ke Beranda", () => {
    expect(parseRoute("#/entah").name).toBe("home");
    expect(parseRoute("").name).toBe("home");
  });
});
