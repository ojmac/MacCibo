/* MacCibo — comida de casa, menú de la semana. Sin dependencias. Datos en recetas.json */
{
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, m => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const slug = s => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const I = {
  back:'<svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  check:'<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>',
  info:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  clock:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  people:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/></svg>',
  list:'<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></svg>',
  chev:'<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
  flame:'<svg viewBox="0 0 24 24"><path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 1 1.5 1.5 2 2.5 2C12 7.5 11 5.5 12 3z"/></svg>',
  search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/></svg>',
  x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  copy:'<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
  share:'<svg viewBox="0 0 24 24"><path d="M12 15V3M7 8l5-5 5 5M5 12v8h14v-8"/></svg>',
  cal:'<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  spark:'<svg viewBox="0 0 24 24"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/></svg>',
  bolt:'<svg viewBox="0 0 24 24"><path d="M13 3 5 13h6l-1 8 8-10h-6l1-8z"/></svg>',
  cart:'<svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 11h10.2L20 8H6.2M9 20h.01M17 20h.01"/></svg>',
  wine:'<svg viewBox="0 0 24 24"><path d="M8 3h8l-.5 6a3.5 3.5 0 0 1-7 0L8 3zM12 12.5V20M8.5 21h7"/></svg>'
};

/* ---------- estado persistente (solo en este móvil) ---------- */
const KEY = "maccibo";
const S = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
S.compra ??= {}; S.srv ??= {}; S.ticks ??= {}; S.shopTicks ??= []; S.compraSel ??= {}; S.vinos ??= {}; S.sem ??= {}; S.com ??= 2; S.fijos ??= true;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

let DB = { categorias: [], recetas: [] };
let byId = {};
const tabMem = {};
let query = "";
let pantry = [];
let grupo = "";
let wkOff = 0;

/* ---------- formato ---------- */
const FR = [[.25,"¼"],[1/3,"⅓"],[.5,"½"],[2/3,"⅔"],[.75,"¾"]];
function fmtAmt(a, u) {
  if (a == null) return "";
  if (u === "g" && a >= 1000) { a /= 1000; u = "kg"; }
  if (u === "ml" && a >= 1000) { a /= 1000; u = "l"; }
  let s;
  if (a >= 20 && (u === "g" || u === "ml")) s = String(Math.round(a / 5) * 5);
  else if (a >= 10) s = String(Math.round(a));
  else {
    const w = Math.floor(a + 1e-9), f = a - w;
    if (f < 0.05) s = String(w);
    else { const hit = FR.find(([v]) => Math.abs(f - v) < 0.05);
      s = hit ? (w ? w + hit[1] : hit[1]) : String(Math.round(a * 10) / 10).replace(".", ","); }
  }
  return u ? s + " " + u : s;
}
const fmtDur = s => { if (s < 60) return s + " s"; const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`; };
const fmtClock = ms => { const t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60, p = n => String(n).padStart(2, "0"); return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`; };

/* ---------- arte ---------- */
const TINT = ["#f2c9b8","#cfe3c9","#f6e1a6","#f3c4c4","#d6e4f0","#e8d5ef","#f7d6b5","#d9ead3","#f4dcc2","#e2e2e2","#efd9c6"];
const tintOf = r => TINT[Math.max(0, DB.categorias.indexOf(r.categoria)) % TINT.length];
function art(r, big) {
  const ph = `<div class="ph" style="--tint:${tintOf(r)}"><span>${esc(nm(r).replace(/^(el|la|los|las)\s+/i, "").trim()[0].toUpperCase())}</span>${big ? "<small>Foto pendiente</small>" : ""}</div>`;
  if (!r.foto) return ph;
  return `${ph}<img src="${esc(r.foto)}" alt="${esc(nm(r))}" loading="lazy" decoding="async" onload="this.previousElementSibling.remove()" onerror="this.remove()">`;
}
const nm = r => r.apodo || r.titulo;
const subnm = r => r.apodo ? r.titulo : "";
const GR = { legumbre: ["🫘", "Legumbre"], pescado: ["🐟", "Pescado"], ave: ["🐔", "Ave"], carne: ["🥩", "Carne"], huevo: ["🥚", "Huevo"], verdura: ["🥦", "Verdura"], cereal: ["🍝", "Pasta y arroz"], cuchara: ["🥣", "Cuchara"] };
const nut = r => r.kcal ? `${r.kcal} kcal · ${r.prot} g prot${r.porcion ? ` (${esc(r.porcion)})` : ""}` : "";
const ligero = r => r.kcal && r.kcal <= 450;
const meta = r => `${r.fija ? esc(r.unidad) : r.raciones + " " + esc(r.unidad)} · ${esc(r.tiempo)}`;

/* ---------- avisos y hojas ---------- */
let toastT;
function toast(msg, action, fn) {
  const t = $("#toast"); clearTimeout(toastT);
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button>${esc(action)}</button>` : ""}`;
  if (action) t.querySelector("button").onclick = () => { t.classList.remove("on"); fn(); };
  t.classList.add("on"); toastT = setTimeout(() => t.classList.remove("on"), action ? 6000 : 2400);
}
function sheet(html) {
  const el = $("#sheet");
  el.innerHTML = `<div class="sheet"><div class="box" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div></div>`;
  const close = () => { el.innerHTML = ""; };
  el.firstElementChild.addEventListener("click", e => { if (e.target === el.firstElementChild || e.target.closest("[data-close]")) close(); });
  return { el: $(".box", el), close };
}

/* ---------- compra ---------- */
function updBadge() { const n = Object.keys(S.compra).length + Object.keys(S.vinos).filter(id => !S.compra[id]).length, b = $("#badge"); b.hidden = !n; b.textContent = n; }
function toggleVino(id) {
  const r = byId[id]; if (!r?.maridaje) return;
  if (S.vinos[id]) { delete S.vinos[id]; toast("Vino quitado de la compra"); }
  else { S.vinos[id] = true; toast("Vino a la compra", "Ver", () => go("compra")); }
  save(); updBadge();
}
function toggleCompra(id) {
  const r = byId[id]; if (!r) return;
  if (S.compra[id]) { delete S.compra[id]; delete S.compraSel[id]; toast("Quitada de la compra"); }
  else {
    // Si hay ingredientes marcados, solo esos; si no, todos
    const sel = S.ticks[id] || [];
    S.compra[id] = S.srv[id] || r.raciones;
    if (sel.length) S.compraSel[id] = [...sel]; else delete S.compraSel[id];
    toast(sel.length ? `${sel.length} ingrediente${sel.length > 1 ? "s" : ""} a la compra` : "Añadida a la compra", "Ver", () => go("compra"));
  }
  save(); updBadge();
}

/* ---------- rutas ---------- */
const go = h => { location.hash = h; };
function setTab(t) { $$(".tabbar a").forEach(a => { if (a.dataset.tab === t) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }); }
const scrollMem = {};
let curHash = null;
function route() {
  if (curHash !== null) scrollMem[curHash] = scrollY;
  const h = location.hash.replace(/^#/, ""); curHash = h;
  document.body.classList.remove("detail");
  $("#sheet").innerHTML = "";
  if (cook) closeCook();
  if (h.startsWith("r-") && byId[h.slice(2)]) { document.body.classList.add("detail"); renderRecipe(byId[h.slice(2)]); scrollTo(0, 0); return; }
  $(".cookbar")?.remove();
  if (h.startsWith("c-")) { const c = DB.categorias.find(c => slug(c) === h.slice(2)); if (c) { setTab("carta"); renderFeed(c); return; } }
  if (h === "semana") { setTab("semana"); renderSemana(); }
  else if (h === "despensa") { setTab("despensa"); renderDespensa(); }
  else if (h === "compra") { setTab("compra"); renderCompra(); }
  else { setTab("carta"); renderHome(); }
  scrollTo(0, scrollMem[h] || 0);
}
addEventListener("hashchange", route);

/* ---------- portada ---------- */
function renderHome() {
  const cats = DB.categorias.filter(c => DB.recetas.some(r => r.categoria === c));
  const hoy = todayPlan();
  $("#view").innerHTML = `
  <header class="hero"><div class="wrap">
    <h1 class="brand">MacCibo</h1>
    <p class="tag">Comida de casa, menú de la semana</p>
    <label class="search">${I.search}<input id="q" type="search" placeholder="Buscar plato o ingrediente" value="${esc(query)}" autocomplete="off" enterkeyhint="search"><button class="clr" id="clr" aria-label="Borrar búsqueda" ${query ? "" : "hidden"}>${I.x}</button></label>
  </div></header>
  <div class="wrap">
    <a class="today" href="#semana">
      <div class="th2">${I.cal}</div>
      <div><small>Hoy en el menú</small>${hoy.c || hoy.n ? `<b>${hoy.c ? esc(slotName(hoy.c)) : "Comida sin decidir"}</b><b class="n">${hoy.n ? esc(slotName(hoy.n)) : "Cena sin decidir"}</b>` : `<b>Aún no hay menú esta semana</b><em>Toca para montarlo en un minuto</em>`}</div>
      <span class="go">${I.chev}</span></a>
    <div id="cats">
      <div class="sect"><h2>Capítulos</h2><span>${DB.recetas.length} platos</span></div>
      <div class="chips">${cats.map(c => `<a class="chipcat" href="#c-${slug(c)}">${esc(c)} <small>${DB.recetas.filter(r => r.categoria === c).length}</small></a>`).join("")}</div>
    </div>
    <div class="filters" id="gf">${[["", "Todo"], ...Object.entries(GR).map(([k, v]) => [k, v[0] + " " + v[1]]), ["ligero", "🌙 Ligero"]].map(([k, l]) => `<button class="pill" data-g="${k}" aria-pressed="${grupo === k}">${l}</button>`).join("")}</div>
    <div class="sect"><h2 id="lt">Todos los platos</h2></div>
    <ul class="rows" id="list"></ul>
  </div>`;
  const q = $("#q"), clr = $("#clr");
  const paint = () => {
    const t = norm(query.trim());
    const list = DB.recetas.filter(r => (!grupo || (grupo === "ligero" ? ligero(r) && r.tipo === "plato" : (r.grupos || []).includes(grupo))) &&
      (!t || norm([r.apodo || "", r.titulo, r.descripcion, r.categoria, ...r.ingredientes.map(x => x.nombre || "")].join(" ")).includes(t)))
      .sort((a, b) => nm(a).localeCompare(nm(b), "es"));
    $("#cats").hidden = !!t; clr.hidden = !t;
    $("#lt").textContent = t || grupo ? `${list.length} plato${list.length === 1 ? "" : "s"}` : "Todos los platos";
    $("#list").innerHTML = list.length ? list.map(rowHtml).join("") : `<li class="empty">Nada con «${esc(query)}». Prueba con un ingrediente.</li>`;
  };
  q.addEventListener("input", () => { query = q.value; paint(); });
  clr.onclick = e => { e.preventDefault(); query = ""; q.value = ""; paint(); q.focus(); };
  $$("#gf [data-g]").forEach(b => b.onclick = () => { grupo = b.dataset.g; $$("#gf [data-g]").forEach(x => x.setAttribute("aria-pressed", x === b)); paint(); });
  paint();
}
const rowHtml = r => `<li><a class="row" href="#r-${r.id}"><div class="th">${art(r)}</div><div><b>${esc(nm(r))}</b><small>${r.apodo ? esc(r.titulo) + " · " : ""}${esc(r.tiempo)}</small>${r.kcal ? `<span class="nut">${nut(r)}${r.especial ? ` · <i class="star">★ especial</i>` : ""}</span>` : ""}</div><span class="go">${I.chev}</span></a></li>`;

/* ---------- capítulo ---------- */
function renderFeed(cat) {
  const cats = DB.categorias.filter(c => DB.recetas.some(r => r.categoria === c));
  const rs = DB.recetas.filter(r => r.categoria === cat);
  $("#view").innerHTML = `
  <div class="pills"><a class="circ back" href="#" aria-label="Volver a la portada">${I.back}</a>
    <div class="pillrow" id="pr">${cats.map(c => `<a class="pill" href="#c-${slug(c)}" aria-pressed="${c === cat}">${esc(c)}</a>`).join("")}</div></div>
  <div class="wrap"><div class="sect"><h2>${esc(cat)}</h2><span>${rs.length} platos</span></div>
  <div class="grid">${rs.map(r => `
    <a class="gcard" href="#r-${r.id}"><div class="art">${art(r)}</div>
      <div class="gtx">${r.apodo ? `<small>${esc(r.titulo)}</small>` : ""}<b>${esc(nm(r))}</b>
      <span class="nut">${nut(r)}</span></div></a>`).join("")}</div></div>`;
  $("#pr [aria-pressed=true]")?.scrollIntoView({ inline: "center", block: "nearest" });
}

/* ---------- ficha ---------- */
function renderRecipe(r) {
  const n = S.srv[r.id] ?? r.raciones, k = r.fija ? 1 : n / r.raciones;
  const tk = new Set(S.ticks[r.id] || []);
  const tab = tabMem[r.id] || "ing";
  const timed = r.pasos.reduce((a, s) => a + (s.seg || 0), 0);
  const tabs = [["ing", "Ingredientes"], ["pas", "Pasos"], ["mar", "Maridaje"], ["not", "Notas"]].filter(([t]) => t !== "mar" || r.maridaje).filter(([t]) => t !== "not" || r.notas?.length);
  let body = "";
  if (tab === "ing") {
    let open = false;
    r.ingredientes.forEach((x, i) => {
      if (x.seccion) { if (open) body += "</ul>"; body += `<p class="sub">${esc(x.seccion)}</p><ul class="ing">`; open = true; return; }
      if (!open) { body += `<ul class="ing">`; open = true; }
      body += `<li><button data-ing="${i}" aria-pressed="${tk.has(i)}"><span class="box">${I.check}</span><span class="q">${esc(x.cant == null ? "" : fmtAmt(x.cant * k, x.ud))}</span><span class="nm">${esc(x.nombre)}</span></button></li>`;
    });
    if (open) body += "</ul>";
    body += `<div class="tools"><button class="btn" id="addc">${S.compra[r.id] ? I.check + " En la compra" : I.plus + (tk.size ? ` Añadir ${tk.size} a la compra` : " Añadir todo a la compra")}</button>${tk.size ? `<button class="btn" id="untick">Desmarcar todo</button>` : ""}</div>`;
  } else if (tab === "pas") {
    body = `<ol class="steps">${r.pasos.map((s, i) => `<li><button data-step="${i}"><b>${esc(s.titulo)}</b><span>${esc(s.texto)}</span>${s.seg ? `<span class="tb">${I.clock} ${fmtDur(s.seg)}</span>` : ""}</button></li>`).join("")}</ol>`;
  } else if (tab === "mar") {
    const m = r.maridaje;
    body = `<article class="wine"><span class="tp">${esc(m.tipo)}</span><h3>${esc(m.vino)}</h3><p>${esc(m.porque)}</p>${m.alt ? `<p class="alt"><b>También va:</b> ${esc(m.alt)}</p>` : ""}</article>
    <div class="tools"><button class="btn" id="addv">${S.vinos[r.id] ? I.check + " Vino en la compra" : I.plus + " Añadir el vino a la compra"}</button></div>`;
  } else {
    body = `<ul class="notes">${r.notas.map(t => `<li>${esc(t)}</li>`).join("")}</ul>`;
  }
  $("#view").innerHTML = `
  <header class="dhero"><div class="art">${art(r, true)}</div>
    <div class="dtop"><button class="circ" id="back" aria-label="Volver">${I.back}</button>
      <button class="circ line ${S.compra[r.id] ? "on" : ""}" id="addtop" aria-label="Añadir a la compra">${S.compra[r.id] ? I.check : I.plus}</button></div>
    <div class="dcap"><a class="kick" href="#c-${slug(r.categoria)}">${esc(r.categoria)}</a><h1>${esc(nm(r))}</h1>${r.apodo ? `<div class="real">${esc(r.titulo)}</div>` : ""}<p>${esc(r.descripcion)}</p></div>
  </header>
  <div class="wrap"><div class="facts">
    <span class="chip">${I.clock} ${esc(r.tiempo)}</span>
    ${r.fija ? `<span class="chip">${I.people} ${esc(r.unidad)}</span>` :
    `<span class="chip stepper" aria-label="Raciones">${I.people}<button id="minus" aria-label="Menos">−</button><output>${n}</output><button id="plus" aria-label="Más">+</button><span>${esc(r.unidad)}</span></span>`}
    ${r.kcal ? `<span class="chip nutc">${I.bolt} ${nut(r)} por ${r.porcion ? "porción" : "ración"}</span>` : ""}
    ${(r.grupos || []).map(g => GR[g] ? `<span class="chip">${GR[g][0]} ${GR[g][1]}</span>` : "").join("")}
    ${r.especial ? `<span class="chip star">★ Del Macarronomicón</span>` : ""}
  </div></div>
  <nav class="seg"><div class="in" role="tablist">${tabs.map(([t, l]) => `<button role="tab" data-tab="${t}" aria-selected="${t === tab}">${l}</button>`).join("")}</div></nav>
  <section class="panel">${body}</section>`;
  if (!$(".cookbar")) {
    const bar = document.createElement("div"); bar.className = "cookbar";
    bar.innerHTML = `<div class="in"><button class="btn gold" id="cookgo">${I.flame} Modo cocina</button><button class="btn" id="menuR" aria-label="Al menú">${I.cal}</button><button class="btn" id="shareR" aria-label="Compartir">${I.share}</button></div>`;
    document.body.appendChild(bar);
  }
  $("#cookgo").onclick = () => openCook(r.id, 0);
  $("#menuR").onclick = () => pickDay(r.id);
  $("#shareR").onclick = () => shareText(`${nm(r)}\n${location.href.split("#")[0]}#r-${r.id}`, nm(r));
  $("#back").onclick = () => history.length > 1 ? history.back() : go("c-" + slug(r.categoria));
  const add = () => { toggleCompra(r.id); renderRecipe(r); };
  $("#addtop").onclick = add; $("#addc") && ($("#addc").onclick = add);
  if (!r.fija) {
    $("#minus").onclick = () => { S.srv[r.id] = Math.max(1, n - 1); if (S.compra[r.id]) S.compra[r.id] = S.srv[r.id]; save(); renderRecipe(r); };
    $("#plus").onclick = () => { S.srv[r.id] = n + 1; if (S.compra[r.id]) S.compra[r.id] = S.srv[r.id]; save(); renderRecipe(r); };
  }
  $$(".seg [data-tab]").forEach(b => b.onclick = () => { tabMem[r.id] = b.dataset.tab; const y = $(".seg").offsetTop; renderRecipe(r); if (scrollY > y) scrollTo(0, $(".seg").offsetTop); });
  $$("[data-ing]").forEach(b => b.onclick = () => { const i = +b.dataset.ing; tk.has(i) ? tk.delete(i) : tk.add(i); S.ticks[r.id] = [...tk];
    // Si la receta ya está en la compra, la selección manda: marcados = solo esos; ninguno = todos
    if (S.compra[r.id]) { if (tk.size) S.compraSel[r.id] = [...tk]; else delete S.compraSel[r.id]; }
    save(); const y = scrollY; renderRecipe(r); scrollTo(0, y); });
  $("#untick") && ($("#untick").onclick = () => { delete S.ticks[r.id]; delete S.compraSel[r.id]; save(); renderRecipe(r); });
  $$("[data-step]").forEach(b => b.onclick = () => openCook(r.id, +b.dataset.step));
  $("#addv") && ($("#addv").onclick = () => { toggleVino(r.id); renderRecipe(r); });
}

/* ---------- Semana: menú y planificador ---------- */
const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const SLOTS = [["c", "Comida"], ["n", "Cena"]];
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fromYmd = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addD = (s, n) => { const d = fromYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const mondayOf = s => addD(s, -((fromYmd(s).getDay() + 6) % 7));
const today = () => ymd(new Date());
const weekKey = off => addD(mondayOf(today()), 7 * off);
const fmtDay = s => fromYmd(s).toLocaleDateString("es-ES", { day: "numeric", month: "short" }).replace(".", "");
const isTxt = v => typeof v === "string" && v.startsWith("txt:");
const slotName = v => isTxt(v) ? v.slice(4) : byId[v] ? nm(byId[v]) : "";
function todayPlan() {
  const t = today(), w = S.sem[mondayOf(t)] || {}, i = (fromYmd(t).getDay() + 6) % 7;
  return { c: w[i + "c"], n: w[i + "n"] };
}
const planable = r => r.tipo === "plato";

// Complementos para cuadrar el día (proteína, verdura y fruta)
const EXTRAS = {
  ens: { t: "Ensalada verde con tomate", kcal: 60, prot: 2 },
  fru: { t: "Fruta de postre", kcal: 70, prot: 1 },
  sky: { t: "Postre: skyr o queso batido 0% (250 g)", kcal: 150, prot: 25 },
  atu: { t: "+ lata de atún al natural", kcal: 100, prot: 22 },
  pol: { t: "+ 100 g de pechuga a la plancha", kcal: 120, prot: 24 },
  hue: { t: "+ 1 huevo duro", kcal: 75, prot: 6 },
  pan: { t: "1 rebanada de pan integral", kcal: 80, prot: 3 }
};
const OBJ = { kcal: 1350, prot: 100 };
const dayTot = (w, i) => {
  const xs = (w[i + "x"] || []).map(k => EXTRAS[k]).filter(Boolean);
  const rs = [byId[w[i + "c"]], byId[w[i + "n"]]].filter(Boolean);
  return { kcal: [...rs, ...xs].reduce((a, r) => a + r.kcal, 0), prot: [...rs, ...xs].reduce((a, r) => a + r.prot, 0), n: rs.length };
};
// Recalcula los complementos de un día para acercarlo a ~1.350 kcal y ≥100 g de proteína
function fitExtras(w, i) {
  const rs = [byId[w[i + "c"]], byId[w[i + "n"]]].filter(Boolean);
  delete w[i + "x"];
  if (!rs.length) return;
  const x = [];
  let kcal = rs.reduce((a, r) => a + r.kcal, 0), prot = rs.reduce((a, r) => a + r.prot, 0);
  const add = k => { x.push(k); kcal += EXTRAS[k].kcal; prot += EXTRAS[k].prot; };
  if (!rs.some(r => (r.grupos || []).includes("verdura"))) add("ens");
  for (const k of ["atu", "pol", "hue", "sky"]) { if (prot >= OBJ.prot - 3) break; if (kcal + EXTRAS[k].kcal <= OBJ.kcal + 120) add(k); }
  if (kcal < OBJ.kcal - 80) add("fru");
  if (kcal < OBJ.kcal - 80) add("pan");
  if (x.length) w[i + "x"] = x;
}

function weekStats(w) {
  const ids = Object.entries(w).filter(([k, v]) => !k.endsWith("x") && byId[v]).map(([, v]) => v);
  const cnt = g => ids.filter(id => (byId[id].grupos || []).includes(g)).length;
  const reps = Object.entries(ids.reduce((a, id) => (a[id] = (a[id] || 0) + 1, a), {})).filter(([, n]) => n > 1).map(([id]) => nm(byId[id]));
  const dias = [...Array(7).keys()].filter(i => byId[w[i + "c"]] || byId[w[i + "n"]]);
  const kc = dias.length ? Math.round(dias.reduce((a, i) => a + dayTot(w, i).kcal, 0) / dias.length) : 0;
  const pr = dias.length ? Math.round(dias.reduce((a, i) => a + dayTot(w, i).prot, 0) / dias.length) : 0;
  return { n: ids.length, pescado: cnt("pescado"), legumbre: cnt("legumbre"), carne: cnt("carne"), ave: cnt("ave"), huevo: cnt("huevo"), verdura: cnt("verdura"), reps, kc, pr };
}

// Propone la semana: cada día una comida y una cena que, con sus complementos, sumen ~1.350 kcal y ≥100 g de proteína,
// con variedad (3 pescados, 2-3 legumbres, poca carne roja, cenas ligeras, verdura a diario) y sin repetir
function slotScore(r, w, i, cena) {
  const s = weekStats(w), g = r.grupos || [];
  const used = Object.entries(w).filter(([k, v]) => !k.endsWith("x") && v === r.id).length;
  let sc = 0;
  if (used) sc -= 8;
  if (r.especial) sc -= (i >= 5 && !cena) ? 0.5 : 3;
  if (g.includes("pescado")) sc += s.pescado < 3 ? 2 : -2.5;
  if (g.includes("legumbre")) sc += cena ? -3 : s.legumbre < 3 ? 2.5 : -1;
  if (g.includes("carne")) sc += s.carne >= 2 ? -3 : 0;
  if (g.includes("ave")) sc += s.ave >= 3 ? -2 : 0.3;
  if (g.includes("huevo")) sc += s.huevo >= 2 ? -3 : cena ? 0.8 : 0;
  if (g.includes("verdura")) sc += 0.8;
  if (cena) { if (r.kcal > 480) sc -= 4; } else { if (r.kcal < 330) sc -= 2; if (r.kcal > 850) sc -= 3; }
  if (r.prot < 15) sc -= 1.5; else if (r.prot >= 30) sc += 0.6;
  return sc;
}
function autoPlan(w) {
  const pool = DB.recetas.filter(planable);
  const comidas = pool.filter(r => r.kcal >= 330), cenas = pool.filter(r => r.kcal <= 480);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  for (let i = 0; i < 7; i++) {
    const hasC = !!w[i + "c"], hasN = !!w[i + "n"];
    if (hasC && hasN) { fitExtras(w, i); continue; }
    let best = null;
    for (let t = 0; t < 260; t++) {
      const c = hasC ? null : pick(comidas), n = hasN ? null : pick(cenas);
      if (c && n && c.id === n.id) continue;
      const tmp = { ...w }; if (c) tmp[i + "c"] = c.id; if (n) tmp[i + "n"] = n.id;
      fitExtras(tmp, i);
      const tot = dayTot(tmp, i);
      let sc = (c ? slotScore(c, w, i, false) : 0) + (n ? slotScore(n, w, i, true) : 0) + Math.random() * 1.5;
      sc -= Math.abs(tot.kcal - OBJ.kcal) / 35 + Math.max(0, OBJ.prot - tot.prot) / 3 + (tmp[i + "x"] || []).length * 0.9;
      if (!best || sc > best.sc) best = { sc, c, n };
    }
    if (best?.c) w[i + "c"] = best.c.id;
    if (best?.n) w[i + "n"] = best.n.id;
    fitExtras(w, i);
  }
}

function renderSemana() {
  const mon = weekKey(wkOff), w = (S.sem[mon] ||= {});
  S.auto ??= {};
  if (wkOff >= 0 && !Object.keys(w).length && !S.auto[mon]) { autoPlan(w); S.auto[mon] = true; save(); setTimeout(() => toast("Semana propuesta: cámbiala a tu gusto"), 300); }
  const st = weekStats(w);
  const ok = (v, t) => `<span class="${v >= t ? "ok" : "low"}">${v}/${t}</span>`;
  const t = today();
  $("#view").innerHTML = `<header class="phead"><div class="wrap"><h1>La semana</h1><p>Elige comida y cena; la compra sale sola.</p></div></header>
  <div class="wrap">
    <div class="wknav"><button class="circ" id="wprev" aria-label="Semana anterior">${I.back}</button>
      <b>${fmtDay(mon)} – ${fmtDay(addD(mon, 6))}${wkOff === 0 ? " · esta semana" : wkOff === 1 ? " · la que viene" : ""}</b>
      <button class="circ" id="wnext" aria-label="Semana siguiente" style="transform:scaleX(-1)">${I.back}</button></div>
    <div class="sumcard">
      <div class="sumrow"><span>🐟 Pescado ${ok(st.pescado, 3)}</span><span>🫘 Legumbre ${ok(st.legumbre, 2)}</span><span>🥚 Huevo ${st.huevo}</span><span>🥩 Carne ${st.carne > 2 ? `<span class="low">${st.carne}</span>` : st.carne}</span></div>
      <div class="sumnut">Objetivo comida + cena: <b>~1.350 kcal</b> y <b>100 g de proteína</b>${st.n ? ` · Media: <b>${st.kc} kcal</b> y <b>${st.pr} g</b>` : ""}</div>
      ${st.reps.length ? `<div class="warn">Se repite: ${st.reps.map(esc).join(", ")}</div>` : ""}
      <div class="sumbtns"><span class="chip stepper">${I.people}<button id="cdn" aria-label="Menos">−</button><output>${S.com}</output><button id="cup" aria-label="Más">+</button><span>en casa</span></span>
        <button class="btn" id="auto">${I.spark} Proponer</button></div>
    </div>
    <div class="days">${DIAS.map((d, i) => { const ds = addD(mon, i); return `
      <section class="day ${ds === t ? "is-today" : ""}"><h3>${d} <small>${fmtDay(ds)}</small></h3>
      ${SLOTS.map(([k, l]) => { const v = w[i + k], r = byId[v]; return `
        <button class="slot ${v ? "full" : ""}" data-slot="${i + k}"><small>${l}</small>
          ${v ? `<b>${esc(slotName(v))}</b>${r ? `<span class="nut">${r.apodo ? `<span class="rt">${esc(r.titulo)}</span>` : ""}${nut(r)}</span>` : `<span class="nut">Plato libre</span>`}` : `<span class="add">${I.plus} Elegir</span>`}
        </button>`; }).join("")}
      ${(w[i + "x"] || []).length ? `<div class="extras">${w[i + "x"].map(k => `<span>➕ ${esc(EXTRAS[k].t)}</span>`).join("")}</div>` : ""}
      ${(() => { const t = dayTot(w, i); if (!t.n) return ""; const okd = t.kcal >= 1200 && t.kcal <= 1500 && t.prot >= 95; return `<div class="dtot ${okd ? "ok" : "low"}">Total: ${t.kcal} kcal · ${t.prot} g proteína</div>`; })()}
      </section>`; }).join("")}</div>
    <div class="cta"><button class="btn gold" id="tocart">${I.cart} A la compra</button><button class="btn gold green" id="tofit">${I.share} A Oscar Fit</button></div>
    <div class="tools" style="margin:4px 0 10px"><button class="btn" id="wclear">Vaciar semana</button></div>
  </div>`;
  const re = () => { const y = scrollY; save(); renderSemana(); scrollTo(0, y); };
  $("#wprev").onclick = () => { wkOff--; renderSemana(); };
  $("#wnext").onclick = () => { wkOff++; renderSemana(); };
  $("#cdn").onclick = () => { S.com = Math.max(1, S.com - 1); re(); };
  $("#cup").onclick = () => { S.com++; re(); };
  $("#auto").onclick = () => { autoPlan(w); re(); toast("Huecos rellenos y días cuadrados"); };
  $("#wclear").onclick = () => { S.sem[mon] = {}; S.auto[mon] = true; re(); };
  $$("[data-slot]").forEach(b => b.onclick = () => openPicker(mon, b.dataset.slot));
  $("#tofit").onclick = async () => {
    const d = {};
    for (const [k, v] of Object.entries(w)) {
      if (k.endsWith("x")) continue;
      if (isTxt(v)) d[k] = { t: v.slice(4) };
      else if (byId[v]) { const r = byId[v]; d[k] = { t: r.titulo, a: r.apodo || "", kcal: r.kcal, prot: r.prot, id: r.id }; }
    }
    for (let i = 0; i < 7; i++) {
      const xs = (w[i + "x"] || []).map(k => EXTRAS[k]).filter(Boolean); if (!xs.length) continue;
      const k = d[i + "n"]?.kcal != null ? i + "n" : d[i + "c"]?.kcal != null ? i + "c" : null; if (!k) continue;
      d[k] = { ...d[k], t: d[k].t + " + " + xs.map(x => x.t.replace(/^\+ |^Postre: /, "")).join(" + "), kcal: d[k].kcal + xs.reduce((a, x) => a + x.kcal, 0), prot: d[k].prot + xs.reduce((a, x) => a + x.prot, 0) };
    }
    if (!Object.keys(d).length) { toast("La semana está vacía"); return; }
    const code = "MACCIBO-MENU:" + btoa(unescape(encodeURIComponent(JSON.stringify({ v: 1, mon, d }))));
    try { await navigator.clipboard.writeText(code); toast("Menú copiado. En Oscar Fit: Hoy → Pegar menú de MacCibo"); }
    catch (e) { sheetText(code); }
  };
  $("#tocart").onclick = () => {
    const ids = Object.values(w).filter(v => byId[v]);
    if (!ids.length) { toast("La semana está vacía"); return; }
    ids.forEach(id => { const r = byId[id]; S.compra[id] = r.fija ? 1 : (S.compra[id] || 0) + S.com; delete S.compraSel[id]; });
    save(); updBadge(); toast(`${ids.length} platos a la compra`, "Ver", () => go("compra"));
  };
}

function openPicker(mon, key) {
  const w = S.sem[mon] ||= {}, cena = key.endsWith("n");
  let q = "", g = cena ? "ligero" : "";
  const d = DIAS[+key[0]], l = cena ? "cena" : "comida";
  const sh = sheet(`<h3>${d} · ${l}</h3>
    <label class="search small">${I.search}<input id="pq" type="search" placeholder="Buscar plato" autocomplete="off"></label>
    <div class="filters in-sheet" id="pg">${[["", "Todo"], ["ligero", "🌙 Ligero"], ...Object.entries(GR).map(([k, v]) => [k, v[0] + " " + v[1]])].map(([k, x]) => `<button class="pill" data-pg="${k}" aria-pressed="${g === k}">${x}</button>`).join("")}</div>
    <ul class="rows pick" id="pl"></ul>
    <div class="tools"><button class="btn" id="ptxt">✏️ Otra cosa</button>${w[key] ? `<button class="btn" id="pdel">Quitar</button>` : ""}${byId[w[key]] ? `<a class="btn" href="#r-${w[key]}">Ver receta</a>` : ""}</div>`);
  const paint = () => {
    const t = norm(q.trim());
    const list = DB.recetas.filter(r => planable(r) && (!g || (g === "ligero" ? ligero(r) : (r.grupos || []).includes(g))) &&
      (!t || norm([r.apodo || "", r.titulo, ...r.ingredientes.map(x => x.nombre || "")].join(" ")).includes(t)))
      .sort((a, b) => (a.especial - b.especial) || nm(a).localeCompare(nm(b), "es"));
    $("#pl", sh.el).innerHTML = list.map(r => `<li><button class="row" data-pick="${r.id}" aria-pressed="${w[key] === r.id}"><div class="th">${art(r)}</div><div><b>${esc(nm(r))}</b><span class="nut">${nut(r)}${r.especial ? ` · <i class="star">★</i>` : ""}</span></div></button></li>`).join("") || `<li class="empty">Nada por aquí.</li>`;
    $$("[data-pick]", sh.el).forEach(b => b.onclick = () => { w[key] = b.dataset.pick; fitExtras(w, +key[0]); save(); sh.close(); renderSemana(); });
  };
  $("#pq", sh.el).oninput = e => { q = e.target.value; paint(); };
  $$("[data-pg]", sh.el).forEach(b => b.onclick = () => { g = b.dataset.pg; $$("[data-pg]", sh.el).forEach(x => x.setAttribute("aria-pressed", x === b)); paint(); });
  $("#ptxt", sh.el).onclick = () => { const v = prompt("¿Qué hay? (sobras, comida fuera…)", isTxt(w[key]) ? w[key].slice(4) : ""); if (v && v.trim()) { w[key] = "txt:" + v.trim(); fitExtras(w, +key[0]); save(); sh.close(); renderSemana(); } };
  $("#pdel", sh.el) && ($("#pdel", sh.el).onclick = () => { delete w[key]; fitExtras(w, +key[0]); save(); sh.close(); renderSemana(); });
  paint();
}

// Desde la ficha: elegir día de esta semana o la siguiente
function pickDay(id) {
  const r = byId[id];
  const wk = off => { const mon = weekKey(off), w = S.sem[mon] || {};
    return `<p class="sub">${off ? "La semana que viene" : "Esta semana"}</p><div class="dgrid">${DIAS.map((d, i) => SLOTS.map(([k, l]) => `<button class="dbtn ${w[i + k] ? "busy" : ""}" data-dk="${off}|${i}${k}"><b>${d.slice(0, 3)}</b><small>${l}${w[i + k] ? " ·" : ""}</small></button>`).join("")).join("")}</div>`; };
  const sh = sheet(`<h3>${esc(nm(r))} al menú</h3><p class="mut">Los días con punto ya tienen plato: se cambiaría.</p>${wk(0)}${wk(1)}`);
  $$("[data-dk]", sh.el).forEach(b => b.onclick = () => { const [off, key] = b.dataset.dk.split("|"); const mon = weekKey(+off); (S.sem[mon] ||= {})[key] = id; fitExtras(S.sem[mon], +key[0]); save(); sh.close(); toast(`Al menú: ${DIAS[+key[0]]}, ${key.endsWith("c") ? "comida" : "cena"}`, "Ver", () => { wkOff = +off; go("semana"); }); });
}

/* ---------- Despensa ---------- */
const STOP = new Set("de del la el los las en con para o y a al sin un una unos unas muy mas bien parte blanca blanco picado picada picados picadas fino fina finos finas grande grandes mediana mediano medianas medianos pequena pequeno pequenas entero enteros entera trozos trozo tiras dados dado rodajas rodaja laminados laminado rallado rallada opcional cocido cocida frio fria fresco fresca frescos frescas limpia limpio limpias limpios gruesas gruesos gruesa grueso molida molido seco seca secos secas dulce para cada otra otro ver notas valen gajos juliana hojas hoja dientes diente rama pizca unas cucharadita cda cdta agua sal pimienta aceite oliva virgen extra suave normal congelados escurridos conserva lonchas pelado pelada pelados repartida usos uso mitad todo pieza moreno morena negra negro pequenos rallados ralladas trigo vera verde verdes salsa redondo polvo carne caldo jerez girasol neutro tipo media medio sueltas suelto cebolletas ajetes algodon amarilla amarillas venda cuerda cocina pala semola".split(" "));
// Singular para juntar "tomate" y "tomates", "limón" y "limones", "nuez" y "nueces"
const sing = n => n.length > 4 && n.endsWith("ces") ? n.slice(0, -3) + "z" : n.length > 5 && /[lnrdj]es$/.test(n) ? n.slice(0, -2) : n.length > 4 && n.endsWith("s") && !n.endsWith("us") ? n.slice(0, -1) : n;
// Palabras que no son ingredientes: colores, tamaños, cortes, estados, marcas, verbos de cocina...
const STOP2 = new Set("rojo italiano maduro piel tinto gordo gorda lamina plano plana algo alimentario ahumado ahumada caliente casero casera chorrito cuarto escurrido escurrida espina grano grasa gusto mixto mixta pastilla picante punta taco taquito agrio agria anterior barra bola bolita bote brote catalan catalana chascada corazon corteza crudo cuscurro desde enteras escamada fuerza germen grana griego hasta hebra hilo lata miga natural noche olor padano placa poco ramillete ramita rebanada recien reggiano remojo reserva riojano semicurado sodico telilla temporada trasero truco iberico serrano blanca tierno tierna largo larga corto corta mercadona gasa cana panza sultana risotto arborio carnaroli bomba york".split(" "));
// Se quedan aunque acaben como un verbo o un participio
const KEEP = new Set("pescado azucar ensalada mermelada granada empanada helado caviar".split(" "));
const ALIAS = { parmigiano: "parmesano" };
const notIng = n => !KEEP.has(n) && (/(ar|er|ir)$/.test(n) || /(ado|ada|ido|ida|ito|ita)$/.test(n));
const tokensOf = name => name.toLowerCase().replace(/\(.*?\)/g, " ").split(/[^a-záéíóúüñ]+/).filter(w => { const n = norm(w), k = sing(n); return w.length > 3 && !STOP.has(n) && !STOP.has(k) && !STOP2.has(k) && !notIng(k); });
function renderDespensa() {
  const count = {}, label = {};
  DB.recetas.forEach(r => new Set(r.ingredientes.flatMap(x => x.nombre ? tokensOf(x.nombre) : []).map(w => { const n = ALIAS[sing(norm(w))] || sing(norm(w)); if (!label[n] || w.length < label[n].length) label[n] = w; return n; })).forEach(n => count[n] = (count[n] || 0) + 1));
  const top = Object.entries(count).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 48).map(([n]) => label[n]).sort((a, b) => a.localeCompare(b, "es"));
  const scored = pantry.length ? DB.recetas.map(r => {
    const names = r.ingredientes.filter(x => x.nombre).map(x => norm(x.nombre));
    const hit = pantry.filter(p => { const q = norm(p), k = sing(q); return names.some(n => n.includes(q) || n.includes(k)); });
    return { r, hit };
  }).filter(o => o.hit.length).sort((a, b) => b.hit.length - a.hit.length || nm(a.r).localeCompare(nm(b.r), "es")) : [];
  $("#view").innerHTML = `<header class="phead"><div class="wrap"><h1>La nevera</h1><p>Dime qué tienes y te digo qué cocinar.</p></div></header>
  <div class="wrap">
    <label class="search" style="margin-top:18px">${I.search}<input id="pin" type="search" placeholder="Añade un ingrediente y pulsa intro" autocomplete="off" enterkeyhint="done"></label>
    ${pantry.length ? `<div class="tags">${pantry.map((p, i) => `<button class="tag2 x" data-rm="${i}">${esc(p)} ${I.x.replace('viewBox', 'width="14" height="14" viewBox')}</button>`).join("")}<button class="tag2" id="clrp">Limpiar</button></div>` : ""}
    ${pantry.length ? `<div class="sect"><h2>${scored.length ? `${scored.length} receta${scored.length > 1 ? "s" : ""}` : "Ninguna receta"}</h2><span>por coincidencias</span></div>
      <ul class="rows">${scored.map(({ r, hit }) => `<li><a class="row" href="#r-${r.id}"><div class="th">${art({ ...r, foto: null })}</div><div><b>${esc(nm(r))}</b><span class="hits">${hit.length} de ${pantry.length}</span><span class="match">Lleva ${hit.map(esc).join(", ")}</span></div><span class="go">${I.chev}</span></a></li>`).join("")}</ul>` : ""}
    <div class="sect"><h2>Ingredientes de los platos</h2><span>toca para filtrar</span></div>
    <div class="tags">${top.map(w => `<button class="tag2" data-w="${esc(w)}" aria-pressed="${pantry.includes(w)}">${esc(w)}</button>`).join("")}</div>
  </div>`;
  const pin = $("#pin");
  pin.addEventListener("keydown", e => { if (e.key === "Enter" && pin.value.trim()) { e.preventDefault(); const v = pin.value.trim().toLowerCase(); if (!pantry.includes(v)) pantry.push(v); renderDespensa(); $("#pin").focus(); } });
  $$("[data-w]").forEach(b => b.onclick = () => { const w = b.dataset.w; pantry = pantry.includes(w) ? pantry.filter(p => p !== w) : [...pantry, w]; const y = scrollY; renderDespensa(); scrollTo(0, y); });
  $$("[data-rm]").forEach(b => b.onclick = () => { pantry.splice(+b.dataset.rm, 1); renderDespensa(); });
  $("#clrp") && ($("#clrp").onclick = () => { pantry = []; renderDespensa(); });
}

/* ---------- Compra ---------- */
// Básicos de proteína y fruta para cada semana (los trucos para llegar a 120-140 g)
const FIJOS = [["Skyr o queso batido 0%", "7 tarrinas"], ["Huevos", "1 docena"], ["Claras de huevo", "1 brik"], ["Atún al natural", "6 latas"], ["Pavo o jamón cocido en lonchas gruesas", "200 g"], ["Fruta variada", "14 piezas"], ["Ensalada en bolsa", "3 bolsas"]];
function shopList() {
  const items = new Map();
  for (const [id, n] of Object.entries(S.compra)) {
    const r = byId[id]; if (!r) continue;
    const k = r.fija ? 1 : n / r.raciones, sel = S.compraSel[id] ? new Set(S.compraSel[id]) : null;
    r.ingredientes.forEach((x, i) => {
      if (!x.nombre || (sel && !sel.has(i))) return;
      const key = norm(x.nombre) + "|" + (x.ud || "");
      const it = items.get(key) || { nombre: x.nombre, ud: x.ud, cant: null, from: new Set(), key };
      if (x.cant != null) it.cant = (it.cant || 0) + x.cant * k;
      it.from.add(nm(r)); items.set(key, it);
    });
  }
  if (S.fijos) FIJOS.forEach(([n, c]) => { const key = "fijo|" + norm(n); items.set(key, { nombre: n, ud: null, cant: null, txt: c, from: new Set(["Básicos"]), key, fijo: true }); });
  for (const id of Object.keys(S.vinos)) {
    const r = byId[id]; if (!r?.maridaje) continue;
    const key = "vino|" + norm(r.maridaje.vino);
    const it = items.get(key) || { nombre: r.maridaje.vino, ud: null, cant: null, from: new Set(), key, vino: true };
    it.from.add(nm(r)); items.set(key, it);
  }
  return [...items.values()];
}
function renderCompra() {
  const ids = Object.keys(S.compra).filter(id => byId[id]);
  const vids = Object.keys(S.vinos).filter(id => byId[id]?.maridaje);
  const list = shopList(), done = new Set(S.shopTicks);
  const pend = list.filter(it => !done.has(it.key)), got = list.filter(it => done.has(it.key));
  const li = it => `<li><button data-k="${esc(it.key)}" aria-pressed="${done.has(it.key)}"><span class="box">${I.check}</span><span class="nm">${esc(it.nombre)}${it.fijo ? `<span class="from">Básico de la semana</span>` : it.from.size > 1 ? `<span class="from">${it.from.size} platos</span>` : ""}</span><span class="q">${esc(it.vino ? "1 botella" : it.txt ? it.txt : it.cant == null ? "" : fmtAmt(it.cant, it.ud))}</span></button></li>`;
  const any = ids.length || vids.length || S.fijos;
  $("#view").innerHTML = `<header class="phead"><div class="wrap"><h1>La compra</h1><p>${ids.length || vids.length ? "Ajusta las raciones y tacha según lo metas en el carro." : "Pasa la semana a la compra desde «Semana» o añade platos con el +."}</p></div></header>
  <div class="wrap">
    <label class="toggle"><input type="checkbox" id="fij" ${S.fijos ? "checked" : ""}><span>Incluir los básicos de la semana (skyr, huevos, atún, pavo, fruta…)</span></label>
    ${any ? `<div class="cart">${ids.map(id => { const r = byId[id]; return `<div class="citem"><a class="th" href="#r-${id}">${art({ ...r, foto: null })}</a><div><b>${esc(nm(r))}</b><small>${S.compraSel[id] ? `${S.compraSel[id].length} de ${r.ingredientes.filter(x => x.nombre).length} ingredientes` : esc(r.apodo ? r.titulo : r.unidad)}</small></div>
      ${r.fija ? `<button class="circ" data-del="${id}" aria-label="Quitar">${I.x}</button>` : `<span class="chip stepper"><button data-dn="${id}" aria-label="Menos">−</button><output>${S.compra[id]}</output><button data-up="${id}" aria-label="Más">+</button></span>`}</div>`; }).join("")}${vids.map(id => { const r = byId[id]; return `<div class="citem"><a class="th" href="#r-${id}">${art({ ...r, foto: null })}</a><div><b>${esc(r.maridaje.vino)}</b><small>Vino para ${esc(nm(r))}</small></div><button class="circ" data-delv="${id}" aria-label="Quitar">${I.x}</button></div>`; }).join("")}</div>
    <div class="cta"><button class="btn gold" id="copy">${I.copy} Copiar lista</button><button class="btn" id="share">${I.share} Compartir</button></div>
    <div class="shop"><div class="sect"><h2>Por comprar</h2><span>${pend.length}</span></div><ul class="ing">${pend.map(li).join("") || `<li class="empty">Todo en el carro.</li>`}</ul>
    ${got.length ? `<div class="sect"><h2>En el carro</h2><span>${got.length}</span></div><ul class="ing">${got.map(li).join("")}</ul>` : ""}</div>
    <div class="tools" style="margin:24px 0 10px"><button class="btn" id="empty">Vaciar la compra</button></div>`
    : `<p class="empty" style="padding-top:40px">La lista está vacía.</p><a class="btn gold full" href="#semana">Montar la semana</a>`}
  </div>`;
  const re = () => { const y = scrollY; renderCompra(); scrollTo(0, y); updBadge(); };
  $$("[data-k]").forEach(b => b.onclick = () => { const k = b.dataset.k; S.shopTicks = done.has(k) ? S.shopTicks.filter(x => x !== k) : [...S.shopTicks, k]; save(); re(); });
  $$("[data-dn]").forEach(b => b.onclick = () => { const id = b.dataset.dn; if (S.compra[id] <= 1) { delete S.compra[id]; delete S.compraSel[id]; } else S.compra[id]--; save(); re(); });
  $$("[data-up]").forEach(b => b.onclick = () => { S.compra[b.dataset.up]++; save(); re(); });
  $$("[data-del]").forEach(b => b.onclick = () => { delete S.compra[b.dataset.del]; delete S.compraSel[b.dataset.del]; save(); re(); });
  $$("[data-delv]").forEach(b => b.onclick = () => { delete S.vinos[b.dataset.delv]; save(); re(); });
  $("#fij").onchange = e => { S.fijos = e.target.checked; save(); re(); };
  if (!any) return;
  const text = () => "🛒 Lista de la compra\n" + [...ids.map(id => `· ${nm(byId[id])}${byId[id].fija ? "" : ` (${S.compra[id]} ${byId[id].unidad})`}`), ...vids.map(id => `· Vino: ${byId[id].maridaje.vino}`)].join("\n") + "\n\n" +
    pend.map(it => `- ${it.txt ? it.txt + " de " : it.cant == null ? "" : fmtAmt(it.cant, it.ud) + " de "}${it.nombre}`).join("\n");
  $("#copy").onclick = async () => { try { await navigator.clipboard.writeText(text()); toast("Lista copiada"); } catch (e) { sheetText(text()); } };
  $("#share").onclick = () => shareText(text(), "Lista de la compra");
  $("#empty") && ($("#empty").onclick = () => { S.compra = {}; S.compraSel = {}; S.vinos = {}; S.shopTicks = []; save(); re(); });
}
async function shareText(t, title) {
  if (navigator.share) { try { await navigator.share({ title, text: t }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(t); toast("Copiado"); } catch (e) { sheetText(t); }
}
function sheetText(t) { sheet(`<h3>Copia el texto</h3><textarea style="width:100%;height:50svh;background:#fff;color:#2b2622;border:1px solid #e6dccd;border-radius:12px;padding:12px;font:15px/1.5 var(--f)">${esc(t)}</textarea><button class="btn full" data-close style="margin-top:10px">Cerrar</button>`); }

/* ---------- Modo cocina ---------- */
const timers = {};
let cook = null, wake = null, actx = null;
const T = (id, i) => timers[id + ":" + i] ||= { total: byId[id].pasos[i].seg * 1000, left: byId[id].pasos[i].seg * 1000, endAt: 0, running: false, done: false };
async function lock() { try { if ("wakeLock" in navigator && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener?.("release", () => wake = null); } } catch (e) {} }
function unlock() { try { wake?.release(); } catch (e) {} wake = null; }
document.addEventListener("visibilitychange", () => { if (cook && document.visibilityState === "visible") lock(); });
function openCook(id, i) { cook = { id, i }; document.body.classList.add("cooking"); lock(); renderCook(); }
function closeCook() { cook = null; document.body.classList.remove("cooking"); unlock(); $("#cook").innerHTML = ""; }
function unlockAudio() { try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); actx.resume?.(); } catch (e) {} }
function beep() {
  try { if (actx) { const now = actx.currentTime; for (let k = 0; k < 4; k++) { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.0001, now + k * .45); g.gain.exponentialRampToValueAtTime(.45, now + k * .45 + .02); g.gain.exponentialRampToValueAtTime(0.0001, now + k * .45 + .35); o.connect(g).connect(actx.destination); o.start(now + k * .45); o.stop(now + k * .45 + .4); } } } catch (e) {}
  try { navigator.vibrate?.([300, 150, 300, 150, 300]); } catch (e) {}
}
function renderCook() {
  if (!cook) return;
  const r = byId[cook.id], s = r.pasos[cook.i], last = r.pasos.length - 1, key = cook.id + ":" + cook.i;
  const run = Object.entries(timers).filter(([k, t]) => (t.running || t.done) && k !== key);
  let tm = "";
  if (s.seg) { const t = T(r.id, cook.i);
    tm = `<div class="timer ${t.done ? "done" : ""}"><div class="clock" id="clock">${t.done ? "¡Listo!" : fmtClock(t.running ? t.endAt - Date.now() : t.left)}</div>
      <div class="tb2">${t.done ? `<button class="btn gold" id="tok">Vale</button>` : `<button class="btn gold" id="tgo">${t.running ? "Pausa" : t.left < t.total ? "Seguir" : "Empezar"}</button>`}<button class="btn" id="trs">Reiniciar</button></div></div>`; }
  $("#cook").innerHTML = `<div class="ck" role="dialog" aria-modal="true" aria-label="Modo cocina">
    <div class="ckh"><span class="t">${esc(nm(r))}</span><button class="btn" id="cki">${I.list} Ingredientes</button><button class="circ" id="ckx" aria-label="Cerrar">${I.x}</button></div>
    <div class="prog">${r.pasos.map((_, i) => `<i class="${i <= cook.i ? "on" : ""}"></i>`).join("")}</div>
    <div class="ckb"><div class="ckn">Paso ${cook.i + 1} de ${r.pasos.length}</div><h2 class="ckt">${esc(s.titulo)}</h2><p class="ckx">${esc(s.texto)}</p>${tm}</div>
    ${run.length ? `<div class="running">${run.map(([k, t]) => { const [rid, si] = k.split(":"); return `<button data-jump="${k}" class="${t.done ? "fin" : ""}">${esc(byId[rid].pasos[+si].titulo)} · <span data-rc="${k}">${t.done ? "listo" : fmtClock(t.endAt - Date.now())}</span></button>`; }).join("")}</div>` : ""}
    <div class="ckf"><button class="btn" id="prev" ${cook.i ? "" : "disabled"}>Anterior</button><button class="btn gold" id="next">${cook.i === last ? "Terminar" : "Siguiente"}</button></div></div>`;
  $("#ckx").onclick = closeCook;
  $("#cki").onclick = () => { const n = S.srv[r.id] ?? r.raciones, k = r.fija ? 1 : n / r.raciones;
    sheet(`<h3>Ingredientes${r.fija ? "" : ` · ${n} ${esc(r.unidad)}`}</h3><ul class="ing">${r.ingredientes.map(x => x.seccion ? `</ul><p class="sub">${esc(x.seccion)}</p><ul class="ing">` : `<li><button tabindex="-1" style="grid-template-columns:84px 1fr"><span class="q">${esc(x.cant == null ? "" : fmtAmt(x.cant * k, x.ud))}</span><span class="nm">${esc(x.nombre)}</span></button></li>`).join("")}</ul><button class="btn full" data-close style="margin-top:14px">Volver al paso</button>`); };
  $("#prev").onclick = () => { if (cook.i) { cook.i--; renderCook(); } };
  $("#next").onclick = () => { if (cook.i < last) { cook.i++; renderCook(); } else closeCook(); };
  $$("[data-jump]").forEach(b => b.onclick = () => { const [rid, si] = b.dataset.jump.split(":"); cook = { id: rid, i: +si }; renderCook(); });
  if (s.seg) { const t = T(r.id, cook.i);
    $("#tgo") && ($("#tgo").onclick = () => { unlockAudio(); if (t.running) { t.left = t.endAt - Date.now(); t.running = false; } else { t.endAt = Date.now() + t.left; t.running = true; } renderCook(); });
    $("#tok") && ($("#tok").onclick = () => { t.done = false; t.left = t.total; renderCook(); });
    $("#trs").onclick = () => { t.running = false; t.done = false; t.left = t.total; renderCook(); };
  }
}
setInterval(() => {
  let fired = null;
  for (const [k, t] of Object.entries(timers)) if (t.running && Date.now() >= t.endAt) { t.running = false; t.done = true; t.left = 0; fired = k; }
  if (fired) { beep(); const [rid, si] = fired.split(":"); if (cook) renderCook(); else toast(`${byId[rid].pasos[+si].titulo}: ¡tiempo!`, "Ver", () => openCook(rid, +si)); return; }
  if (!cook) return;
  const t = timers[cook.id + ":" + cook.i]; if (t?.running) { const c = $("#clock"); if (c) c.textContent = fmtClock(t.endAt - Date.now()); }
  $$("[data-rc]").forEach(sp => { const tt = timers[sp.dataset.rc]; if (tt?.running) sp.textContent = fmtClock(tt.endAt - Date.now()); });
}, 250);

/* ---------- arranque ---------- */
async function load() {
  try {
    const res = await fetch("recetas.json", { cache: "no-cache" });
    DB = await res.json();
  } catch (e) {
    $("#view").innerHTML = `<div class="boot"><p class="brand">MacCibo</p><p class="tag">No se pudo abrir el recetario. Revisa la conexión y vuelve a intentarlo.</p></div>`;
    return;
  }
  // Orden alfabético por el nombre que se ve (apodo o título), sin mirar tildes ni mayúsculas
  DB.recetas.sort((a, b) => nm(a).localeCompare(nm(b), "es", { sensitivity: "base" }));
  byId = Object.fromEntries(DB.recetas.map(r => [r.id, r]));
  for (const id of Object.keys(S.compra)) if (!byId[id]) delete S.compra[id];
  for (const id of Object.keys(S.compraSel)) if (!S.compra[id]) delete S.compraSel[id];
  for (const id of Object.keys(S.vinos)) if (!byId[id]?.maridaje) delete S.vinos[id];
  for (const w of Object.values(S.sem)) for (const k of Object.keys(w)) if (!k.endsWith("x") && !isTxt(w[k]) && !byId[w[k]]) delete w[k];
  updBadge(); route();
}
load();
if ("serviceWorker" in navigator) {
  const hadCtrl = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadCtrl && !reloaded && !cook) { reloaded = true; location.reload(); } });
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").then(reg => {
    reg.update().catch(() => {});
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
  }).catch(() => {}));
}
}
