// Adegan "Menari" (kerja sama): semua avatar menari bersama. Makin tinggi kecocokan, makin
// lama dan makin meriah tariannya (level 1–3).
import "./menari.css";

const FACE_BY_LEVEL = { 1: undefined, 2: "semangat", 3: "menang" };

export default {
  id: "menari",
  outcome: "coop",
  cast({ level }) {
    return { face: FACE_BY_LEVEL[level] };
  }
};
