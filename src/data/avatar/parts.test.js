// Pemeriksa kontrak gambar avatar (docs/avatar-design-brief.md, bagian 4–5).
// Menjaga agar gambar baru dari siapa pun (termasuk agent desain) langsung cocok dengan kode.
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import parts from "./parts.json";
import { SYSTEM_FACES } from "../../app/avatar.js";

const here = dirname(fileURLToPath(import.meta.url));
const ASSET_DIR = join(here, "..", "..", "assets", "avatar");
const LIST_SLOTS = ["faces", "hat", "eyes", "neck", "cheek", "back", "props"];
const ID_PATTERN = /^[a-z0-9-]{1,30}$/;

function readAsset(file) {
  return readFileSync(join(ASSET_DIR, file), "utf8");
}

function allEntries() {
  const entries = [{ slot: "base", file: parts.base.file }];
  for (const slot of LIST_SLOTS) {
    for (const item of parts[slot]) entries.push({ slot, ...item });
  }
  return entries;
}

describe("parts.json", () => {
  it("punya 8 warna dengan id unik dan kode hex", () => {
    expect(parts.colors.length).toBeGreaterThanOrEqual(8);
    const ids = parts.colors.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of parts.colors) {
      expect(c.id).toMatch(ID_PATTERN);
      expect(c.base).toMatch(/^#[0-9a-f]{6}$/i);
      expect(c.shade).toMatch(/^#[0-9a-f]{6}$/i);
      expect(c.label.length).toBeLessThanOrEqual(20);
    }
  });

  it("id unik per bagian, label pendek, dan berkas ada di folder bagiannya", () => {
    for (const slot of LIST_SLOTS) {
      const ids = parts[slot].map((item) => item.id);
      expect(new Set(ids).size, `id ganda di ${slot}`).toBe(ids.length);
      for (const item of parts[slot]) {
        expect(item.id, `${slot}`).toMatch(ID_PATTERN);
        expect(item.label.length, `label ${item.id}`).toBeLessThanOrEqual(20);
        expect(item.file).toBe(`${slot}/${item.id}.svg`);
        expect(existsSync(join(ASSET_DIR, item.file)), `berkas ${item.file}`).toBe(true);
      }
    }
  });

  it("memuat ekspresi sistem, minimal satu ekspresi pilihan, dan properti animasi", () => {
    for (const id of SYSTEM_FACES) {
      const face = parts.faces.find((f) => f.id === id);
      expect(face, `ekspresi sistem ${id}`).toBeTruthy();
      expect(face.selectable).toBe(false);
    }
    expect(parts.faces.some((f) => f.selectable)).toBe(true);
    for (const id of ["piala", "hati", "bintang"]) {
      expect(parts.props.some((p) => p.id === id), `properti ${id}`).toBe(true);
    }
  });

  it("setiap berkas SVG di folder aset terdaftar", () => {
    const listed = new Set(allEntries().map((e) => e.file));
    for (const folder of readdirSync(ASSET_DIR)) {
      for (const name of readdirSync(join(ASSET_DIR, folder))) {
        if (name.endsWith(".svg")) {
          expect(listed.has(`${folder}/${name}`), `${folder}/${name} belum terdaftar`).toBe(true);
        }
      }
    }
  });
});

describe("kontrak berkas SVG", () => {
  for (const entry of allEntries()) {
    it(`${entry.file} memenuhi kontrak`, () => {
      const svg = readAsset(entry.file);
      const open = svg.match(/<svg\b[^>]*>/)?.[0] || "";
      const expectedBox = entry.slot === "props" ? "0 0 80 80" : "0 0 200 200";

      expect(open, "tag <svg>").not.toBe("");
      expect(open).toContain(`viewBox="${expectedBox}"`);
      expect(open).not.toMatch(/\s(width|height)=/);
      expect(svg).not.toMatch(/\sid=/);
      expect(svg).not.toMatch(/<(script|foreignObject|image|text|filter|mask|style|linearGradient|radialGradient)\b/i);
      expect(svg).not.toMatch(/\son[a-z]+=/i);
      expect(svg).not.toMatch(/(xlink:)?href=/);

      const limit = entry.slot === "base" ? 6 * 1024 : 3 * 1024;
      expect(statSync(join(ASSET_DIR, entry.file)).size).toBeLessThanOrEqual(limit);
    });
  }

  it("badan dasar memakai variabel warna dan kelompok lengan/kaki", () => {
    const base = readAsset(parts.base.file);
    expect(base).toContain("var(--avatar-body)");
    expect(base).toContain("var(--avatar-body-shade)");
    expect(base).toContain("var(--avatar-outline)");
    expect(base).toContain('class="avatar-arm-left"');
    expect(base).toContain('class="avatar-arm-right"');
    expect(base).toContain('class="avatar-feet"');
  });
});
