import { SIZE, FLEET, shipCells, canPlace, validateFleet, randomFleet } from "./logic.js";

let rootEl = null;
let fleet = []; // susunan kapal sementara saat persiapan (daftar sel per kapal)
let selected = 0; // indeks kapal di FLEET yang sedang ditaruh
let horizontal = true;
let message = "";

function node(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}

export function mount(container, ctx) {
  rootEl = node("div", "game-tebak-kapal");
  container.replaceChildren(rootEl);
  fleet = [];
  selected = 0;
  horizontal = true;
  message = "";
  update(ctx);
}

function grid(className, cellFor) {
  const g = node("div", `game-tebak-kapal__grid ${className}`);
  g.style.setProperty("--size", String(SIZE));
  for (let i = 0; i < SIZE * SIZE; i += 1) g.appendChild(cellFor(i));
  return g;
}

function placeShip(index, ctx) {
  const others = fleet.filter((_, k) => k !== selected && fleet[k]);
  const cells = shipCells(index, FLEET[selected], horizontal);
  if (!canPlace(cells, others)) {
    message = "Kapal tidak muat atau bersentuhan dengan kapal lain.";
  } else {
    message = "";
    fleet[selected] = cells;
    const nextFree = FLEET.findIndex((_, k) => !fleet[k]);
    if (nextFree !== -1) selected = nextFree;
  }
  update(ctx);
}

function setupView(ctx) {
  const parts = [];
  const placedSet = new Set(fleet.flat());
  parts.push(node("p", "game-tebak-kapal__hint", "Susun kapalmu: pilih kapal, lalu sentuh kotak awalnya."));

  const palette = node("div", "game-tebak-kapal__palette");
  FLEET.forEach((len, k) => {
    const btn = node("button", "game-tebak-kapal__tool", `Kapal ${len}${fleet[k] ? " ✓" : ""}`);
    btn.type = "button";
    if (k === selected) btn.classList.add("is-active");
    btn.addEventListener("click", () => {
      selected = k;
      update(ctx);
    });
    palette.appendChild(btn);
  });
  const rotate = node("button", "game-tebak-kapal__tool", horizontal ? "↔ Mendatar" : "↕ Menurun");
  rotate.type = "button";
  rotate.addEventListener("click", () => {
    horizontal = !horizontal;
    update(ctx);
  });
  palette.appendChild(rotate);
  parts.push(palette);

  parts.push(
    grid("game-tebak-kapal__grid--big", (i) => {
      const cell = node("button", "game-tebak-kapal__cell");
      cell.type = "button";
      cell.setAttribute("aria-label", `Kotak ${i + 1}`);
      if (placedSet.has(i)) cell.classList.add("is-ship");
      cell.addEventListener("click", () => placeShip(i, ctx));
      return cell;
    })
  );
  if (message) parts.push(node("p", "game-tebak-kapal__error", message));

  const row = node("div", "game-tebak-kapal__actions");
  const random = node("button", "game-tebak-kapal__tool", "🎲 Acak");
  random.type = "button";
  random.addEventListener("click", () => {
    fleet = randomFleet(`${Date.now()}-${Math.random()}`) || [];
    message = "";
    update(ctx);
  });
  const reset = node("button", "game-tebak-kapal__tool", "Ulangi");
  reset.type = "button";
  reset.addEventListener("click", () => {
    fleet = [];
    selected = 0;
    message = "";
    update(ctx);
  });
  const lock = node("button", "game-tebak-kapal__btn", "Kunci kapal");
  lock.type = "button";
  lock.disabled = !validateFleet(fleet);
  lock.addEventListener("click", async () => {
    lock.disabled = true;
    await ctx.saveSecret({ ships: fleet.map((cells) => ({ cells })) });
    const res = await ctx.dispatch({ type: "lock" });
    if (!res?.ok) lock.disabled = false;
  });
  row.append(random, reset, lock);
  parts.push(row);
  return parts;
}

function myShips(ctx) {
  return (ctx.mySecret?.ships || []).map((s) => s.cells);
}

function playView(ctx) {
  const { state, me } = ctx;
  const opp = state.playerUids.find((u) => u !== me);
  const myShots = new Map(state.shots[me].map((s) => [s.i, s]));
  const oppShots = new Map(state.shots[opp].map((s) => [s.i, s]));
  const myTurn = ctx.isMyTurn && state.pending === null && state.phase === "play";
  const sunkCells = new Set(state.shots[me].flatMap((s) => s.ship || []));
  const lastSunk = [...state.shots[me]].reverse().find((s) => s.r === "sunk");
  const ownCells = new Set(myShips(ctx).flat());

  const parts = [];
  let hint = "Lawan sedang menembak…";
  if (state.phase === "done") hint = "Permainan selesai!";
  else if (state.pending !== null && state.playerUids[state.turnIndex] === me) hint = "Tembakanmu sedang diperiksa…";
  else if (myTurn) hint = "Giliranmu! Sentuh kotak di papan lawan.";
  parts.push(node("p", "game-tebak-kapal__hint", `${hint}  (Kapal lawan tenggelam: ${state.sunk[me]}/${FLEET.length})`));

  parts.push(
    grid("game-tebak-kapal__grid--big game-tebak-kapal__grid--radar", (i) => {
      const cell = node("button", "game-tebak-kapal__cell");
      cell.type = "button";
      cell.setAttribute("aria-label", `Tembak kotak ${i + 1}`);
      const shot = myShots.get(i);
      if (shot) {
        cell.classList.add(shot.r === "miss" ? "is-miss" : "is-hit");
        cell.textContent = shot.r === "miss" ? "•" : "💥";
      }
      if (sunkCells.has(i)) cell.classList.add("is-sunk");
      if (ctx.revealing && lastSunk?.ship?.includes(i)) cell.classList.add("is-sinking");
      if (state.pending === i && state.playerUids[state.turnIndex] === me) cell.classList.add("is-pending");
      cell.disabled = !myTurn || Boolean(shot);
      cell.addEventListener("click", () => ctx.dispatch({ type: "shoot", index: i }));
      return cell;
    })
  );

  parts.push(node("p", "game-tebak-kapal__label", "Papanmu"));
  parts.push(
    grid("game-tebak-kapal__grid--mini", (i) => {
      const cell = node("div", "game-tebak-kapal__cell");
      if (ownCells.has(i)) cell.classList.add("is-ship");
      const shot = oppShots.get(i) || (state.pending === i && state.playerUids[state.turnIndex] !== me ? { r: "wait" } : null);
      if (shot) cell.classList.add(shot.r === "miss" ? "is-miss" : shot.r === "wait" ? "is-pending" : "is-hit");
      return cell;
    })
  );
  return parts;
}

export function update(ctx) {
  if (!rootEl || !ctx?.state) return;
  const { state, me } = ctx;
  let parts;
  if (state.phase === "setup") {
    parts = state.ready[me]
      ? [node("p", "game-tebak-kapal__hint", "Kapalmu terkunci! Menunggu lawan menyusun kapal…")]
      : setupView(ctx);
  } else {
    parts = playView(ctx);
  }
  rootEl.replaceChildren(...parts);
}

export function unmount() {
  if (rootEl) {
    rootEl.remove();
    rootEl = null;
  }
  fleet = [];
}
