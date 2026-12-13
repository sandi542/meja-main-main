// Registry adegan avatar hasil (docs/SPEC.md 6.7). Satu adegan = satu berkas .js (beserta
// .css-nya) di folder ini, lalu satu baris di daftar di bawah. Adegan otomatis ikut dalam
// pilihan variasi sesuai `outcome`-nya ("win", "draw", "coop"), digilir menurut nomor ronde.
//
// Bentuk modul adegan:
//   export default {
//     id: "piala",               // dipakai sebagai kelas .result-scene--piala
//     outcome: "win",
//     cast({ role, level, index, count }) {
//       // role: "winner" | "loser" | "draw" | "coop"; level: 1–3 khusus coop
//       return { face?, prop?, thenFace? };  // thenFace: ekspresi pengganti di tengah adegan
//     }
//   };
import piala from "./piala.js";
import semangat from "./semangat.js";
import bintang from "./bintang.js";
import tos from "./tos.js";
import menari from "./menari.js";

export const SCENES = [piala, semangat, bintang, tos, menari];
