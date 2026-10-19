/* NAPE Leadership: Proposal page (four simple options)
 *
 * All prices live in PRICING below. Change them here; the page, the compare table,
 * the summary, and the PDF all read from this one object.
 * State lives in the URL hash (shareable) and localStorage (remembered on this device).
 * Nothing is uploaded.
 */
const PRICING = {
  contactEmail: "dougdevitre@gmail.com",
  options: {
    build: {
      num: 1, name: "One-time build",
      price: 40000, listPrice: 50000,
      tagline: "One payment for the online leadership platform.",
      paidBy: "NAPE, one payment",
      bestFor: "A single, predictable investment",
      includes: ["Online leadership platform built and launched for the NAPE program", "20% discount off the standard price", "Launch support for NAPE's administrator"]
    },
    webinar: {
      num: 2, name: "Webinars",
      perPerson: 100, flat: 5000,
      tagline: "Live leadership webinars, priced per person or as a flat fee.",
      paidBy: "NAPE, per webinar",
      bestFor: "Starting small and testing interest",
      includes: ["Live leadership webinars that use the platform", "Choose per-person pricing or a flat fee for each webinar", "No long-term commitment"]
    },
    share: {
      num: 3, name: "Revenue share (add-on)",
      basePrice: 2000, newPrice: 2500,
      tagline: "No upfront cost. The online portion is added to the program fee.",
      paidBy: "Participants, through the program fee",
      bestFor: "No upfront budget; cost grows with enrollment",
      includes: ["Program fee moves from $2,000 to $2,500 per participant", "The $2,000 continues to cover the leadership program and expenses", "The $500 add-on includes the full online portion"]
    },
    retainer: {
      num: 4, name: "Monthly retainer",
      monthly: 5000, months: 12,
      tagline: "Ongoing support and improvements for the full program year.",
      paidBy: "NAPE, monthly",
      bestFor: "Continuous growth and hands-on support",
      includes: ["Ongoing hosting, support, updates, and improvements", "A dedicated partner for the full program year", "12-month commitment, billed monthly"]
    }
  },
  limits: { participants: 500, webinars: 24, attendees: 1000 },
  questions: [
    "Revenue share: who collects the $2,500 program fee, and when is the $500 add-on paid out (monthly or per cohort)? Is there a minimum per year?",
    "Webinars: is per-person pricing based on registrations or attendance? Is there a minimum number of attendees?",
    "Can options be combined, for example the revenue share plus webinars?",
    "Payment terms and who owns the platform under each option, confirmed in a written agreement."
  ]
};

(function () {
  const OPT_KEYS = Object.keys(PRICING.options);
  const STORE_KEY = NAPE.KEYS.PROPOSAL;
  const DOC_KEY = NAPE.KEYS.PROPOSAL_DOC;
  const DEFAULTS = { opt: "build", participants: 40, webinars: 4, attendees: 50, billing: "person" };
  const O = PRICING.options;
  const L = PRICING.limits;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
  const addOn = O.share.newPrice - O.share.basePrice;

  /* ---------- State (validated: it can come from the URL or storage) ---------- */
  function clampInt(v, min, max, fallback) {
    if (v === null || v === undefined || v === "") return fallback;
    const n = Math.round(Number(v));
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  }

  function sanitize(raw) {
    const s = Object.assign({}, DEFAULTS);
    if (!raw || typeof raw !== "object") return s;
    if (OPT_KEYS.includes(raw.opt)) s.opt = raw.opt;
    s.participants = clampInt(raw.participants, 1, L.participants, DEFAULTS.participants);
    s.webinars = clampInt(raw.webinars, 1, L.webinars, DEFAULTS.webinars);
    s.attendees = clampInt(raw.attendees, 1, L.attendees, DEFAULTS.attendees);
    if (raw.billing === "person" || raw.billing === "flat") s.billing = raw.billing;
    return s;
  }

  function fromHash() {
    try {
      const p = new URLSearchParams(location.hash.replace(/^#/, ""));
      if (!p.has("o")) return null;
      return { opt: p.get("o"), participants: p.get("n"), webinars: p.get("w"), attendees: p.get("a"), billing: p.get("b") };
    } catch (e) { return null; }
  }

  function toHash(s) {
    const p = new URLSearchParams();
    p.set("o", s.opt); p.set("n", String(s.participants)); p.set("w", String(s.webinars));
    p.set("a", String(s.attendees)); p.set("b", s.billing);
    return p.toString();
  }

  let state = sanitize(fromHash() || NAPE.get(STORE_KEY, null));

  /* ---------- Pricing math ---------- */
  // Returns what each option costs over 12 months for the current inputs.
  function compute(s, key) {
    const o = O[key];
    if (key === "build") {
      return { key, o, upfront: o.price, yearTotal: o.price, napeCost: o.price, savings: o.listPrice - o.price,
        headline: money(o.price), unit: "one time" };
    }
    if (key === "webinar") {
      const perWebinarPerson = s.attendees * o.perPerson;
      const perWebinar = s.billing === "flat" ? o.flat : perWebinarPerson;
      const total = perWebinar * s.webinars;
      const breakEven = Math.ceil(o.flat / o.perPerson);
      return { key, o, perWebinar, perWebinarPerson, upfront: perWebinar, yearTotal: total, napeCost: total, breakEven,
        cheaper: perWebinarPerson === o.flat ? "same" : (perWebinarPerson < o.flat ? "person" : "flat"),
        headline: money(total), unit: `for ${s.webinars} webinar${s.webinars === 1 ? "" : "s"}` };
    }
    if (key === "share") {
      const total = addOn * s.participants;
      return { key, o, upfront: 0, yearTotal: total, napeCost: 0, perParticipant: addOn,
        pctOfNew: Math.round((addOn / o.newPrice) * 100), pctIncrease: Math.round((addOn / o.basePrice) * 100),
        headline: "$0", unit: "upfront to NAPE" };
    }
    const total = o.monthly * o.months;
    return { key, o, upfront: o.monthly, yearTotal: total, napeCost: total,
      headline: money(o.monthly), unit: "per month" };
  }

  /* ---------- Controls ---------- */
  function priceLabel(key) {
    const o = O[key];
    if (key === "build") return `${money(o.price)} once`;
    if (key === "webinar") return `${money(o.perPerson)}/person or ${money(o.flat)} flat`;
    if (key === "share") return `${money(o.newPrice)} per participant`;
    return `${money(o.monthly)}/mo for ${o.months} months`;
  }

  function renderControls() {
    $("pr-options").innerHTML = OPT_KEYS.map((k) => {
      const o = O[k];
      return `<label class="opt pkg"><input type="radio" name="opt" value="${k}"${state.opt === k ? " checked" : ""}>
        <span class="opt-body"><span class="opt-top"><span class="opt-title">Option ${o.num}: ${esc(o.name)}</span></span>
        <span class="pkg-price">${esc(priceLabel(k))}</span>
        <span class="opt-desc">${esc(o.tagline)}</span>
        <span class="pkg-list">${o.includes.map((h) => `<span>${esc(h)}</span>`).join("")}</span>
        <span class="opt-desc"><b>Best for:</b> ${esc(o.bestFor)}</span></span></label>`;
    }).join("");
    $("pr-webinars").max = String(L.webinars);
    $("pr-attendees").max = String(L.attendees);
    $("pr-participants").max = String(L.participants);
  }

  function syncInputs() {
    $("pr-participants").value = state.participants;
    $("pr-webinars").value = state.webinars;
    $("pr-attendees").value = state.attendees;
    document.querySelectorAll('input[name="billing"]').forEach((el) => { el.checked = el.value === state.billing; });
  }

  function renderDetails() {
    document.querySelectorAll("[data-for]").forEach((el) => { el.hidden = el.dataset.for !== state.opt; });
    $("pr-participants-out").textContent = String(state.participants);
    $("pr-webinars-out").textContent = String(state.webinars);
    $("pr-attendees-out").textContent = String(state.attendees);
    const w = compute(state, "webinar");
    $("pr-billing-hint").textContent = w.cheaper === "same"
      ? `At ${state.attendees} attendees, both ways cost the same.`
      : `At ${state.attendees} attendees, ${w.cheaper === "person" ? "per-person" : "the flat fee"} costs less. The flat fee is cheaper at ${w.breakEven}+ attendees.`;
  }

  /* ---------- Results ---------- */
  function detailLines(c) {
    const s = state;
    if (c.key === "build") return [
      ["Standard price", money(c.o.listPrice)],
      ["20% discount", "−" + money(c.savings)],
      ["One-time payment", money(c.o.price), "strong"]
    ];
    if (c.key === "webinar") return [
      ["Billing", s.billing === "flat" ? `Flat fee, ${money(c.o.flat)} per webinar` : `${money(c.o.perPerson)} × ${s.attendees} attendees`],
      ["Per webinar", money(c.perWebinar)],
      ["Webinars", String(s.webinars)],
      ["Total", money(c.yearTotal), "strong"]
    ];
    if (c.key === "share") return [
      ["Program fee today", money(c.o.basePrice) + " per participant"],
      ["New program fee", money(c.o.newPrice) + " per participant"],
      ["Online add-on", money(addOn) + " per participant"],
      ["Participants", String(s.participants)],
      ["Online portion funded", money(c.yearTotal), "strong"]
    ];
    return [
      ["Monthly retainer", money(c.o.monthly)],
      ["Months", String(c.o.months)],
      ["12-month total", money(c.yearTotal), "strong"]
    ];
  }

  function noteFor(c) {
    if (c.key === "build") return `Saves ${money(c.savings)} off the standard price.`;
    if (c.key === "webinar") return c.cheaper === "same" || c.cheaper === state.billing ? "" : `Switching to ${c.cheaper === "person" ? "per-person" : "flat-fee"} billing would cost ${money(Math.abs(c.perWebinarPerson - c.o.flat) * state.webinars)} less.`;
    if (c.key === "share") return `NAPE pays nothing upfront. The $500 add-on is ${c.pctOfNew}% of the new fee (a ${c.pctIncrease}% increase over ${money(c.o.basePrice)}).`;
    return "";
  }

  function summaryText(c) {
    const lines = ["NAPE Leadership Platform: my selected option", `Option ${c.o.num}: ${c.o.name}`, `Paid by: ${c.o.paidBy}`]
      .concat(detailLines(c).map((r) => `${r[0]}: ${r[1]}`))
      .concat(["All options are proposals for discussion and subject to a written agreement."]);
    return lines.join("\n");
  }

  function renderSummary() {
    const c = compute(state, state.opt);
    $("pr-sum-name").textContent = `Option ${c.o.num}: ${c.o.name}`;
    $("pr-annual").textContent = c.headline;
    $("pr-unit").textContent = c.unit;
    $("pr-lines").innerHTML = detailLines(c).map((r) =>
      `<div${r[2] ? ' class="strong"' : ""}><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join("");
    $("pr-savings").textContent = noteFor(c);
    $("pr-gets").innerHTML = c.o.includes.map((g) => `<li>${esc(g)}</li>`).join("");
    $("pr-mailto").href = "mailto:" + PRICING.contactEmail +
      "?subject=" + encodeURIComponent("NAPE Leadership Platform: my selected option") +
      "&body=" + encodeURIComponent(summaryText(c) + "\n");
    if ($("pr-mailto2")) $("pr-mailto2").href = $("pr-mailto").href;
    return c;
  }

  function compareRows() {
    return OPT_KEYS.map((k) => {
      const c = compute(state, k);
      let upfront, total;
      if (k === "build") { upfront = money(c.upfront); total = money(c.yearTotal); }
      else if (k === "webinar") { upfront = `${money(c.perWebinar)} per webinar`; total = `${money(c.yearTotal)} (${state.webinars} webinars)`; }
      else if (k === "share") { upfront = "$0"; total = `${money(c.yearTotal)} paid by ${state.participants} participants`; }
      else { upfront = `${money(c.upfront)} per month`; total = money(c.yearTotal); }
      return { k, c, upfront, total };
    });
  }

  function renderMatrix() {
    const head = "<tr><th>Option</th><th>NAPE pays upfront</th><th>Over 12 months</th><th>Who pays</th><th>Best for</th></tr>";
    const rows = compareRows().map((r) => {
      const sel = r.k === state.opt ? ' class="sel"' : "";
      return `<tr><th scope="row"${sel}><button type="button" class="cell-btn" data-pick="${r.k}" aria-label="Choose option ${r.c.o.num}, ${esc(r.c.o.name)}">${r.c.o.num}. ${esc(r.c.o.name)}</button></th>
        <td${sel}>${esc(r.upfront)}</td><td${sel}>${esc(r.total)}</td><td${sel}>${esc(r.c.o.paidBy)}</td><td${sel}>${esc(r.c.o.bestFor)}</td></tr>`;
    }).join("");
    $("pr-matrix").innerHTML = head + rows;
    $("pr-matrix-note").textContent = `Using your numbers: ${state.webinars} webinars of ${state.attendees} attendees (${state.billing === "flat" ? "flat fee" : "per person"}) and ${state.participants} revenue-share participants. Select an option name to choose it.`;
  }

  function render() {
    renderDetails();
    const c = renderSummary();
    renderMatrix();
    NAPE.set(STORE_KEY, state);
    renderDoc(c);
    try { history.replaceState(null, "", "#" + toHash(state)); } catch (e) { /* ignore */ }
    return c;
  }

  /* ---------- Final PDF document (built from the selection; saved via the browser's print dialog) ---------- */
  function sanitizeDoc(raw) {
    const d = { who: "", notes: "", questions: true, compare: true };
    if (!raw || typeof raw !== "object") return d;
    if (typeof raw.who === "string") d.who = raw.who.slice(0, 120);
    if (typeof raw.notes === "string") d.notes = raw.notes.slice(0, 1500);
    if (typeof raw.questions === "boolean") d.questions = raw.questions;
    if (typeof raw.compare === "boolean") d.compare = raw.compare;
    return d;
  }
  let docState = sanitizeDoc(NAPE.get(DOC_KEY, null));

  const docDate = () => new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const para = (t) => esc(t).replace(/\n/g, "<br>");

  function renderDoc(c) {
    const el = $("pr-doc");
    if (!el) return;
    const who = docState.who.trim();
    const cost = detailLines(c).map((r) =>
      `<tr${r[2] ? ' class="total"' : ""}><td>${r[2] ? `<b>${esc(r[0])}</b>` : esc(r[0])}</td><td class="amt">${r[2] ? `<b>${esc(r[1])}</b>` : esc(r[1])}</td></tr>`).join("");
    const note = noteFor(c);
    const compare = `<table class="pd-table pd-matrix"><tr><th>Option</th><th>NAPE pays upfront</th><th>Over 12 months</th><th>Who pays</th></tr>
      ${compareRows().map((r) => {
        const sel = r.k === state.opt;
        return `<tr><th scope="row">${r.c.o.num}. ${esc(r.c.o.name)}</th><td class="${sel ? "sel" : ""}">${esc(r.upfront)}</td><td class="${sel ? "sel" : ""}">${esc(r.total)}${sel ? " <b>(selected)</b>" : ""}</td><td class="${sel ? "sel" : ""}">${esc(r.c.o.paidBy)}</td></tr>`;
      }).join("")}</table>`;

    el.innerHTML = `
      <header class="pd-head">
        <div class="pd-kick">NAPE Executive Leadership Experience</div>
        <h2>Support option</h2>
        <div class="pd-meta">
          <div><b>Prepared for</b>${who ? esc(who) : "NAPE leadership team"}</div>
          <div><b>Date</b>${esc(docDate())}</div>
          <div><b>Prepared with</b>Doug Devitre<br>${esc(PRICING.contactEmail)}<br>314.496.5973<br>linkedin.com/in/dougdevitre</div>
        </div>
      </header>

      <section class="pd-sec"><h3>Selected option</h3>
        <table class="pd-table pd-kv">
          <tr><th scope="row">Option</th><td><b>Option ${c.o.num}: ${esc(c.o.name)}</b>. ${esc(c.o.tagline)}</td></tr>
          <tr><th scope="row">Who pays</th><td>${esc(c.o.paidBy)}</td></tr>
          <tr><th scope="row">Best for</th><td>${esc(c.o.bestFor)}</td></tr>
          <tr><th scope="row">Includes</th><td>${c.o.includes.map(esc).join("<br>")}</td></tr>
        </table>
      </section>

      <section class="pd-sec keep"><h3>Cost</h3>
        <table class="pd-table pd-cost">${cost}</table>
        ${note ? `<p class="pd-small">${esc(note)}</p>` : ""}
      </section>

      ${docState.compare ? `<section class="pd-sec keep"><h3>All four options compared</h3>${compare}
        <p class="pd-small">Figures use the numbers entered on the proposal page.</p></section>` : ""}

      ${docState.questions ? `<section class="pd-sec keep"><h3>Questions to settle</h3>
        <ul class="pd-list">${PRICING.questions.map((q) => `<li>${esc(q)}</li>`).join("")}</ul></section>` : ""}

      ${docState.notes.trim() ? `<section class="pd-sec"><h3>Notes and questions</h3><p class="pd-notes">${para(docState.notes.trim())}</p></section>` : ""}

      <section class="pd-sec keep"><h3>Next steps</h3>
        <ol class="pd-list">
          <li>Send this PDF to Doug Devitre at ${esc(PRICING.contactEmail)}.</li>
          <li>Schedule a call to settle the questions above.</li>
          <li>Receive a written agreement reflecting the selected option.</li>
          <li>Sign and begin.</li>
        </ol>
      </section>

      <div class="pd-foot">
        <p>All options are proposals for discussion and subject to a written agreement. This document is not legal or financial advice.</p>
        <p>Reopen this exact selection: <span class="pd-url">${esc(location.origin + location.pathname + "#" + toHash(state))}</span></p>
      </div>`;
  }

  /* ---------- Events ---------- */
  function readForm() {
    const checked = (name) => { const el = document.querySelector(`input[name="${name}"]:checked`); return el ? el.value : null; };
    const before = toHash(state);
    state = sanitize({
      opt: checked("opt"), billing: checked("billing"),
      participants: $("pr-participants").value, webinars: $("pr-webinars").value, attendees: $("pr-attendees").value
    });
    // A blur "change" after typing repeats the "input" update; skip it so a click
    // that caused the blur isn't lost to a re-render.
    if (toHash(state) === before) return;
    render();
  }

  function pick(key) {
    state = sanitize(Object.assign({}, state, { opt: key }));
    renderControls();
    render();
    const live = $("pr-live"); if (live) live.textContent = `Selected option ${O[state.opt].num}, ${O[state.opt].name}.`;
  }

  async function copyText(text, okMsg) {
    try { await navigator.clipboard.writeText(text); if (window.napeToast) napeToast(okMsg); }
    catch (e) { if (window.napeToast) napeToast("Copy isn't available in this browser."); }
  }

  function init() {
    if (!$("pr-options")) return;
    renderControls();
    syncInputs();
    render();

    $("pr-form").addEventListener("change", readForm);
    $("pr-form").addEventListener("input", (e) => { if (e.target.type === "range") readForm(); });
    $("pr-form").addEventListener("submit", (e) => e.preventDefault());
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-pick]");
      if (b) pick(b.dataset.pick);
    });
    window.addEventListener("hashchange", () => {
      const h = fromHash();
      if (!h) return;
      state = sanitize(h);
      renderControls(); syncInputs();
      render();
    });
    $("pr-copy").addEventListener("click", () => copyText(summaryText(compute(state, state.opt)), "Summary copied."));
    $("pr-link").addEventListener("click", () => copyText(location.href, "Link to this selection copied."));
    // Final PDF: fields persist on this device only; print title becomes the suggested file name
    $("pr-who").value = docState.who;
    $("pr-notes").value = docState.notes;
    $("pr-inc-questions").checked = docState.questions;
    $("pr-inc-compare").checked = docState.compare;
    $("pr-doc-form").addEventListener("input", () => {
      docState = sanitizeDoc({ who: $("pr-who").value, notes: $("pr-notes").value, questions: $("pr-inc-questions").checked, compare: $("pr-inc-compare").checked });
      NAPE.set(DOC_KEY, docState);
      renderDoc(compute(state, state.opt));
    });
    $("pr-doc-form").addEventListener("submit", (e) => e.preventDefault());
    $("pr-save").addEventListener("click", () => {
      const live = $("pr-doc-live"); if (live) live.textContent = "Opening the print dialog. Choose Save as PDF.";
      window.print();
    });
    $("pr-to-final").addEventListener("click", (e) => {
      e.preventDefault();
      $("pr-final").scrollIntoView({ behavior: "smooth", block: "start" });
      $("pr-who").focus({ preventScroll: true });
    });
    let savedTitle = null;
    window.addEventListener("beforeprint", () => {
      savedTitle = document.title;
      const who = docState.who.trim().replace(/[^\w .,'&-]/g, "");
      document.title = "NAPE Support Option" + (who ? " - " + who : "");
    });
    window.addEventListener("afterprint", () => { if (savedTitle !== null) { document.title = savedTitle; savedTitle = null; } });
    $("pr-reset").addEventListener("click", () => {
      state = sanitize(null);
      renderControls(); syncInputs();
      render();
    });
  }

  init();
})();
