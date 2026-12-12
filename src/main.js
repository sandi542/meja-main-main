const app = document.getElementById("app");

if (app) {
  const heading = document.createElement("h1");
  heading.textContent = "Meja Main Main";

  const note = document.createElement("p");
  note.textContent = "Proyek siap dikembangkan.";

  app.replaceChildren(heading, note);
}
