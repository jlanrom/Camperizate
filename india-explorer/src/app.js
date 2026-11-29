(function () {
  "use strict";
  const P = window.PLACES, POIS = window.POIS, TOPICS = window.TOPICS, GEO = window.GEO, FEAT = window.GEOFEAT;
  const STOPS = ["delhi", "agra", "jodhpur", "ranakpur", "udaipur"];
  const CITIES = Object.keys(P).filter((k) => P[k].level === "ciudad" || P[k].level === "lugar");
  const QUIZ_KEYS = ["india"].concat(STOPS, Object.keys(P).filter((k) => !STOPS.includes(k) && k !== "india" && P[k].quiz && P[k].quiz.length));
  const GLYPH = { fort: "🏰", tomb: "🕌", mosque: "🕌", temple: "🛕", palace: "👑", lake: "💧", park: "🌳", market: "🛍️", memorial: "🕯️", tower: "🗼" };
  const TYPE_ES = { fort: "Fortaleza", tomb: "Mausoleo", mosque: "Mezquita / santuario", temple: "Templo", palace: "Palacio", lake: "Agua", park: "Naturaleza / jardín", market: "Barrio / mercado", memorial: "Memorial", tower: "Torre / observatorio" };
  const KIND_ES = { peak: "Montaña", range: "Cordillera", region: "Región natural", river: "Río" };
  const CITY_HINT = { delhi: "la capital, a orillas del Yamuna", agra: "Uttar Pradesh, unos 200 km al sur de Delhi", jodhpur: "al borde del desierto de Thar, en Rajastán", ranakpur: "en un valle de los Aravalli, entre Jodhpur y Udaipur", udaipur: "en el sur de Rajastán, entre lagos" };
  const LEVELS = [[0, "Turista"], [80, "Viajero"], [200, "Explorador"], [400, "Cronista"], [700, "Maharajá del saber"], [1200, "Gurú del mapa"]];
  const PR = window.PRICES || {}, TI = window.TIPS || {};
  const KEY_OF_STATE = window.STATE_KEY, STATE_OF_KEY = {};
  Object.keys(KEY_OF_STATE).forEach((s) => { STATE_OF_KEY[KEY_OF_STATE[s]] = s; });
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtInt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const yearTxt = (y) => y < 0 ? (-y) + " a.C." : String(y);

  /* ---------- progreso (solo en este navegador) ---------- */
  const KEY = "mirador-india-v1";
  let S = { xp: 0, read: {}, seen: {}, quiz: {}, games: 0, loc: null, rate: 102, welcomed: false, nick: "" };
  try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} renderXP(); };
  function addXP(n, why) { S.xp += n; save(); if (why && n >= 5) toast("+" + n + " XP · " + why); syncScore(); }
  function level() { let l = LEVELS[0]; for (const x of LEVELS) if (S.xp >= x[0]) l = x; return l; }
  function renderXP() { $("#xp").innerHTML = S.xp + " XP <small>· " + esc(level()[1]) + "</small>"; }
  let toastT;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2400); }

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

  /* ---------- mapa ---------- */
  let focusState = null, game = null, pickMode = false;
  const map = L.map("map", { zoomControl: false, minZoom: 4, maxZoom: 17, attributionControl: true }).setView(P.india.ll, 5);
  map.setMaxBounds([[-2, 55], [42, 105]]);
  L.control.zoom({ position: "bottomleft" }).addTo(map);
  map.attributionControl.setPrefix(false).addAttribution("Fronteras y ríos: Natural Earth");
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  const neighStyle = () => ({ color: css("--line"), weight: 1, fillColor: css("--neigh"), fillOpacity: 1 });
  const neighLayer = L.geoJSON(GEO.neigh, { interactive: false, style: neighStyle }).addTo(map);
  function stateStyle(f) {
    const on = focusState && f.properties.name === focusState;
    return { color: css("--ink-2"), weight: on ? 2 : .7, opacity: on ? .9 : .45, fillColor: on ? css("--land-hi") : css("--land"), fillOpacity: on ? .55 : 1 };
  }
  const stateLayer = L.geoJSON(GEO.states, { style: stateStyle, onEachFeature: (f, l) => l.on("click", (e) => { if (!game && !pickMode) map.flyTo(e.latlng, Math.max(map.getZoom(), 6), { duration: 1 }); }) }).addTo(map);
  let riverSel = null;
  const riverStyle = (f) => {
    const on = riverSel && f.properties.id === riverSel;
    const z = map.getZoom();
    const main = ["ganges", "yamuna", "brahmaputra", "indus", "narmada", "godavari", "krishna", "kaveri"].includes(f.properties.id);
    return { color: on ? css("--accent") : css("--river"), weight: on ? 4 : (main ? 2 : 1.2) + (z >= 7 ? 1 : 0), opacity: .95 };
  };
  const riverLayer = L.geoJSON(GEO.rivers, { style: riverStyle, onEachFeature: (f, l) => l.on("click", (e) => { if (game || pickMode) return; L.DomEvent.stop(e); openFeat(f.properties.id, false); }) }).addTo(map);
  const repaint = () => { neighLayer.setStyle(neighStyle); stateLayer.setStyle(stateStyle); riverLayer.setStyle(riverStyle); routeLine.setStyle({ color: css("--accent") }); };
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener && mq.addEventListener("change", repaint);
  new MutationObserver(repaint).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // Teselas de OpenStreetMap si el entorno las permite (versión independiente)
  let tiles = null;
  (function tryTiles() {
    const img = new Image();
    img.onload = () => {
      tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { minZoom: 9, maxZoom: 19, opacity: .9,
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' });
      if (!game) tiles.addTo(map);
    };
    img.src = "https://tile.openstreetmap.org/5/22/13.png";
  })();

  const divIcon = (html) => L.divIcon({ className: "", html, iconSize: [0, 0] });
  // Etiquetas de estado
  const stateLabels = L.layerGroup();
  GEO.states.features.forEach((f) => {
    if (["Delhi", "Chandigarh", "Lakshadweep", "Puducherry", "Dadra and Nagar Haveli and Daman and Diu", "Goa", "Sikkim", "Tripura"].includes(f.properties.name)) return;
    const c = L.geoJSON(f).getBounds().getCenter();
    stateLabels.addLayer(L.marker(c, { interactive: false, icon: divIcon('<div class="state-label">' + esc(stateNameEs(f.properties.name)) + "</div>") }));
  });

  // Geografía física
  const peakBig = L.layerGroup(), peakSmall = L.layerGroup(), regionBig = L.layerGroup(), regionSmall = L.layerGroup(), riverNames = L.layerGroup();
  FEAT.forEach((f) => {
    let m;
    if (f.kind === "peak") {
      m = L.marker(f.ll, { icon: divIcon('<button class="peak" aria-label="' + esc(f.name) + '"><b>▲</b><span>' + esc(f.name) + "<small>" + fmtInt(f.elev) + " m</small></span></button>") });
      (f.elev >= 7500 || f.id === "gurushikhar" || f.id === "anamudi" ? peakBig : peakSmall).addLayer(m);
    } else if (f.kind === "river") {
      m = L.marker(f.ll, { icon: divIcon('<button class="river-label">' + esc(f.name) + "</button>") });
      riverNames.addLayer(m);
    } else {
      m = L.marker(f.ll, { icon: divIcon('<button class="region-label ' + f.kind + '">' + esc(f.name) + "</button>") });
      (f.rank ? regionBig : regionSmall).addLayer(m);
    }
    m.on("click", (e) => { if (game || pickMode) return; L.DomEvent.stop(e); openFeat(f.id, false); });
  });

  // Ruta y ciudades
  const routeLine = L.polyline(STOPS.map((k) => P[k].ll), { color: css("--accent"), weight: 3, dashArray: "6 8", opacity: .9, interactive: false }).addTo(map);
  const stopMarkers = L.layerGroup().addTo(map), cityMarkers = L.layerGroup();
  CITIES.forEach((k) => {
    const i = STOPS.indexOf(k);
    const m = L.marker(P[k].ll, { zIndexOffset: i >= 0 ? 1000 : 500, icon: divIcon(i >= 0 ? '<div class="city-pin"><i>' + (i + 1) + "</i><span>" + esc(P[k].name) + "</span></div>" : '<div class="city-pin minor"><i></i><span>' + esc(P[k].name) + "</span></div>") });
    m.on("click", () => { if (!game && !pickMode) goPlace(k); });
    (i >= 0 ? stopMarkers : cityMarkers).addLayer(m);
  });

  // Monumentos y naturaleza
  const poiTop = L.layerGroup(), poiRest = L.layerGroup(), poiNames = L.layerGroup();
  const poiMarkers = {};
  function poiIcon(p, sel) { return divIcon('<div class="poi-pin' + (sel ? " sel" : "") + (p.type === "park" ? " nat" : "") + '">' + GLYPH[p.type] + "</div>"); }
  POIS.forEach((p) => {
    const m = L.marker(p.ll, { title: p.name, icon: poiIcon(p, false), riseOnHover: true });
    m.on("click", () => { if (!game && !pickMode) openPoi(p.id, true); });
    poiMarkers[p.id] = m; (p.rank ? poiTop : poiRest).addLayer(m);
    poiNames.addLayer(L.marker(p.ll, { interactive: false, icon: divIcon('<div class="poi-label">' + esc(p.name) + "</div>") }));
  });

  // Tu ubicación
  const meLayer = L.layerGroup().addTo(map);

  function layerVisibility() {
    const z = map.getZoom(), hideAnswers = game && game.type === "where";
    const show = (layer, on) => { if (on && !map.hasLayer(layer)) layer.addTo(map); if (!on && map.hasLayer(layer)) map.removeLayer(layer); };
    show(stateLabels, z >= 5 && z <= 7 && !hideAnswers);
    show(regionBig, z >= 5 && z <= 7 && !hideAnswers);
    show(regionSmall, z >= 6 && z <= 8 && !hideAnswers);
    show(peakBig, z >= 5 && !hideAnswers);
    show(peakSmall, z >= 6 && !hideAnswers);
    show(riverNames, z >= 6 && z <= 11 && !hideAnswers);
    show(poiTop, z >= 6 && !hideAnswers);
    show(poiRest, z >= 10 && !hideAnswers);
    show(poiNames, z >= 14 && !hideAnswers);
    show(stopMarkers, z <= 13 && !hideAnswers);
    show(cityMarkers, z >= 6 && z <= 13 && !hideAnswers);
    show(riverLayer, !(tiles && map.hasLayer(tiles) && z >= 10));
    document.getElementById("map").dataset.z = z >= 7 ? "hi" : "lo";
    if (riverSel || z === 7 || z === 6) riverLayer.setStyle(riverStyle);
  }

  /* ---------- foco: qué estás mirando ---------- */
  let pendingTopic = "";
  let focus = { kind: "place", key: "india" }, sel = null, topicSel = "geo", tab = "explore";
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
    if (map.getZoom() < 6) return null;
    if (f.kind === "state") return f.state;
    if (f.kind !== "place") return null;
    return STATE_OF_KEY[f.key] || CITY_STATE[f.key] || null;
  }

  function onMove() {
    layerVisibility();
    if (game) return;
    const f = computeFocus();
    const st = focusStateName(f);
    if (st !== focusState) { focusState = st; stateLayer.setStyle(stateStyle); }
    $("#lensLabel").textContent = nearLabel(f);
    let dirty = false;
    if (sel && sel.t !== "me" && !map.getBounds().pad(.2).contains(selLL())) { clearSel(); dirty = true; }
    if (!sameFocus(f, focus)) { focus = f; topicSel = pendingTopic; pendingTopic = ""; if (f.kind === "place") markSeen(f.key); dirty = true; renderRoute(); }
    if (dirty && tab === "explore") renderExplore();
  }
  function nearLabel(f) {
    if (map.getZoom() >= 13) {
      const c = map.getCenter(), ll = [c.lat, c.lng];
      let best = null, bd = 1e9; POIS.forEach((p) => { const d = km(ll, p.ll); if (d < bd) { bd = d; best = p; } });
      if (best && bd < 1.5) return best.name + " · " + fmtDist(bd);
    }
    return focusName(f);
  }
  function markSeen(k) { if (!S.seen[k]) { S.seen[k] = 1; addXP(5, P[k].level === "ciudad" || P[k].level === "lugar" ? "Has llegado a " + P[k].name : ""); } }

  function goPlace(k) { map.flyTo(P[k].ll, P[k].zoom, { duration: 1.4 }); }
  const poiById = (id) => POIS.find((x) => x.id === id), featById = (id) => FEAT.find((x) => x.id === id);
  function selLL() { return sel.t === "poi" ? poiById(sel.id).ll : sel.t === "feat" ? featById(sel.id).ll : S.loc && S.loc.ll; }
  function clearSel() {
    if (sel && sel.t === "poi") poiMarkers[sel.id].setIcon(poiIcon(poiById(sel.id), false));
    if (sel && sel.t === "feat" && riverSel) { riverSel = null; riverLayer.setStyle(riverStyle); }
    sel = null;
  }
  function openPoi(id, fly) {
    const p = poiById(id);
    clearSel(); sel = { t: "poi", id }; poiMarkers[id].setIcon(poiIcon(p, true));
    if (fly) map.flyTo(p.ll, Math.max(map.getZoom(), p.rank && map.getZoom() < 9 ? 13 : 15), { duration: 1 });
    if (!S.read["poi:" + id]) { S.read["poi:" + id] = 1; addXP(3, ""); }
    setTab("explore");
  }
  function openFeat(id, fly) {
    const f = featById(id);
    clearSel(); sel = { t: "feat", id };
    if (f.kind === "river") { riverSel = id; riverLayer.setStyle(riverStyle); }
    if (fly) map.flyTo(f.ll, f.kind === "peak" ? 9 : 7, { duration: 1 });
    if (!S.read["geo:" + id]) { S.read["geo:" + id] = 1; addXP(3, ""); }
    setTab("explore");
  }

  /* ---------- barra de ruta y botones ---------- */
  function renderRoute() {
    const cur = focus.kind === "place" ? focus.key : null;
    $("#route").innerHTML = '<button data-go="india" class="' + (cur === "india" ? "on" : "") + '">India</button>' +
      STOPS.map((k, i) => '<button data-go="' + k + '" class="' + (cur === k ? "on" : "") + '"><b>' + (i + 1) + "</b>" + esc(P[k].name) + "</button>").join("");
  }
  $("#route").addEventListener("click", (e) => { const b = e.target.closest("button[data-go]"); if (b && !game) goPlace(b.dataset.go); });
  $("#btnIndia").onclick = () => { if (!game) goPlace("india"); };
  $("#btnLocate").onclick = () => { if (!game) locate(); };

  /* ---------- ubicación ---------- */
  let watchId = null, gpsState = "idle";
  function drawMe() {
    meLayer.clearLayers();
    if (!S.loc) return;
    if (S.loc.acc && S.loc.acc < 3000) meLayer.addLayer(L.circle(S.loc.ll, { radius: S.loc.acc, color: css("--blue"), weight: 1, fillOpacity: .1, interactive: false }));
    const m = L.marker(S.loc.ll, { zIndexOffset: 2000, icon: divIcon('<div class="me-pin' + (S.loc.src === "gps" ? " live" : "") + '"></div>') });
    m.on("click", () => { if (!game && !pickMode) showMe(false); });
    meLayer.addLayer(m);
  }
  function setLoc(ll, src, acc) {
    const first = !S.loc;
    S.loc = { ll: [+ll[0].toFixed(5), +ll[1].toFixed(5)], src, acc: acc || null, t: Date.now() };
    save(); drawMe();
    if (first) addXP(5, "Ubicación marcada");
  }
  function locate() {
    if (S.loc && sel && sel.t === "me") { map.flyTo(S.loc.ll, Math.max(map.getZoom(), 14), { duration: 1 }); return; }
    if (S.loc && S.loc.src === "gps" && watchId != null) { showMe(true); return; }
    if (!navigator.geolocation) { gpsState = "denied"; showMe(false); return; }
    gpsState = "asking"; showMe(false); toast("Buscando tu posición...");
    let got = false;
    try {
      watchId = navigator.geolocation.watchPosition((pos) => {
        const firstFix = !got; got = true; gpsState = "ok";
        setLoc([pos.coords.latitude, pos.coords.longitude], "gps", pos.coords.accuracy);
        if (firstFix) showMe(true); else if (sel && sel.t === "me" && tab === "explore") renderExplore();
      }, () => { if (!got) { gpsState = "denied"; stopWatch(); if (sel && sel.t === "me") renderExplore(); } }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
    } catch (e) { gpsState = "denied"; showMe(false); }
  }
  function stopWatch() { if (watchId != null && navigator.geolocation) navigator.geolocation.clearWatch(watchId); watchId = null; }
  function showMe(fly) {
    clearSel(); sel = { t: "me" };
    if (fly && S.loc) map.flyTo(S.loc.ll, Math.max(map.getZoom(), 13), { duration: 1.2 });
    setTab("explore");
  }
  function parseCoords(s) {
    s = s.trim();
    let m = s.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/) || s.match(/[?&](?:q|query|ll|center)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i) || s.match(/(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)/);
    if (m) return [parseFloat(m[1]), parseFloat(m[2])];
    m = s.match(/(\d+(?:\.\d+)?)\s*°?\s*([NS])[\s,]+(\d+(?:\.\d+)?)\s*°?\s*([EO W])/i);
    if (m) return [(m[2].toUpperCase() === "S" ? -1 : 1) * parseFloat(m[1]), (/[OW]/i.test(m[4]) ? -1 : 1) * parseFloat(m[3])];
    return null;
  }
  function meCard() {
    let h = '<section class="me-card"><button class="close" data-closesel aria-label="Cerrar">×</button><div class="eyebrow">Tu ubicación</div>';
    if (S.loc) {
      const ll = S.loc.ll, st = stateAt(ll[0], ll[1]);
      const near = POIS.map((p) => [p, km(ll, p.ll)]).sort((a, b) => a[1] - b[1]).slice(0, 6);
      let city = null, cd = 1e9; CITIES.forEach((k) => { const d = km(ll, P[k].ll); if (d < cd) { cd = d; city = k; } });
      const ago = Math.round((Date.now() - S.loc.t) / 60000);
      h += "<h3>" + (cd < 30 ? "Estás en " + esc(P[city].name) : st ? "Estás en " + esc(stateNameEs(st)) : "Estás fuera de India") + "</h3>";
      h += '<p class="muted" style="margin:0">' + (S.loc.src === "gps" ? "GPS" + (S.loc.acc ? " · precisión ±" + fmtDist(S.loc.acc / 1000) : "") + (watchId != null ? " · en directo" : "") : "Marcada a mano") + " · " + (ago < 1 ? "ahora" : "hace " + (ago < 60 ? ago + " min" : Math.round(ago / 60) + " h")) + "</p>";
      h += '<div class="sec-title" style="margin-top:6px">Cerca de ti</div><ul class="pois">' + near.map((x) => '<li><button data-poi="' + x[0].id + '"><span class="glyph">' + GLYPH[x[0].type] + "</span><span>" + esc(x[0].name) + '</span><span class="yr">' + fmtDist(x[1]) + "</span></button></li>").join("") + "</ul>";
      h += '<div class="row"><button class="btn" data-gome>Centrar en mí</button>' + (city && cd < 30 ? '<button class="btn ghost" data-go-place="' + city + '">Ficha de ' + esc(P[city].name) + "</button>" : "") + "</div>";
    } else {
      h += "<h3>" + (gpsState === "asking" ? "Buscando tu posición..." : "¿Dónde estás?") + "</h3>";
    }
    if (gpsState === "denied" || !S.loc || S.loc.src !== "gps") {
      h += '<div class="loc-help">' + (gpsState === "denied" ? '<p style="margin:0"><b>Esta vista no puede leer el GPS de tu móvil.</b> Puedes marcar tu posición de dos formas:</p>' : '<p style="margin:0">También puedes marcar tu posición a mano:</p>') +
        '<button class="btn accent" data-pickmap>Tocar en el mapa dónde estoy</button>' +
        '<form id="coordForm" class="coordform"><input id="coordInput" placeholder="Pega coordenadas o un enlace de Google Maps" autocomplete="off"><button class="btn" type="submit">Usar</button></form>' +
        '<p class="muted" style="margin:0">En Google Maps, toca tu punto azul (o mantén pulsado un sitio): verás las coordenadas, como 26.2978, 73.0185. Cópialas y pégalas aquí.</p>' +
        (gpsState !== "denied" && gpsState !== "asking" ? '<button class="btn ghost" data-gps>Intentar con el GPS</button>' : "") + "</div>";
    }
    if (S.loc) h += '<div class="row"><button class="btn ghost" data-forget>Borrar mi ubicación</button></div>';
    return h + "</section>";
  }
  function startPick() {
    pickMode = true; document.getElementById("app").classList.add("picking");
    $("#pickBanner").hidden = false;
    if (window.matchMedia("(max-width: 760px)").matches) $("#panel").classList.remove("big");
  }
  function endPick() { pickMode = false; document.getElementById("app").classList.remove("picking"); $("#pickBanner").hidden = true; }
  $("#pickCancel").onclick = endPick;
  map.on("click", (e) => {
    if (!pickMode) return;
    endPick(); stopWatch(); setLoc([e.latlng.lat, e.latlng.lng], "manual", null); showMe(false);
    toast("Ubicación marcada");
  });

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
  function welcomeCard() {
    return '<section class="welcome"><div class="eyebrow">Bienvenida</div><h3>Cómo funciona el Mirador</h3><ol class="steps">' +
      "<li><b>Mueve el mapa.</b> Lo que quede dentro del círculo naranja es lo que estás mirando: el panel te cuenta su historia, su gente, su naturaleza…</li>" +
      "<li><b>Desliza la ficha</b> a los lados para pasar de un tema a otro. Empieza por <b>Precios</b> y <b>Consejos</b> para que no te timen.</li>" +
      "<li><b>Toca los iconos</b> del mapa: monumentos, parques, picos ▲ y ríos tienen su ficha.</li>" +
      "<li><b>◎ Tu ubicación</b> te dice dónde estás y qué tienes cerca.</li>" +
      "<li><b>Retos y Pasaporte</b>: gana sellos y compara puntos con tu grupo de viaje.</li></ol>" +
      '<button class="btn accent" data-welcome-ok>¡Vamos!</button></section>';
  }
  function renderExplore() {
    let h = S.welcomed ? "" : welcomeCard();
    if (sel && sel.t === "poi") h += poiCard(poiById(sel.id));
    else if (sel && sel.t === "feat") h += featCard(featById(sel.id));
    else if (sel && sel.t === "me") h += meCard();
    if (focus.kind === "place") h += placeView(focus.key);
    else if (focus.kind === "state") h += '<section class="place"><div class="eyebrow">estado o territorio</div><h2>' + esc(stateNameEs(focus.state)) + '</h2><p class="tag">Capital: <b>' + esc((window.STATE_INFO[focus.state] || ["", "—"])[1]) + "</b></p></section>";
    else if (focus.kind === "foreign") h += '<section class="place"><div class="eyebrow">Fuera de India</div><h2>' + esc(focus.name) + '</h2><p class="tag">Estás mirando un país vecino. Puedes preguntarle a Claude por este lugar.</p></section>';
    else h += '<section class="place"><div class="eyebrow">Agua</div><h2>Océano Índico</h2><p class="tag">El único océano que lleva el nombre de un país. Mueve el mapa hacia tierra firme.</p></section>';
    h += askBox();
    $("#panelIn").innerHTML = h;
    wireAsk(); wireTopics();
    const cf = $("#coordForm");
    if (cf) cf.onsubmit = (e) => { e.preventDefault(); const ll = parseCoords($("#coordInput").value); if (!ll || Math.abs(ll[0]) > 90 || Math.abs(ll[1]) > 180) { toast("No reconozco esas coordenadas. Prueba con algo como 26.2978, 73.0185"); return; } stopWatch(); setLoc(ll, "manual", null); showMe(true); };
  }
  function pricesOf(k) { return PR[k] || (P[k].level === "ciudad" || P[k].level === "lugar" ? PR.india : null); }
  function topicsOf(k) {
    const t = [];
    if (pricesOf(k)) t.push({ id: "prices", label: "Precios", pr: 1 });
    if (TI[k]) t.push({ id: "tips", label: "Consejos", pr: 1 });
    return t.concat(TOPICS.filter((x) => P[k].sections[x.id] && P[k].sections[x.id].length));
  }
  const rate = () => (S.rate > 20 && S.rate < 500 ? S.rate : 102);
  const eurTxt = (v) => { const e = v / rate(); return (e < 10 ? e.toFixed(1).replace(".", ",").replace(",0", "") : String(Math.round(e))); };
  const rngTxt = (r) => r.hi === 0 ? "Gratis" : r.lo === r.hi ? "₹" + fmtInt(r.hi) : "₹" + fmtInt(r.lo) + "–" + fmtInt(r.hi);
  const rngEur = (r) => r.hi === 0 ? "" : r.lo === r.hi ? "≈ " + eurTxt(r.hi) + " €" : "≈ " + eurTxt(r.lo) + "–" + eurTxt(r.hi) + " €";
  function pricesBody(k) {
    const list = pricesOf(k);
    let h = PR[k] ? "" : '<p class="muted" style="margin:0 0 8px">Esta zona no tiene lista propia. Estos son precios de referencia para toda India.</p>';
    h += '<div class="tbl"><table class="prices"><tbody>' + list.map((r) => "<tr><th>" + esc(r.item) + (r.note ? "<small>" + esc(r.note) + "</small>" : "") + "</th><td>" + rngTxt(r) + "<small>" + rngEur(r) + "</small></td></tr>").join("") + "</tbody></table></div>";
    h += '<p class="muted" style="margin:8px 0 0">Precios orientativos de 2025-26. Si una entrada oficial cambia, manda el precio de la taquilla.</p>';
    h += '<div class="checker"><b>¿Me están cobrando de más?</b><select id="chkItem" aria-label="Qué te quieren vender">' + list.map((r, i) => '<option value="' + i + '">' + esc(r.item) + "</option>").join("") +
      '</select><div class="inline"><input id="chkPrice" type="number" inputmode="numeric" min="0" placeholder="Lo que te piden, en ₹"><button class="btn" data-check>Comprobar</button></div><div id="chkOut" aria-live="polite"></div>' +
      '<label class="rate">1 € ≈ <input id="rateInput" type="number" inputmode="decimal" min="20" max="500" value="' + rate() + '"> ₹ <small>ajusta el cambio del día</small></label></div>';
    h += groupPricesBlock(k, list);
    return h;
  }
  function checkPrice(k) {
    const list = pricesOf(k), r = list[+$("#chkItem").value], v = parseFloat($("#chkPrice").value);
    const out = $("#chkOut");
    if (!(v >= 0)) { out.innerHTML = '<div class="verdict">Escribe el precio que te piden.</div>'; return; }
    let cls, msg;
    if (r.hi === 0) { cls = v === 0 ? "ok" : "bad"; msg = v === 0 ? "Correcto: es gratis." : "Esto es gratis. Si te piden dinero, es un timo o un servicio extra que no necesitas."; }
    else if (v < r.lo * .7) { cls = "ok"; msg = "Muy barato. Comprueba la calidad o que el precio no sea «por persona» o «solo ida»."; }
    else if (v <= r.hi) { cls = "ok"; msg = "Precio normal (" + rngTxt(r) + "). Puedes pagarlo tranquilo."; }
    else if (v <= r.hi * 1.5) { cls = "warn"; msg = "Algo caro. Lo normal es " + rngTxt(r) + ": regatea hasta acercarte a ₹" + fmtInt(r.hi) + "."; }
    else { cls = "bad"; msg = "Te piden " + (v / r.hi).toFixed(1).replace(".", ",") + " veces lo normal (" + rngTxt(r) + "). Di que no con una sonrisa y prueba en otro sitio."; }
    out.innerHTML = '<div class="verdict ' + cls + '"><b>₹' + fmtInt(v) + " ≈ " + eurTxt(v) + " €.</b> " + esc(msg) + "</div>";
    if (!S.read["chk"]) { S.read["chk"] = 1; addXP(5, "Viajero precavido"); }
  }
  function placeView(k) {
    const p = P[k], tops = topicsOf(k);
    if (!tops.some((t) => t.id === topicSel)) topicSel = tops[0] ? tops[0].id : "geo";
    const stop = p.stop ? " · parada " + p.stop + " de tu viaje" : "";
    let h = '<section class="place"><div class="eyebrow">' + esc(p.level) + esc(stop) + "</div><h2>" + esc(p.name) + "</h2>" + (p.local ? '<div class="local">' + esc(p.local) + "</div>" : "") + '<p class="tag">' + esc(p.tagline) + "</p></section>";
    h += '<dl class="facts">' + p.facts.map((f) => "<div><dt>" + esc(f[0]) + "</dt><dd>" + esc(f[1]) + "</dd></div>").join("") + "</dl>";
    h += '<section id="topicWrap">' + topicBlock(k, "") + "</section>";
    // Lugares de esta ficha, ordenados por cercanía al centro del mapa
    const c = map.getCenter(), ref = [c.lat, c.lng];
    let pois = POIS.filter((x) => x.city === k);
    const subCities = p.level !== "ciudad" && p.level !== "lugar" && k !== "india" ? CITIES.filter((ck) => CITY_STATE[ck] === STATE_OF_KEY[k]) : k === "india" ? STOPS : [];
    if (subCities.length) h += '<section><div class="sec-title">' + (k === "india" ? "Tu ruta" : "Ciudades con ficha") + '</div><div class="picker" style="margin-top:8px">' + subCities.map((ck) => '<button data-go-place="' + ck + '">' + esc(P[ck].name) + "</button>").join("") + "</div></section>";
    if (pois.length) {
      pois = pois.map((x) => [x, km(ref, x.ll)]).sort((a, b) => a[1] - b[1]);
      h += '<section><div class="sec-title">Qué ver <small>' + pois.length + " lugares · toca para ir</small></div><ul class=\"pois\">" + pois.map((x) => '<li><button data-poi="' + x[0].id + '"><span class="glyph">' + GLYPH[x[0].type] + "</span><span>" + esc(x[0].name) + '</span><span class="yr">' + (S.read["poi:" + x[0].id] ? "✓ " : "") + (x[0].year ? yearTxt(x[0].year) : "") + "</span></button></li>").join("") + "</ul></section>";
    }
    const feats = k === "india" ? FEAT.filter((f) => f.rank) : FEAT.filter((f) => km(p.ll, f.ll) < (p.level === "estado" || p.level === "territorio de la unión" ? 350 : 120)).slice(0, 8);
    if (feats.length) h += '<section><div class="sec-title">' + (k === "india" ? "Grandes montañas, ríos y regiones" : "Geografía cercana") + '</div><div class="picker" style="margin-top:8px">' + feats.map((f) => '<button data-feat="' + f.id + '">' + (f.kind === "peak" ? "▲ " : f.kind === "river" ? "≈ " : "") + esc(f.name) + "</button>").join("") + "</div></section>";
    if (p.quiz && p.quiz.length) {
      const best = S.quiz[k];
      h += '<div class="cta"><p>' + (best != null ? "Tu mejor nota en " + esc(p.name) + ": " + best + "%" : "¿Cuánto sabes de " + esc(p.name) + "?") + '</p><button class="btn accent" data-quiz="' + k + '">Hacer el reto</button></div>';
    }
    setTimeout(() => markRead(k, topicSel), 0);
    return h;
  }
  function topicBlock(k, anim) {
    const tops = topicsOf(k), i = tops.findIndex((t) => t.id === topicSel), t = tops[i];
    const readN = tops.filter((x) => S.read[k + ":" + x.id]).length;
    let h = '<div class="sec-title">Conoce ' + esc(P[k].name) + " <small>" + readN + "/" + tops.length + ' leídos</small></div><div class="topics" id="topics">' +
      tops.map((x) => '<button data-topic="' + x.id + '" aria-pressed="' + (x.id === topicSel) + '" class="' + (S.read[k + ":" + x.id] ? "read" : "") + (x.pr ? " pr" : "") + '">' + esc(x.label) + "</button>").join("") + "</div>";
    const body = t.id === "prices" ? pricesBody(k) : t.id === "tips" ? '<ol class="tips">' + TI[k].map((x) => "<li>" + esc(x) + "</li>").join("") + "</ol>" + (k !== "india" ? '<button class="linkbtn" data-go-place="india" data-then="tips">Ver los consejos generales para toda India ›</button>' : "") : "<ul>" + P[k].sections[t.id].map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>";
    h += '<div class="topic-body ' + anim + (t.pr ? " practical" : "") + '" id="topicBody" tabindex="0" aria-roledescription="carrusel"><div class="topic-head"><button class="arrow" data-step="-1" aria-label="Tema anterior">‹</button><h3>' + esc(t.label) + '</h3><span class="count">' + (i + 1) + " / " + tops.length + '</span><button class="arrow" data-step="1" aria-label="Tema siguiente">›</button></div>' + body + '<div class="dots" aria-hidden="true">' + tops.map((x, j) => "<i" + (j === i ? ' class="on"' : "") + "></i>").join("") + '</div><p class="swipe-hint">Desliza a los lados para cambiar de tema</p></div>';
    return h;
  }
  function stepTopic(dir) {
    if (focus.kind !== "place") return;
    const k = focus.key, tops = topicsOf(k), i = tops.findIndex((t) => t.id === topicSel);
    const n = (i + dir + tops.length) % tops.length;
    setTopic(tops[n].id, dir > 0 ? "in-right" : "in-left");
  }
  function setTopic(id, anim) {
    const k = focus.key; topicSel = id;
    $("#topicWrap").innerHTML = topicBlock(k, anim || "");
    wireTopics(); markRead(k, id);
    const b = document.querySelector('#topics button[aria-pressed="true"]');
    if (b && b.scrollIntoView) b.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }
  function wireTopics() {
    const el = $("#topicBody"); if (!el) return;
    let x0 = null, y0 = 0, dx = 0, horiz = false;
    el.addEventListener("pointerdown", (e) => { if (e.target.closest("button, input, select, textarea, a, label, .tbl")) return; x0 = e.clientX; y0 = e.clientY; dx = 0; horiz = false; });
    el.addEventListener("pointermove", (e) => {
      if (x0 == null) return;
      dx = e.clientX - x0; const dy = e.clientY - y0;
      if (!horiz && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.3) horiz = true;
      if (horiz) el.style.transform = "translateX(" + dx * .45 + "px)";
    });
    const end = () => { if (x0 == null) return; x0 = null; el.style.transform = ""; if (horiz && Math.abs(dx) > 45) stepTopic(dx < 0 ? 1 : -1); };
    el.addEventListener("pointerup", end); el.addEventListener("pointercancel", () => { x0 = null; el.style.transform = ""; });
    el.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") stepTopic(1); if (e.key === "ArrowLeft") stepTopic(-1); });
  }
  function poiCard(p) {
    const g = "https://www.google.com/maps/search/?api=1&query=" + p.ll[0] + "," + p.ll[1];
    const dist = S.loc ? " · a " + fmtDist(km(S.loc.ll, p.ll)) + " de ti" : "";
    return '<section class="poi-card"><button class="close" data-closesel aria-label="Cerrar">×</button><div class="eyebrow">' + esc(TYPE_ES[p.type]) + (p.year ? " · " + yearTxt(p.year) : "") + " · " + esc(P[p.city].name) + esc(dist) + "</div><h3>" + esc(p.name) + '</h3><p style="margin:0">' + esc(p.text) + '</p><div class="fact"><b>Fíjate:</b> ' + esc(p.fact) + '</div><div class="row"><a class="btn ghost" href="' + g + '" target="_blank" rel="noopener">Abrir en Google Maps ↗</a></div></section>';
  }
  function featCard(f) {
    const meta = f.kind === "peak" ? fmtInt(f.elev) + " m" : f.kind === "river" && f.len ? fmtInt(f.len) + " km de largo" : "";
    return '<section class="poi-card geo"><button class="close" data-closesel aria-label="Cerrar">×</button><div class="eyebrow">' + esc(KIND_ES[f.kind]) + (meta ? " · " + esc(meta) : "") + "</div><h3>" + esc(f.name) + '</h3><p style="margin:0">' + esc(f.text) + "</p>" + (f.fact ? '<div class="fact"><b>Fíjate:</b> ' + esc(f.fact) + "</div>" : "") + "</section>";
  }
  function markRead(k, t) { const id = k + ":" + t; if (!S.read[id]) { S.read[id] = 1; addXP(2, ""); const b = document.querySelector('#topics button[data-topic="' + t + '"]'); if (b) b.classList.add("read"); } }

  $("#panelIn").addEventListener("click", (e) => {
    if (tab !== "explore") return;
    const st = e.target.closest("[data-step]"); if (st) { stepTopic(+st.dataset.step); return; }
    const t = e.target.closest("[data-topic]"); if (t && focus.kind === "place") { const tops = topicsOf(focus.key).map((x) => x.id); setTopic(t.dataset.topic, tops.indexOf(t.dataset.topic) > tops.indexOf(topicSel) ? "in-right" : "in-left"); return; }
    const p = e.target.closest("[data-poi]"); if (p) { openPoi(p.dataset.poi, true); return; }
    const f = e.target.closest("[data-feat]"); if (f) { openFeat(f.dataset.feat, true); return; }
    const gp = e.target.closest("[data-go-place]"); if (gp) { clearSel(); pendingTopic = gp.dataset.then || ""; goPlace(gp.dataset.goPlace); return; }
    if (e.target.closest("[data-closesel]")) { clearSel(); renderExplore(); return; }
    if (e.target.closest("[data-pickmap]")) { startPick(); return; }
    if (e.target.closest("[data-gps]")) { locate(); return; }
    if (e.target.closest("[data-gome]")) { map.flyTo(S.loc.ll, Math.max(map.getZoom(), 14), { duration: 1 }); return; }
    if (e.target.closest("[data-forget]")) { stopWatch(); S.loc = null; gpsState = "idle"; save(); drawMe(); clearSel(); renderExplore(); return; }
    const q = e.target.closest("[data-quiz]"); if (q) { setTab("play"); startQuiz(q.dataset.quiz); return; }
    if (e.target.closest("[data-check]") && focus.kind === "place") { checkPrice(focus.key); return; }
    if (e.target.closest("[data-addprice]") && focus.kind === "place") { addGroupPrice(focus.key); return; }
    if (e.target.closest("[data-welcome-ok]")) { S.welcomed = true; save(); renderExplore(); return; }
  });
  $("#panelIn").addEventListener("change", (e) => {
    if (e.target.id === "rateInput") { const v = parseFloat(e.target.value); if (v > 20 && v < 500) { S.rate = v; save(); if (focus.kind === "place" && topicSel === "prices") setTopic("prices"); } }
    if (e.target.id === "nickInput") { S.nick = e.target.value.trim().slice(0, 24); save(); syncScore(true); toast("Nombre guardado"); }
  });
  $("#btnHelp").onclick = () => { S.welcomed = false; save(); clearSel(); setTab("explore"); };

  /* ---------- Pregúntale a Claude (capability sample) ---------- */
  let sample = null, askCtl = null;
  if (window.claude && window.claude.use) window.claude.use("sample").then((s) => { sample = s; if (tab === "explore" && !game) renderExplore(); if (tab === "play" && !game) renderPlay(); }).catch(() => {});
  function selName() { return sel && sel.t === "poi" ? poiById(sel.id).name : sel && sel.t === "feat" ? featById(sel.id).name : focusName(focus); }
  function contextText() {
    const c = map.getCenter();
    let ctx = "El viajero está mirando en el mapa: " + focusName(focus) + " (centro " + c.lat.toFixed(4) + ", " + c.lng.toFixed(4) + ", zoom " + map.getZoom() + ").";
    if (sel && sel.t !== "me") ctx += " Ha seleccionado: " + selName() + ".";
    const near = POIS.map((p) => [p, km([c.lat, c.lng], p.ll)]).filter((x) => x[1] < 5).sort((a, b) => a[1] - b[1]).slice(0, 4);
    if (near.length && map.getZoom() >= 12) ctx += " Cerca del centro: " + near.map((x) => x[0].name + " (" + fmtDist(x[1]) + ")").join(", ") + ".";
    if (S.loc) ctx += " El viajero está físicamente en " + S.loc.ll.join(", ") + ".";
    return ctx + " Su viaje: Delhi → Agra → Jodhpur → Ranakpur → Udaipur.";
  }
  function askBox() {
    if (!sample) return "";
    const sugg = ["¿Qué estoy viendo aquí?", "Cuéntame una leyenda local", "¿Qué comer aquí?", "Un consejo de etiqueta o seguridad", "Explícaselo a un niño"];
    return '<section class="ask"><div class="sec-title">Pregúntale a Claude <small>sobre ' + esc(selName()) + '</small></div><form id="askForm"><input id="askInput" placeholder="Ej.: ¿por qué el mármol del Taj cambia de color?" autocomplete="off"><button class="btn" type="submit">Preguntar</button></form><div class="chips">' +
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
      if (!S.read["ask:" + selName()]) { S.read["ask:" + selName()] = 1; addXP(4, "Curiosidad"); }
    } catch (e) {
      if (e && e.code === "cancelled") return;
      out.textContent = e && e.code === "not_granted" ? "No se ha dado permiso para usar Claude en esta página." : e && e.code === "rate_limited" ? "Demasiadas preguntas seguidas. Espera un momento." : "No he podido obtener respuesta. Inténtalo de nuevo.";
    }
  }

  /* ---------- Grupo de viaje (capabilities db + user) ---------- */
  let db = null, userApi = null, myId = null, groupState = "off", writeChain = Promise.resolve(), lastSent = "";
  const G = { scores: {}, prices: {} }, names = {};
  if (window.claude && window.claude.use) {
    Promise.all([window.claude.use("db"), window.claude.use("user")]).then(async ([d, u]) => {
      if (!d) return;
      db = d; userApi = u; groupState = "loading";
      try { myId = u ? await u.id() : null; } catch (e) { myId = null; }
      const timer = setTimeout(() => { if (groupState === "loading") { groupState = "error"; rerenderGroup(); } }, 10000);
      const sub = (col, store) => db.collection(col).onSnapshot((qs) => {
        clearTimeout(timer); groupState = "ready";
        const next = {}; qs.docs.forEach((doc) => { if (doc.exists) next[doc.id] = doc.data(); });
        G[store] = next; resolveNames(); rerenderGroup();
      }, () => { clearTimeout(timer); groupState = "error"; rerenderGroup(); });
      sub("scores", "scores"); sub("pricelog", "prices");
      syncScore();
    }).catch(() => {});
  }
  async function resolveNames() {
    if (!userApi) return;
    const ids = Array.from(new Set(Object.keys(G.scores).concat(Object.keys(G.prices)))).filter((id) => !(id in names)).slice(0, 32);
    if (!ids.length) return;
    try { const ps = await userApi.profiles(ids); ids.forEach((id) => { names[id] = (ps[id] && ps[id].name) || ""; }); rerenderGroup(); } catch (e) {}
  }
  function personName(id) {
    const nick = G.scores[id] && typeof G.scores[id].nick === "string" ? G.scores[id].nick.slice(0, 24) : "";
    return id === myId ? (S.nick || nick || names[id] || "Tú") : (nick || names[id] || "Compañero/a de viaje");
  }
  let syncT;
  function syncScore(now) {
    if (!db || !myId) return;
    clearTimeout(syncT);
    syncT = setTimeout(() => {
      const stamps = QUIZ_KEYS.filter((k) => S.quiz[k] >= 80).length;
      const body = { xp: S.xp, stamps, level: level()[1], nick: S.nick || "", at: Date.now() };
      const sig = [body.xp, body.stamps, body.nick].join("|");
      if (sig === lastSent) return;
      lastSent = sig;
      writeChain = writeChain.then(() => db.collection("scores").doc(myId).set(body)).catch(() => { lastSent = ""; });
    }, now ? 50 : 3000);
  }
  function rerenderGroup() {
    if (tab === "pass") renderPass();
    else if (tab === "explore" && focus.kind === "place" && topicSel === "prices" && $("#groupPrices")) { const k = focus.key; $("#groupPrices").outerHTML = groupPricesBlock(k, pricesOf(k)); }
  }
  function groupEntries(k) {
    const out = [];
    Object.keys(G.prices).forEach((id) => { const es = G.prices[id] && Array.isArray(G.prices[id].entries) ? G.prices[id].entries : []; es.forEach((e) => { if (e && e.place === k && typeof e.item === "string" && isFinite(e.paid)) out.push({ id, item: e.item.slice(0, 80), paid: Math.max(0, +e.paid), note: typeof e.note === "string" ? e.note.slice(0, 120) : "", at: +e.at || 0 }); }); });
    return out.sort((a, b) => b.at - a.at).slice(0, 15);
  }
  function agoTxt(t) { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? "hace " + Math.max(1, m) + " min" : m < 1440 ? "hace " + Math.round(m / 60) + " h" : "hace " + Math.round(m / 1440) + " d"; }
  function groupPricesBlock(k, list) {
    if (!db) return "";
    let h = '<div class="group-prices" id="groupPrices"><b>Lo que ha pagado tu grupo aquí</b>';
    if (groupState === "loading") h += '<p class="muted" style="margin:0">Cargando…</p>';
    else if (groupState === "error") h += '<p class="muted" style="margin:0">No se ha podido cargar lo del grupo ahora mismo.</p>';
    else {
      const es = groupEntries(k);
      h += es.length ? '<ul class="paid">' + es.map((e) => "<li><span><b>" + esc(personName(e.id)) + "</b> pagó <b>₹" + fmtInt(Math.round(e.paid)) + "</b> por " + esc(e.item) + (e.note ? ' <i>«' + esc(e.note) + "»</i>" : "") + '</span><small>' + agoTxt(e.at) + "</small></li>").join("") + "</ul>"
        : '<p class="muted" style="margin:0">Nadie ha apuntado nada todavía. Apunta lo que pagues y tus compañeros sabrán si es buen precio.</p>';
    }
    h += '<div class="addprice"><select id="gpItem" aria-label="Qué compraste">' + list.map((r) => '<option>' + esc(r.item) + "</option>").join("") + '<option value="">Otra cosa…</option></select>' +
      '<input id="gpOther" placeholder="¿Qué compraste? (si es otra cosa)" maxlength="80"><div class="inline"><input id="gpPaid" type="number" inputmode="numeric" min="0" placeholder="Pagado (₹)"><input id="gpNote" placeholder="Nota (opcional)" maxlength="120"></div><button class="btn" data-addprice>Apuntar para el grupo</button></div></div>';
    return h;
  }
  function addGroupPrice(k) {
    if (!db || !myId) { toast("Para compartir con el grupo, abre la app con tu cuenta de Claude."); return; }
    const item = ($("#gpItem").value || $("#gpOther").value).trim().slice(0, 80), paid = parseFloat($("#gpPaid").value), note = $("#gpNote").value.trim().slice(0, 120);
    if (!item || !(paid >= 0)) { toast("Indica qué compraste y cuánto pagaste."); return; }
    const mine = (G.prices[myId] && Array.isArray(G.prices[myId].entries) ? G.prices[myId].entries : []).slice(-39);
    const entries = mine.concat([{ place: k, item, paid, note, at: Date.now() }]);
    writeChain = writeChain.then(() => db.collection("pricelog").doc(myId).set({ entries })).then(() => { toast("Apuntado para el grupo"); addXP(4, ""); }, () => toast("No puedes escribir en el grupo. Pide a quien la compartió que te invite como editor."));
  }

  /* ---------- Retos ---------- */
  let pickPlace = "delhi";
  const hasWhere = (k) => POIS.filter((p) => p.city === k).length >= 3;
  function renderPlay(keep) {
    if (game) return;
    if (!keep && focus.kind === "place" && P[focus.key].quiz && P[focus.key].quiz.length) pickPlace = focus.key;
    if (!P[pickPlace].quiz) pickPlace = "india";
    let h = '<section class="place"><div class="eyebrow">Aprender jugando</div><h2>Retos</h2><p class="tag">Elige un lugar y un juego. Cada acierto suma XP y, si sacas un 80% o más en el test, consigues el sello para tu pasaporte.</p></section>';
    h += '<div class="picker" id="picker">' + QUIZ_KEYS.map((k) => '<button data-pick="' + k + '" aria-pressed="' + (k === pickPlace) + '">' + esc(P[k].name) + "</button>").join("") + "</div>";
    h += '<div class="games">' +
      gameBtn("quiz", "?", "Test de " + P[pickPlace].name, P[pickPlace].quiz.length + " preguntas con explicación") +
      (hasWhere(pickPlace) ? gameBtn("where", "◎", "¿Dónde está? · " + P[pickPlace].name, "Toca en el mapa dónde está cada lugar") : "") +
      gameBtn("cities", "⌖", "Ciudades en el mapa", "Sitúa tus cinco paradas sobre el mapa de India") +
      gameBtn("nature", "▲", "Montañas y ríos", "Sitúa picos, ríos y desiertos de India") +
      gameBtn("time", "↕", "Línea del tiempo", "Ordena 5 acontecimientos del más antiguo al más reciente") +
      (sample ? gameBtn("ai", "✦", "Reto sorpresa de Claude", "5 preguntas nuevas sobre " + selName()) : "") + "</div>";
    $("#panelIn").innerHTML = h;
  }
  const gameBtn = (id, ic, t, s) => '<button class="game" data-game="' + id + '"><span class="ic">' + ic + "</span><span><b>" + esc(t) + "</b><span>" + esc(s) + "</span></span></button>";

  $("#panelIn").addEventListener("click", (e) => {
    if (tab !== "play") return;
    const pk = e.target.closest("[data-pick]"); if (pk) { pickPlace = pk.dataset.pick; goPlace(pickPlace); renderPlay(true); return; }
    const g = e.target.closest("[data-game]"); if (g) {
      const t = g.dataset.game;
      if (t === "quiz") startQuiz(pickPlace);
      else if (t === "where") startWhere(pickPlace);
      else if (t === "cities") startWhere(null);
      else if (t === "nature") startWhere("@nature");
      else if (t === "time") startTime();
      else if (t === "ai") startAI();
      return;
    }
    const a = e.target.closest("[data-ans]"); if (a && game && game.type === "quiz") { answerQuiz(+a.dataset.ans); return; }
    if (e.target.closest("[data-next]")) { game && game.next && game.next(); return; }
    if (e.target.closest("[data-exit]")) { endGame(); renderPlay(); return; }
    const o = e.target.closest("[data-ord]"); if (o && game && game.type === "time") { pickOrder(+o.dataset.ord); return; }
  });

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
      const msg = pct === 100 ? "¡Perfecto!" : pct >= 80 ? "¡Sello conseguido!" : pct >= 50 ? "Bien. Repasa las fichas y vuelve a intentarlo." : "Explora las fichas de este lugar y vuelve a probar.";
      if (!g.ai) { const prev = S.quiz[g.key]; if (prev == null || pct > prev) S.quiz[g.key] = pct; if (pct >= 80 && (prev == null || prev < 80)) addXP(25, "Sello de " + P[g.key].name); }
      S.games++; save();
      el.innerHTML = '<section class="q"><div class="eyebrow">' + (g.ai ? "Reto de Claude" : "Test · " + esc(P[g.key].name)) + '</div><div class="score">' + ok + "/" + g.qs.length + "</div><h3>" + esc(msg) + '</h3><div class="row">' + (g.ai ? "" : '<button class="btn accent" data-game="quiz">Repetir</button>') + '<button class="btn ghost" data-exit>Otros retos</button></div></section>';
      return;
    }
    const q = g.qs[g.i];
    el.innerHTML = '<section class="q"><div class="eyebrow">' + (g.ai ? "Reto de Claude · " + esc(g.title || "") : "Test · " + esc(P[g.key].name)) + " · " + (g.i + 1) + "/" + g.qs.length + "</div>" + prog(g.qs.length, g.i, g.res) + "<h3>" + esc(q.q) + '</h3><div class="opts">' +
      q.a.map((a, i) => '<button data-ans="' + i + '">' + esc(a) + "</button>").join("") + '</div><div id="qwhy"></div><div class="row"><button class="btn ghost" data-exit>Salir</button></div></section>';
    pickPlace = g.key || pickPlace;
  }
  function answerQuiz(i) {
    const g = game; if (g.answered) return; g.answered = true;
    const q = g.qs[g.i], ok = i === q.c; g.res.push(ok);
    if (ok) addXP(10, "¡Correcto!");
    document.querySelectorAll("[data-ans]").forEach((b, k) => { b.disabled = true; if (k === q.c) b.classList.add("ok"); else if (k === i) b.classList.add("ko"); });
    $("#qwhy").innerHTML = '<div class="why"><b>' + (ok ? "Correcto. " : "No exactamente. ") + "</b>" + esc(q.why || "") + '</div><div class="row" style="margin-top:10px"><button class="btn accent" data-next>' + (g.i + 1 < g.qs.length ? "Siguiente" : "Ver resultado") + "</button></div>";
  }

  // ¿Dónde está?
  function startWhere(city) {
    let targets, scale;
    if (city === "@nature") {
      targets = shuffle(FEAT.filter((f) => f.rank || f.kind === "peak")).slice(0, 5).map((f) => ({ name: f.name, ll: f.ll, hint: KIND_ES[f.kind] + (f.elev ? " de " + fmtInt(f.elev) + " m" : "") }));
      scale = 500;
    } else if (city) {
      targets = shuffle(POIS.filter((p) => p.city === city)).slice(0, 5).map((p) => ({ name: p.name, ll: p.ll, hint: TYPE_ES[p.type] }));
      const spread = Math.max.apply(null, targets.map((t) => km(P[city].ll, t.ll)));
      scale = Math.max(3, spread * .6);
    } else {
      targets = shuffle(STOPS).map((k) => ({ name: P[k].name, ll: P[k].ll, hint: CITY_HINT[k] }));
      scale = 400;
    }
    game = { type: "where", city, targets, i: 0, pts: 0, res: [], layer: L.layerGroup().addTo(map), scale, locked: false };
    document.getElementById("app").classList.add("playing");
    if (city && city !== "@nature") { const b = L.latLngBounds(targets.map((t) => t.ll)).pad(.4); map.flyToBounds(b, { duration: 1.2, maxZoom: P[city].zoom }); }
    else map.flyTo([23.5, 80], 5, { duration: 1.2 });
    if (tiles && map.hasLayer(tiles)) map.removeLayer(tiles); // las teselas muestran los nombres
    game.onClick = (e) => {
      if (!game || game.locked) return; game.locked = true;
      const t = game.targets[game.i], d = km([e.latlng.lat, e.latlng.lng], t.ll);
      const pts = Math.max(0, Math.round(100 * (1 - d / game.scale)));
      game.pts += pts; game.res.push(pts >= 50);
      game.layer.addLayer(L.marker(e.latlng, { interactive: false, icon: divIcon('<div class="guess-pin"></div>') }));
      game.layer.addLayer(L.marker(t.ll, { interactive: false, icon: divIcon('<div class="truth-pin"></div>') }));
      game.layer.addLayer(L.polyline([e.latlng, t.ll], { color: css("--accent"), weight: 2, dashArray: "4 6", interactive: false }));
      if (pts > 0) addXP(Math.max(1, Math.round(pts / 10)), pts + " puntos");
      drawWhere(d, pts);
    };
    map.on("click", game.onClick);
    game.next = () => { game.i++; game.locked = false; game.layer.clearLayers(); drawWhere(); };
    drawWhere(); layerVisibility();
  }
  function drawWhere(d, pts) {
    const g = game, el = $("#panelIn");
    if (g.i >= g.targets.length) {
      S.games++; save();
      el.innerHTML = '<section class="q"><div class="eyebrow">¿Dónde está?</div><div class="score">' + g.pts + "</div><h3>puntos de " + g.targets.length * 100 + ' posibles</h3><div class="row"><button class="btn accent" data-again>Otra vez</button><button class="btn ghost" data-exit>Otros retos</button></div></section>';
      el.querySelector("[data-again]").onclick = () => { const c = g.city; endGame(); startWhere(c); };
      return;
    }
    const t = g.targets[g.i];
    el.innerHTML = '<section class="q"><div class="eyebrow">¿Dónde está? · ' + (g.i + 1) + "/" + g.targets.length + "</div>" + prog(g.targets.length, g.i, g.res) +
      "<h3>Toca en el mapa: " + esc(t.name) + '</h3><p class="muted" style="margin:0">Pista: ' + esc(t.hint) + ". Puedes mover el mapa y acercarte antes de tocar.</p>" +
      (d != null ? '<div class="why"><b>' + pts + " puntos.</b> Te has quedado a " + fmtDist(d) + '.</div><div class="row"><button class="btn accent" data-next>' + (g.i + 1 < g.targets.length ? "Siguiente" : "Ver resultado") + "</button></div>" : "") +
      '<div class="row"><button class="btn ghost" data-exit>Salir</button></div></section>';
  }

  // Línea del tiempo
  function startTime() { game = { type: "time", items: shuffle(window.TIMELINE).slice(0, 5), picked: [], done: false }; drawTime(); }
  function drawTime() {
    const g = game, el = $("#panelIn");
    const sorted = g.items.slice().sort((a, b) => a.y - b.y);
    el.innerHTML = '<section class="q"><div class="eyebrow">Línea del tiempo</div><h3>Toca los acontecimientos del más antiguo al más reciente</h3><div class="order">' +
      g.items.map((it, i) => { const pos = g.picked.indexOf(i); const cls = g.done ? (sorted[pos] === it ? "ok" : "ko") : ""; return '<button data-ord="' + i + '" class="' + cls + (pos >= 0 ? " picked" : "") + '"' + (g.done ? " disabled" : "") + '><span class="n">' + (pos >= 0 ? pos + 1 : "") + "</span><span>" + esc(it.t) + '</span><span class="y">' + (g.done ? yearTxt(it.y) : "") + "</span></button>"; }).join("") +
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
    const name = selName(), el = $("#panelIn");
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
    const keys = QUIZ_KEYS;
    const allPlaces = Object.keys(P);
    const totalSec = allPlaces.reduce((n, k) => n + topicsOf(k).length, 0), readSec = allPlaces.reduce((n, k) => n + topicsOf(k).filter((t) => S.read[k + ":" + t.id]).length, 0);
    const poisRead = POIS.filter((p) => S.read["poi:" + p.id]).length, geoRead = FEAT.filter((f) => S.read["geo:" + f.id]).length;
    const lv = level(), nx = LEVELS.find((l) => l[0] > S.xp);
    const pct = nx ? Math.round((S.xp - lv[0]) / (nx[0] - lv[0]) * 100) : 100;
    let h = '<section class="place"><div class="eyebrow">Tu progreso</div><h2>Pasaporte</h2><p class="tag">Nivel <b>' + esc(lv[1]) + "</b> · " + S.xp + " XP" + (nx ? " · faltan " + (nx[0] - S.xp) + " para " + esc(nx[1]) : "") + '</p></section><div class="bar"><i style="width:' + pct + '%"></i></div>';
    h += '<dl class="facts"><div><dt>Fichas leídas</dt><dd>' + readSec + "/" + totalSec + "</dd></div><div><dt>Lugares</dt><dd>" + poisRead + "/" + POIS.length + "</dd></div><div><dt>Montañas y ríos</dt><dd>" + geoRead + "/" + FEAT.length + "</dd></div><div><dt>Sellos</dt><dd>" + keys.filter((k) => S.quiz[k] >= 80).length + "/" + keys.length + "</dd></div></dl>";
    h += '<div class="stamps">' + keys.map((k) => { const got = S.quiz[k] >= 80; const tops = topicsOf(k); const r = tops.filter((t) => S.read[k + ":" + t.id]).length; return '<button class="stamp' + (got ? " got" : "") + '" data-stamp="' + k + '"><span class="seal">' + esc(P[k].name.charAt(0)) + "</span><b>" + esc(P[k].name) + "</b><small>" + (got ? "Sello · " + S.quiz[k] + "%" : S.quiz[k] != null ? "Mejor nota " + S.quiz[k] + "%" : "Sin sello") + " · " + r + "/" + tops.length + " fichas</small></button>"; }).join("") + "</div>";
    if (db) {
      h += '<section class="group"><div class="sec-title">Tu grupo de viaje</div>';
      if (groupState === "loading") h += '<p class="muted">Cargando…</p>';
      else if (groupState === "error") h += '<p class="muted">No se ha podido cargar el grupo ahora mismo.</p>';
      else {
        const rows = Object.keys(G.scores).map((id) => [id, +G.scores[id].xp || 0, +G.scores[id].stamps || 0]);
        if (myId && !G.scores[myId]) rows.push([myId, S.xp, keys.filter((k) => S.quiz[k] >= 80).length]);
        rows.sort((a, b) => b[1] - a[1]);
        h += '<ol class="board">' + rows.map((r, i) => '<li class="' + (r[0] === myId ? "me" : "") + '"><span class="pos">' + (i + 1) + "</span><span class=\"who\">" + esc(personName(r[0])) + "</span><span>" + fmtInt(r[1]) + " XP · " + r[2] + " sellos</span></li>").join("") + "</ol>";
        if (rows.length < 2) h += '<p class="muted" style="margin:0">Cuando tus acompañantes abran la app, aparecerán aquí.</p>';
      }
      h += '<label class="field">Tu nombre en el grupo<input id="nickInput" maxlength="24" placeholder="Ej.: Pepe" value="' + esc(S.nick) + '"></label></section>';
    }
    h += '<label class="field">Cambio de moneda: 1 € ≈ <input id="rateInput" type="number" inputmode="decimal" min="20" max="500" value="' + rate() + '"> ₹</label>';
    h += '<p class="muted">Consigues el sello sacando un 80% o más en el test del lugar. Tu progreso se guarda en este navegador' + (db ? "; tu grupo solo ve tus puntos, tus sellos y los precios que apuntes." : ".") + '</p><div class="row"><button class="btn ghost" id="reset">Borrar progreso</button></div><div id="resetBox"></div>';
    $("#panelIn").innerHTML = h;
    $("#reset").onclick = () => { $("#resetBox").innerHTML = '<div class="why">¿Seguro? Se borran XP, sellos y fichas leídas. <div class="row" style="margin-top:8px"><button class="btn accent" id="resetYes">Sí, borrar</button><button class="btn ghost" id="resetNo">Cancelar</button></div></div>'; $("#resetYes").onclick = () => { S = { xp: 0, read: {}, seen: {}, quiz: {}, games: 0, loc: S.loc, rate: S.rate, welcomed: true, nick: S.nick }; save(); renderPass(); }; $("#resetNo").onclick = () => { $("#resetBox").innerHTML = ""; }; };
    document.querySelectorAll("[data-stamp]").forEach((b) => b.onclick = () => { const k = b.dataset.stamp; goPlace(k); setTab("play"); pickPlace = k; renderPlay(true); });
  }

  /* ---------- arranque ---------- */
  map.on("moveend zoomend", onMove);
  drawMe(); renderXP(); renderRoute(); renderExplore(); layerVisibility();
  markSeen("india");
})();
