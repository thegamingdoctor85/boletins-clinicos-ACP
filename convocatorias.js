"use strict";

const records = JSON.parse(document.querySelector("#registos-acp").textContent);
const fixtureList = document.querySelector("#convocatorias-lista");
const fixturePanel = document.querySelector("#convocatoria-ficha");
const fixtureSelect = document.querySelector("#convocatorias-jogo");
const positionLabels = { gr: "Guarda-redes", def: "Defesas", med: "Médios", ata: "Avançados", nd: "Posição por confirmar" };
const orderedFixtures = [
  ...(records.convocatorias.some(f => f.id === "mafra-dezembro") ? [] :
    [{id: "mafra-dezembro", titulo: "CD Mafra · Atlético CP", data: "2026-12-06", pendente: true}]),
  ...records.convocatorias.slice().sort((a, b) => b.data.localeCompare(a.data)),
];
const datePt = new Intl.DateTimeFormat("pt-PT", {day:"2-digit", month:"2-digit", year:"numeric", timeZone:"UTC"});

function element(tag, label, style) {
  const node = document.createElement(tag);
  if (label !== null && label !== undefined) node.textContent = label;
  if (style) node.className = style;
  return node;
}

function action(label, href) {
  const node = element("a", label, "action");
  node.href = href;
  return node;
}

function dateLabel(date) {
  return datePt.format(new Date(date + "T00:00:00Z"));
}

function playerCard(id, fallbackName, shirt) {
  const person = records.plantel[id];
  const name = fallbackName ?? person.nome;
  const wrapper = element("div", null, "player");
  const jersey = element("span", (shirt ?? person.dorsal) ?? "—", "jersey");
  jersey.title = (shirt ?? person.dorsal) === null ? "Dorsal por confirmar" : "Dorsal de referência";
  const photo = element("span", null, "portrait");
  const initials = person.nome.split(" ").slice(0, 2).map(word => word[0]).join("");
  if (person.foto) {
    const img = element("img");
    img.src = person.foto;
    img.alt = "";
    img.width = 44;
    img.height = 44;
    img.loading = "lazy";
    img.addEventListener("error", () => { photo.textContent = initials; }, {once: true});
    photo.append(img);
  } else {
    photo.textContent = initials;
    photo.title = "Fotografia por confirmar";
  }
  wrapper.append(jersey, photo, element("span", name, "player-name"));
  return wrapper;
}

for (const fixture of orderedFixtures) {
  const row = element("li");
  const anchor = element("a");
  anchor.href = "#convocatorias/" + fixture.id;
  anchor.dataset.fixture = fixture.id;
  const time = element("time", dateLabel(fixture.data));
  time.dateTime = fixture.data;
  anchor.append(element("strong", fixture.titulo), time);
  row.append(anchor);
  fixtureList.append(row);
  const option = element("option", dateLabel(fixture.data) + " · " + fixture.titulo);
  option.value = fixture.id;
  fixtureSelect.append(option);
}
fixtureSelect.addEventListener("change", () => { location.hash = "#convocatorias/" + fixtureSelect.value; });

function renderFixture(fixture) {
  fixtureSelect.value = fixture.id;
  for (const anchor of fixtureList.querySelectorAll("a")) {
    if (anchor.dataset.fixture === fixture.id) anchor.setAttribute("aria-current", "true");
    else anchor.removeAttribute("aria-current");
  }
  const banner = element("header", null, "match-band");
  const heading = element("div");
  const detail = fixture.pendente
    ? dateLabel(fixture.data) + " · " + match.time + " · " + match.venue
    : dateLabel(fixture.data) + " · " + fixture.hora + " · " + fixture.local;
  heading.append(element("h2", fixture.titulo), element("p", detail));
  banner.append(heading, element("span", fixture.pendente ? "Por registar" : fixture.jogadores.length + " convocados", "pill match"));
  const body = element("div", null, "card-body");
  if (fixture.pendente) {
    body.append(element("p", "Convocatória ainda por adicionar."));
    const actions = element("div", null, "actions");
    actions.append(action("Ver dia de jogo", "#microciclos/2026-12-06"), action("Ver boletim de " + dateLabel(records.boletim.data).slice(0,5), "#boletim"));
    body.append(actions);
    fixturePanel.replaceChildren(banner, body);
    return;
  }
  const info = element("div", null, "fixture-info");
  info.append(
    element("p", [fixture.competicao, fixture.jornada === "-" ? "" : fixture.jornada.replace(/^(\d+) Eliminatória$/, "$1.ª eliminatória"), fixture.concentracao ? "Concentração às " + fixture.concentracao : "Concentração não indicada no PDF"].filter(Boolean).join(" · ")),
  );
  if (fixture.pdf) {
    const actions = element("div", null, "actions");
    const download = action("Descarregar PDF", fixture.pdf);
    download.download = "";
    actions.append(action("Abrir PDF", fixture.pdf), download);
    info.append(actions);
  }
  const preMatch = document.getElementById("aptidao-pre-match-" + fixture.data);
  if (preMatch) info.append(action("Ver relatório pré-jogo", "#" + preMatch.id));
  const postMatch = document.getElementById("aptidao-pos-match-" + fixture.data);
  if (postMatch) info.append(action("Ver relatório pós-jogo", "#" + postMatch.id));
  const groups = element("div", null, "squad-groups");
  for (const [position, label] of Object.entries(positionLabels)) {
    const squad = fixture.jogadores.filter(id => records.plantel[id].posicao === position);
    if (!squad.length) continue;
    const section = element("section", null, "position");
    const name = element("h3", label);
    name.append(element("span", squad.length, "pill"));
    const list = element("ul");
    for (const id of squad) {
      const row = element("li");
      row.append(playerCard(id, null, fixture.dorsais[id]));
      list.append(row);
    }
    section.append(name, list);
    groups.append(section);
  }
  const plan = element("details", null, "plan");
  plan.append(element("summary", "Plano do dia"));
  const events = element("ol");
  for (const event of fixture.plano) {
    const row = element("li");
    const time = element("time", event.hora);
    time.dateTime = event.hora;
    row.append(time, element("span", event.atividade));
    events.append(row);
  }
  plan.append(events);
  if (!fixture.plano.length) events.append(element("li", "Sem atividades discriminadas no PDF."));
  body.append(groups, plan);
  fixturePanel.replaceChildren(banner, info, body);
}

function showFixture() {
  const [route, fixture] = location.hash.slice(1).split("/");
  if (route !== "convocatorias") return;
  renderFixture(orderedFixtures.find(item => item.id === fixture) ?? orderedFixtures.find(item => !item.pendente) ?? orderedFixtures[0]);
}
window.addEventListener("hashchange", showFixture);
showFixture();

const bulletin = document.querySelector("#boletim-web");
const totals = element("div", null, "metrics");
const countLabels = [
  ["sem_restricoes", "Sem restrições", "#007b40"],
  ["avaliacao_pre_treino", "Avaliação pré-treino", "#006e86"],
  ["condicionados", "Condicionados", "#b45a00"],
  ["fora_do_treino", "Fora do treino", "#ce1324"],
  ["plantel", "Atletas no plantel", "#0047ab"],
];
for (const [key, title, color] of countLabels) {
  if (records.boletim.contagens[key] == null) continue;
  const metric = element("div", null, "metric");
  metric.style.setProperty("--stamp", color);
  metric.append(element("strong", records.boletim.contagens[key]), element("span", title));
  totals.append(metric);
}
bulletin.append(totals);
for (const [key, title, color, tint] of [
  ["fora", "Fora do treino", "#ce1324", "#fff1f2"],
  ["condicionados", "Condicionados", "#b45a00", "#fff5e8"],
  ["extra", "Informação extra", "#007b40", "#edf8f2"],
]) {
  const group = element("section", null, "clinical-group");
  group.style.setProperty("--stamp", color);
  group.style.setProperty("--tint", tint);
  group.append(element("h3", title));
  for (const row of records.boletim.linhas[key]) {
    const wrapper = element("div", null, "clinical-row");
    const description = element("div");
    if (row.diagnostico) description.append(element("p", row.diagnostico, "diagnosis"));
    if (row.inicio) description.append(element("p", row.inicio, "timing"));
    description.append(element("p", row.nota));
    if (row.rceo) description.append(element("p", "RCEO · " + row.rceo, "rceo"));
    wrapper.append(playerCard(row.id, row.nome), description);
    group.append(wrapper);
  }
  if (key === "extra" && records.boletim.notaGeral) {
    group.append(element("p", records.boletim.notaGeral, "card-body"));
  }
  bulletin.append(group);
}
