(function () {
  "use strict";
  const P = window.PLACES, POIS = window.POIS, TOPICS = window.TOPICS, GEO = window.GEO, FEAT = window.GEOFEAT;
  const PR = window.PRICES || {}, TI = window.TIPS || {};
  const STOPS = ["delhi", "agra", "jodhpur", "ranakpur", "udaipur"];
  const CITIES = Object.keys(P).filter((k) => P[k].level === "ciudad" || P[k].level === "lugar");
  const QUIZ_KEYS = ["india"].concat(STOPS, Object.keys(P).filter((k) => !STOPS.includes(k) && k !== "india" && P[k].quiz && P[k].quiz.length));
  const GLYPH = { fort: "🏰", tomb: "🕌", mosque: "🕌", temple: "🛕", palace: "👑", lake: "💧", park: "🌳", market: "🛍️", memorial: "🕯️", tower: "🗼", peak: "⛰️", river: "🌊", range: "⛰️", region: "🏜️" };
  const TYPE_ES = { fort: "Fortaleza", tomb: "Mausoleo", mosque: "Mezquita / santuario", temple: "Templo", palace: "Palacio", lake: "Agua", park: "Naturaleza", market: "Barrio / mercado", memorial: "Memorial", tower: "Torre / observatorio", peak: "Montaña", river: "Río", range: "Cordillera", region: "Región natural" };
  const CITY_HINT = { delhi: "la capital, a orillas del Yamuna", agra: "Uttar Pradesh, unos 200 km al sur de Delhi", jodhpur: "al borde del desierto de Thar, en Rajastán", ranakpur: "en un valle de los Aravalli, entre Jodhpur y Udaipur", udaipur: "en el sur de Rajastán, entre lagos" };
  const LEVELS = [[0, "Turista"], [80, "Viajero"], [200, "Explorador"], [400, "Cronista"], [700, "Maharajá del saber"], [1200, "Gurú del mapa"]];
  const KEY_OF_STATE = window.STATE_KEY, STATE_OF_KEY = {};
  Object.keys(KEY_OF_STATE).forEach((s) => { STATE_OF_KEY[KEY_OF_STATE[s]] = s; });
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtInt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const yearTxt = (y) => y < 0 ? (-y) + " a.C." : String(y);
  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

  /* ---------- progreso (solo en este navegador) ---------- */
  const KEY = "mirador-india-v1";
  let S = { xp: 0, read: {}, seen: {}, quiz: {}, games: 0, loc: null, rate: 102, welcomed: false };
  try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  function addXP(n, why) { S.xp += n; save(); if (why) toast("+" + n + " XP · " + why); }
  function level() { let l = LEVELS[0]; for (const x of LEVELS) if (S.xp >= x[0]) l = x; return l; }
  let toastT;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2200); }

  /* ---------- geometría ---------- */
  function inRing(pt, ring) { let x = pt[0], y = pt[1], ins = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) ins = !ins; } return ins; }
  function inGeom(pt, g) { const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates; return polys.some((poly) => inRing(pt, poly[0]) && !poly.slice(1).some((h) => inRing(pt, h))); }
  function stateAt(lat, lng) { const pt = [lng, lat]; const f = GEO.states.features.find((f) => inGeom(pt, f.geometry)); return f ? f.properties.name : null; }
  function neighAt(lat, lng) { const pt = [lng, lat]; const f = GEO.neigh.features.find((f) => inGeom(pt, f.geometry)); return f ? f.properties.name : null; }
  function km(a, b) { const R = 6371, t = Math.PI / 180; const dLat = (b[0] - a[0]) * t, dLon = (b[1] - a[1]) * t; const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
  const fmtDist = (d) => d < 1 ? Math.round(d * 1000) + " m" : (d < 10 ? d.toFixed(1).replace(".", ",") : fmtInt(Math.round(d))) + " km";
  const CITY_STATE = {};
  CITIES.forEach((k) => { CITY_STATE[k] = stateAt(P[k].ll[0], P[k].ll[1]); });
  CITY_STATE.delhi = "Delhi";
  const stateNameEs = (st) => (window.STATE_INFO[st] || [st])[0];

  /* ---------- mapa: base vectorial en canvas, pocos marcadores ---------- */
  let focusState = null, game = null, pickMode = false;
  const map = L.map("map", { zoomControl: false, minZoom: 4, maxZoom: 17, preferCanvas: true, zoomSnap: 0.5, wheelPxPerZoomLevel: 90, attributionControl: true }).setView(P.india.ll, 5);
  map.setMaxBounds([[-2, 55], [42, 105]]);
  L.control.zoom({ position: "bottomleft" }).addTo(map);
  map.attributionControl.setPrefix(false).addAttribution("Fronteras y ríos: Natural Earth");
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const fly = (ll, z) => { const far = map.distance(map.getCenter(), ll) > 300000 || Math.abs(map.getZoom() - z) > 4; far ? map.flyTo(ll, z, { duration: 0.9 }) : map.setView(ll, z, { animate: true }); };

  const neighStyle = () => ({ color: css("--line"), weight: 1, fillColor: css("--neigh"), fillOpacity: 1 });
  const neighLayer = L.geoJSON(GEO.neigh, { interactive: false, style: neighStyle }).addTo(map);
  function stateStyle(f) {
    const on = focusState && f.properties.name === focusState;
    return { color: css("--ink-2"), weight: on ? 2 : .6, opacity: on ? .9 : .4, fillColor: on ? css("--land-hi") : css("--land"), fillOpacity: on ? .5 : 1 };
  }
  const stateLayer = L.geoJSON(GEO.states, { style: stateStyle, interactive: false }).addTo(map);
  const MAIN_RIVERS = ["ganges", "yamuna", "brahmaputra", "indus", "narmada", "godavari", "krishna", "kaveri"];
  let riverSel = null;
  const riverStyle = (f) => ({ color: riverSel === f.properties.id ? css("--accent") : css("--river"), weight: riverSel === f.properties.id ? 4 : MAIN_RIVERS.includes(f.properties.id) ? 2.2 : 1.2, opacity: .9 });
  const riverLayer = L.geoJSON(GEO.rivers, { style: riverStyle, interactive: false }).addTo(map);
  const repaint = () => { neighLayer.setStyle(neighStyle); stateLayer.setStyle(stateStyle); riverLayer.setStyle(riverStyle); routeLine.setStyle({ color: css("--accent") }); };
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener && mq.addEventListener("change", repaint);
  new MutationObserver(repaint).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // Teselas de OpenStreetMap si el entorno las permite (versión independiente)
  let tiles = null;
  (function tryTiles() {
    const img = new Image();
    img.onload = () => { tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { minZoom: 10, maxZoom: 19, opacity: .85, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }); if (!game) tiles.addTo(map); };
    img.src = "https://tile.openstreetmap.org/5/22/13.png";
  })();

  const divIcon = (html) => L.divIcon({ className: "", html, iconSize: [0, 0] });
  // Pocas etiquetas: grandes regiones y picos a escala de país, ríos principales a escala de estado
  const geoLabels = L.layerGroup(), riverNames = L.layerGroup();
  FEAT.forEach((f) => {
    if (f.kind === "peak" && f.elev >= 7500) geoLabels.addLayer(L.marker(f.ll, { interactive: false, icon: divIcon('<div class="peak"><b>▲</b><span>' + esc(f.name) + "</span></div>") }));
    else if ((f.kind === "range" || f.kind === "region") && f.rank) geoLabels.addLayer(L.marker(f.ll, { interactive: false, icon: divIcon('<div class="region-label ' + f.kind + '">' + esc(f.name) + "</div>") }));
    else if (f.kind === "river" && MAIN_RIVERS.includes(f.id)) riverNames.addLayer(L.marker(f.ll, { interactive: false, icon: divIcon('<div class="river-label">' + esc(f.name) + "</div>") }));
  });
  // Ruta y ciudades
  const routeLine = L.polyline(STOPS.map((k) => P[k].ll), { color: css("--accent"), weight: 3, dashArray: "6 8", opacity: .9, interactive: false }).addTo(map);
  const stopMarkers = L.layerGroup().addTo(map), cityMarkers = L.layerGroup();
  CITIES.forEach((k) => {
    const i = STOPS.indexOf(k);
    const m = L.marker(P[k].ll, { zIndexOffset: i >= 0 ? 1000 : 500, keyboard: false, icon: divIcon(i >= 0 ? '<button class="city-pin"><i>' + (i + 1) + "</i><span>" + esc(P[k].name) + "</span></button>" : '<button class="city-pin minor"><i></i><span>' + esc(P[k].name) + "</span></button>") });
    m.on("click", () => { if (!game && !pickMode) { clearSel(); goPlace(k); } });
    (i >= 0 ? stopMarkers : cityMarkers).addLayer(m);
  });
  // Solo se dibuja en el mapa lo que estás leyendo
  const selLayer = L.layerGroup().addTo(map);
  const meLayer = L.layerGroup().addTo(map);

  let lastZ = -1, forceLayers = false;
  function layerVisibility() {
    const z = Math.round(map.getZoom()), hide = !!(game && game.type === "where");
    if (z === lastZ && !forceLayers) return;
    lastZ = z; forceLayers = false;
    const show = (layer, on) => { if (on && !map.hasLayer(layer)) layer.addTo(map); if (!on && map.hasLayer(layer)) map.removeLayer(layer); };
    show(geoLabels, z >= 5 && z <= 6 && !hide);
    show(riverNames, z >= 7 && z <= 9 && !hide);
    show(stopMarkers, z <= 13 && !hide);
    show(cityMarkers, z >= 7 && z <= 12 && !hide);
    show(riverLayer, !(tiles && map.hasLayer(tiles) && z >= 11));
  }

  /* ---------- foco: qué estás mirando ---------- */
  let focus = { kind: "place", key: "india" }, sel = null, topicSel = "", tab = "explore";
  // sel: { t: "poi", id } | { t: "feat", id } | { t: "me" }
  function computeFocus() {
    const c = map.getCenter(), z = map.getZoom(), ll = [c.lat, c.lng];
    if (z >= 8) {
      let best = null, bd = 1e9;
      CITIES.forEach((k) => { const d = km(ll, P[k].ll); if (d < bd) { bd = d; best = k; } });
      const lim = z >= 11 ? 35 : z >= 9 ? 60 : 40;
      if (best && bd < lim) return { kind: "place", key: best };
    }
    if (z >= 6) {
      const st = stateAt(c.lat, c.lng);
      if (st) return KEY_OF_STATE[st] ? { kind: "place", key: KEY_OF_STATE[st] } : { kind: "state", state: st };
      const n = neighAt(c.lat, c.lng);
      return n ? { kind: "foreign", name: n } : { kind: "sea" };
    }
    return { kind: "place", key: "india" };
  }
  function focusName(f) { return f.kind === "place" ? P[f.key].name : f.kind === "state" ? stateNameEs(f.state) : f.kind === "foreign" ? f.name : "Océano Índico"; }
  const sameFocus = (a, b) => a.kind === b.kind && a.key === b.key && a.state === b.state && a.name === b.name;
  function focusStateName(f) {
    if (map.getZoom() < 6 || (f.kind !== "place" && f.kind !== "state")) return null;
    return f.kind === "state" ? f.state : STATE_OF_KEY[f.key] || CITY_STATE[f.key] || null;
  }
  function onMove() {
    layerVisibility();
    if (game) return;
    const f = computeFocus();
    $("#lensLabel").textContent = focusName(f);
    if (sameFocus(f, focus)) return;
    // Mientras lees un lugar, el mapa se mueve a su alrededor sin cambiar la ficha
    if (sel && sel.t !== "me" && map.getBounds().contains(selLL())) return;
    focus = f; topicSel = ""; clearSel();
    if (f.kind === "place") markSeen(f.key);
    const st = focusStateName(f);
    if (st !== focusState) { focusState = st; stateLayer.setStyle(stateStyle); }
    renderRoute();
    if (tab === "explore") renderExplore();
  }
  function markSeen(k) { if (!S.seen[k]) { S.seen[k] = 1; addXP(5, ""); } }
  function goPlace(k) { fly(P[k].ll, P[k].zoom); }

  /* ---------- lugares de cada zona (tarjetas) ---------- */
  const poiById = (id) => POIS.find((x) => x.id === id), featById = (id) => FEAT.find((x) => x.id === id);
  const INDIA_TOP = ["taj", "redfort", "mehrangarh", "ranakpurtemple", "citypalace", "amber", "goldentemple", "dashashwamedh", "jaisalmerfort", "hampivittala", "konark", "ellora", "meenakshi", "kaziranga"];
  function zoneItems(k) {
    let pois, feats;
    if (k === "india") { pois = INDIA_TOP.map(poiById).filter(Boolean); feats = []; }
    else {
      const isState = P[k].level === "estado" || P[k].level === "territorio de la unión";
      pois = POIS.filter((p) => p.city === k);
      if (isState) pois = pois.concat(POIS.filter((p) => p.rank && p.city !== k && CITY_STATE[p.city] === STATE_OF_KEY[k]));
      feats = FEAT.filter((f) => f.kind !== "river" || MAIN_RIVERS.includes(f.id)).filter((f) => km(P[k].ll, f.ll) < (isState ? 300 : 90)).slice(0, 4);
    }
    return pois.map((p) => ({ t: "poi", id: p.id, name: p.name, type: p.type, year: p.year }))
      .concat(feats.map((f) => ({ t: "feat", id: f.id, name: f.name, type: f.kind, elev: f.elev })));
  }
  function selLL() { return sel.t === "poi" ? poiById(sel.id).ll : sel.t === "feat" ? featById(sel.id).ll : S.loc && S.loc.ll; }
  function clearSel() {
    selLayer.clearLayers();
    if (riverSel) { riverSel = null; riverLayer.setStyle(riverStyle); }
    sel = null;
  }
  function openItem(t, id) {
    clearSel(); sel = { t, id };
    const it = t === "poi" ? poiById(id) : featById(id);
    selLayer.addLayer(L.marker(it.ll, { interactive: false, zIndexOffset: 3000, icon: divIcon('<div class="sel-pin"><span><i>' + (GLYPH[it.type || it.kind] || "📍") + "</i></span></div>") }));
    if (t === "feat" && it.kind === "river") { riverSel = id; riverLayer.setStyle(riverStyle); }
    const z = t === "feat" ? (it.kind === "peak" ? 9 : 7) : Math.max(map.getZoom(), 14);
    fly(it.ll, z);
    if (!S.read[t + ":" + id]) { S.read[t + ":" + id] = 1; addXP(3, ""); }
    if (tab !== "explore") setTab("explore"); else renderExplore();
    $("#panel").scrollTop = 0;
  }

  /* ---------- barra de ruta, búsqueda y botones ---------- */
  function renderRoute() {
    const cur = focus.kind === "place" ? focus.key : null;
    $("#route").innerHTML = '<button data-go="india" class="' + (cur === "india" ? "on" : "") + '">India</button>' +
      STOPS.map((k, i) => '<button data-go="' + k + '" class="' + (cur === k ? "on" : "") + '"><b>' + (i + 1) + "</b>" + esc(P[k].name) + "</button>").join("");
  }
  $("#route").addEventListener("click", (e) => { const b = e.target.closest("button[data-go]"); if (b && !game) { clearSel(); goPlace(b.dataset.go); } });
  $("#btnIndia").onclick = () => { if (!game) { clearSel(); goPlace("india"); } };
  $("#btnLocate").onclick = () => { if (!game) locate(); };

  const SEARCH = Object.keys(P).map((k) => ({ kind: "place", id: k, name: P[k].name, sub: P[k].level, txt: P[k].local || "" })).concat(
    POIS.map((p) => ({ kind: "poi", id: p.id, name: p.name, sub: TYPE_ES[p.type] + " · " + P[p.city].name, txt: p.text })),
    FEAT.map((f) => ({ kind: "feat", id: f.id, name: f.name, sub: TYPE_ES[f.kind], txt: f.text })));
  SEARCH.forEach((s) => { s.n = norm(s.name); s.all = norm(s.name + " " + s.sub + " " + s.txt); });
  function openSearch() { $("#search").hidden = false; $("#searchInput").value = ""; renderResults(""); $("#searchInput").focus(); }
  function closeSearch() { $("#search").hidden = true; }
  const rank = (s, n) => s.n.startsWith(n) ? 0 : s.n.includes(n) ? 1 : 2;
  function renderResults(q) {
    const n = norm(q.trim());
    const list = n ? SEARCH.filter((s) => s.all.includes(n)).sort((a, b) => rank(a, n) - rank(b, n)).slice(0, 12) : STOPS.map((k) => SEARCH.find((s) => s.kind === "place" && s.id === k));
    $("#results").innerHTML = (n ? "" : '<li class="hint">Tu ruta</li>') + (list.length ? list.map((s) => '<li><button data-res="' + s.kind + ":" + s.id + '"><span class="glyph">' + (s.kind === "place" ? "📍" : GLYPH[s.kind === "poi" ? poiById(s.id).type : featById(s.id).kind]) + "</span><span><b>" + esc(s.name) + "</b><small>" + esc(s.sub) + "</small></span></button></li>").join("") : '<li class="hint">No hay resultados. Prueba con «Taj», «templo» o «Udaipur».</li>');
  }
  $("#btnSearch").onclick = () => { if (!game) openSearch(); };
  $("#searchClose").onclick = closeSearch;
  $("#searchInput").addEventListener("input", (e) => renderResults(e.target.value));
  $("#searchInput").addEventListener("keydown", (e) => { if (e.key === "Escape") closeSearch(); if (e.key === "Enter") { const b = $("#results button"); if (b) b.click(); } });
  $("#results").addEventListener("click", (e) => {
    const b = e.target.closest("[data-res]"); if (!b) return;
    const [kind, id] = b.dataset.res.split(":");
    closeSearch();
    if (kind === "place") { clearSel(); goPlace(id); } else openItem(kind, id);
  });

  /* ---------- ubicación ---------- */
  let watchId = null, gpsState = "idle";
  function drawMe() {
    meLayer.clearLayers();
    if (!S.loc) return;
    if (S.loc.acc && S.loc.acc < 3000) meLayer.addLayer(L.circle(S.loc.ll, { radius: S.loc.acc, color: css("--blue"), weight: 1, fillOpacity: .1, interactive: false }));
    meLayer.addLayer(L.marker(S.loc.ll, { interactive: false, zIndexOffset: 2000, icon: divIcon('<div class="me-pin' + (S.loc.src === "gps" ? " live" : "") + '"></div>') }));
  }
  function setLoc(ll, src, acc) { S.loc = { ll: [+ll[0].toFixed(5), +ll[1].toFixed(5)], src, acc: acc || null, t: Date.now() }; save(); drawMe(); }
  function locate() {
    if (S.loc && S.loc.src === "gps" && watchId != null) { showMe(true); return; }
    if (!navigator.geolocation) { gpsState = "denied"; showMe(false); return; }
    gpsState = "asking"; showMe(false);
    let got = false;
    try {
      watchId = navigator.geolocation.watchPosition((pos) => {
        const first = !got; got = true; gpsState = "ok";
        setLoc([pos.coords.latitude, pos.coords.longitude], "gps", pos.coords.accuracy);
        if (first) showMe(true); else if (sel && sel.t === "me" && tab === "explore") renderExplore();
      }, () => { if (!got) { gpsState = "denied"; stopWatch(); if (sel && sel.t === "me") renderExplore(); } }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
    } catch (e) { gpsState = "denied"; showMe(false); }
  }
  function stopWatch() { if (watchId != null && navigator.geolocation) navigator.geolocation.clearWatch(watchId); watchId = null; }
  function showMe(go) {
    clearSel(); sel = { t: "me" };
    if (go && S.loc) fly(S.loc.ll, Math.max(map.getZoom(), 13));
    if (tab !== "explore") setTab("explore"); else renderExplore();
    $("#panel").scrollTop = 0;
  }
  function parseCoords(s) {
    s = s.trim();
    let m = s.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/) || s.match(/[?&](?:q|query|ll|center)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i) || s.match(/(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)/);
    if (m) return [parseFloat(m[1]), parseFloat(m[2])];
    m = s.match(/(\d+(?:\.\d+)?)\s*°?\s*([NS])[\s,]+(\d+(?:\.\d+)?)\s*°?\s*([EOW])/i);
    if (m) return [(m[2].toUpperCase() === "S" ? -1 : 1) * parseFloat(m[1]), (/[OW]/i.test(m[4]) ? -1 : 1) * parseFloat(m[3])];
    return null;
  }
  function meCard() {
    let h = '<section class="detail me"><div class="detail-top"><button class="back" data-closesel>‹ Volver</button></div><div class="eyebrow">Tu ubicación</div>';
    if (S.loc) {
      const ll = S.loc.ll, st = stateAt(ll[0], ll[1]);
      let city = null, cd = 1e9; CITIES.forEach((k) => { const d = km(ll, P[k].ll); if (d < cd) { cd = d; city = k; } });
      const near = POIS.map((p) => [p, km(ll, p.ll)]).sort((a, b) => a[1] - b[1]).slice(0, 5);
      h += "<h2>" + (cd < 30 ? "Estás en " + esc(P[city].name) : st ? "Estás en " + esc(stateNameEs(st)) : "Estás fuera de India") + "</h2>";
      h += '<div class="sec-title">Cerca de ti</div><ul class="near">' + near.map((x) => '<li><button data-open="poi:' + x[0].id + '"><span class="glyph">' + GLYPH[x[0].type] + "</span><span>" + esc(x[0].name) + "</span><small>" + fmtDist(x[1]) + "</small></button></li>").join("") + "</ul>";
      h += '<div class="row"><button class="btn" data-gome>Centrar en mí</button><button class="btn ghost" data-forget>Borrar ubicación</button></div>';
    } else h += "<h2>" + (gpsState === "asking" ? "Buscando tu posición…" : "¿Dónde estás?") + "</h2>";
    if (gpsState === "denied" || !S.loc || S.loc.src !== "gps") {
      h += '<div class="loc-help">' + (gpsState === "denied" ? "<p><b>Aquí no puedo leer el GPS.</b> Márcalo tú:</p>" : "<p>También puedes marcarlo a mano:</p>") +
        '<button class="btn accent" data-pickmap>Tocar en el mapa dónde estoy</button>' +
        '<form id="coordForm" class="inline"><input id="coordInput" placeholder="O pega coordenadas de Google Maps" autocomplete="off"><button class="btn" type="submit">Usar</button></form></div>';
    }
    return h + "</section>";
  }
  function startPick() { pickMode = true; document.getElementById("app").classList.add("picking"); $("#pickBanner").hidden = false; $("#panel").classList.remove("big"); }
  function endPick() { pickMode = false; document.getElementById("app").classList.remove("picking"); $("#pickBanner").hidden = true; }
  $("#pickCancel").onclick = endPick;
  map.on("click", (e) => { if (!pickMode) return; endPick(); stopWatch(); setLoc([e.latlng.lat, e.latlng.lng], "manual", null); showMe(false); });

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
  $("#btnHelp").onclick = () => { S.welcomed = false; save(); clearSel(); setTab("explore"); };

  /* ---------- Explorar ---------- */
  function welcomeCard() {
    return '<section class="welcome"><h3>Cómo se usa</h3><ol class="steps"><li>Toca una parada de arriba o mueve el mapa: el panel te cuenta qué estás mirando.</li><li>Desliza las tarjetas de <b>Qué ver</b> y toca una: aparecerá en el mapa.</li><li>Desliza la ficha a los lados para pasar de un tema a otro.</li></ol><button class="btn accent" data-welcome-ok>Entendido</button></section>';
  }
  function renderExplore() {
    let h = S.welcomed ? "" : welcomeCard();
    if (sel && sel.t === "me") h += meCard();
    else if (sel) h += detailCard();
    else if (focus.kind === "place") h += placeView(focus.key);
    else if (focus.kind === "state") h += '<section class="place"><div class="eyebrow">Estado</div><h2>' + esc(stateNameEs(focus.state)) + '</h2><p class="tag">Capital: ' + esc((window.STATE_INFO[focus.state] || ["", "—"])[1]) + "</p></section>";
    else if (focus.kind === "foreign") h += '<section class="place"><div class="eyebrow">Fuera de India</div><h2>' + esc(focus.name) + '</h2><p class="tag">Es un país vecino. Mueve el mapa hacia India.</p></section>';
    else h += '<section class="place"><div class="eyebrow">Agua</div><h2>Océano Índico</h2><p class="tag">El único océano que lleva el nombre de un país.</p></section>';
    if (!sel) h += askBox();
    $("#panelIn").innerHTML = h;
    document.getElementById("app").classList.toggle("has-sel", !!sel);
    wireAsk(); wireTopics(); wireDetailSwipe();
    const cf = $("#coordForm");
    if (cf) cf.onsubmit = (e) => { e.preventDefault(); const ll = parseCoords($("#coordInput").value); if (!ll || Math.abs(ll[0]) > 90 || Math.abs(ll[1]) > 180) { toast("No reconozco esas coordenadas. Ejemplo: 26.2978, 73.0185"); return; } stopWatch(); setLoc(ll, "manual", null); showMe(true); };
  }
  function pricesOf(k) { return PR[k] || (P[k].level === "ciudad" || P[k].level === "lugar" ? PR.india : null); }
  function topicsOf(k) {
    const t = TOPICS.filter((x) => P[k].sections[x.id] && P[k].sections[x.id].length);
    if (TI[k]) t.push({ id: "tips", label: "Consejos", pr: 1 });
    if (pricesOf(k)) t.push({ id: "prices", label: "Precios", pr: 1 });
    return t;
  }
  function placeView(k) {
    const p = P[k], tops = topicsOf(k);
    if (!tops.some((t) => t.id === topicSel)) topicSel = tops[0].id;
    const stop = p.stop ? "Parada " + p.stop + " de tu viaje" : p.level.charAt(0).toUpperCase() + p.level.slice(1);
    let h = '<section class="place"><div class="eyebrow">' + esc(stop) + "</div><h2>" + esc(p.name) + '</h2><p class="tag">' + esc(p.tagline) + '</p><div class="facts">' + p.facts.map((f) => "<span><small>" + esc(f[0]) + "</small>" + esc(f[1]) + "</span>").join("") + "</div></section>";
    const items = zoneItems(k);
    if (items.length) {
      h += '<section><div class="sec-title">' + (k === "india" ? "Imprescindibles" : "Qué ver") + " <small>" + items.length + ' · desliza</small></div><div class="cards" id="cards">' +
        items.map((it) => '<button class="card" data-open="' + it.t + ":" + it.id + '"><span class="emblem">' + GLYPH[it.type] + '</span><span class="meta">' + esc(TYPE_ES[it.type]) + (it.year ? " · " + yearTxt(it.year) : it.elev ? " · " + fmtInt(it.elev) + " m" : "") + "</span><b>" + esc(it.name) + "</b>" + (S.read[it.t + ":" + it.id] ? '<span class="seen">✓ Visto</span>' : "") + "</button>").join("") + "</div></section>";
    }
    const sub = p.level === "estado" || p.level === "territorio de la unión" ? CITIES.filter((ck) => CITY_STATE[ck] === STATE_OF_KEY[k]) : [];
    if (sub.length) h += '<section><div class="sec-title">Ciudades</div><div class="chips-row">' + sub.map((ck) => '<button data-go-place="' + ck + '">' + esc(P[ck].name) + "</button>").join("") + "</div></section>";
    h += '<section id="topicWrap">' + topicBlock(k, "") + "</section>";
    if (p.quiz && p.quiz.length) h += '<button class="cta" data-quiz="' + k + '"><span>' + (S.quiz[k] != null ? "Tu nota en " + esc(p.name) + ": " + S.quiz[k] + "%" : "¿Cuánto sabes de " + esc(p.name) + "?") + "</span><b>Hacer el reto ›</b></button>";
    setTimeout(() => markRead(k, topicSel), 0);
    return h;
  }
  function detailCard() {
    const it = sel.t === "poi" ? poiById(sel.id) : featById(sel.id);
    const zone = focus.kind === "place" ? focus.key : null;
    const list = zone ? zoneItems(zone) : [];
    const i = list.findIndex((x) => x.t === sel.t && x.id === sel.id);
    const type = sel.t === "poi" ? it.type : it.kind;
    const meta = TYPE_ES[type] + (it.year ? " · " + yearTxt(it.year) : it.elev ? " · " + fmtInt(it.elev) + " m" : it.len ? " · " + fmtInt(it.len) + " km" : "") + (sel.t === "poi" ? " · " + P[it.city].name : "");
    const g = "https://www.google.com/maps/search/?api=1&query=" + it.ll[0] + "," + it.ll[1];
    let h = '<section class="detail" id="detail"><div class="detail-top"><button class="back" data-closesel>‹ ' + esc(zone ? P[zone].name : "Volver") + "</button>" +
      (i >= 0 && list.length > 1 ? '<span class="pager"><button class="arrow" data-nav="-1" aria-label="Anterior">‹</button><small>' + (i + 1) + " / " + list.length + '</small><button class="arrow" data-nav="1" aria-label="Siguiente">›</button></span>' : "") + "</div>" +
      '<div class="emblem big">' + GLYPH[type] + '</div><div class="eyebrow">' + esc(meta) + "</div><h2>" + esc(it.name) + '</h2><p class="lead">' + esc(it.text) + "</p>" + (it.fact ? '<div class="fact"><b>Fíjate</b>' + esc(it.fact) + "</div>" : "");
    if (S.loc) h += '<p class="muted">A ' + fmtDist(km(S.loc.ll, it.ll)) + " de ti</p>";
    if (sel.t === "poi") h += '<a class="btn ghost" href="' + g + '" target="_blank" rel="noopener">Cómo llegar en Google Maps ↗</a>';
    return h + "</section>";
  }
  function navDetail(dir) {
    const zone = focus.kind === "place" ? focus.key : null; if (!zone) return;
    const list = zoneItems(zone), i = list.findIndex((x) => x.t === sel.t && x.id === sel.id);
    const n = list[(i + dir + list.length) % list.length];
    openItem(n.t, n.id);
    const d = $("#detail"); if (d) d.classList.add(dir > 0 ? "in-right" : "in-left");
  }
  function swipe(el, onStep) {
    let x0 = null, y0 = 0, dx = 0, horiz = false;
    el.addEventListener("pointerdown", (e) => { if (e.target.closest("button, input, select, a, label, summary, .tbl, .cards")) return; x0 = e.clientX; y0 = e.clientY; dx = 0; horiz = false; });
    el.addEventListener("pointermove", (e) => { if (x0 == null) return; dx = e.clientX - x0; if (!horiz && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(e.clientY - y0) * 1.3) horiz = true; if (horiz) el.style.transform = "translateX(" + dx * .4 + "px)"; });
    el.addEventListener("pointerup", () => { if (x0 == null) return; x0 = null; el.style.transform = ""; if (horiz && Math.abs(dx) > 45) onStep(dx < 0 ? 1 : -1); });
    el.addEventListener("pointercancel", () => { x0 = null; el.style.transform = ""; });
  }
  function wireDetailSwipe() { const d = $("#detail"); if (d) swipe(d, navDetail); }

  /* Temas de la ficha */
  const rate = () => (S.rate > 20 && S.rate < 500 ? S.rate : 102);
  const eurTxt = (v) => { const e = v / rate(); return e < 10 ? e.toFixed(1).replace(".", ",").replace(",0", "") : String(Math.round(e)); };
  const rngTxt = (r) => r.hi === 0 ? "Gratis" : r.lo === r.hi ? "₹" + fmtInt(r.hi) : "₹" + fmtInt(r.lo) + "–" + fmtInt(r.hi);
  const rngEur = (r) => r.hi === 0 ? "" : r.lo === r.hi ? "≈ " + eurTxt(r.hi) + " €" : "≈ " + eurTxt(r.lo) + "–" + eurTxt(r.hi) + " €";
  function pricesBody(k) {
    const list = pricesOf(k);
    let h = PR[k] ? "" : '<p class="muted">Precios de referencia para toda India.</p>';
    h += '<div class="tbl"><table class="prices"><tbody>' + list.map((r) => "<tr><th>" + esc(r.item) + (r.note ? "<small>" + esc(r.note) + "</small>" : "") + "</th><td>" + rngTxt(r) + "<small>" + rngEur(r) + "</small></td></tr>").join("") + "</tbody></table></div>";
    h += '<details class="checker"><summary>¿Me están cobrando de más?</summary><select id="chkItem" aria-label="Qué te quieren vender">' + list.map((r, i) => '<option value="' + i + '">' + esc(r.item) + "</option>").join("") +
      '</select><div class="inline"><input id="chkPrice" type="number" inputmode="numeric" min="0" placeholder="Lo que te piden, en ₹"><button class="btn" data-check>Comprobar</button></div><div id="chkOut" aria-live="polite"></div>' +
      '<label class="rate">1 € ≈ <input id="rateInput" type="number" inputmode="decimal" min="20" max="500" value="' + rate() + '"> ₹</label></details>';
    return h + '<p class="muted">Precios orientativos de 2025-26. En entradas oficiales manda el precio de la taquilla.</p>';
  }
  function checkPrice(k) {
    const r = pricesOf(k)[+$("#chkItem").value], v = parseFloat($("#chkPrice").value), out = $("#chkOut");
    if (!(v >= 0)) { out.innerHTML = '<div class="verdict">Escribe el precio que te piden.</div>'; return; }
    let cls, msg;
    if (r.hi === 0) { cls = v === 0 ? "ok" : "bad"; msg = v === 0 ? "Correcto: es gratis." : "Esto es gratis. Si te piden dinero, es un timo o un extra que no necesitas."; }
    else if (v < r.lo * .7) { cls = "ok"; msg = "Muy barato. Comprueba la calidad o que no sea «por persona» o «solo ida»."; }
    else if (v <= r.hi) { cls = "ok"; msg = "Precio normal (" + rngTxt(r) + ")."; }
    else if (v <= r.hi * 1.5) { cls = "warn"; msg = "Algo caro. Lo normal es " + rngTxt(r) + ": regatea."; }
    else { cls = "bad"; msg = "Es " + (v / r.hi).toFixed(1).replace(".", ",") + " veces lo normal (" + rngTxt(r) + "). Di que no y prueba en otro sitio."; }
    out.innerHTML = '<div class="verdict ' + cls + '"><b>₹' + fmtInt(v) + " ≈ " + eurTxt(v) + " €.</b> " + esc(msg) + "</div>";
  }
  function topicBlock(k, anim) {
    const tops = topicsOf(k), i = tops.findIndex((t) => t.id === topicSel), t = tops[i];
    const body = t.id === "prices" ? pricesBody(k) : t.id === "tips" ? '<ol class="tips">' + TI[k].map((x) => "<li>" + esc(x) + "</li>").join("") + "</ol>" : "<ul>" + P[k].sections[t.id].map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>";
    return '<div class="topics" id="topics">' + tops.map((x) => '<button data-topic="' + x.id + '" aria-pressed="' + (x.id === topicSel) + '" class="' + (x.pr ? "pr" : "") + '">' + esc(x.label) + "</button>").join("") + "</div>" +
      '<div class="topic-body ' + anim + (t.pr ? " practical" : "") + '" id="topicBody" tabindex="0"><div class="topic-head"><h3>' + esc(t.label) + '</h3><span class="pager"><button class="arrow" data-step="-1" aria-label="Tema anterior">‹</button><small>' + (i + 1) + " / " + tops.length + '</small><button class="arrow" data-step="1" aria-label="Tema siguiente">›</button></span></div>' + body + "</div>";
  }
  function stepTopic(dir) {
    if (focus.kind !== "place") return;
    const tops = topicsOf(focus.key), i = tops.findIndex((t) => t.id === topicSel);
    setTopic(tops[(i + dir + tops.length) % tops.length].id, dir > 0 ? "in-right" : "in-left");
  }
  function setTopic(id, anim) {
    topicSel = id; $("#topicWrap").innerHTML = topicBlock(focus.key, anim || ""); wireTopics(); markRead(focus.key, id);
    const b = document.querySelector('#topics button[aria-pressed="true"]'); if (b && b.scrollIntoView) b.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }
  function wireTopics() {
    const el = $("#topicBody"); if (!el) return;
    swipe(el, stepTopic);
    el.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") stepTopic(1); if (e.key === "ArrowLeft") stepTopic(-1); });
  }
  function markRead(k, t) { const id = k + ":" + t; if (!S.read[id]) { S.read[id] = 1; addXP(2, ""); } }

  $("#panelIn").addEventListener("click", (e) => {
    if (tab !== "explore") return;
    const st = e.target.closest("[data-step]"); if (st) { stepTopic(+st.dataset.step); return; }
    const nv = e.target.closest("[data-nav]"); if (nv) { navDetail(+nv.dataset.nav); return; }
    const t = e.target.closest("[data-topic]"); if (t && focus.kind === "place") { const ids = topicsOf(focus.key).map((x) => x.id); setTopic(t.dataset.topic, ids.indexOf(t.dataset.topic) > ids.indexOf(topicSel) ? "in-right" : "in-left"); return; }
    const o = e.target.closest("[data-open]"); if (o) { const [kind, id] = o.dataset.open.split(":"); openItem(kind, id); return; }
    const gp = e.target.closest("[data-go-place]"); if (gp) { clearSel(); goPlace(gp.dataset.goPlace); return; }
    if (e.target.closest("[data-closesel]")) { const z = focus.kind === "place" ? focus.key : null; clearSel(); renderExplore(); if (z) goPlace(z); return; }
    if (e.target.closest("[data-pickmap]")) { startPick(); return; }
    if (e.target.closest("[data-gome]")) { fly(S.loc.ll, Math.max(map.getZoom(), 14)); return; }
    if (e.target.closest("[data-forget]")) { stopWatch(); S.loc = null; gpsState = "idle"; save(); drawMe(); clearSel(); renderExplore(); return; }
    if (e.target.closest("[data-check]") && focus.kind === "place") { checkPrice(focus.key); return; }
    if (e.target.closest("[data-welcome-ok]")) { S.welcomed = true; save(); renderExplore(); return; }
    const q = e.target.closest("[data-quiz]"); if (q) { setTab("play"); startQuiz(q.dataset.quiz); return; }
  });
  $("#panelIn").addEventListener("change", (e) => {
    if (e.target.id === "rateInput") { const v = parseFloat(e.target.value); if (v > 20 && v < 500) { S.rate = v; save(); if (tab === "explore" && topicSel === "prices") setTopic("prices"); } }
  });

  /* ---------- Pregúntale a Claude (opcional, plegado) ---------- */
  let sample = null, askCtl = null;
  if (window.claude && window.claude.use) window.claude.use("sample").then((s) => { sample = s; if (tab === "explore" && !game && !sel) renderExplore(); }).catch(() => {});
  function contextText() {
    const c = map.getCenter();
    let ctx = "El viajero está mirando en el mapa: " + focusName(focus) + " (centro " + c.lat.toFixed(4) + ", " + c.lng.toFixed(4) + ").";
    if (S.loc) ctx += " Está físicamente en " + S.loc.ll.join(", ") + ".";
    return ctx + " Su viaje: Delhi → Agra → Jodhpur → Ranakpur → Udaipur.";
  }
  function askBox() {
    if (!sample) return "";
    return '<details class="ask"><summary>¿Otra duda sobre ' + esc(focusName(focus)) + "? Pregúntale a Claude</summary>" + '<form id="askForm" class="inline"><input id="askInput" placeholder="Ej.: ¿qué comer aquí?" autocomplete="off"><button class="btn" type="submit">Preguntar</button></form><div class="answer" id="answer" aria-live="polite"></div></details>';
  }
  function wireAsk() { const f = $("#askForm"); if (f) f.onsubmit = (e) => { e.preventDefault(); const v = $("#askInput").value.trim(); if (v) ask(v); }; }
  async function ask(question) {
    const out = $("#answer"); if (!out || !sample) return;
    if (askCtl) askCtl.abort(); askCtl = new AbortController();
    out.textContent = "Pensando…";
    const prompt = "Eres un guía cultural experto en India que responde en español de España, con tono cercano y preciso, en 100-150 palabras, sin markdown. Si das cifras, que sean fiables y aproximadas; si no estás seguro de algo, dilo.\n\n" + contextText() + "\n\nPregunta: " + question;
    try { await sample(prompt, { signal: askCtl.signal, modelTier: "quick", onText: ({ text }) => { out.textContent = text; } }); }
    catch (e) { if (e && e.code === "cancelled") return; out.textContent = e && e.code === "not_granted" ? "No se ha dado permiso para usar Claude aquí." : "No he podido obtener respuesta. Inténtalo de nuevo."; }
  }

  /* ---------- Retos ---------- */
  let pickPlace = "delhi";
  const hasWhere = (k) => POIS.filter((p) => p.city === k).length >= 3;
  function renderPlay(keep) {
    if (game) return;
    if (!keep && focus.kind === "place" && P[focus.key].quiz && P[focus.key].quiz.length) pickPlace = focus.key;
    if (!P[pickPlace].quiz) pickPlace = "india";
    let h = '<section class="place"><div class="eyebrow">Aprender jugando</div><h2>Retos</h2></section>';
    h += '<div class="chips-row" id="picker">' + QUIZ_KEYS.map((k) => '<button data-pick="' + k + '" aria-pressed="' + (k === pickPlace) + '">' + esc(P[k].name) + "</button>").join("") + "</div>";
    h += '<div class="games">' +
      gameBtn("quiz", "?", "Test de " + P[pickPlace].name, P[pickPlace].quiz.length + " preguntas") +
      (hasWhere(pickPlace) ? gameBtn("where", "◎", "¿Dónde está?", "Sitúa en el mapa los lugares de " + P[pickPlace].name) : "") +
      gameBtn("cities", "⌖", "Ciudades en el mapa", "Sitúa tus cinco paradas") +
      gameBtn("nature", "▲", "Montañas y ríos", "Sitúa picos, ríos y desiertos") +
      gameBtn("time", "↕", "Línea del tiempo", "Ordena 5 acontecimientos") + "</div>";
    $("#panelIn").innerHTML = h;
  }
  const gameBtn = (id, ic, t, s) => '<button class="game" data-game="' + id + '"><span class="ic">' + ic + "</span><span><b>" + esc(t) + "</b><span>" + esc(s) + "</span></span></button>";
  $("#panelIn").addEventListener("click", (e) => {
    if (tab !== "play") return;
    const pk = e.target.closest("[data-pick]"); if (pk) { pickPlace = pk.dataset.pick; goPlace(pickPlace); renderPlay(true); return; }
    const g = e.target.closest("[data-game]"); if (g) {
      const t = g.dataset.game;
      if (t === "quiz") startQuiz(pickPlace); else if (t === "where") startWhere(pickPlace); else if (t === "cities") startWhere(null); else if (t === "nature") startWhere("@nature"); else if (t === "time") startTime();
      return;
    }
    const a = e.target.closest("[data-ans]"); if (a && game && game.type === "quiz") { answerQuiz(+a.dataset.ans); return; }
    if (e.target.closest("[data-next]")) { if (game && game.next) game.next(); return; }
    if (e.target.closest("[data-exit]")) { endGame(); renderPlay(true); return; }
    const o = e.target.closest("[data-ord]"); if (o && game && game.type === "time") { pickOrder(+o.dataset.ord); return; }
  });
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function endGame() {
    if (game && game.layer) map.removeLayer(game.layer);
    if (game && game.onClick) map.off("click", game.onClick);
    if (tiles && !map.hasLayer(tiles)) tiles.addTo(map);
    game = null; document.getElementById("app").classList.remove("playing"); forceLayers = true; onMove(); layerVisibility();
  }
  const prog = (n, i, res) => '<div class="prog">' + Array.from({ length: n }, (_, k) => '<i class="' + (k < i ? (res[k] ? "ok" : "ko") : k === i ? "now" : "") + '"></i>').join("") + "</div>";

  function startQuiz(k) {
    const qs = shuffle(P[k].quiz).map((q) => { const order = shuffle(q.a.map((_, i) => i)); return { q: q.q, a: order.map((i) => q.a[i]), c: order.indexOf(q.c), why: q.why }; });
    game = { type: "quiz", key: k, qs, i: 0, res: [], answered: false };
    game.next = () => { game.i++; game.answered = false; drawQuiz(); };
    drawQuiz();
  }
  function drawQuiz() {
    const g = game, el = $("#panelIn");
    if (g.i >= g.qs.length) {
      const ok = g.res.filter(Boolean).length, pct = Math.round(ok / g.qs.length * 100);
      const msg = pct === 100 ? "¡Perfecto!" : pct >= 80 ? "¡Sello conseguido!" : pct >= 50 ? "Bien. Repasa la ficha y vuelve a intentarlo." : "Lee la ficha de este lugar y vuelve a probar.";
      const prev = S.quiz[g.key]; if (prev == null || pct > prev) S.quiz[g.key] = pct; if (pct >= 80 && (prev == null || prev < 80)) addXP(25, "Sello de " + P[g.key].name);
      S.games++; save();
      el.innerHTML = '<section class="q"><div class="eyebrow">Test · ' + esc(P[g.key].name) + '</div><div class="score">' + ok + "/" + g.qs.length + "</div><h3>" + esc(msg) + '</h3><div class="row"><button class="btn accent" data-game="quiz">Repetir</button><button class="btn ghost" data-exit>Otros retos</button></div></section>';
      return;
    }
    const q = g.qs[g.i];
    el.innerHTML = '<section class="q"><div class="eyebrow">Test · ' + esc(P[g.key].name) + " · " + (g.i + 1) + "/" + g.qs.length + "</div>" + prog(g.qs.length, g.i, g.res) + "<h3>" + esc(q.q) + '</h3><div class="opts">' +
      q.a.map((a, i) => '<button data-ans="' + i + '">' + esc(a) + "</button>").join("") + '</div><div id="qwhy"></div><div class="row"><button class="btn ghost" data-exit>Salir</button></div></section>';
    pickPlace = g.key;
  }
  function answerQuiz(i) {
    const g = game; if (g.answered) return; g.answered = true;
    const q = g.qs[g.i], ok = i === q.c; g.res.push(ok);
    if (ok) addXP(10, "");
    document.querySelectorAll("[data-ans]").forEach((b, k) => { b.disabled = true; if (k === q.c) b.classList.add("ok"); else if (k === i) b.classList.add("ko"); });
    $("#qwhy").innerHTML = '<div class="why"><b>' + (ok ? "Correcto. " : "No exactamente. ") + "</b>" + esc(q.why || "") + '</div><div class="row" style="margin-top:10px"><button class="btn accent" data-next>' + (g.i + 1 < g.qs.length ? "Siguiente" : "Ver resultado") + "</button></div>";
  }

  function startWhere(city) {
    let targets, scale;
    if (city === "@nature") { targets = shuffle(FEAT.filter((f) => f.rank || f.kind === "peak")).slice(0, 5).map((f) => ({ name: f.name, ll: f.ll, hint: TYPE_ES[f.kind] + (f.elev ? " de " + fmtInt(f.elev) + " m" : "") })); scale = 500; }
    else if (city) {
      targets = shuffle(POIS.filter((p) => p.city === city)).slice(0, 5).map((p) => ({ name: p.name, ll: p.ll, hint: TYPE_ES[p.type] }));
      scale = Math.max(3, Math.max.apply(null, targets.map((t) => km(P[city].ll, t.ll))) * .6);
    } else { targets = shuffle(STOPS).map((k) => ({ name: P[k].name, ll: P[k].ll, hint: CITY_HINT[k] })); scale = 400; }
    clearSel();
    game = { type: "where", city, targets, i: 0, pts: 0, res: [], layer: L.layerGroup().addTo(map), scale, locked: false };
    document.getElementById("app").classList.add("playing");
    if (city && city !== "@nature") map.flyToBounds(L.latLngBounds(targets.map((t) => t.ll)).pad(.4), { duration: .9, maxZoom: P[city].zoom }); else fly([23.5, 80], 5);
    if (tiles && map.hasLayer(tiles)) map.removeLayer(tiles);
    game.onClick = (e) => {
      if (!game || game.locked) return; game.locked = true;
      const t = game.targets[game.i], d = km([e.latlng.lat, e.latlng.lng], t.ll);
      const pts = Math.max(0, Math.round(100 * (1 - d / game.scale)));
      game.pts += pts; game.res.push(pts >= 50);
      game.layer.addLayer(L.marker(e.latlng, { interactive: false, icon: divIcon('<div class="guess-pin"></div>') }));
      game.layer.addLayer(L.marker(t.ll, { interactive: false, icon: divIcon('<div class="truth-pin"></div>') }));
      game.layer.addLayer(L.polyline([e.latlng, t.ll], { color: css("--accent"), weight: 2, dashArray: "4 6", interactive: false }));
      if (pts > 0) addXP(Math.max(1, Math.round(pts / 10)), "");
      drawWhere(d, pts);
    };
    map.on("click", game.onClick);
    game.next = () => { game.i++; game.locked = false; game.layer.clearLayers(); drawWhere(); };
    forceLayers = true; layerVisibility(); drawWhere();
  }
  function drawWhere(d, pts) {
    const g = game, el = $("#panelIn");
    if (g.i >= g.targets.length) {
      S.games++; save();
      el.innerHTML = '<section class="q"><div class="eyebrow">¿Dónde está?</div><div class="score">' + g.pts + "</div><h3>puntos de " + g.targets.length * 100 + '</h3><div class="row"><button class="btn accent" data-again>Otra vez</button><button class="btn ghost" data-exit>Otros retos</button></div></section>';
      el.querySelector("[data-again]").onclick = () => { const c = g.city; endGame(); startWhere(c); };
      return;
    }
    const t = g.targets[g.i];
    el.innerHTML = '<section class="q"><div class="eyebrow">¿Dónde está? · ' + (g.i + 1) + "/" + g.targets.length + "</div>" + prog(g.targets.length, g.i, g.res) +
      "<h3>Toca en el mapa: " + esc(t.name) + '</h3><p class="muted">Pista: ' + esc(t.hint) + ".</p>" +
      (d != null ? '<div class="why"><b>' + pts + " puntos.</b> Te has quedado a " + fmtDist(d) + '.</div><div class="row"><button class="btn accent" data-next>' + (g.i + 1 < g.targets.length ? "Siguiente" : "Ver resultado") + "</button></div>" : "") +
      '<div class="row"><button class="btn ghost" data-exit>Salir</button></div></section>';
  }

  function startTime() { game = { type: "time", items: shuffle(window.TIMELINE).slice(0, 5), picked: [], done: false }; drawTime(); }
  function drawTime() {
    const g = game, el = $("#panelIn"), sorted = g.items.slice().sort((a, b) => a.y - b.y);
    el.innerHTML = '<section class="q"><div class="eyebrow">Línea del tiempo</div><h3>Toca del más antiguo al más reciente</h3><div class="order">' +
      g.items.map((it, i) => { const pos = g.picked.indexOf(i); const cls = g.done ? (sorted[pos] === it ? "ok" : "ko") : ""; return '<button data-ord="' + i + '" class="' + cls + (pos >= 0 ? " picked" : "") + '"' + (g.done ? " disabled" : "") + '><span class="n">' + (pos >= 0 ? pos + 1 : "") + "</span><span>" + esc(it.t) + '</span><span class="y">' + (g.done ? yearTxt(it.y) : "") + "</span></button>"; }).join("") +
      "</div>" + (g.done ? '<div class="why">' + esc(g.msg) + '</div><div class="row"><button class="btn accent" data-retime>Otra ronda</button><button class="btn ghost" data-exit>Otros retos</button></div>' : '<div class="row"><button class="btn ghost" data-undo' + (g.picked.length ? "" : " disabled") + '>Deshacer</button><button class="btn ghost" data-exit>Salir</button></div>') + "</section>";
    const r = el.querySelector("[data-retime]"); if (r) r.onclick = startTime;
    const u = el.querySelector("[data-undo]"); if (u) u.onclick = () => { g.picked.pop(); drawTime(); };
  }
  function pickOrder(i) {
    const g = game; if (g.done || g.picked.includes(i)) return;
    g.picked.push(i);
    if (g.picked.length === g.items.length) {
      const sorted = g.items.slice().sort((a, b) => a.y - b.y), ok = g.picked.filter((idx, pos) => g.items[idx] === sorted[pos]).length;
      g.done = true; g.msg = ok === g.items.length ? "¡Orden perfecto!" : ok + " de " + g.items.length + " en su sitio."; addXP(ok * 4, ""); S.games++; save();
    }
    drawTime();
  }

  /* ---------- Pasaporte ---------- */
  function renderPass() {
    const keys = QUIZ_KEYS, lv = level(), nx = LEVELS.find((l) => l[0] > S.xp);
    const pct = nx ? Math.round((S.xp - lv[0]) / (nx[0] - lv[0]) * 100) : 100;
    const placesSeen = Object.keys(S.seen).length, poisRead = POIS.filter((p) => S.read["poi:" + p.id]).length;
    let h = '<section class="place"><div class="eyebrow">Tu progreso</div><h2>' + esc(lv[1]) + '</h2><p class="tag">' + S.xp + " puntos" + (nx ? " · " + (nx[0] - S.xp) + " para " + esc(nx[1]) : "") + '</p><div class="bar"><i style="width:' + pct + '%"></i></div><div class="facts"><span><small>Zonas visitadas</small>' + placesSeen + "</span><span><small>Lugares leídos</small>" + poisRead + "/" + POIS.length + "</span><span><small>Sellos</small>" + keys.filter((k) => S.quiz[k] >= 80).length + "/" + keys.length + "</span></div></section>";
    h += '<div class="stamps">' + keys.map((k) => { const got = S.quiz[k] >= 80; return '<button class="stamp' + (got ? " got" : "") + '" data-stamp="' + k + '"><span class="seal">' + esc(P[k].name.charAt(0)) + "</span><b>" + esc(P[k].name) + "</b><small>" + (got ? "Sello · " + S.quiz[k] + "%" : S.quiz[k] != null ? S.quiz[k] + "%" : "Sin sello") + "</small></button>"; }).join("") + "</div>";
    h += '<p class="muted">Consigues un sello con un 80% o más en el test de cada lugar. Tu progreso se guarda en este navegador.</p><div class="row"><button class="btn ghost" id="reset">Borrar progreso</button></div><div id="resetBox"></div>';
    $("#panelIn").innerHTML = h;
    $("#reset").onclick = () => { $("#resetBox").innerHTML = '<div class="why">¿Seguro? Se borran puntos y sellos. <div class="row" style="margin-top:8px"><button class="btn accent" id="resetYes">Sí, borrar</button><button class="btn ghost" id="resetNo">Cancelar</button></div></div>'; $("#resetYes").onclick = () => { S = { xp: 0, read: {}, seen: {}, quiz: {}, games: 0, loc: S.loc, rate: S.rate, welcomed: true }; save(); renderPass(); }; $("#resetNo").onclick = () => { $("#resetBox").innerHTML = ""; }; };
    document.querySelectorAll("[data-stamp]").forEach((b) => { b.onclick = () => { const k = b.dataset.stamp; goPlace(k); setTab("play"); pickPlace = k; renderPlay(true); }; });
  }

  /* ---------- arranque ---------- */
  map.on("moveend", onMove);
  map.on("zoomend", layerVisibility);
  drawMe(); renderRoute(); renderExplore(); layerVisibility();
})();
