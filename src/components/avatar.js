// Penggambar avatar berlapis. Setiap bagian adalah SVG 200×200 (kontrak di
// docs/avatar-design-brief.md) yang ditumpuk dalam satu <svg> agar lengan bisa dianimasikan
// dengan CSS dan warna badan diatur lewat variabel CSS.
import parts from "../data/avatar/parts.json";
import { normalizeAvatar, findColor, partFile } from "../app/avatar.js";
import { safeColor } from "../app/colors.js";

const SVG_NS = "http://www.w3.org/2000/svg";

// Semua SVG avatar dimuat sebagai teks saat build; berkas baru otomatis ikut.
const RAW_SVGS = import.meta.glob("../assets/avatar/**/*.svg", {
  query: "?raw",
  import: "default",
  eager: true
});

// Urutan lapisan dari belakang ke depan.
const LAYER_ORDER = ["back", "base", "cheek", "face", "neck", "eyes", "hat"];

const parsedCache = new Map();

// Aset berasal dari repositori sendiri (bukan data pengguna), jadi aman diurai sebagai SVG.
function parsedRoot(file) {
  if (!file) return null;
  if (parsedCache.has(file)) return parsedCache.get(file);
  const raw = RAW_SVGS[`../assets/avatar/${file}`];
  let root = null;
  if (raw) {
    const doc = new DOMParser().parseFromString(raw, "image/svg+xml");
    const el = doc.documentElement;
    root = el && el.nodeName === "svg" ? el : null;
  }
  parsedCache.set(file, root);
  return root;
}

function layerGroup(slot, file) {
  const root = parsedRoot(file);
  if (!root) return null;
  const g = document.createElementNS(SVG_NS, "g");
  g.setAttribute("class", `avatar-layer avatar-layer--${slot}`);
  for (const child of root.childNodes) {
    g.appendChild(document.importNode(child, true));
  }
  return g;
}

function propSvg(propId) {
  const root = parsedRoot(partFile("props", propId, parts));
  if (!root) return null;
  const svg = document.importNode(root, true);
  // Titik genggam properti (40,70) ditempelkan di ujung tangan kanan yang terangkat.
  svg.setAttribute("x", "147");
  svg.setAttribute("y", "64");
  svg.setAttribute("width", "56");
  svg.setAttribute("height", "56");
  // Dibungkus <g> karena transform CSS pada <svg> bersarang belum didukung merata;
  // adegan hasil menganimasikan bungkus ini.
  const g = document.createElementNS(SVG_NS, "g");
  g.setAttribute("class", "avatar-prop");
  g.appendChild(svg);
  return g;
}

/**
 * Buat elemen avatar.
 * @param {object} options
 * @param {object} [options.avatar]  data avatar tersimpan (boleh kosong/tidak lengkap)
 * @param {string} [options.uid]     untuk avatar bawaan jika data kosong
 * @param {number} [options.size]    lebar/tinggi dalam piksel
 * @param {string} [options.face]    paksa ekspresi (mis. ekspresi sistem "menang")
 * @param {string} [options.prop]    properti yang dipegang (mis. "piala"); dipakai bersama pose
 *                                   `avatar--pose-raise-right` karena diletakkan di tangan terangkat
 * @param {string} [options.label]   teks untuk pembaca layar
 * @param {string} [options.className]
 */
export function createAvatar({ avatar, uid = "", size = 64, face, prop, label, className } = {}) {
  const data = normalizeAvatar(avatar, uid, parts);
  const color = findColor(data.color, parts);

  const wrapper = document.createElement("span");
  wrapper.className = ["avatar", className].filter(Boolean).join(" ");
  wrapper.setAttribute("role", "img");
  wrapper.setAttribute("aria-label", label || "Avatar");
  wrapper.style.setProperty("--avatar-size", `${size}px`);
  wrapper.style.setProperty("--avatar-body", color.base);
  wrapper.style.setProperty("--avatar-body-shade", color.shade);

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 200 200");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");

  const files = {
    base: parts.base.file,
    face: partFile("face", face || data.face, parts)
  };
  for (const slot of ["back", "cheek", "neck", "eyes", "hat"]) {
    files[slot] = partFile(slot, data[slot], parts);
  }

  for (const slot of LAYER_ORDER) {
    const g = layerGroup(slot, files[slot]);
    if (g) svg.appendChild(g);
  }

  if (prop) {
    const p = propSvg(prop);
    if (p) svg.appendChild(p);
  }

  wrapper.appendChild(svg);
  return wrapper;
}

// Avatar pemain di room: avatar dalam cincin berwarna khas pemain (warna yang sama dipakai
// reaksi mengambang untuk menandai pengirim).
export function createPlayerAvatar({ player, uid, size = 40, className } = {}) {
  const ring = document.createElement("span");
  ring.className = ["player-avatar", className].filter(Boolean).join(" ");
  ring.style.setProperty("--player-color", safeColor(player?.color));
  ring.appendChild(
    createAvatar({ avatar: player?.avatar, uid, size, label: `Avatar ${player?.name || "Pemain"}` })
  );
  return ring;
}
