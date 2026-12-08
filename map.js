/* Dot map of Western Europe with animated routes from Spain to Ireland and the UK.
   Coastlines are simplified by hand (lon/lat); at this dot size they read correctly. */
(function () {
  "use strict";

  const VIEW = { lonMin: -11.5, lonMax: 9.5, latMin: 36.0, latMax: 58.8 };
  const K = 30;                      // px per degree of latitude
  const COS = Math.cos(47 * Math.PI / 180);
  const STEP = 11;                   // dot spacing in px
  const W = (VIEW.lonMax - VIEW.lonMin) * COS * K;
  const H = (VIEW.latMax - VIEW.latMin) * K;
  const NS = "http://www.w3.org/2000/svg";
  const PLANE_D = "M0,-70 Q10,-70 10,-50 L10,-14 L66,18 L66,32 L10,14 L10,44 L26,58 L26,68 L0,60 L-26,68 L-26,58 L-10,44 L-10,14 L-66,32 L-66,18 L-10,-14 L-10,-50 Q-10,-70 0,-70Z";

  const IRELAND = [[-6.0,52.15],[-6.15,52.6],[-6.05,53.0],[-6.2,53.6],[-6.05,54.05],[-5.55,54.35],[-5.5,54.7],[-5.9,55.05],[-6.3,55.2],[-7.25,55.35],[-8.2,55.15],[-8.5,54.7],[-8.6,54.3],[-9.8,54.3],[-10.1,54.0],[-9.9,53.45],[-9.3,53.15],[-9.6,52.6],[-9.9,52.2],[-10.45,51.95],[-9.8,51.5],[-9.0,51.55],[-8.3,51.75],[-7.6,51.95],[-6.9,52.15]];
  const BRITAIN = [[-5.7,50.05],[-5.0,50.0],[-4.2,50.35],[-3.5,50.3],[-3.0,50.7],[-2.0,50.6],[-1.0,50.75],[0.3,50.75],[1.0,50.95],[1.4,51.3],[0.9,51.6],[1.1,51.8],[1.6,52.1],[1.75,52.6],[1.3,52.95],[0.4,52.95],[0.1,53.4],[-0.1,53.7],[-0.5,54.4],[-1.2,54.65],[-1.6,55.2],[-1.8,55.7],[-2.5,56.0],[-2.6,56.3],[-2.1,57.15],[-1.8,57.5],[-2.6,57.7],[-3.6,57.65],[-4.2,57.5],[-3.4,58.3],[-3.1,58.6],[-4.5,58.55],[-5.0,58.6],[-5.3,58.2],[-5.6,57.6],[-5.8,56.9],[-6.2,56.4],[-5.6,56.0],[-5.4,55.4],[-4.9,55.0],[-5.15,54.75],[-4.4,54.7],[-3.6,54.95],[-3.3,54.4],[-3.0,54.0],[-2.95,53.4],[-3.1,53.25],[-4.3,53.4],[-4.7,52.8],[-4.1,52.35],[-4.7,51.95],[-5.25,51.75],[-4.9,51.6],[-4.2,51.55],[-3.2,51.4],[-2.7,51.55],[-3.0,51.2],[-4.2,51.2],[-4.6,51.0],[-5.0,50.55]];
  const CONTINENT = [[-9.3,43.0],[-8.9,42.1],[-8.8,41.0],[-9.0,40.2],[-9.5,38.8],[-8.8,38.4],[-8.8,37.9],[-9.0,37.0],[-7.9,37.0],[-7.4,37.2],[-6.4,36.8],[-6.0,36.2],[-5.6,36.0],[-5.0,36.4],[-4.4,36.7],[-3.0,36.75],[-2.1,36.7],[-1.6,37.3],[-0.7,37.6],[-0.5,38.2],[0.2,38.75],[-0.2,39.3],[-0.35,39.5],[0.0,40.0],[0.5,40.5],[0.9,40.85],[2.0,41.25],[3.2,41.9],[3.2,42.4],[3.1,43.0],[4.0,43.5],[5.0,43.35],[6.6,43.15],[7.5,43.75],[8.5,44.3],[9.5,44.1],[10.5,43.9],[11,44],[11,54.3],[10.0,54.5],[9.9,55.0],[10.3,55.6],[10.6,56.5],[10.3,56.9],[10.6,57.7],[9.5,57.1],[8.6,57.1],[8.1,56.6],[8.1,55.5],[8.6,54.9],[8.9,54.0],[8.3,53.6],[7.0,53.5],[6.0,53.45],[4.9,53.0],[4.6,52.4],[4.0,51.9],[3.4,51.4],[2.5,51.1],[1.6,50.9],[1.6,50.2],[0.2,49.7],[0.2,49.4],[-1.0,49.35],[-1.3,49.6],[-1.9,49.7],[-1.6,48.7],[-3.0,48.8],[-4.7,48.5],[-4.4,47.9],[-2.8,47.5],[-2.1,47.0],[-1.2,46.2],[-1.2,45.5],[-1.2,44.6],[-1.5,43.6],[-1.8,43.38],[-3.8,43.45],[-5.8,43.6],[-7.7,43.75],[-8.3,43.5]];
  const ISLANDS = [
    [[2.35,39.55],[3.0,39.95],[3.45,39.75],[3.2,39.3],[2.7,39.45]],                 // Mallorca
    [[9.4,43.0],[9.55,42.1],[9.2,41.4],[8.6,41.7],[8.6,42.4]],                       // Corsica
    [[8.2,41.1],[9.6,41.0],[9.8,40.0],[9.6,39.1],[8.6,38.9],[8.4,39.8]],             // Sardinia
    [[5.5,59.2],[5.9,58.6],[6.7,58.05],[7.5,58.0],[8.5,58.3],[9.6,59.0],[9.6,59.2]] // Norway tip
  ];

  const PLACES = {
    es: { lon: -3.7, lat: 40.4, key: "map.es", sub: "map.dep", anchor: "start", dx: 14, dy: 5 },
    ie: { lon: -6.26, lat: 53.35, key: "map.ie", anchor: "end", dx: -14, dy: -12 },
    uk: { lon: -0.13, lat: 51.51, key: "map.uk", anchor: "start", dx: 14, dy: 5 }
  };

  const project = (lon, lat) => [(lon - VIEW.lonMin) * COS * K, (VIEW.latMax - lat) * K];
  const unproject = (x, y) => [x / (COS * K) + VIEW.lonMin, VIEW.latMax - y / K];

  function inside(poly, lon, lat) {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  }

  // Spain, roughly: south of the Pyrenees line and east of the Portuguese border.
  function isSpain(lon, lat) {
    if (lon > 3.4 || lat > 43.85) return false;
    if (lon > -1.8 && lat > 43.38 + ((lon + 1.8) * (42.45 - 43.38)) / 5) return false;
    if (lat > 37 && lat < 42.1 && lon < -7.0) return false;
    return true;
  }

  function classify(lon, lat) {
    if (inside(IRELAND, lon, lat) || inside(BRITAIN, lon, lat)) return "dest";
    if (inside(CONTINENT, lon, lat)) return isSpain(lon, lat) ? "home" : "land";
    if (ISLANDS.some((p) => inside(p, lon, lat))) return lon < 4 && lat < 40.5 ? "home" : "land";
    return null;
  }

  function el(name, attrs, parent) {
    const node = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (parent) parent.appendChild(node);
    return node;
  }

  function routePath(a, b) {
    const [x1, y1] = a, [x2, y2] = b;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    const bend = len * 0.28;           // bow the route out to the west
    const cx = mx + (dy / len) * bend, cy = my - (dx / len) * bend;
    return `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }

  function buildDots(svg, origin) {
    const g = el("g", { class: "map-dots" }, svg);
    for (let y = STEP / 2; y < H; y += STEP) {
      for (let x = STEP / 2; x < W; x += STEP) {
        const [lon, lat] = unproject(x, y);
        const kind = classify(lon, lat);
        if (!kind) continue;
        const delay = Math.round(Math.hypot(x - origin[0], y - origin[1]) * 1.6);
        const c = el("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: kind === "land" ? 3.1 : 3.5, class: `map-dot map-dot--${kind}` }, g);
        c.style.setProperty("--t", `${delay}ms`);
      }
    }
  }

  function buildRoutes(svg, origin, targets) {
    const defs = el("defs", {}, svg);
    const routes = targets.map((t, i) => {
      const d = routePath(origin, t);
      const mask = el("mask", { id: `routeMask${i}`, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: W, height: H }, defs);
      const mp = el("path", { d, class: "map-route-mask", pathLength: 1, "stroke-dasharray": 1, "stroke-dashoffset": 1 }, mask);
      mp.style.transitionDelay = `${0.9 + i * 0.35}s`;
      return el("path", { d, class: "map-route", mask: `url(#routeMask${i})` }, svg);
    });
    const planes = routes.map(() => {
      const p = el("path", { d: PLANE_D, class: "map-plane" }, svg);
      return p;
    });
    return { routes, planes };
  }

  function buildPins(svg, t) {
    const g = el("g", { class: "map-pins" }, svg);
    for (const [id, p] of Object.entries(PLACES)) {
      const [x, y] = project(p.lon, p.lat);
      const dest = id !== "es";
      if (dest) el("circle", { cx: x, cy: y, r: 6, class: "map-pulse" }, g).style.animationDelay = id === "uk" ? "1.3s" : "0s";
      el("circle", { cx: x, cy: y, r: 6.5, class: `map-pin map-pin--${dest ? "dest" : "home"}` }, g);
      const label = el("text", { x: x + p.dx, y: y + p.dy, "text-anchor": p.anchor, class: "map-label", "data-i18n": p.key }, g);
      label.textContent = t(p.key);
      if (p.sub) {
        const sub = el("text", { x: x + p.dx, y: y + p.dy + 17, "text-anchor": p.anchor, class: "map-label map-label--sub", "data-i18n": p.sub }, g);
        sub.textContent = t(p.sub);
      }
    }
  }

  // Planes fly the routes in a loop once the map is on screen.
  function animatePlanes(svg, routes, planes) {
    const PERIOD = 5200, GAP = 1900, START = 2600;
    const lengths = routes.map((r) => r.getTotalLength());
    let visible = true, t0 = null;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(svg);

    function frame(now) {
      // Wait until the intro has gone, so both never compete for the same frames.
      if (document.documentElement.classList.contains("has-intro")) { requestAnimationFrame(frame); return; }
      if (t0 === null) t0 = now;
      if (visible && !document.hidden) {
        routes.forEach((route, i) => {
          const t = ((now - t0 - START - i * GAP) % (PERIOD + GAP)) / PERIOD;
          if (now - t0 < START + i * GAP || t > 1 || t < 0) { planes[i].style.opacity = 0; return; }
          const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          const at = e * lengths[i];
          const p = route.getPointAtLength(at);
          // Chord that stays inside the path, so the heading never snaps at either end.
          const a = route.getPointAtLength(Math.max(0, Math.min(at, lengths[i] - 1.5)));
          const b = route.getPointAtLength(Math.min(lengths[i], Math.max(at, 1.5) + 1.5));
          const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 90;
          planes[i].setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(.17)`);
          planes[i].style.opacity = Math.min(1, Math.sin(Math.PI * t) * 2.2).toFixed(2);
        });
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /** @param {SVGSVGElement} svg @param {(key: string) => string} t */
  function build(svg, t) {
    svg.setAttribute("viewBox", `0 0 ${W.toFixed(0)} ${H.toFixed(0)}`);
    const origin = project(PLACES.es.lon, PLACES.es.lat);
    buildDots(svg, origin);
    const { routes, planes } = buildRoutes(svg, origin, [project(PLACES.ie.lon, PLACES.ie.lat), project(PLACES.uk.lon, PLACES.uk.lat)]);
    buildPins(svg, t);
    animatePlanes(svg, routes, planes);
  }

  window.NMLMap = { build };
})();
