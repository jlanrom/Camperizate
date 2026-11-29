(function () {
  "use strict";
  const P = window.PLACES, POIS = window.POIS, TOPICS = window.TOPICS, GEO = window.GEO;
  const STOPS = ["delhi", "agra", "jodhpur", "ranakpur", "udaipur"];
  const GLYPH = { fort: "🏰", tomb: "🕌", mosque: "🕌", temple: "🛕", palace: "👑", lake: "💧", park: "🌳", market: "🛍️", memorial: "🕯️", tower: "🗼" };
  const TYPE_ES = { fort: "Fortaleza", tomb: "Mausoleo", mosque: "Mezquita / santuario", temple: "Templo", palace: "Palacio", lake: "Agua", park: "Jardín", market: "Barrio / mercado", memorial: "Memorial", tower: "Minarete" };
  const CITY_HINT = { delhi: "la capital, a orillas del Yamuna", agra: "Uttar Pradesh, unos 200 km al sur de Delhi", jodhpur: "al borde del desierto de Thar, en Rajastán", ranakpur: "en un valle de los Aravalli, entre Jodhpur y Udaipur", udaipur: "en el sur de Rajastán, entre lagos" };
  const LEVELS = [[0, "Turista"], [80, "Viajero"], [200, "Explorador"], [400, "Cronista"], [700, "Maharajá del saber"]];
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- progreso (solo en este navegador) ---------- */
  const KEY = "mirador-india-v1";
  let S = { xp: 0, read: {}, seen: {}, quiz: {}, games: 0 };
  try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} renderXP(); };
  function addXP(n, why) { S.xp += n; save(); if (why) toast("+" + n + " XP · " + why); }
  function level() { let l = LEVELS[0]; for (const x of LEVELS) if (S.xp >= x[0]) l = x; return l; }
  function renderXP() { $("#xp").innerHTML = S.xp + " XP <small>· " + esc(level()[1]) + "</small>"; }

  let toastT;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2200); }

  /* ---------- mapa ---------- */
  let focusState = null;
  let game = null; // reto en curso
  const map = L.map("map", { zoomControl: false, minZoom: 4, maxZoom: 17, worldCopyJump: false, attributionControl: true })
    .setView(P.india.ll, 5);
  map.setMaxBounds([[-2, 55], [42, 105]]);
  L.control.zoom({ position: "bottomleft" }).addTo(map);
  map.attributionControl.setPrefix(false).addAttribution("Fronteras: Natural Earth");

  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const neighLayer = L.geoJSON(GEO.neigh, { interactive: false, style: () => ({ color: css("--line"), weight: 1, fillColor: css("--neigh"), fillOpacity: 1 }) }).addTo(map);
  const stateLayer = L.geoJSON(GEO.states, { style: stateStyle, onEachFeature: (f, l) => l.on("click", (e) => { if (!game) map.flyTo(e.latlng, Math.max(map.getZoom(), 6)); }) }).addTo(map);
  const riverLayer = L.geoJSON(GEO.rivers, { interactive: false, style: () => ({ color: css("--river"), weight: 1.6, opacity: .9 }) }).addTo(map);
  function stateStyle(f) {
    const on = focusState && f.properties.name === focusState;
    return { color: css("--ink-2"), weight: on ? 2 : .7, opacity: on ? .9 : .45, fillColor: on ? css("--land-hi") : css("--land"), fillOpacity: on ? .55 : 1 };
  }
  // Re-pintar al cambiar el tema
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const repaint = () => { neighLayer.setStyle(() => ({ color: css("--line"), weight: 1, fillColor: css("--neigh"), fillOpacity: 1 })); stateLayer.setStyle(stateStyle); riverLayer.setStyle(() => ({ color: css("--river"), weight: 1.6, opacity: .9 })); routeLine.setStyle({ color: css("--accent") }); };
  mq.addEventListener && mq.addEventListener("change", repaint);
  new MutationObserver(repaint).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // Teselas de OpenStreetMap si el entorno las permite (versión independiente); si no, solo el mapa vectorial.
  let tiles = null;
  (function tryTiles() {
    const img = new Image();
    img.onload = () => {
      tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { minZoom: 8, maxZoom: 19, opacity: .9,
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
    };
    img.src = "https://tile.openstreetmap.org/5/22/13.png";
  })();

  // Etiquetas de estado
  const stateLabels = L.layerGroup();
  GEO.states.features.forEach((f) => {
    const name = (window.STATE_INFO[f.properties.name] || [f.properties.name])[0];
    const c = L.geoJSON(f).getBounds().getCenter();
    if (["Delhi", "Chandigarh", "Lakshadweep", "Puducherry", "Dadra and Nagar Haveli and Daman and Diu", "Goa", "Sikkim", "Tripura"].includes(f.properties.name)) return;
    stateLabels.addLayer(L.marker(c, { interactive: false, icon: L.divIcon({ className: "", html: '<div class="state-label">' + esc(name) + "</div>", iconSize: [0, 0] }) }));
  });

  // Ruta del viaje
  const routeLine = L.polyline(STOPS.map((k) => P[k].ll), { color: css("--accent"), weight: 3, dashArray: "6 8", opacity: .9, interactive: false }).addTo(map);
  const cityMarkers = L.layerGroup().addTo(map);
  STOPS.forEach((k, i) => {
    const m = L.marker(P[k].ll, { icon: L.divIcon({ className: "", html: '<div class="city-pin"><i>' + (i + 1) + "</i><span>" + esc(P[k].name) + "</span></div>", iconSize: [0, 0] }) });
    m.on("click", () => { if (!game) goPlace(k); });
    cityMarkers.addLayer(m);
  });

  // Monumentos
  const poiLayer = L.layerGroup();
  const poiMarkers = {};
  POIS.forEach((p) => {
    const m = L.marker(p.ll, { title: p.name, icon: poiIcon(p, false), riseOnHover: true });
    m.on("click", () => { if (!game) openPoi(p.id, true); });
    poiMarkers[p.id] = m; poiLayer.addLayer(m);
  });
  const poiNames = L.layerGroup();
  POIS.forEach((p) => poiNames.addLayer(L.marker(p.ll, { interactive: false, icon: L.divIcon({ className: "", html: '<div class="poi-label">' + esc(p.name) + "</div>", iconSize: [0, 0] }) })));
  function poiIcon(p, sel) { return L.divIcon({ className: "", html: '<div class="poi-pin' + (sel ? " sel" : "") + '">' + GLYPH[p.type] + "</div>", iconSize: [0, 0] }); }

  function layerVisibility() {
    const z = map.getZoom();
    const show = (layer, on) => { if (on && !map.hasLayer(layer)) layer.addTo(map); if (!on && map.hasLayer(layer)) map.removeLayer(layer); };
    show(stateLabels, z >= 5 && z <= 7 && !game);
    show(poiLayer, z >= 10);
    show(poiNames, z >= 14);
    show(cityMarkers, z <= 13 || !!game);
  }

  /* ---------- geometría ---------- */
  function inRing(pt, ring) { let x = pt[0], y = pt[1], ins = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) ins = !ins; } return ins; }
  function inGeom(pt, g) { const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates; return polys.some((poly) => inRing(pt, poly[0]) && !poly.slice(1).some((h) => inRing(pt, h))); }
  function stateAt(ll) { const pt = [ll.lng, ll.lat]; const f = GEO.states.features.find((f) => inGeom(pt, f.geometry)); return f ? f.properties.name : null; }
  function neighAt(ll) { const pt = [ll.lng, ll.lat]; const f = GEO.neigh.features.find((f) => inGeom(pt, f.geometry)); return f ? f.properties.name : null; }
  function km(a, b) { const R = 6371, t = Math.PI / 180; const dLat = (b[0] - a[0]) * t, dLon = (b[1] - a[1]) * t; const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
  const fmtDist = (d) => d < 1 ? Math.round(d * 1000) + " m" : (d < 10 ? d.toFixed(1).replace(".", ",") : Math.round(d)) + " km";

  /* ---------- foco: qué estás mirando ---------- */
  let focus = { kind: "place", key: "india" }, poiSel = null, topicSel = "geo", tab = "explore";
  function computeFocus() {
    const c = map.getCenter(), z = map.getZoom(), ll = [c.lat, c.lng];
    if (z >= 8) {
      let best = null, bd = 1e9;
      STOPS.forEach((k) => { const d = km(ll, P[k].ll); if (d < bd) { bd = d; best = k; } });
      const lim = z >= 11 ? 40 : z >= 9 ? 70 : 45;
      if (best && bd < lim) return { kind: "place", key: best };
    }
    if (z >= 6) {
      const st = stateAt(c);
      if (st) { const k = window.STATE_KEY[st]; return k ? { kind: "place", key: k, state: st } : { kind: "state", state: st }; }
      const n = neighAt(c);
      if (n) return { kind: "foreign", name: n };
      return { kind: "sea" };
    }
    return { kind: "place", key: "india" };
  }
  function focusName(f) { return f.kind === "place" ? P[f.key].name : f.kind === "state" ? (window.STATE_INFO[f.state] || [f.state])[0] : f.kind === "foreign" ? f.name : "Océano Índico"; }
  function sameFocus(a, b) { return a.kind === b.kind && a.key === b.key && a.state === b.state && a.name === b.name; }

  function onMove() {
    layerVisibility();
    if (game) return;
    const f = computeFocus();
    let st = f.kind === "state" ? f.state : f.kind === "place" ? (f.state || ({ rajasthan: "Rajasthan", uttarpradesh: "Uttar Pradesh", delhi: "Delhi", agra: "Uttar Pradesh", jodhpur: "Rajasthan", ranakpur: "Rajasthan", udaipur: "Rajasthan" })[f.key] || null) : null;
    if (map.getZoom() < 6) st = null;
    if (st !== focusState) { focusState = st; stateLayer.setStyle(stateStyle); }
    $("#lensLabel").textContent = nearLabel(f);
    if (!sameFocus(f, focus)) {
      focus = f;
      if (poiSel && (f.kind !== "place" || POIS.find((p) => p.id === poiSel).city !== f.key)) selectPoi(null);
      if (f.kind === "place") markSeen(f.key);
      if (tab === "explore") renderExplore();
      renderRoute();
    }
  }
  function nearLabel(f) {
    const z = map.getZoom();
    if (z >= 13) {
      const c = map.getCenter(), ll = [c.lat, c.lng];
      let best = null, bd = 1e9; POIS.forEach((p) => { const d = km(ll, p.ll); if (d < bd) { bd = d; best = p; } });
      if (best && bd < 1.5) return best.name + " · " + fmtDist(bd);
    }
    return focusName(f);
  }
  function markSeen(k) { if (!S.seen[k]) { S.seen[k] = 1; addXP(5, "Has llegado a " + P[k].name); } }

  function goPlace(k) { const p = P[k]; map.flyTo(p.ll, p.zoom, { duration: 1.4 }); }
  function openPoi(id, fly) {
    const p = POIS.find((x) => x.id === id);
    selectPoi(id);
    if (fly) map.flyTo(p.ll, Math.max(map.getZoom(), 15), { duration: 1 });
    focus = { kind: "place", key: p.city }; markSeen(p.city);
    if (!S.read["poi:" + id]) { S.read["poi:" + id] = 1; addXP(3, p.name); }
    setTab("explore");
    $("#panel").scrollTop = 0;
  }
  function selectPoi(id) {
    if (poiSel && poiMarkers[poiSel]) poiMarkers[poiSel].setIcon(poiIcon(POIS.find((p) => p.id === poiSel), false));
    poiSel = id;
    if (id) poiMarkers[id].setIcon(poiIcon(POIS.find((p) => p.id === id), true));
  }

  /* ---------- barra de ruta ---------- */
  function renderRoute() {
    const cur = focus.kind === "place" ? focus.key : null;
    $("#route").innerHTML = '<button data-go="india" class="' + (cur === "india" ? "on" : "") + '">India</button>' +
      STOPS.map((k, i) => '<button data-go="' + k + '" class="' + (cur === k ? "on" : "") + '"><b>' + (i + 1) + "</b>" + esc(P[k].name) + "</button>").join("");
  }
  $("#route").addEventListener("click", (e) => { const b = e.target.closest("button[data-go]"); if (b && !game) goPlace(b.dataset.go); });
  $("#btnIndia").onclick = () => { if (!game) goPlace("india"); };
  $("#btnLocate").onclick = () => {
    if (!navigator.geolocation) return toast("Tu navegador no da la ubicación.");
    navigator.geolocation.getCurrentPosition(
      (pos) => { const ll = [pos.coords.latitude, pos.coords.longitude]; L.circleMarker(ll, { radius: 8, color: "#fff", weight: 3, fillColor: css("--blue"), fillOpacity: 1 }).addTo(map); map.flyTo(ll, 14); },
      () => toast("No puedo ver tu ubicación aquí. Abre la versión independiente (index.html) para usar el GPS."),
      { timeout: 8000 });
  };

  /* ---------- pestañas ---------- */
  function setTab(t) {
    if (game && t !== "play") endGame();
    tab = t;
    document.querySelectorAll(".tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === t)));
    if (t === "explore") renderExplore(); else if (t === "play") renderPlay(); else renderPass();
    $("#panel").scrollTop = 0;
  }
  document.querySelector(".tabs").addEventListener("click", (e) => { const b = e.target.closest("button[data-tab]"); if (b) setTab(b.dataset.tab); });
  $("#grab").onclick = () => $("#panel").classList.toggle("big");

  /* ---------- Explorar ---------- */
  function renderExplore() {
    const el = $("#panelIn");
    let h = "";
    if (poiSel) h += poiCard(POIS.find((p) => p.id === poiSel));
    if (focus.kind === "place") h += placeView(focus.key);
    else if (focus.kind === "state") h += stateView(focus.state);
    else if (focus.kind === "foreign") h += '<section class="place"><div class="eyebrow">Fuera de India</div><h2>' + esc(focus.name) + '</h2><p class="tag">Estás mirando un país vecino. Este mapa se centra en India, pero puedes preguntarle a Claude por este lugar.</p></section>';
    else h += '<section class="place"><div class="eyebrow">Agua</div><h2>Océano Índico</h2><p class="tag">El único océano que lleva el nombre de un país. Mueve el mapa hacia tierra firme.</p></section>';
    h += askBox();
    el.innerHTML = h;
    wireAsk();
  }
  function placeView(k) {
    const p = P[k];
    const stop = p.stop ? " · parada " + p.stop + " de tu viaje" : "";
    const pois = POIS.filter((x) => x.city === k);
    const readN = TOPICS.filter((t) => S.read[k + ":" + t.id]).length;
    let h = '<section class="place"><div class="eyebrow">' + esc(p.level) + esc(stop) + "</div><h2>" + esc(p.name) + '</h2><div class="local">' + esc(p.local) + '</div><p class="tag">' + esc(p.tagline) + "</p></section>";
    h += '<dl class="facts">' + p.facts.map((f) => "<div><dt>" + esc(f[0]) + "</dt><dd>" + esc(f[1]) + "</dd></div>").join("") + "</dl>";
    h += '<section><div class="sec-title">Aprende sobre ' + esc(p.name) + " <small>" + readN + "/" + TOPICS.length + ' leídos</small></div><div class="topics" style="margin-top:8px">' +
      TOPICS.map((t) => '<button data-topic="' + t.id + '" aria-pressed="' + (t.id === topicSel) + '" class="' + (S.read[k + ":" + t.id] ? "read" : "") + '">' + esc(t.label) + "</button>").join("") + "</div></section>";
    const items = p.sections[topicSel] || [];
    h += '<section class="topic-body" id="topicBody"><h3>' + esc(TOPICS.find((t) => t.id === topicSel).label) + "</h3><ul>" + items.map((s) => "<li>" + esc(s) + "</li>").join("") + "</ul></section>";
    if (pois.length) h += '<section><div class="sec-title">Qué ver <small>toca para ir</small></div><ul class="pois">' + pois.map((x) => '<li><button data-poi="' + x.id + '"><span class="glyph">' + GLYPH[x.type] + "</span><span>" + esc(x.name) + '</span><span class="yr">' + (x.year ? x.year : "") + "</span></button></li>").join("") + "</ul></section>";
    if (p.quiz && p.quiz.length) {
      const best = S.quiz[k];
      h += '<div class="cta"><p>' + (best != null ? "Tu mejor nota en " + esc(p.name) + ": " + best + "%" : "¿Cuánto sabes de " + esc(p.name) + "?") + '</p><button class="btn accent" data-quiz="' + k + '">Hacer el reto</button></div>';
    }
    setTimeout(() => markRead(k, topicSel), 0);
    return h;
  }
  function stateView(st) {
    const info = window.STATE_INFO[st] || [st, "—"];
    return '<section class="place"><div class="eyebrow">estado o territorio</div><h2>' + esc(info[0]) + '</h2><p class="tag">Capital: <b>' + esc(info[1]) + '</b></p></section><p class="muted">Este estado no está en tu ruta, así que no tiene ficha completa. Pregúntale a Claude por su historia, su gente o qué ver, o vuelve a una parada del viaje.</p>';
  }
  function poiCard(p) {
    const g = "https://www.google.com/maps/search/?api=1&query=" + p.ll[0] + "," + p.ll[1];
    return '<section class="poi-card"><button class="close" data-closepoi aria-label="Cerrar">×</button><div class="eyebrow">' + esc(TYPE_ES[p.type]) + (p.year ? " · " + p.year : "") + " · " + esc(P[p.city].name) + "</div><h3>" + esc(p.name) + "</h3><p style=\"margin:0\">" + esc(p.text) + '</p><div class="fact"><b>Fíjate:</b> ' + esc(p.fact) + '</div><div class="row"><a class="btn ghost" href="' + g + '" target="_blank" rel="noopener">Abrir en Google Maps ↗</a></div></section>';
  }
  function markRead(k, t) { const id = k + ":" + t; if (!S.read[id]) { S.read[id] = 1; addXP(2, ""); const b = document.querySelector('.topics button[data-topic="' + t + '"]'); if (b) b.classList.add("read"); } }

  $("#panelIn").addEventListener("click", (e) => {
    const t = e.target.closest("[data-topic]"); if (t && focus.kind === "place") { topicSel = t.dataset.topic; renderExplore(); const tb = $("#topicBody"); tb && tb.scrollIntoView({ block: "nearest", behavior: "smooth" }); return; }
    const p = e.target.closest("[data-poi]"); if (p) { openPoi(p.dataset.poi, true); return; }
    if (e.target.closest("[data-closepoi]")) { selectPoi(null); renderExplore(); return; }
    const q = e.target.closest("[data-quiz]"); if (q) { setTab("play"); startQuiz(q.dataset.quiz); return; }
  });

  /* ---------- Pregúntale a Claude (capability sample) ---------- */
  let sample = null, askCtl = null;
  if (window.claude && window.claude.use) window.claude.use("sample").then((s) => { sample = s; if (tab === "explore" && !game) renderExplore(); if (tab === "play" && !game) renderPlay(); }).catch(() => {});
  function contextText() {
    const c = map.getCenter();
    let ctx = "El viajero está mirando en el mapa: " + focusName(focus) + " (centro " + c.lat.toFixed(4) + ", " + c.lng.toFixed(4) + ", zoom " + map.getZoom() + ").";
    if (poiSel) { const p = POIS.find((x) => x.id === poiSel); ctx += " Ha seleccionado el monumento: " + p.name + "."; }
    const near = POIS.map((p) => [p, km([c.lat, c.lng], p.ll)]).filter((x) => x[1] < 5).sort((a, b) => a[1] - b[1]).slice(0, 4);
    if (near.length && map.getZoom() >= 12) ctx += " Cerca del centro: " + near.map((x) => x[0].name + " (" + fmtDist(x[1]) + ")").join(", ") + ".";
    return ctx + " Su viaje: Delhi → Agra → Jodhpur → Ranakpur → Udaipur.";
  }
  function askBox() {
    if (!sample) return "";
    const n = poiSel ? POIS.find((p) => p.id === poiSel).name : focusName(focus);
    const sugg = ["¿Qué estoy viendo aquí?", "Cuéntame una leyenda local", "¿Qué comer aquí?", "Un consejo de etiqueta o seguridad", "Explícaselo a un niño"];
    return '<section class="ask"><div class="sec-title">Pregúntale a Claude <small>sobre ' + esc(n) + '</small></div><form id="askForm"><input id="askInput" placeholder="Ej.: ¿por qué el mármol del Taj cambia de color?" autocomplete="off"><button class="btn" type="submit">Preguntar</button></form><div class="chips">' +
      sugg.map((s) => '<button type="button" data-sugg="' + esc(s) + '">' + esc(s) + "</button>").join("") + '</div><div class="answer" id="answer" aria-live="polite"></div></section>';
  }
  function wireAsk() {
    const f = $("#askForm"); if (!f) return;
    f.onsubmit = (e) => { e.preventDefault(); const v = $("#askInput").value.trim(); if (v) ask(v); };
    document.querySelectorAll("[data-sugg]").forEach((b) => b.onclick = () => { $("#askInput").value = b.dataset.sugg; ask(b.dataset.sugg); });
  }
  async function ask(question) {
    const out = $("#answer"); if (!out || !sample) return;
    askCtl && askCtl.abort(); askCtl = new AbortController();
    out.textContent = "Pensando...";
    const prompt = "Eres un guía cultural experto en India que responde en español de España, con tono cercano y preciso. " +
      "Responde en 120-180 palabras, sin markdown ni listas largas. Si das cifras, que sean fiables y aproximadas; si no estás seguro de algo, dilo. " +
      "Termina con una pregunta corta para que el viajero piense o observe algo en el lugar.\n\n" + contextText() + "\n\nPregunta: " + question;
    try {
      await sample(prompt, { signal: askCtl.signal, modelTier: "quick", onText: ({ text }) => { out.textContent = text; } });
      if (!S.read["ask:" + focusName(focus)]) { S.read["ask:" + focusName(focus)] = 1; addXP(4, "Curiosidad"); }
    } catch (e) {
      if (e && e.code === "cancelled") return;
      out.textContent = e && e.code === "not_granted" ? "No se ha dado permiso para usar Claude en esta página." : e && e.code === "rate_limited" ? "Demasiadas preguntas seguidas. Espera un momento." : "No he podido obtener respuesta. Inténtalo de nuevo.";
    }
  }

  /* ---------- Retos ---------- */
  let pickPlace = "delhi";
  function renderPlay() {
    if (game) return;
    if (focus.kind === "place") pickPlace = focus.key;
    const places = ["india"].concat(STOPS).concat(["rajasthan", "uttarpradesh"]);
    let h = '<section class="place"><div class="eyebrow">Aprender jugando</div><h2>Retos</h2><p class="tag">Elige un lugar y un juego. Cada acierto suma XP y, si sacas un 80% o más en el test, consigues el sello para tu pasaporte.</p></section>';
    h += '<div class="picker" id="picker">' + places.map((k) => '<button data-pick="' + k + '" aria-pressed="' + (k === pickPlace) + '">' + esc(P[k].name) + "</button>").join("") + "</div>";
    h += '<div class="games">' +
      gameBtn("quiz", "?", "Test de " + P[pickPlace].name, P[pickPlace].quiz.length + " preguntas con explicación") +
      gameBtn("where", "◎", "¿Dónde está?", POIS.some((p) => p.city === pickPlace) ? "Toca en el mapa dónde está cada monumento de " + P[pickPlace].name : "Sitúa las ciudades de tu viaje en el mapa de India") +
      gameBtn("cities", "⌖", "Ciudades en el mapa", "Sitúa tus cinco paradas sobre el mapa de India") +
      gameBtn("time", "↕", "Línea del tiempo", "Ordena 5 acontecimientos del más antiguo al más reciente") +
      (sample ? gameBtn("ai", "✦", "Reto sorpresa de Claude", "5 preguntas nuevas sobre " + focusName(focus)) : "") + "</div>";
    $("#panelIn").innerHTML = h;
  }
  const gameBtn = (id, ic, t, s) => '<button class="game" data-game="' + id + '"><span class="ic">' + ic + "</span><span><b>" + esc(t) + "</b><span>" + esc(s) + "</span></span></button>";

  $("#panelIn").addEventListener("click", (e) => {
    if (tab !== "play") return;
    const pk = e.target.closest("[data-pick]"); if (pk) { pickPlace = pk.dataset.pick; if (P[pickPlace]) goPlace(pickPlace); renderPlayKeep(); return; }
    const g = e.target.closest("[data-game]"); if (g) {
      const t = g.dataset.game;
      if (t === "quiz") startQuiz(pickPlace);
      else if (t === "where") POIS.some((p) => p.city === pickPlace) ? startWhere(pickPlace) : startWhere(null);
      else if (t === "cities") startWhere(null);
      else if (t === "time") startTime();
      else if (t === "ai") startAI();
      return;
    }
    const a = e.target.closest("[data-ans]"); if (a && game && game.type === "quiz") { answerQuiz(+a.dataset.ans); return; }
    if (e.target.closest("[data-next]")) { game && game.next && game.next(); return; }
    if (e.target.closest("[data-exit]")) { endGame(); renderPlay(); return; }
    const o = e.target.closest("[data-ord]"); if (o && game && game.type === "time") { pickOrder(+o.dataset.ord); return; }
  });
  function renderPlayKeep() { const keep = pickPlace; renderPlay(); pickPlace = keep; document.querySelectorAll("[data-pick]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pick === keep))); }

  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function endGame() {
    if (game && game.layer) map.removeLayer(game.layer);
    if (game && game.onClick) map.off("click", game.onClick);
    if (tiles && !map.hasLayer(tiles)) tiles.addTo(map);
    game = null; document.getElementById("app").classList.remove("playing"); layerVisibility(); onMove();
  }
  const prog = (n, i, res) => '<div class="prog">' + Array.from({ length: n }, (_, k) => '<i class="' + (k < i ? (res[k] ? "ok" : "ko") : k === i ? "now" : "") + '"></i>').join("") + "</div>";

  // Test
  function startQuiz(k, questions) {
    const qs = questions || shuffle(P[k].quiz).map((q) => { const order = shuffle(q.a.map((_, i) => i)); return { q: q.q, a: order.map((i) => q.a[i]), c: order.indexOf(q.c), why: q.why }; });
    game = { type: "quiz", key: k, qs, i: 0, res: [], answered: false, ai: !!questions };
    game.next = () => { game.i++; game.answered = false; drawQuiz(); };
    drawQuiz();
  }
  function drawQuiz() {
    const g = game, el = $("#panelIn");
    if (g.i >= g.qs.length) {
      const ok = g.res.filter(Boolean).length, pct = Math.round(ok / g.qs.length * 100);
      let msg = pct === 100 ? "¡Perfecto!" : pct >= 80 ? "¡Sello conseguido!" : pct >= 50 ? "Bien. Repasa las fichas y vuelve a intentarlo." : "Explora las fichas de este lugar y vuelve a probar.";
      if (!g.ai) { const prev = S.quiz[g.key]; if (prev == null || pct > prev) S.quiz[g.key] = pct; if (pct >= 80 && (prev == null || prev < 80)) addXP(25, "Sello de " + P[g.key].name); }
      S.games++; save();
      el.innerHTML = '<section class="q"><div class="eyebrow">' + (g.ai ? "Reto de Claude" : "Test · " + esc(P[g.key].name)) + '</div><div class="score">' + ok + "/" + g.qs.length + "</div><h3>" + esc(msg) + '</h3><div class="row"><button class="btn accent" data-game="quiz">Repetir</button><button class="btn ghost" data-exit>Otros retos</button></div></section>';
      if (g.ai) el.querySelector('[data-game="quiz"]').remove();
      return;
    }
    const q = g.qs[g.i];
    el.innerHTML = '<section class="q"><div class="eyebrow">' + (g.ai ? "Reto de Claude · " + esc(g.title) : "Test · " + esc(P[g.key].name)) + " · " + (g.i + 1) + "/" + g.qs.length + "</div>" + prog(g.qs.length, g.i, g.res) + "<h3>" + esc(q.q) + '</h3><div class="opts">' +
      q.a.map((a, i) => '<button data-ans="' + i + '">' + esc(a) + "</button>").join("") + '</div><div id="qwhy"></div><div class="row"><button class="btn ghost" data-exit>Salir</button></div></section>';
    pickPlace = g.key || pickPlace;
  }
  function answerQuiz(i) {
    const g = game; if (g.answered) return; g.answered = true;
    const q = g.qs[g.i], ok = i === q.c; g.res.push(ok);
    if (ok) addXP(10, "¡Correcto!");
    const btns = document.querySelectorAll("[data-ans]");
    btns.forEach((b, k) => { b.disabled = true; if (k === q.c) b.classList.add("ok"); else if (k === i) b.classList.add("ko"); });
    $("#qwhy").innerHTML = '<div class="why"><b>' + (ok ? "Correcto. " : "No exactamente. ") + "</b>" + esc(q.why || "") + '</div><div class="row" style="margin-top:10px"><button class="btn accent" data-next>' + (g.i + 1 < g.qs.length ? "Siguiente" : "Ver resultado") + "</button></div>";
  }

  // ¿Dónde está?
  function startWhere(city) {
    const targets = city ? shuffle(POIS.filter((p) => p.city === city)).slice(0, 5).map((p) => ({ name: p.name, ll: p.ll, hint: TYPE_ES[p.type] }))
      : shuffle(STOPS).map((k) => ({ name: P[k].name, ll: P[k].ll, hint: CITY_HINT[k] }));
    const scale = city ? 3 : 400; // km a los que la puntuación llega a 0
    game = { type: "where", city, targets, i: 0, pts: 0, res: [], layer: L.layerGroup().addTo(map), scale, locked: false };
    document.getElementById("app").classList.add("playing");
    if (city) map.flyTo(P[city].ll, P[city].zoom - (city === "ranakpur" ? 2 : 0), { duration: 1.2 }); else map.flyTo([23.5, 78], 5, { duration: 1.2 });
    if (tiles && map.hasLayer(tiles)) map.removeLayer(tiles); // las teselas muestran los nombres
    // Ocultar etiquetas que delatan la respuesta
    [poiLayer, poiNames, cityMarkers].forEach((l) => map.hasLayer(l) && map.removeLayer(l));
    game.onClick = (e) => {
      if (!game || game.locked) return; game.locked = true;
      const t = game.targets[game.i], d = km([e.latlng.lat, e.latlng.lng], t.ll);
      const pts = Math.max(0, Math.round(100 * (1 - d / game.scale)));
      game.pts += pts; game.res.push(pts >= 50);
      game.layer.addLayer(L.marker(e.latlng, { interactive: false, icon: L.divIcon({ className: "", html: '<div class="guess-pin"></div>', iconSize: [0, 0] }) }));
      game.layer.addLayer(L.marker(t.ll, { interactive: false, icon: L.divIcon({ className: "", html: '<div class="truth-pin"></div>', iconSize: [0, 0] }) }));
      game.layer.addLayer(L.polyline([e.latlng, t.ll], { color: css("--accent"), weight: 2, dashArray: "4 6", interactive: false }));
      if (pts > 0) addXP(Math.max(1, Math.round(pts / 10)), pts + " puntos");
      drawWhere(d, pts);
    };
    map.on("click", game.onClick);
    game.next = () => { game.i++; game.locked = false; game.layer.clearLayers(); drawWhere(); };
    drawWhere();
    layerVisibilityGame();
  }
  function layerVisibilityGame() { [poiLayer, poiNames, cityMarkers, stateLabels].forEach((l) => map.hasLayer(l) && map.removeLayer(l)); }
  const _lv = layerVisibility;
  layerVisibility = function () { if (game && game.type === "where") return layerVisibilityGame(); _lv(); };
  function drawWhere(d, pts) {
    const g = game, el = $("#panelIn");
    if (g.i >= g.targets.length) {
      S.games++; save();
      el.innerHTML = '<section class="q"><div class="eyebrow">¿Dónde está?</div><div class="score">' + g.pts + '</div><h3>puntos de ' + g.targets.length * 100 + ' posibles</h3><div class="row"><button class="btn accent" data-again>Otra vez</button><button class="btn ghost" data-exit>Otros retos</button></div></section>';
      el.querySelector("[data-again]").onclick = () => { const c = g.city; endGame(); startWhere(c); };
      return;
    }
    const t = g.targets[g.i];
    el.innerHTML = '<section class="q"><div class="eyebrow">¿Dónde está? · ' + (g.i + 1) + "/" + g.targets.length + "</div>" + prog(g.targets.length, g.i, g.res) +
      "<h3>Toca en el mapa: " + esc(t.name) + '</h3><p class="muted" style="margin:0">' + (g.city ? "Pista: " + esc(t.hint) + ". Puedes mover el mapa y acercarte antes de tocar." : "Pista: " + esc(t.hint) + ".") + "</p>" +
      (d != null ? '<div class="why"><b>' + pts + " puntos.</b> Te has quedado a " + fmtDist(d) + '.</div><div class="row"><button class="btn accent" data-next>' + (g.i + 1 < g.targets.length ? "Siguiente" : "Ver resultado") + "</button></div>" : "") +
      '<div class="row"><button class="btn ghost" data-exit>Salir</button></div></section>';
  }

  // Línea del tiempo
  function startTime() {
    const items = shuffle(window.TIMELINE).slice(0, 5);
    game = { type: "time", items, picked: [], done: false };
    drawTime();
  }
  function drawTime() {
    const g = game, el = $("#panelIn");
    const sorted = g.items.slice().sort((a, b) => a.y - b.y);
    const yr = (y) => y < 0 ? (-y) + " a.C." : String(y);
    el.innerHTML = '<section class="q"><div class="eyebrow">Línea del tiempo</div><h3>Toca los acontecimientos del más antiguo al más reciente</h3><div class="order">' +
      g.items.map((it, i) => { const pos = g.picked.indexOf(i); const cls = g.done ? (sorted[pos] === it ? "ok" : "ko") : pos >= 0 ? "picked" : ""; return '<button data-ord="' + i + '" class="' + cls + (pos >= 0 ? " picked" : "") + '"' + (g.done ? " disabled" : "") + '><span class="n">' + (pos >= 0 ? pos + 1 : "") + "</span><span>" + esc(it.t) + '</span><span class="y">' + (g.done ? yr(it.y) : "") + "</span></button>"; }).join("") +
      "</div>" + (g.done ? '<div class="why">' + esc(g.msg) + '</div><div class="row"><button class="btn accent" data-retime>Otra ronda</button><button class="btn ghost" data-exit>Otros retos</button></div>' : '<div class="row"><button class="btn ghost" data-undo' + (g.picked.length ? "" : " disabled") + '>Deshacer</button><button class="btn ghost" data-exit>Salir</button></div>') + "</section>";
    const r = el.querySelector("[data-retime]"); if (r) r.onclick = startTime;
    const u = el.querySelector("[data-undo]"); if (u) u.onclick = () => { g.picked.pop(); drawTime(); };
  }
  function pickOrder(i) {
    const g = game; if (g.done || g.picked.includes(i)) return;
    g.picked.push(i);
    if (g.picked.length === g.items.length) {
      const sorted = g.items.slice().sort((a, b) => a.y - b.y);
      const ok = g.picked.filter((idx, pos) => g.items[idx] === sorted[pos]).length;
      g.done = true; g.msg = ok === g.items.length ? "¡Orden perfecto!" : ok + " de " + g.items.length + " en su sitio. Fíjate en los años.";
      addXP(ok * 4, ok + " bien ordenados"); S.games++; save();
    }
    drawTime();
  }

  // Reto generado por Claude
  async function startAI() {
    const name = poiSel ? POIS.find((p) => p.id === poiSel).name : focusName(focus);
    const el = $("#panelIn");
    el.innerHTML = '<section class="q"><div class="eyebrow">Reto de Claude</div><h3>Preparando 5 preguntas sobre ' + esc(name) + '...</h3><p class="muted">Puede tardar unos segundos.</p><div class="row"><button class="btn ghost" data-exit>Cancelar</button></div></section>';
    game = { type: "loading" };
    try {
      const data = await sample.json("Crea un test de 5 preguntas en español de España para un viajero en India que quiere aprender sobre: " + name + ". " + contextText() +
        " Mezcla temas (historia, geografía, gente, religión, naturaleza, economía, curiosidades). Usa solo datos bien establecidos. " +
        'Devuelve SOLO JSON con esta forma: {"questions":[{"q":"pregunta","a":["opción 1","opción 2","opción 3","opción 4"],"c":0,"why":"explicación de 1-2 frases"}]} donde c es el índice de la respuesta correcta.', { modelTier: "default", cache: false });
      if (!game || game.type !== "loading") return;
      const qs = (data && data.questions || []).filter((q) => q && q.q && Array.isArray(q.a) && q.a.length >= 2 && Number.isInteger(q.c) && q.c >= 0 && q.c < q.a.length).slice(0, 5)
        .map((q) => { const order = shuffle(q.a.map((_, i) => i)); return { q: String(q.q), a: order.map((i) => String(q.a[i])), c: order.indexOf(q.c), why: String(q.why || "") }; });
      if (!qs.length) throw { code: "bad" };
      startQuiz(null, qs); game.title = name; drawQuiz();
    } catch (e) {
      if (!game || game.type !== "loading") return;
      game = null;
      el.innerHTML = '<section class="q"><h3>No he podido crear el reto.</h3><p class="muted">' + (e && e.code === "not_granted" ? "No se ha dado permiso para usar Claude en esta página." : "Inténtalo de nuevo en un momento.") + '</p><div class="row"><button class="btn ghost" data-exit>Volver</button></div></section>';
    }
  }

  /* ---------- Pasaporte ---------- */
  function renderPass() {
    const keys = ["india"].concat(STOPS).concat(["rajasthan", "uttarpradesh"]);
    const totalSec = keys.length * TOPICS.length, readSec = keys.reduce((n, k) => n + TOPICS.filter((t) => S.read[k + ":" + t.id]).length, 0);
    const poisRead = POIS.filter((p) => S.read["poi:" + p.id]).length;
    const lv = level(), nx = LEVELS.find((l) => l[0] > S.xp);
    const pct = nx ? Math.round((S.xp - lv[0]) / (nx[0] - lv[0]) * 100) : 100;
    let h = '<section class="place"><div class="eyebrow">Tu progreso</div><h2>Pasaporte</h2><p class="tag">Nivel <b>' + esc(lv[1]) + "</b> · " + S.xp + " XP" + (nx ? " · faltan " + (nx[0] - S.xp) + " para " + esc(nx[1]) : "") + '</p></section><div class="bar"><i style="width:' + pct + '%"></i></div>';
    h += '<dl class="facts"><div><dt>Fichas leídas</dt><dd>' + readSec + "/" + totalSec + "</dd></div><div><dt>Monumentos</dt><dd>" + poisRead + "/" + POIS.length + "</dd></div><div><dt>Sellos</dt><dd>" + keys.filter((k) => S.quiz[k] >= 80).length + "/" + keys.length + "</dd></div><div><dt>Retos jugados</dt><dd>" + S.games + "</dd></div></dl>";
    h += '<div class="stamps">' + keys.map((k) => { const got = S.quiz[k] >= 80; const r = TOPICS.filter((t) => S.read[k + ":" + t.id]).length; return '<button class="stamp' + (got ? " got" : "") + '" data-stamp="' + k + '" style="background:transparent"><span class="seal">' + esc(P[k].name.charAt(0)) + "</span><b>" + esc(P[k].name) + "</b><small>" + (got ? "Sello · " + S.quiz[k] + "%" : S.quiz[k] != null ? "Mejor nota " + S.quiz[k] + "%" : "Sin sello") + " · " + r + "/10 fichas</small></button>"; }).join("") + "</div>";
    h += '<p class="muted">Consigues el sello sacando un 80% o más en el test del lugar. El progreso se guarda solo en este navegador.</p><div class="row"><button class="btn ghost" id="reset">Borrar progreso</button></div><div id="resetBox"></div>';
    $("#panelIn").innerHTML = h;
    $("#reset").onclick = () => { $("#resetBox").innerHTML = '<div class="why">¿Seguro? Se borran XP, sellos y fichas leídas. <div class="row" style="margin-top:8px"><button class="btn accent" id="resetYes">Sí, borrar</button><button class="btn ghost" id="resetNo">Cancelar</button></div></div>'; $("#resetYes").onclick = () => { S = { xp: 0, read: {}, seen: {}, quiz: {}, games: 0 }; save(); renderPass(); }; $("#resetNo").onclick = () => { $("#resetBox").innerHTML = ""; }; };
    document.querySelectorAll("[data-stamp]").forEach((b) => b.onclick = () => { const k = b.dataset.stamp; goPlace(k); setTab("play"); pickPlace = k; renderPlayKeep(); });
  }

  /* ---------- arranque ---------- */
  map.on("moveend zoomend", onMove);
  renderXP(); renderRoute(); renderExplore(); layerVisibility();
  markSeen("india");
})();
