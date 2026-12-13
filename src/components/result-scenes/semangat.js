// Adegan "Semangat": pemenang menghampiri yang kalah dan memberi hati; yang kalah memakai
// ekspresi "semangat" lalu tersenyum kembali (ekspresinya sendiri).
import "./semangat.css";

export default {
  id: "semangat",
  outcome: "win",
  cast({ role }) {
    return role === "winner" ? { prop: "hati" } : { face: "semangat", thenFace: null };
  }
};
