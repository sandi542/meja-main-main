// Adegan "Piala": pemenang melompat sambil mengangkat piala, yang kalah bertepuk tangan.
import "./piala.css";

export default {
  id: "piala",
  outcome: "win",
  cast({ role }) {
    return role === "winner" ? { face: "menang", prop: "piala" } : {};
  }
};
