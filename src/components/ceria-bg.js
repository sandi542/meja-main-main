// Lapisan dekorasi latar belakang untuk template Ceria (hanya tampil saat data-template="ceria").
// Semua bentuk digambar dengan SVG murni ringan agar tidak menambah unduhan gambar.

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  for (const child of children) node.appendChild(child);
  return node;
}

function shapeSvg(kind) {
  const root = svgEl("svg", { viewBox: "0 0 64 64", "aria-hidden": "true", focusable: "false" });

  if (kind === "mochi") {
    root.append(
      svgEl("path", {
        d: "M32 10 C47 10 55 20 56 34 C57 47 52 54 42 55.5 C36 56.2 28 56.2 22 55.5 C12 54 7 47 8 34 C9 20 17 10 32 10 Z",
        fill: "#ffb3c7",
        stroke: "#2c2740",
        "stroke-width": "3.5",
        "stroke-linejoin": "round"
      }),
      svgEl("circle", { cx: "24", cy: "32", r: "3.2", fill: "#2c2740" }),
      svgEl("circle", { cx: "40", cy: "32", r: "3.2", fill: "#2c2740" }),
      svgEl("path", {
        d: "M27 39 Q32 44 37 39",
        fill: "none",
        stroke: "#2c2740",
        "stroke-width": "3",
        "stroke-linecap": "round"
      })
    );
  } else if (kind === "star") {
    root.append(
      svgEl("path", {
        d: "M32 6 L39.5 22 L57 24.5 L44 36.5 L47.5 54 L32 45.5 L16.5 54 L20 36.5 L7 24.5 L24.5 22 Z",
        fill: "#ffd93d",
        stroke: "#2c2740",
        "stroke-width": "3.5",
        "stroke-linejoin": "round"
      })
    );
  } else if (kind === "heart") {
    root.append(
      svgEl("path", {
        d: "M32 54 C14 41 8 30 13 19 C17 11 26 11 32 19 C38 11 47 11 51 19 C56 30 50 41 32 54 Z",
        fill: "#ff7a9e",
        stroke: "#2c2740",
        "stroke-width": "3.5",
        "stroke-linejoin": "round"
      })
    );
  } else if (kind === "cloud") {
    root.append(
      svgEl("path", {
        d: "M18 46 H48 C54 46 58 42 58 36 C58 30.5 54 26.5 48.5 26 C46.5 18.5 40 14 32 14 C23.5 14 17 20 16 28 C11 28.5 7 32.5 7 37.5 C7 42.5 11.5 46 18 46 Z",
        fill: "#9ad9ff",
        stroke: "#2c2740",
        "stroke-width": "3.5",
        "stroke-linejoin": "round"
      })
    );
  } else if (kind === "dice") {
    root.append(
      svgEl("rect", {
        x: "10",
        y: "10",
        width: "44",
        height: "44",
        rx: "11",
        fill: "#ffffff",
        stroke: "#2c2740",
        "stroke-width": "3.5"
      }),
      svgEl("circle", { cx: "22", cy: "22", r: "3.5", fill: "#ff6b4a" }),
      svgEl("circle", { cx: "42", cy: "22", r: "3.5", fill: "#ff6b4a" }),
      svgEl("circle", { cx: "32", cy: "32", r: "3.5", fill: "#ff6b4a" }),
      svgEl("circle", { cx: "22", cy: "42", r: "3.5", fill: "#ff6b4a" }),
      svgEl("circle", { cx: "42", cy: "42", r: "3.5", fill: "#ff6b4a" })
    );
  } else if (kind === "balloon") {
    root.append(
      svgEl("path", {
        d: "M32 45 C30 50 34 54 31 59",
        fill: "none",
        stroke: "#2c2740",
        "stroke-width": "2.8",
        "stroke-linecap": "round"
      }),
      svgEl("ellipse", {
        cx: "32",
        cy: "25",
        rx: "16",
        ry: "19",
        fill: "#b7e4a8",
        stroke: "#2c2740",
        "stroke-width": "3.5"
      }),
      svgEl("path", {
        d: "M24 16 C22 20 22 24 24 27",
        fill: "none",
        stroke: "#ffffff",
        "stroke-opacity": "0.75",
        "stroke-width": "3",
        "stroke-linecap": "round"
      })
    );
  } else {
    // Kilau kecil (sparkle)
    root.append(
      svgEl("path", {
        d: "M32 8 Q34 30 56 32 Q34 34 32 56 Q30 34 8 32 Q30 30 32 8 Z",
        fill: "#cfb8ff",
        stroke: "#2c2740",
        "stroke-width": "3",
        "stroke-linejoin": "round"
      })
    );
  }

  return root;
}

const ITEMS = [
  { kind: "cloud", x: 5, y: 8, size: 62, dur: 20, delay: -2, mobile: true },
  { kind: "star", x: 88, y: 10, size: 42, dur: 16, delay: -5, mobile: true },
  { kind: "mochi", x: 4, y: 42, size: 54, dur: 18, delay: -9, mobile: false },
  { kind: "dice", x: 91, y: 38, size: 46, dur: 19, delay: -3, mobile: false },
  { kind: "heart", x: 8, y: 76, size: 40, dur: 15, delay: -7, mobile: true },
  { kind: "balloon", x: 89, y: 72, size: 54, dur: 21, delay: -11, mobile: true },
  { kind: "sparkle", x: 18, y: 20, size: 34, dur: 14, delay: -4, mobile: false },
  { kind: "heart", x: 80, y: 22, size: 32, dur: 17, delay: -8, mobile: false },
  { kind: "star", x: 16, y: 88, size: 36, dur: 18, delay: -1, mobile: false },
  { kind: "cloud", x: 76, y: 88, size: 58, dur: 22, delay: -13, mobile: false },
  { kind: "sparkle", x: 48, y: 6, size: 30, dur: 15, delay: -6, mobile: true },
  { kind: "mochi", x: 52, y: 90, size: 44, dur: 19, delay: -10, mobile: false }
];

export function mountCeriaBackground() {
  if (document.querySelector(".ceria-bg")) return;

  const layer = document.createElement("div");
  layer.className = "ceria-bg";
  layer.setAttribute("aria-hidden", "true");

  for (const item of ITEMS) {
    const el = document.createElement("span");
    el.className = `ceria-bg__item${item.mobile ? "" : " ceria-bg__item--desktop"}`;
    el.style.left = `${item.x}%`;
    el.style.top = `${item.y}%`;
    el.style.width = `${item.size}px`;
    el.style.height = `${item.size}px`;
    el.style.animationDuration = `${item.dur}s`;
    el.style.animationDelay = `${item.delay}s`;
    el.appendChild(shapeSvg(item.kind));
    layer.appendChild(el);
  }

  document.body.prepend(layer);
}
