/* FAQ page: live search (accent-insensitive) and topic filter. Runs after main.js has set the language. */
(function () {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const DICT = window.NML_I18N || {};

  const input = $("#faqSearch"), count = $("#faqCount"), empty = $("#faqEmpty");
  if (!input) return;
  const groups = $$(".faqp-group");
  const chips = $$("[data-filter]");
  let filter = "all";

  const t = (key) => {
    const lang = document.documentElement.lang || "es";
    return (DICT[lang] && DICT[lang][key]) || (DICT.es && DICT.es[key]) || key;
  };
  const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  function apply() {
    const words = norm(input.value.trim()).split(/\s+/).filter(Boolean);
    let shown = 0;
    groups.forEach((g) => {
      const inTopic = filter === "all" || g.dataset.cat === filter;
      let groupShown = 0;
      $$(".faq__list", g).forEach((list) => {
        let listShown = 0;
        $$("details", list).forEach((d) => {
          const hit = inTopic && words.every((w) => norm(d.textContent).includes(w));
          d.hidden = !hit;
          if (hit) listShown++;
          // While searching, open the matches so the answer is visible at once.
          if (words.length) d.open = hit;
        });
        list.hidden = !listShown;
        const title = list.previousElementSibling;
        if (title && title.tagName === "H2") title.hidden = !listShown;
        groupShown += listShown;
      });
      g.hidden = !groupShown;
      shown += groupShown;
    });
    empty.hidden = shown > 0;
    count.textContent = shown === 1 ? t("faqp.count.one") : t("faqp.count").replace("{n}", shown);
  }

  let timer = 0;
  input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(apply, 80); });
  input.addEventListener("keydown", (e) => { if (e.key === "Escape") { input.value = ""; apply(); } });

  chips.forEach((c) => c.addEventListener("click", () => {
    filter = c.dataset.filter;
    chips.forEach((x) => x.setAttribute("aria-pressed", String(x === c)));
    apply();
  }));

  // Language switch rewrites the texts: refresh the count after main.js has done it.
  $$("[data-lang]").forEach((b) => b.addEventListener("click", () => setTimeout(apply, 0)));

  // Arriving at preguntas.html#group-leaders shows only that topic.
  if (location.hash === "#group-leaders") {
    filter = "leaders";
    chips.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.filter === filter)));
  }
  apply();
})();
