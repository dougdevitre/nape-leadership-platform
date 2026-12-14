/* NAPE Leadership Platform — Practice Value Calculator (Calculator page)
 *
 * Weighs one practice across four costs (financial, human, opportunity, participant)
 * against tangible value delivered and intangible ratings. Inputs stay in localStorage
 * on this device; nothing is sent anywhere.
 */
(function () {
  const $ = (id) => document.getElementById(id);
  if (!$("vc-form")) return;

  const RATINGS = [
    { id: "effect", label: "Evidence the practice works for people like ours", gap: "Outcome data showing whether the practice changes results for your population" },
    { id: "skills", label: "People leave with skills they can show, not just attendance", gap: "A way to see skills in action, beyond completion and attendance" },
    { id: "pburden", label: "The burden on participants is reasonable", gap: "Participant feedback on time, travel, childcare and cost" },
    { id: "sburden", label: "The workload on staff is sustainable", gap: "Staff time tracking and staff feedback on the practice" },
    { id: "fair", label: "Costs and benefits fall fairly across groups", gap: "Results and burden broken out by group, to see who bears the cost" },
    { id: "mission", label: "It fits our mission and the community's needs", gap: "A check against the agency's goals and community priorities" }
  ];
  const NUMS = ["participants", "completers", "prepared", "direct", "staff-hours", "staff-rate", "visits", "visit-hours", "wage", "pocket", "avoided", "avoided-cost", "other", "alt-cost"];
  const TEXTS = ["name", "alt"];
  const EVIDENCE = {
    none: "not measured",
    anecdotal: "staff impressions",
    prepost: "before-and-after numbers",
    comparison: "a comparison group",
    rigorous: "a rigorous evaluation"
  };
  const EXAMPLE = {
    name: "Example: cognitive-behavioral group program", participants: 120, completers: 84, prepared: "",
    direct: 45000, "staff-hours": 10, "staff-rate": 48, visits: 16, "visit-hours": 2.5, wage: 15, pocket: 8,
    avoided: 6, "avoided-cost": 4500, other: 0, evidence: "prepost", alt: "Transportation vouchers", "alt-cost": 300,
    r: { effect: "3", skills: "", pburden: "2", sburden: "3", fair: "", mission: "4" }
  };

  const money = (n) => (n < 0 ? "−$" : "$") + Math.round(Math.abs(n)).toLocaleString("en-US");
  const num = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(n, 1e9) : 0; };
  const esc = (s) => (window.napeEscape ? napeEscape(s) : String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])));
  const KEY = NAPE.KEYS.CALC;

  // Rating controls
  $("vc-ratings").innerHTML = RATINGS.map((r) => `
    <div class="form-field vc-rating">
      <label for="vc-r-${r.id}">${esc(r.label)}</label>
      <select id="vc-r-${r.id}" data-rating="${r.id}">
        <option value="">Not known</option>
        <option value="1">1 · Poor</option><option value="2">2</option><option value="3">3 · Mixed</option><option value="4">4</option><option value="5">5 · Strong</option>
      </select>
    </div>`).join("");

  function read() {
    const s = { r: {} };
    NUMS.forEach((k) => { s[k] = $("vc-" + k).value; });
    TEXTS.forEach((k) => { s[k] = $("vc-" + k).value.slice(0, 120); });
    s.evidence = $("vc-evidence").value;
    RATINGS.forEach((r) => { s.r[r.id] = $("vc-r-" + r.id).value; });
    return s;
  }

  function write(s) {
    NUMS.forEach((k) => { $("vc-" + k).value = s[k] === undefined || s[k] === null ? "" : String(s[k]); });
    TEXTS.forEach((k) => { $("vc-" + k).value = typeof s[k] === "string" ? s[k] : ""; });
    $("vc-evidence").value = Object.hasOwn(EVIDENCE, s.evidence) ? s.evidence : "none";
    RATINGS.forEach((r) => {
      const v = s.r && /^[1-5]$/.test(String(s.r[r.id])) ? String(s.r[r.id]) : "";
      $("vc-r-" + r.id).value = v;
    });
  }

  function compute(s) {
    const P = num(s.participants);
    const C = num(s.completers);
    const prepEntered = String(s.prepared).trim() !== "";
    const D = num(s.prepared);
    const fin = num(s.direct);
    const staffHours = P * num(s["staff-hours"]);
    const human = staffHours * num(s["staff-rate"]);
    const agency = fin + human;
    const partHours = P * num(s.visits) * num(s["visit-hours"]);
    const part = partHours * num(s.wage) + P * num(s.visits) * num(s.pocket);
    const benefit = num(s.avoided) * num(s["avoided-cost"]) + num(s.other);
    const net = benefit - agency;
    const rated = RATINGS.filter((r) => /^[1-5]$/.test(String(s.r[r.id])));
    const score = rated.length ? Math.round((rated.reduce((a, r) => a + Number(s.r[r.id]), 0) / rated.length - 1) / 4 * 100) : null;
    const altCost = num(s["alt-cost"]);
    const altUnits = altCost ? Math.floor(agency / altCost) : 0;
    return {
      P, C, D, prepEntered, fin, staffHours, human, agency, partHours, part, benefit, net, score, rated, altUnits,
      perComp: C ? agency / C : null,
      perPrep: prepEntered && D ? agency / D : null
    };
  }

  function gaps(s, c) {
    const out = [];
    if (!c.P) out.push("How many people the practice reaches each year");
    if (!c.C) out.push("Completion counts");
    if (!c.prepEntered) out.push("How many completers can demonstrate the skills, not just attendance");
    if (!num(s["staff-hours"])) out.push("Staff hours spent on the practice");
    if (!num(s.visits)) out.push("What the practice requires of participants (visits, hours, travel)");
    if (!c.benefit) out.push("Outcomes you can count and attach a cost to");
    if (s.evidence === "none" || s.evidence === "anecdotal") out.push("A comparison that shows the practice, not something else, produced the results");
    RATINGS.forEach((r) => { if (!/^[1-5]$/.test(String(s.r[r.id]))) out.push(r.gap); });
    return out;
  }

  function verdict(s, c) {
    if (!c.agency) return { cls: "", html: "Enter the practice's costs to see a summary." };
    const weakEvidence = s.evidence === "none" || s.evidence === "anecdotal";
    if (c.score !== null && c.score < 40 && (c.net < 0 || !c.benefit)) {
      return { cls: "over", html: "<b>Value looks limited.</b> Costs outweigh what you can show, and the harder-to-measure picture is weak. Ask what these resources could accomplish elsewhere." };
    }
    if (c.net >= 0 && c.benefit && !weakEvidence && (c.score === null || c.score >= 60)) {
      return { cls: "ok", html: "<b>Value looks strong.</b> What it delivers covers what it costs, with evidence behind it. Keep measuring so it stays that way." };
    }
    return { cls: "mixed", html: "<b>Value is unclear.</b> Strengthen the evidence before expanding, continuing unchanged or cutting. The list below shows what would help." };
  }

  function summaryText(s, c, v) {
    const name = s.name.trim() || "This practice";
    const lines = [
      "Practice value summary: " + name,
      "Agency cost per year: " + money(c.agency) + " (financial " + money(c.fin) + ", staff time " + money(c.human) + " over " + Math.round(c.staffHours).toLocaleString("en-US") + " hours)",
      "Participant cost per year: " + money(c.part) + " (" + Math.round(c.partHours).toLocaleString("en-US") + " hours of participants' time)",
      "Tangible value delivered: " + money(c.benefit) + "; evidence: " + EVIDENCE[s.evidence],
      "Net value to the agency: " + money(c.net),
      c.perComp !== null ? "Agency cost per completer: " + money(c.perComp) : null,
      c.perPrep !== null ? "Agency cost per person who showed the skills: " + money(c.perPrep) : null,
      c.score !== null ? "Intangible score: " + c.score + " of 100 (" + c.rated.length + " of " + RATINGS.length + " rated)" : "Intangible score: not rated",
      c.altUnits && s.alt.trim() ? "Opportunity cost: the same money could fund about " + c.altUnits.toLocaleString("en-US") + " × " + s.alt.trim() : null,
      "Reading: " + v.html.replace(/<[^>]+>/g, ""),
      "Evidence that would help decide: " + (gaps(s, c).join("; ") || "none listed"),
      "Discussion aid only; based on figures entered by the user."
    ];
    return lines.filter(Boolean).join("\n");
  }

  function render() {
    const s = read();
    NAPE.set(KEY, s);
    const c = compute(s);
    $("vc-net").textContent = money(c.net);
    $("vc-net").classList.toggle("neg", c.net < 0);
    $("vc-o-fin").textContent = money(c.fin);
    $("vc-o-hours").textContent = Math.round(c.staffHours).toLocaleString("en-US");
    $("vc-o-human").textContent = money(c.human);
    $("vc-o-agency").textContent = money(c.agency);
    $("vc-o-phours").textContent = Math.round(c.partHours).toLocaleString("en-US");
    $("vc-o-part").textContent = money(c.part);
    $("vc-o-benefit").textContent = money(c.benefit);
    $("vc-o-percomp").textContent = c.perComp !== null ? money(c.perComp) : "—";
    $("vc-o-perprep").textContent = c.perPrep !== null ? money(c.perPrep) : "Not measured";
    $("vc-o-score").textContent = c.score !== null ? c.score + " / 100" : "Not rated";
    const alt = s.alt.trim();
    const notes = [];
    if (c.altUnits && alt) notes.push("Opportunity cost: the same agency money could fund about " + c.altUnits.toLocaleString("en-US") + " × " + alt + ".");
    if (c.C && c.prepEntered && c.C > c.D) notes.push((c.C - c.D).toLocaleString("en-US") + " completers have not yet shown the skills the practice is meant to build.");
    $("vc-o-opp").textContent = notes.join(" ");
    const v = verdict(s, c);
    const box = $("vc-verdict");
    box.className = "bud " + v.cls;
    box.innerHTML = v.html;
    const g = gaps(s, c);
    $("vc-gaps").innerHTML = g.length ? g.map((x) => `<li>${esc(x)}</li>`).join("") : "<li>You have filled in every measure. Revisit it each budget cycle.</li>";
    return { s, c, v };
  }

  // Init
  write(NAPE.get(KEY, null) || { r: {}, evidence: "none" });
  render();
  $("vc-form").addEventListener("input", render);
  $("vc-form").addEventListener("change", render);
  $("vc-form").addEventListener("submit", (e) => e.preventDefault());
  $("vc-example").addEventListener("click", () => { write(EXAMPLE); render(); if (window.napeToast) napeToast("Example numbers loaded. They are illustrative, not real data."); });
  $("vc-reset").addEventListener("click", () => { write({ r: {}, evidence: "none" }); render(); });
  $("vc-print").addEventListener("click", () => window.print());
  $("vc-copy").addEventListener("click", async () => {
    const { s, c, v } = render();
    try { await navigator.clipboard.writeText(summaryText(s, c, v)); napeToast("Summary copied."); }
    catch (e) { napeToast("Copy isn't available in this browser."); }
  });
})();
