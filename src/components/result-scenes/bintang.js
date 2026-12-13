// Adegan "Bintang": pemenang melambai dengan bintang berkilau, yang kalah mengacungkan
// jempol (lengan terangkat).
import "./bintang.css";

export default {
  id: "bintang",
  outcome: "win",
  cast({ role }) {
    return role === "winner" ? { face: "menang", prop: "bintang" } : {};
  }
};
