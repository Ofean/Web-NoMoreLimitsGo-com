/* NoMore LIMITS landing: language switch, intro, scroll reveals, and steps progress. */
(function () {
  "use strict";

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const DICT = window.NML_I18N || {};
  const LANGS = ["es", "en"];

  root.classList.add("js");

  /* ------------------------------------------------------------ i18n */
  const sourceText = new Map();   // element -> Spanish innerHTML
  const sourceAttr = new Map();   // element -> { attr: [key, Spanish value] }
  let lang = "es";

  function harvest() {
    $$("[data-i18n]").forEach((node) => sourceText.set(node, node.innerHTML));
    $$("[data-i18n-attr]").forEach((node) => {
      const pairs = {};
      node.dataset.i18nAttr.split(";").forEach((pair) => {
        const [attr, key] = pair.split(":");
        pairs[attr] = [key, node.getAttribute(attr) || ""];
      });
      sourceAttr.set(node, pairs);
    });
  }

  function t(key) {
    return (DICT[lang] && DICT[lang][key]) || (DICT.es && DICT.es[key]) || key;
  }

  function pickLang() {
    const q = new URLSearchParams(location.search).get("lang");
    if (LANGS.includes(q)) return q;
    try {
      const saved = localStorage.getItem("nml-lang");
      if (LANGS.includes(saved)) return saved;
    } catch (e) { /* storage blocked: fall through */ }
    const nav = (navigator.language || "es").slice(0, 2).toLowerCase();
    return ["es", "ca", "gl", "eu"].includes(nav) ? "es" : "en";
  }

  function setLang(next) {
    lang = LANGS.includes(next) ? next : "es";
    root.lang = lang;
    // Strings come from our own dictionary (never from user input), so innerHTML is safe here.
    sourceText.forEach((es, node) => {
      const tr = lang === "es" ? null : DICT[lang] && DICT[lang][node.dataset.i18n];
      node.innerHTML = tr || es;
    });
    sourceAttr.forEach((pairs, node) => {
      Object.entries(pairs).forEach(([attr, [key, es]]) => {
        const tr = lang === "es" ? null : DICT[lang] && DICT[lang][key];
        node.setAttribute(attr, tr || es);
      });
    });
    $$("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
    splitTitle();
    try { localStorage.setItem("nml-lang", lang); } catch (e) { /* ignore */ }
  }

  /* Hero title: wrap each word so it can rise in; <em> words get the accent colour. */
  function splitTitle() {
    const h1 = $(".js-split");
    if (!h1) return;
    const words = [];
    h1.childNodes.forEach((n) => {
      const accent = n.nodeType === 1 && n.tagName === "EM";
      (n.textContent || "").split(/\s+/).filter(Boolean).forEach((w) => words.push({ w, accent }));
    });
    h1.setAttribute("aria-label", words.map((x) => x.w).join(" "));
    h1.innerHTML = "";
    words.forEach(({ w, accent }, i) => {
      const outer = document.createElement("span");
      outer.className = accent ? "w w--accent" : "w";
      outer.setAttribute("aria-hidden", "true");
      const inner = document.createElement("span");
      inner.textContent = w;
      inner.style.setProperty("--i", i);
      outer.appendChild(inner);
      h1.appendChild(outer);
      if (i < words.length - 1) h1.appendChild(document.createTextNode(" "));
    });
  }

  /* ------------------------------------------------------------ ready + intro */
  function markReady() { root.classList.add("is-ready"); }

  const ease = {
    inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    out: (x) => 1 - Math.pow(1 - x, 3)
  };
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const span = (now, a, b) => clamp01((now - a) / (b - a));

  function runIntro() {
    const intro = $("#intro");
    if (!root.classList.contains("has-intro") || !intro) { markReady(); return; }
    try { sessionStorage.setItem("nml-intro", "1"); } catch (e) { /* ignore */ }

    const plane = $("#introPlane"), trail = $("#introTrail"), mask = $("#trailMaskPath");
    const logo = $("#introLogo"), r1 = $("#introR1"), r2 = $("#introR2"), tag = $("#introTag");
    const len = trail.getTotalLength();
    mask.style.strokeDasharray = `${len} ${len}`;
    document.body.style.overflow = "hidden";
    let raf = 0, done = false, clock = 0, last = 0, wall0 = 0, edge = -0.2;

    // Timeline (ms). The plane draws the logo's swoosh, lands on the logo's own plane and fades into it.
    // About 2.3 s on stage plus 0.75 s flying to the header: roughly 3 s in all.
    const T = { fly: [0, 1400], land: 0.7, more: [1000, 1650], limits: [1080, 1700], tag: [1450, 2050], retract: [1320, 2000], leave: 2300 };
    const LEAVE_MS = 750;
    // A slow frame (page still loading) only slows the clock a little instead of skipping ahead,
    // so the animation never jumps.
    const MAX_STEP = 34, MAX_LAG = 600;
    const START_WAIT_MAX = 1200; // ms to wait for the logo images before starting anyway
    const LOGO_PLANE = { angle: -41.6, scale: 0.85 };  // heading and size of the plane drawn in the logo
    const STAGE_W = 900, SOFT = 0.12;

    function cleanup() {
      done = true;
      cancelAnimationFrame(raf);
      document.body.style.overflow = "";
      window.removeEventListener("resize", measure);
      root.classList.remove("has-intro");
      intro.remove();
    }

    function skip() {
      if (done) return;
      markReady();
      intro.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, easing: "ease-out" }).onfinish = cleanup;
      done = true;
    }

    // Where the logo lands, measured before the animation starts (and on resize), so leaving
    // forces no page layout in the middle of the motion.
    let flyTo = null;
    function measure() {
      const to = $("#headerLogo").getBoundingClientRect();
      const from = logo.getBoundingClientRect();
      flyTo = { x: to.left - from.left, y: to.top - from.top, s: to.width / from.width };
    }
    window.addEventListener("resize", measure);

    function leave() {
      if (!flyTo) measure();
      const { x, y, s } = flyTo;
      // The logo is fully drawn by now: drop the masks so it moves as one plain layer.
      [r1, tag].forEach((n) => { n.style.webkitMaskImage = n.style.maskImage = "none"; });
      intro.classList.add("is-leaving");
      tag.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: "forwards" });
      trail.style.opacity = 0;
      const fly = logo.animate(
        [{ transform: "translate(0,0) scale(1)" }, { transform: `translate(${x}px, ${y}px) scale(${s})` }],
        { duration: LEAVE_MS, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" }
      );
      setTimeout(markReady, 250);
      fly.onfinish = cleanup;
    }

    // Soft-edged left-to-right reveal: everything left of `e` (0..1 of the width) is visible.
    // `planeVis` (0..1) optionally dims the logo's own plane, so it only appears as the flying plane fades into it.
    function wipe(node, e, planeVis) {
      const a = (e * 100).toFixed(2), b = ((e + SOFT) * 100).toFixed(2);
      const layers = [`linear-gradient(90deg, #000 ${a}%, transparent ${b}%)`];
      if (planeVis !== undefined) {
        const r = (node.clientWidth * 64) / STAGE_W;
        layers.push(`radial-gradient(circle at 48.9% 17.9%, rgba(0,0,0,${planeVis.toFixed(3)}) ${(r * 0.8).toFixed(1)}px, #000 ${r.toFixed(1)}px)`);
      }
      const g = layers.join(", ");
      node.style.webkitMaskImage = g;
      node.style.maskImage = g;
      if (layers.length > 1) { node.style.webkitMaskComposite = "source-in"; node.style.maskComposite = "intersect"; }
    }

    function drawPlane(el) {
      const tf = span(el, T.fly[0], T.fly[1]);
      const p = ease.out(tf);
      const at = p * len;
      const pt = trail.getPointAtLength(at);
      // Heading from a small chord around the point; near the end, ease into the logo plane's heading.
      const a = trail.getPointAtLength(Math.max(0, Math.min(at, len - 2)));
      const b = trail.getPointAtLength(Math.min(len, Math.max(at, 2) + 2));
      const heading = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      const k = ease.inOut(span(tf, T.land - 0.25, 1));
      const ang = heading + (LOGO_PLANE.angle - heading) * k;
      const fadeIn = span(tf, 0, 0.06), fadeOut = 1 - ease.inOut(span(tf, T.land, 1));
      plane.setAttribute("transform", `translate(${pt.x.toFixed(2)} ${pt.y.toFixed(2)}) rotate(${(ang + 90).toFixed(2)}) scale(${LOGO_PLANE.scale})`);
      plane.style.opacity = (fadeIn * fadeOut).toFixed(3);
      return { p, x: pt.x, landed: 1 - fadeOut };
    }

    // ?introAt=1200 freezes the intro at that millisecond, to review it frame by frame.
    const freeze = Number(new URLSearchParams(location.search).get("introAt")) || null;

    function frame(now) {
      if (done) return;
      if (!wall0) wall0 = now;
      // Absorb slow frames, but never fall more than MAX_LAG behind real time (very slow devices).
      if (last) clock = Math.max(clock + Math.min(now - last, MAX_STEP), now - wall0 - MAX_LAG);
      last = now;
      const el = freeze ?? clock;

      const { p, x, landed } = drawPlane(el);
      const retract = ease.inOut(span(el, T.retract[0], T.retract[1]));
      mask.style.strokeDashoffset = String(retract > 0 ? -len * retract : len * (1 - p));
      trail.style.opacity = String(1 - span(el, T.retract[1] - 300, T.retract[1]));

      // The logo appears just behind the plane, then the rest of "More" follows.
      edge = Math.max(edge, x / STAGE_W - SOFT / 2, -SOFT + (1 + SOFT) * ease.out(span(el, T.more[0], T.more[1])));
      wipe(r1, edge, landed);

      const l = ease.out(span(el, T.limits[0], T.limits[1]));
      r2.style.opacity = l.toFixed(3);
      // Opacity and transform only: a per-frame blur on a large image is what made it stutter.
      r2.style.transform = `translate3d(0, ${((1 - l) * 22).toFixed(2)}px, 0)`;

      wipe(tag, -SOFT + (1 + SOFT) * ease.inOut(span(el, T.tag[0], T.tag[1])));

      if (freeze) return;
      if (el >= T.leave) { leave(); return; }
      raf = requestAnimationFrame(frame);
    }

    r2.style.opacity = "0";
    wipe(r1, -SOFT, 0);
    wipe(tag, -SOFT);
    plane.style.opacity = "0";
    $("#introSkip").addEventListener("click", skip);
    intro.addEventListener("click", (e) => { if (e.target === intro) skip(); });
    window.addEventListener("keydown", function onKey(e) {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { skip(); window.removeEventListener("keydown", onKey); }
    });

    // Start only once the logo images are decoded (or after a short wait), and two frames later,
    // so the first second is not spent fighting the page load.
    const decoded = [r1, r2, tag].map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()));
    if (document.fonts && document.fonts.ready) decoded.push(document.fonts.ready); // font swap would repaint mid-flight
    const timeout = new Promise((res) => setTimeout(res, START_WAIT_MAX));
    Promise.race([Promise.all(decoded), timeout]).then(() => {
      if (done) return;
      measure();
      requestAnimationFrame(() => { raf = requestAnimationFrame(frame); });
    });
  }

  /* ------------------------------------------------------------ header + nav */
  function initHeader() {
    const header = $("#header"), nav = $("#nav"), burger = $("#burger");
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const close = () => { nav.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false"); };
    burger.addEventListener("click", () => {
      const open = !nav.classList.contains("is-open");
      nav.classList.toggle("is-open", open);
      burger.setAttribute("aria-expanded", String(open));
    });
    $$("a", nav).forEach((a) => a.addEventListener("click", close));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

    const links = $$('.nav a[href^="#"]:not(.btn)');
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === `#${e.target.id}`));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    links.forEach((l) => { const s = $(l.getAttribute("href")); if (s) spy.observe(s); });
  }

  /* ------------------------------------------------------------ smooth scrolling */
  // One scroll engine for the whole page. The mouse wheel glides toward its target (frame-rate independent
  // easing), and anchor links use an eased tween that lands below the sticky header.
  function initSmoothScroll() {
    const header = $("#header");
    const WHEEL_TAU = 120; // ms: higher = softer, longer glide
    const LINE_PX = 40;
    const maxY = () => document.documentElement.scrollHeight - window.innerHeight;
    let raf = 0, mode = "", cur = window.scrollY, target = cur, last = 0;

    const stop = () => { cancelAnimationFrame(raf); raf = 0; mode = ""; };
    const locked = () => root.classList.contains("has-intro") || document.body.style.overflow === "hidden" || !!$("dialog[open]");

    // Stay in step when something else scrolls the page (scrollbar drag, keyboard, find-in-page).
    window.addEventListener("scroll", () => { if (!mode) cur = target = window.scrollY; }, { passive: true });
    ["touchstart", "mousedown"].forEach((ev) => window.addEventListener(ev, stop, { passive: true }));
    window.addEventListener("keydown", () => { if (mode) stop(); });

    function scrollsInside(el, dy) {
      for (; el && el !== document.body && el !== root; el = el.parentElement) {
        const cs = getComputedStyle(el);
        if (!/(auto|scroll)/.test(cs.overflowY) || el.scrollHeight <= el.clientHeight) continue;
        if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
      }
      return false;
    }

    function wheelStep(now) {
      const dt = Math.min(64, last ? now - last : 16);
      last = now;
      cur += (target - cur) * (1 - Math.exp(-dt / WHEEL_TAU));
      if (Math.abs(target - cur) < 0.4) cur = target;
      window.scrollTo(0, cur);
      if (cur === target) stop(); else raf = requestAnimationFrame(wheelStep);
    }

    if (matchMedia("(pointer: fine)").matches) {
      window.addEventListener("wheel", (e) => {
        if (e.defaultPrevented || e.ctrlKey || locked() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        if (scrollsInside(e.target, e.deltaY)) return;
        const dy = e.deltaY * (e.deltaMode === 1 ? LINE_PX : e.deltaMode === 2 ? window.innerHeight : 1);
        e.preventDefault();
        if (mode !== "wheel") {
          stop();
          cur = target = window.scrollY; last = 0; mode = "wheel";
          raf = requestAnimationFrame(wheelStep);
        }
        target = Math.max(0, Math.min(maxY(), target + dy));
      }, { passive: false });
    }

    function scrollToY(y, done) {
      stop();
      const from = window.scrollY, dist = y - from;
      if (Math.abs(dist) < 2) { if (done) done(); return; }
      const base = root.classList.contains("reduce-motion") ? 420 : 650;
      const dur = Math.min(base + Math.abs(dist) * 0.18, base * 1.9);
      let t0 = 0;
      mode = "tween";
      const step = (now) => {
        if (!t0) t0 = now;
        const k = ease.inOut(clamp01((now - t0) / dur));
        cur = target = from + dist * k;
        window.scrollTo(0, cur);
        if (k < 1) { raf = requestAnimationFrame(step); return; }
        stop();
        if (done) done();
      };
      raf = requestAnimationFrame(step);
    }

    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const id = a.getAttribute("href");
      const target = id === "#top" || id === "#" ? document.body : $(id);
      if (!target) return;
      e.preventDefault();
      const offset = id === "#top" ? 0 : header.offsetHeight + 12;
      const y = target === document.body ? 0 : target.getBoundingClientRect().top + window.scrollY - offset;
      // A single programme card lands a little lower so its neighbours give context, then its border lights up.
      const card = target.classList.contains("glow");
      scrollToY(Math.max(0, Math.min(maxY(), card ? y - window.innerHeight * 0.15 : y)), card ? () => flash(target) : null);
      history.replaceState(null, "", id === "#top" ? location.pathname + location.search : id);
      if (target !== document.body) {
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }
    });
  }

  function flash(el) {
    el.style.setProperty("--mx", "50%");
    el.style.setProperty("--my", "0%");
    el.classList.add("is-flash");
    setTimeout(() => el.classList.remove("is-flash"), 1400);
  }

  /* ------------------------------------------------------------ cursor light on cards */
  function initGlow() {
    if (!matchMedia("(hover: hover)").matches) return;
    let el = null, x = 0, y = 0, queued = false;
    const paint = () => {
      queued = false;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${Math.round(x - r.left)}px`);
      el.style.setProperty("--my", `${Math.round(y - r.top)}px`);
    };
    document.addEventListener("pointermove", (e) => {
      el = e.target instanceof Element ? e.target.closest(".glow") : null;
      x = e.clientX; y = e.clientY;
      if (el && !queued) { queued = true; requestAnimationFrame(paint); }
    }, { passive: true });
  }

  /* ------------------------------------------------------------ reveals */
  function initReveals() {
    const items = $$(".reveal");
    if (!("IntersectionObserver" in window)) { items.forEach((i) => i.classList.add("is-in")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    items.forEach((i) => io.observe(i));
  }

  /* ------------------------------------------------------------ steps progress */
  function initSteps() {
    const list = $("#steps"), rail = $(".steps__rail"), fill = $("#stepsFill"), plane = $("#stepsPlane");
    if (!list) return;
    const steps = $$(".step", list);
    let ticking = false;
    function update() {
      ticking = false;
      const line = window.innerHeight * 0.62;
      const r = rail.getBoundingClientRect();
      const p = clamp01((line - r.top) / r.height);
      fill.style.setProperty("--p", p.toFixed(3));
      plane.style.setProperty("--py", `${(p * r.height).toFixed(1)}px`);
      steps.forEach((s) => s.classList.toggle("is-done", s.getBoundingClientRect().top < line - 10));
    }
    window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ------------------------------------------------------------ misc */
  function initMisc() {
    const dialog = $("#legal");
    $$("[data-legal]").forEach((b) => b.addEventListener("click", () => {
      if (!dialog) return;
      dialog.showModal();
      const part = $(`#${b.dataset.legal}`, dialog);
      $$("section", dialog).forEach((sec) => sec.classList.toggle("is-target", sec === part));
      if (part) part.scrollIntoView({ block: "start" });
    }));
    const year = $("#year");
    if (year) year.textContent = String(new Date().getFullYear());
    $$("[data-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
  }

  /* ------------------------------------------------------------ boot */
  const map = $("#map");
  if (map && window.NMLMap) window.NMLMap.build(map, (k) => (DICT.es && DICT.es[k]) || k);
  harvest();
  setLang(pickLang());
  initHeader();
  initSmoothScroll();
  initGlow();
  initReveals();
  initSteps();
  initMisc();
  runIntro();
})();
