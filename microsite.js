const match = {
  label: "CD Mafra · Atlético CP",
  date: "2026-12-06",
  time: "20h00",
  venue: "Estádio Municipal de Mafra",
};
const shortDate = date => date.slice(8, 10) + "/" + date.slice(5, 7);
const main = document.querySelector("main");
const fixture = shortDate(match.date) + " · " + match.time + " · " + match.venue;
document.querySelectorAll("[data-opponent]").forEach(node => { node.textContent = match.label; });
document.querySelectorAll("[data-fixture]").forEach(node => { node.textContent = fixture; });
document.querySelector("#jpeg").href = document.querySelector("#bulletin").src;

let currentView;
function route(first = false) {
  const [route] = location.hash.slice(1).split("/");
  if (route === "conteudo") return;
  const planning = route === "microciclos" || route === "mesociclos";
  const view = planning ? "planeamento" : (route === "convocatorias" ? route : "boletins");
  for (const name of ["boletins", "planeamento", "convocatorias"]) {
    document.querySelector("#vista-" + name).hidden = view !== name;
    const nav = document.querySelector("[data-nav=" + name + "]");
    if (view === name) nav.setAttribute("aria-current", "page");
    else nav.removeAttribute("aria-current");
  }
  if (planning) {
    const meso = route === "mesociclos";
    document.querySelector("#vista-micro").hidden = meso;
    document.querySelector("#vista-meso").hidden = !meso;
    for (const [id, active] of [["micro-toggle", !meso], ["meso-toggle", meso]]) {
      const tab = document.querySelector("#" + id);
      if (active) tab.setAttribute("aria-current", "true");
      else tab.removeAttribute("aria-current");
    }
  }
  const anchor = (route === "boletim" || route === "arquivo" || route === "aptidao-pre-match-2026-12-06") && document.getElementById(route);
  if (anchor) anchor.scrollIntoView();
  else if (!first && view !== currentView) {
    window.scrollTo(0, 0);
    main.focus({preventScroll: true});
  }
  currentView = view;
}
window.addEventListener("hashchange", () => route());
route(true);
