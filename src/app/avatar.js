// Logika avatar yang murni (tanpa DOM/Firebase): validasi, avatar bawaan, dan acak.
// Daftar bagian dibaca dari parts.json agar aksesoris bisa ditambah tanpa mengubah kode.
import defaultParts from "../data/avatar/parts.json";

// Bagian aksesoris yang boleh kosong, urut sesuai tampilan di layar Ubah avatar.
export const ACCESSORY_SLOTS = ["hat", "eyes", "neck", "cheek", "back"];
export const AVATAR_FIELDS = ["color", "face", ...ACCESSORY_SLOTS];
export const SYSTEM_FACES = ["menang", "semangat", "seri"];

const ID_PATTERN = /^[a-z0-9-]{1,30}$/;

export function isAvatarId(value) {
  return typeof value === "string" && ID_PATTERN.test(value);
}

function hashString(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function selectableFaces(parts = defaultParts) {
  return parts.faces.filter((f) => f.selectable);
}

function hasId(list, id) {
  return Array.isArray(list) && list.some((item) => item.id === id);
}

// Avatar bawaan: warna ditentukan dari uid sehingga sama di semua perangkat.
export function defaultAvatar(uid = "", parts = defaultParts) {
  const colors = parts.colors;
  const color = colors[hashString(String(uid)) % colors.length].id;
  const avatar = { color, face: selectableFaces(parts)[0].id };
  for (const slot of ACCESSORY_SLOTS) avatar[slot] = null;
  return avatar;
}

// Rapikan avatar dari data tersimpan: id tak dikenal (mis. aksesoris yang sudah dihapus)
// diganti bawaan untuk warna/wajah dan dikosongkan untuk aksesoris.
export function normalizeAvatar(raw, uid = "", parts = defaultParts) {
  const fallback = defaultAvatar(uid, parts);
  const source = raw && typeof raw === "object" ? raw : {};
  const result = {
    color: hasId(parts.colors, source.color) ? source.color : fallback.color,
    face: hasId(selectableFaces(parts), source.face) ? source.face : fallback.face
  };
  for (const slot of ACCESSORY_SLOTS) {
    result[slot] = hasId(parts[slot], source[slot]) ? source[slot] : null;
  }
  return result;
}

// Kombinasi acak untuk tombol Acak. `rng` mengembalikan angka 0 <= x < 1.
// Aksesoris diisi sekitar separuh kemungkinan agar hasilnya tidak terlalu ramai.
export function randomAvatar(rng, parts = defaultParts) {
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const avatar = {
    color: pick(parts.colors).id,
    face: pick(selectableFaces(parts)).id
  };
  for (const slot of ACCESSORY_SLOTS) {
    const options = parts[slot] || [];
    avatar[slot] = options.length > 0 && rng() < 0.5 ? pick(options).id : null;
  }
  return avatar;
}

export function findColor(id, parts = defaultParts) {
  return parts.colors.find((c) => c.id === id) || parts.colors[0];
}

// Berkas SVG (relatif terhadap src/assets/avatar/) untuk satu bagian, atau null.
export function partFile(slot, id, parts = defaultParts) {
  if (!id) return null;
  const list = slot === "face" ? parts.faces : parts[slot];
  return list?.find((item) => item.id === id)?.file || null;
}
