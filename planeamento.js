"use strict";

(() => {
  const sources = window.acpPlans;
  const microView = document.querySelector("#vista-micro");
  const mesoView = document.querySelector("#vista-meso");
  const toDate = day => new Date(day + "T12:00:00Z");
  const iso = date => date.toISOString().slice(0, 10);
  const add = (day, offset) => {
    const date = toDate(day);
    date.setUTCDate(date.getUTCDate() + offset);
    return iso(date);
  };
  const distance = (day, origin) => Math.round((toDate(day) - toDate(origin)) / 86400000);
  const monday = day => add(day, -((toDate(day).getUTCDay() + 6) % 7));
  const span = (start, end) => Array.from({length: distance(end, start) + 1}, (_, i) => add(start, i));
  const format = opts => new Intl.DateTimeFormat("pt-PT", {timeZone: "UTC", ...opts});
  const dayFull = format({weekday: "long", day: "numeric", month: "long"});
  const weekday = format({weekday: "short"});
  const monthFull = format({month: "long", year: "numeric"});
  const code = (day, game) => {
    const n = distance(day, game);
    return n === 0 ? "MD" : n < 0 ? "MD−" + (-n) : "MD+" + n;
  };
  const reports = new Map();
  for (const link of document.querySelectorAll("#arquivo-lista li a")) {
    const date = link.querySelector("time").dateTime;
    const entries = reports.get(date) ?? [];
    entries.push({href: link.href, label: link.querySelector("strong").textContent});
    reports.set(date, entries);
  }
  function reportLinks(date) {
    const entries = reports.get(date) ?? [];
    return entries.map(entry => asLink(entries.length > 1 || entry.href.includes("#aptidao-") ? entry.label : "Ver boletim de " + shortDate(date), entry.href, "action"));
  }
  const callups = new Map(records.convocatorias.map(g => [g.data, g]));
  const monthly = new Map(sources.mesociclos.map(m => [m.id, m]));
  const reference = {id: "mafra-dezembro", data: match.date, titulo: match.label, hora: match.time, local: match.venue};
  const book = sources.microciclos.map(guide => ({
    id: guide.id, start: guide.inicio, end: guide.fim, guide,
    days: span(guide.inicio, guide.fim),
    games: Object.entries(guide.jogos).map(([data, g]) => {
      const fixture = callups.get(data) ?? (data === reference.data ? reference : null);
      return {...g, ...fixture, data};
    }),
  }));
  for (const [date, g] of callups) {
    if (book.some(c => c.days.includes(date))) continue;
    const start = monday(date), end = add(start, 6);
    book.push({id: date, start, end, days: span(start, end), games: [{...g,tipo:"Jogo"}]});
  }
  book.sort((a,b) => b.start.localeCompare(a.start));
  const defaultCycle = book.find(c => c.days.includes(records.boletim.data)) ?? book[0];
  const dayOf = new Map();
  for (const c of [...book].reverse()) for (const d of c.days) dayOf.set(d, c);
  const monthSources = day => {
    const key = day.slice(0,7);
    return [monthly.get(key), ...sources.mesociclos.filter(m => m.id !== key)].filter(m => m?.dias[day]);
  };
  const minMonth = [book.at(-1).start, ...reports.keys()].sort()[0].slice(0, 7);
  const maxMonth = [book[0].end, ...reports.keys(), ...sources.mesociclos.flatMap(m => Object.keys(m.dias))].sort().at(-1).slice(0, 7);
  const defaultMonth = reference.data.slice(0,7);
  const moveMonth = (month, delta) => {
    const d = toDate(month + "-01");
    d.setUTCMonth(d.getUTCMonth() + delta);
    return iso(d).slice(0, 7);
  };
  const months = [];
  for (let m = minMonth; m <= maxMonth; m = moveMonth(m, 1)) months.push(m);

  const asLink = (label, href, css) => {
    const a = element("a", label, css);
    a.href = href;
    return a;
  };
  const microHref = (day, c) => "#microciclos/" + day + "/" + c.id;
  const monthHref = (m, d) => "#mesociclos/" + m + (d ? "/" + d : "");
  const fmtRange = (start, end) => shortDate(start) + " – " + shortDate(end);
  const hasPlan = (cycle, day) => Boolean(cycle?.guide?.dias[day]?.length);
  const md = (day, cycle) => {
    const game = [...cycle.games].sort((a,b) =>
      Math.abs(distance(day,a.data))-Math.abs(distance(day,b.data)) || b.data.localeCompare(a.data))[0];
    return game ? code(day, game.data) : "Dia " + (cycle.days.indexOf(day)+1);
  };
  const defaultDay = cycle => cycle.games[0]?.data ?? cycle.start;
  const cycleTitle = cycle => cycle.guide ? "Microciclo " + cycle.guide.numero : "Semana de jogo";
  const gameKind = g => g.tipo === "Jogo-treino" ? "Jogo-treino" : "Jogo";
  function labelledSelector(label, id, options, value, onChange) {
    const wrapper = element("label", label, "plan-select");
    const selector = element("select");
    selector.id = id;
    for (const [k,v] of options) {
      const o = element("option", v);
      o.value = k;
      o.selected = k === value;
      selector.append(o);
    }
    selector.addEventListener("change", () => onChange(selector.value));
    wrapper.append(selector);
    return wrapper;
  }
  function topCard(kicker, title, subtitle, select) {
    const box = element("header", null, "plan-header");
    const copy = element("div");
    copy.append(element("p", kicker, "plan-kicker"), element("h2", title), element("p", subtitle, "plan-subtitle"));
    box.append(copy, select);
    return box;
  }
  function timeline(items) {
    const list = element("ol", null, "plan-timeline");
    for (const {hora, atividade} of items) {
      const li = element("li");
      li.append(element("strong", hora), element("span", atividade));
      list.append(li);
    }
    return list;
  }
  function caption(cycle, day) {
    const game = cycle?.games.find(g => g.data === day);
    if (game) return gameKind(game);
    if (hasPlan(cycle, day)) {
      return cycle.guide.dias[day].every(event => event.atividade === "Folga") ? "Folga" : "Treino";
    }
    return reports.has(day) ? "Boletim" : "Sem plano";
  }
  function monthlyContext(day, cycle, preferred) {
    const applicable = monthSources(day);
    if (preferred) applicable.sort((a,b) => (a.id === preferred ? -1 : b.id === preferred ? 1 : 0));
    const game = cycle?.games.find(g => g.data === day);
    const already = new Set();
    return applicable.flatMap(m => {
      const datum = m.dias[day];
      const key = datum.tipo + " " + datum.texto;
      if (already.has(key)) return [];
      already.add(key);
      const weekly = !!cycle?.guide;
      const isDifference = (datum.jogo && !game && weekly)
        || (game && datum.tipo === "Folga")
        || (!game && weekly && datum.tipo === "Folga" && caption(cycle,day)==="Treino")
        || (!game && weekly && datum.tipo === "Treino" && caption(cycle,day)==="Folga")
        || (game?.tipo === "Jogo-treino" && datum.tipo === "Treino")
        || (datum.jogo && game && datum.jogo.hora && game.hora && datum.jogo.hora !== game.hora);
      return [{m,datum,isDifference}];
    });
  }
  function contextBlock(day, cycle, preferred) {
    const possibilities = monthlyContext(day, cycle, preferred);
    if (!possibilities.length) return null;
    const wrap = element("div", null, "plan-context");
    wrap.append(element("h4", "Referência do mesociclo"));
    for (const {m,datum,isDifference} of possibilities) {
      const p = element("p", (datum.texto || "Sem indicação no plano mensal") + " ");
      p.append(asLink("· PDF de " + monthFull.format(toDate(m.id+"-01")), m.fonte, "plan-textlink"));
      wrap.append(p);
      if (isDifference) wrap.append(element("small", "Difere do microciclo ou da convocatória. O calendário dá prioridade ao registo diário.", "plan-difference"));
    }
    return wrap;
  }
  function micro(selected, anchor) {
    const cycle = book.find(c => c.id === anchor || c.games.some(g => g.data === anchor))
      ?? book.find(c => c.id === selected) ?? dayOf.get(selected) ?? defaultCycle;
    const {guide, start, end, days} = cycle;
    const day = days.includes(selected) ? selected : defaultDay(cycle);
    const focused = microView.contains(document.activeElement) ? document.activeElement : null;
    const heading = cycle.games.map(g => g.titulo).join(" / ") || "Programação semanal";
    const header = topCard(
      cycleTitle(cycle) + " · " + (guide ? "Plano documentado" : "Vista orientativa"),
      heading, fmtRange(start, end) + "/" + end.slice(0,4),
      labelledSelector("Selecionar microciclo", "plan-micro-select", book.map(c => [
        c.id, fmtRange(c.start,c.end) + " · " + (c.guide ? "MC " + c.guide.numero : c.games[0]?.titulo || c.id),
      ]), cycle.id, value => {
        const c = book.find(item => item.id === value);
        location.hash = microHref(defaultDay(c),c);
      })
    );
    const body = element("div", null, "plan-body");
    const toolbar = element("div", null, "plan-sectionbar");
    toolbar.append(element("h3", "Calendário do microciclo"), asLink("Ver mês", monthHref(day.slice(0,7),day), "plan-textlink"));
    body.append(toolbar);
    const cal = element("nav", null, "plan-days");
    cal.setAttribute("aria-label", "Selecionar dia do microciclo");
    for (const date of days) {
      const status = caption(cycle,date);
      const game = cycle.games.some(g => g.data === date);
      const select = asLink(null, microHref(date,cycle), "plan-day");
      select.dataset.day = date;
      select.dataset.kind = game ? "match" : status === "Folga" ? "rest" : hasPlan(cycle,date) ? "plan" : reports.has(date) ? "report" : "empty";
      if (date === day) select.setAttribute("aria-current", "date");
      select.setAttribute("aria-label", dayFull.format(toDate(date)) + " · " + md(date,cycle) + " · " + status + (reports.has(date) && status !== "Boletim" ? " · Boletim" : ""));
      const t = element("time", weekday.format(toDate(date)) + " " + shortDate(date));
      t.dateTime = date;
      select.append(t, element("strong", md(date,cycle), "plan-md"), element("span", status, "plan-day-note"));
      if (reports.has(date) && status !== "Boletim") {
        const bc = element("span", "BC", "plan-bc");
        bc.setAttribute("aria-hidden","true");
        select.append(bc);
      }
      cal.append(select);
    }
    body.append(cal);
    if (guide?.nota) body.append(element("p", guide.nota, "plan-difference plan-source-note"));
    const daily = element("article", null, "plan-daily");
    daily.append(element("h3", md(day,cycle) + " · " + dayFull.format(toDate(day)), "plan-day-title"));
    const g = cycle.games.find(game => game.data === day);
    if (g) {
      daily.append(element("p", [g.titulo,g.hora,g.local].filter(Boolean).join(" · "), "plan-fixture"));
    }
    const fromGuide = guide?.dias[day];
    const c = callups.get(day);
    const events = c?.plano;
    if (fromGuide?.length) {
      daily.append(element("h4", "Programação do dia · Microciclo"), timeline(fromGuide));
    } else if (!events?.length) {
      daily.append(element("p", g ? "Ficha de jogo registada. Sem agenda diária publicada." : "Sem programação diária registada neste dia.", "plan-empty"));
    }
    const actions = element("div", null, "actions plan-actions");
    if (events?.length) {
      daily.append(element("h4", "Plano do dia · Convocatória"), timeline(events));
      actions.append(asLink("Ver convocatória", "#convocatorias/" + c.id, "action"));
    }
    if (guide) {
      const download = asLink("Descarregar PDF", guide.fonte, "action");
      download.download = "";
      actions.append(asLink("Abrir PDF · MC " + guide.numero, guide.fonte, "action"), download);
    }
    actions.append(...reportLinks(day));
    if (actions.children.length) daily.append(actions);
    const context = contextBlock(day,cycle);
    if (context) daily.append(context);
    body.append(daily);
    microView.replaceChildren(header, body);
    if (focused?.dataset.day) cal.querySelector('[aria-current="date"]').focus({preventScroll: true});
    else if (focused?.id === "plan-micro-select") document.querySelector("#plan-micro-select").focus({preventScroll:true});
  }
  function mark(kind, label){
    const item = element("span",label,"plan-marker");
    item.dataset.kind=kind;
    return item;
  }
  function documents() {
    const details = element("details",null,"plan-documents");
    const n = sources.documentos.filter(d => !d.duplicado).length;
    details.append(element("summary", "Documentos de planeamento · " + n));
    const list = element("ul", null, "plan-doc-list");
    for (const doc of sources.documentos.filter(d => !d.duplicado)) {
      const li = element("li");
      li.append(asLink(doc.nome,doc.pdf));
      if (doc.versao_anterior || doc.sem_grelha) {
        li.append(element("small", doc.versao_anterior ? " · Versão anterior" : " · Disponível no PDF", "subtle"));
      }
      list.append(li);
    }
    details.append(list);
    return details;
  }
  function meso(selected, picked) {
    const month = months.includes(selected) ? selected : defaultMonth;
    const first = month + "-01";
    const next = moveMonth(month, 1);
    const last = add(next + "-01", -1);
    const primary = monthly.get(month);
    const title = monthFull.format(toDate(first));
    const head = topCard(primary ? "Mesociclo · Plano mensal documentado" : "Mesociclos · Vista mensal orientativa", title,
      primary ? "Planeamento mensal cruzado com os microciclos, convocatórias e boletins disponíveis."
        : month === "2026-08" ? "Arranque de época · arquivo parcial com os documentos disponíveis."
          : "Dias apresentados conforme os documentos que abrangem este mês.",
      labelledSelector("Selecionar mês", "plan-meso-select", months.map(m => [m, monthFull.format(toDate(m + "-01"))]),
        month, value => {location.hash = monthHref(value);})
    );
    const preserveSelect = document.activeElement?.id === "plan-meso-select";
    const preserveDate = mesoView.contains(document.activeElement) && document.activeElement.dataset?.day;
    const body = element("div", null, "plan-body");
    const toolbar = element("div", null, "plan-sectionbar");
    toolbar.append(element("h3", "Calendário do mês"));
    const nav = element("nav", null, "plan-month-nav");
    nav.setAttribute("aria-label", "Navegar por mês");
    const idx = months.indexOf(month);
    if (primary) nav.append(asLink("PDF do mesociclo", primary.fonte, "plan-textlink"));
    if (idx > 0) nav.append(asLink("‹ Anterior", monthHref(months[idx-1]), "plan-textlink"));
    if (idx < months.length-1) nav.append(asLink("Seguinte ›", monthHref(months[idx+1]), "plan-textlink"));
    toolbar.append(nav);
    body.append(toolbar);
    const grid = element("div", null, "plan-month");
    for (const wd of ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]) grid.append(element("span", wd, "plan-weekday"));
    const cells = span(monday(first), add(monday(last),6));
    for (const date of cells) {
      if (!date.startsWith(month + "-")) {
        const blank = element("span", null, "plan-month-day plan-outside");
        blank.setAttribute("aria-hidden", "true");
        grid.append(blank);
        continue;
      }
      const c = dayOf.get(date), g = c?.games.find(game => game.data === date);
      const monthlyValues = monthlyContext(date,c,month);
      const plan = monthlyValues[0]?.datum;
      const actual = hasPlan(c,date);
      const status = g ? gameKind(g) : actual ? caption(c,date) : plan?.tipo;
      const primaryKind = g || (!actual && plan?.jogo) ? "match" :
        status === "Folga" ? "rest" : status === "Treino" || status === "Atividade" ? "plan" : null;
      const discrepancy = monthlyValues.some(row => row.isDifference);
      const hasReport = reports.has(date);
      const interactive = !!(c || plan || hasReport);
      const cell = interactive ? asLink(null,monthHref(month,date)) : element("div");
      cell.className = "plan-month-day";
      if (interactive) {
        cell.dataset.day = date;
        const kind = primaryKind || (hasReport ? "report" : "empty");
        cell.dataset.kind = kind;
        cell.setAttribute("aria-label", [dayFull.format(toDate(date)),g?.titulo || (plan?.jogo && !actual ? plan.jogo.titulo : status),discrepancy ? "planos divergentes" : null,hasReport ? "boletim clínico" : null].filter(Boolean).join(" · "));
        if (date === picked) cell.setAttribute("aria-current","date");
      }
      const time = element("time", String(Number(date.slice(8))));
      time.dateTime = date;
      cell.append(time);
      if (primaryKind) cell.append(mark(primaryKind, g && g.tipo === "Jogo-treino" ? "Jogo-treino" : status));
      if (hasReport) cell.append(mark("report","Boletim"));
      if (discrepancy) cell.append(mark("difference","Divergência"));
      grid.append(cell);
    }
    body.append(grid);
    const legend = element("div", null, "plan-legend");
    for (const [kind,label] of [["match","Jogo"],["plan","Treino / atividade"],["rest","Folga"],["report","Boletim"],["difference","Planos divergentes"]]) {
      const item = element("span", label, "plan-legend-item");
      item.dataset.kind = kind;
      legend.append(item);
    }
    body.append(legend);

    if (picked?.slice(0,7) === month && cells.includes(picked)) {
      const panel = element("section", null, "plan-daily");
      const c = dayOf.get(picked), g = c?.games.find(game => game.data === picked);
      panel.append(element("h3", dayFull.format(toDate(picked)), "plan-day-title"));
      if (g) panel.append(element("p", [g.titulo,g.hora,g.local].filter(Boolean).join(" · "), "plan-fixture"));
      else if (hasPlan(c,picked)) panel.append(element("p", caption(c,picked) + " · " + cycleTitle(c), "plan-fixture"));
      const context = contextBlock(picked,c,month);
      if (context) panel.append(context);
      const actions = element("div", null, "actions plan-actions");
      if (c) actions.append(asLink(hasPlan(c,picked) ? "Abrir agenda do dia" : "Abrir dia no microciclo", microHref(picked,c), "action"));
      if (callups.has(picked)) actions.append(asLink("Abrir convocatória", "#convocatorias/" + callups.get(picked).id, "action"));
      actions.append(...reportLinks(picked));
      if (actions.children.length) panel.append(actions);
      body.append(panel);
    }
    const summary = element("section", null, "plan-month-summary");
    summary.append(element("h3", "Microciclos e jogos"));
    const list = element("ul", null, "plan-month-list");
    for (const c of book.filter(c => c.start <= last && c.end >= first).reverse()) {
      const li = element("li");
      const copy = element("div");
      copy.append(element("strong", c.games.map(g => g.titulo).join(" / ") || cycleTitle(c)),
        element("p", fmtRange(c.start,c.end) + " · " + (c.guide ? "MC " + c.guide.numero + " · programação diária" :
          c.games[0]?.plano?.length ? "Programação no dia de jogo" : "Ficha de jogo"), "subtle"));
      li.append(copy, asLink("Abrir microciclo", microHref(defaultDay(c),c), "action"));
      list.append(li);
    }
    summary.append(list.children.length ? list : element("p", "Sem microciclo diário neste mês. Consulta o plano mensal quando disponível.", "plan-empty"));
    body.append(summary, documents());
    mesoView.replaceChildren(head, body);
    if (preserveSelect) document.querySelector("#plan-meso-select").focus({preventScroll:true});
    else if (preserveDate) grid.querySelector('[aria-current="date"]')?.focus({preventScroll:true});
  }
  function draw() {
    const [view, day, anchor] = location.hash.slice(1).split("/");
    if (view === "microciclos") micro(day, anchor);
    else if (view === "mesociclos") meso(day, anchor);
  }
  window.addEventListener("hashchange", draw);
  draw();
})();
