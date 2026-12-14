/* NAPE Leadership Platform — Practice Value Calculator (Calculator page)
 *
 * Weighs one practice across four costs (financial, human, opportunity, participant)
 * against tangible value delivered and intangible ratings. A quick estimate needs only
 * people enrolled and a total agency cost; detail sections refine it. Inputs stay in
 * localStorage on this device; nothing is sent anywhere.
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
  const NUMS = ["participants", "quick", "completers", "prepared", "direct", "staff-hours", "staff-rate", "visits", "visit-hours", "wage", "pocket", "avoided", "avoided-cost", "other", "alt-cost"];
  const TEXTS = ["name", "alt"];
  const EVIDENCE = {
    none: "not measured yet",
    anecdotal: "staff impressions",
    prepost: "before-and-after numbers",
    comparison: "a comparison group",
    rigorous: "a rigorous evaluation"
  };
  const EXAMPLE = {
    name: "Example: cognitive-behavioral group program", participants: 120, quick: "", completers: 84, prepared: "",
    direct: 45000, "staff-hours": 10, "staff-rate": 48, visits: 16, "visit-hours": 2.5, wage: 15, pocket: 8,
    avoided: 6, "avoided-cost": 4500, other: 0, evidence: "prepost", alt: "Transportation vouchers", "alt-cost": 300,
    r: { effect: "3", skills: "", pburden: "2", sburden: "3", fair: "", mission: "4" }
  };

  const money = (n) => (n < 0 ? "−$" : "$") + Math.round(Math.abs(n)).toLocaleString("en-US");
  const count = (n) => Math.round(n).toLocaleString("en-US");
  const num = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(n, 1e9) : 0; };
  const esc = (s) => (window.napeEscape ? napeEscape(s) : String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])));
  const KEY = NAPE.KEYS.CALC;

  // Ratings as button groups (radio inputs), one group per question
  $("vc-ratings").innerHTML = RATINGS.map((r) => `
    <fieldset class="vc-rating">
      <legend>${esc(r.label)}</legend>
      <div class="vc-seg">
        ${[["", "Not known"], ["1", "1 · Poor"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5 · Strong"]].map(([v, t]) => `
          <label><input type="radio" name="vc-r-${r.id}" value="${v}"${v === "" ? " checked" : ""}><span${v === "" ? ' class="vc-nk"' : ""}>${t}</span></label>`).join("")}
      </div>
    </fieldset>`).join("");

  const ratingOf = (id) => { const el = document.querySelector(`input[name="vc-r-${id}"]:checked`); return el ? el.value : ""; };
  const setRating = (id, v) => { const el = document.querySelector(`input[name="vc-r-${id}"][value="${/^[1-5]$/.test(String(v)) ? v : ""}"]`); if (el) el.checked = true; };

  function read() {
    const s = { r: {} };
    NUMS.forEach((k) => { s[k] = $("vc-" + k).value; });
    TEXTS.forEach((k) => { s[k] = $("vc-" + k).value.slice(0, 120); });
    s.evidence = $("vc-evidence").value;
    RATINGS.forEach((r) => { s.r[r.id] = ratingOf(r.id); });
    return s;
  }

  function write(s) {
    NUMS.forEach((k) => { $("vc-" + k).value = s[k] === undefined || s[k] === null ? "" : String(s[k]); });
    TEXTS.forEach((k) => { $("vc-" + k).value = typeof s[k] === "string" ? s[k] : ""; });
    $("vc-evidence").value = Object.hasOwn(EVIDENCE, s.evidence) ? s.evidence : "none";
    RATINGS.forEach((r) => setRating(r.id, s.r ? s.r[r.id] : ""));
    // Open any detail section that already has answers, so saved work is visible
    document.querySelectorAll("[data-section]").forEach((d) => { if (sectionFilled(d)) d.open = true; });
  }

  function sectionFilled(d) {
    return Array.from(d.querySelectorAll("input[type=number], input[type=text]")).some((i) => i.value.trim() !== "")
      || Array.from(d.querySelectorAll("input[type=radio]:checked")).some((i) => i.value !== "")
      || Array.from(d.querySelectorAll("select")).some((x) => x.value !== "none");
  }

  function compute(s) {
    const P = num(s.participants);
    const C = num(s.completers);
    const prepEntered = String(s.prepared).trim() !== "";
    const D = num(s.prepared);
    const fin = num(s.direct);
    const staffHours = P * num(s["staff-hours"]);
    const human = staffHours * num(s["staff-rate"]);
    const breakdown = fin + human;
    const quick = num(s.quick);
    const source = breakdown ? "breakdown" : (quick ? "estimate" : "none");
    const agency = breakdown || quick;
    const visitsTotal = P * num(s.visits);
    const partHours = visitsTotal * num(s["visit-hours"]);
    const partTime = partHours * num(s.wage);
    const partPocket = visitsTotal * num(s.pocket);
    const part = partTime + partPocket;
    const outcomes = num(s.avoided) * num(s["avoided-cost"]);
    const benefit = outcomes + num(s.other);
    const net = benefit - agency;
    const rated = RATINGS.filter((r) => /^[1-5]$/.test(String(s.r[r.id])));
    const score = rated.length ? Math.round((rated.reduce((a, r) => a + Number(s.r[r.id]), 0) / rated.length - 1) / 4 * 100) : null;
    const altCost = num(s["alt-cost"]);
    const altUnits = altCost ? Math.floor(agency / altCost) : 0;
    return {
      P, C, D, prepEntered, fin, staffHours, human, breakdown, quick, source, agency, visitsTotal, partHours, partTime, partPocket, part,
      outcomes, benefit, net, score, rated, altCost, altUnits,
      perPerson: P ? agency / P : null,
      perComp: C ? agency / C : null,
      perPrep: prepEntered && D ? agency / D : null
    };
  }

  // Plain-language sentences about the result, in the order a reader would ask
  function plain(s, c) {
    const out = [];
    if (!c.agency) return ["Enter how many people it reaches and what it costs the agency in a year."];
    out.push(`It costs the agency about ${money(c.agency)} a year${c.perPerson !== null ? `, or ${money(c.perPerson)} for each of the ${count(c.P)} people enrolled` : ""}.`);
    if (c.C) out.push(`${count(c.C)} people complete it, so each completion costs ${money(c.perComp)}.`);
    if (c.C && c.prepEntered) {
      if (c.D) out.push(`${count(c.D)} completers showed the skills it is meant to build, so each person who is actually prepared costs ${money(c.perPrep)}.`);
      if (c.C > c.D) out.push(`${count(c.C - c.D)} completers have not yet shown those skills.`);
    } else if (c.C) {
      out.push("You don't yet know how many completers can show the skills. Completion shows attendance, not preparedness.");
    }
    if (c.part) out.push(`It costs participants about ${money(c.part)} a year in lost time and out-of-pocket costs${c.P ? `, about ${money(c.part / c.P)} each` : ""}. That cost does not show up in the agency's budget.`);
    if (c.benefit) {
      out.push(`It delivers about ${money(c.benefit)} a year in value you can count, based on ${EVIDENCE[s.evidence]}.`);
      out.push(c.net >= 0 ? `That is ${money(c.net)} more than it costs the agency.` : `That is ${money(-c.net)} less than it costs the agency.`);
    } else {
      out.push("You haven't entered value you can count yet, so the net figure shows cost only.");
    }
    const alt = s.alt.trim();
    if (c.altUnits && alt) out.push(`The same agency money could fund about ${count(c.altUnits)} × ${alt}.`);
    if (c.score !== null) out.push(`Your ratings put the harder-to-measure value at ${c.score} out of 100 (${c.rated.length} of ${RATINGS.length} questions answered).`);
    return out;
  }

  // The arithmetic, with the user's own numbers
  function math(s, c) {
    const lines = [];
    if (c.source === "breakdown") {
      lines.push(`Agency cost = direct ${money(c.fin)} + staff time ${count(c.P)} people × ${num(s["staff-hours"])} h × ${money(num(s["staff-rate"]))} = ${money(c.agency)}`);
      if (c.quick) lines.push(`Your quick estimate (${money(c.quick)}) is not used because you filled in the breakdown.`);
    } else if (c.source === "estimate") {
      lines.push(`Agency cost = your quick estimate, ${money(c.agency)}`);
    }
    if (c.perPerson !== null && c.agency) lines.push(`Per person enrolled = ${money(c.agency)} ÷ ${count(c.P)} = ${money(c.perPerson)}`);
    if (c.perComp !== null && c.agency) lines.push(`Per completion = ${money(c.agency)} ÷ ${count(c.C)} = ${money(c.perComp)}`);
    if (c.perPrep !== null && c.agency) lines.push(`Per person who showed the skills = ${money(c.agency)} ÷ ${count(c.D)} = ${money(c.perPrep)}`);
    if (c.part) lines.push(`Participant cost = ${count(c.visitsTotal)} visits × (${num(s["visit-hours"])} h × ${money(num(s.wage))} + ${money(num(s.pocket))}) = ${money(c.part)}`);
    if (c.benefit) lines.push(`Value you can count = ${count(num(s.avoided))} × ${money(num(s["avoided-cost"]))} + other ${money(num(s.other))} = ${money(c.benefit)}`);
    if (c.agency) lines.push(`Net value = ${money(c.benefit)} − ${money(c.agency)} = ${money(c.net)}`);
    if (c.altUnits) lines.push(`Opportunity cost = ${money(c.agency)} ÷ ${money(c.altCost)} = ${count(c.altUnits)} units`);
    if (c.score !== null) lines.push(`Score = average of your ${c.rated.length} ratings on a 1–5 scale, shown out of 100`);
    return lines.length ? lines : ["Enter figures to see the arithmetic."];
  }

  function gaps(s, c) {
    const out = [];
    if (!c.P) out.push("How many people the practice reaches each year");
    if (!c.C) out.push("Completion counts");
    if (!c.prepEntered) out.push("How many completers can demonstrate the skills, not just attendance");
    if (c.source !== "breakdown") out.push("A breakdown of direct spending and staff time");
    if (!num(s.visits)) out.push("What the practice requires of participants (visits, hours, travel)");
    if (!c.benefit) out.push("Outcomes you can count and attach a cost to");
    if (s.evidence === "none" || s.evidence === "anecdotal") out.push("A comparison that shows the practice, not something else, produced the results");
    RATINGS.forEach((r) => { if (!/^[1-5]$/.test(String(s.r[r.id]))) out.push(r.gap); });
    return out;
  }

  function verdict(s, c) {
    if (!c.agency) return { cls: "", short: "Enter what it costs to see a result", html: "Enter how many people it reaches and what it costs to see a summary." };
    const weakEvidence = s.evidence === "none" || s.evidence === "anecdotal";
    if (c.score !== null && c.score < 40 && (c.net < 0 || !c.benefit)) {
      return { cls: "over", short: "Value looks limited", html: "<b>Value looks limited.</b> Costs outweigh what you can show, and the harder-to-measure picture is weak. Ask what these resources could accomplish elsewhere." };
    }
    if (c.net >= 0 && c.benefit && !weakEvidence && (c.score === null || c.score >= 60)) {
      return { cls: "ok", short: "Value looks strong", html: "<b>Value looks strong.</b> What it delivers covers what it costs, with evidence behind it. Keep measuring so it stays that way." };
    }
    return { cls: "mixed", short: "Value is unclear", html: "<b>Value is unclear.</b> Strengthen the evidence before expanding, continuing unchanged or cutting. The list below shows what would help." };
  }

  function summaryText(s, c, v) {
    const name = s.name.trim() || "This practice";
    return [
      "Practice value summary: " + name,
      "Reading: " + v.html.replace(/<[^>]+>/g, ""),
      "",
      ...plain(s, c),
      "",
      "Evidence that would help decide: " + (gaps(s, c).join("; ") || "none listed"),
      "Discussion aid only; based on figures entered by the user."
    ].join("\n");
  }

  let liveTimer = null;
  function render() {
    const s = read();
    NAPE.set(KEY, s);
    const c = compute(s);
    const v = verdict(s, c);
    $("vc-net").textContent = money(c.net);
    $("vc-net").classList.toggle("neg", c.net < 0);
    $("vc-o-agency").textContent = money(c.agency);
    $("vc-o-src").textContent = c.source === "breakdown" ? "(from your breakdown)" : c.source === "estimate" ? "(your estimate)" : "";
    $("vc-o-part").textContent = c.part ? money(c.part) : "Not entered";
    $("vc-o-benefit").textContent = c.benefit ? money(c.benefit) : "Not entered";
    $("vc-o-score").textContent = c.score !== null ? c.score + " / 100" : "Not rated";
    const box = $("vc-verdict");
    box.className = "bud " + v.cls;
    box.innerHTML = v.html;
    $("vc-plain").innerHTML = plain(s, c).map((x) => `<li>${esc(x)}</li>`).join("");
    $("vc-math").innerHTML = math(s, c).map((x) => `<li>${esc(x)}</li>`).join("");
    const g = gaps(s, c);
    $("vc-gaps").innerHTML = g.length ? g.map((x) => `<li>${esc(x)}</li>`).join("") : "<li>You have filled in every measure. Revisit it each budget cycle.</li>";
    document.querySelectorAll("[data-section]").forEach((d) => { d.querySelector("[data-status]").textContent = sectionFilled(d) ? "Added" : "Optional"; });
    // Phone bar
    $("vc-bar-net").textContent = c.agency ? money(c.net) : "—";
    $("vc-bar-net").classList.toggle("neg", c.net < 0);
    $("vc-bar-label").textContent = c.agency ? "net per year · " + v.short : v.short;
    // Screen readers: announce the headline once typing pauses
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => { $("vc-live").textContent = c.agency ? `Net value ${money(c.net)} per year. ${v.short}.` : ""; }, 900);
    return { s, c, v };
  }

  // Init
  write(NAPE.get(KEY, null) || { r: {}, evidence: "none" });
  document.body.classList.add("vc-has-bar");
  render();
  $("vc-form").addEventListener("input", render);
  $("vc-form").addEventListener("change", render);
  $("vc-form").addEventListener("submit", (e) => e.preventDefault());
  $("vc-example").addEventListener("click", () => { write(EXAMPLE); render(); if (window.napeToast) napeToast("Example numbers loaded. They are illustrative, not real data."); });
  $("vc-reset").addEventListener("click", () => {
    write({ r: {}, evidence: "none" });
    document.querySelectorAll("[data-section]").forEach((d) => { d.open = false; });
    render();
  });
  $("vc-print").addEventListener("click", () => {
    const opened = Array.from(document.querySelectorAll("details:not([open])"));
    opened.forEach((d) => { d.open = true; });
    window.print();
    opened.forEach((d) => { d.open = false; });
  });
  $("vc-bar-go").addEventListener("click", (e) => {
    e.preventDefault();
    $("vc-summary").scrollIntoView({ behavior: "smooth", block: "start" });
    $("vc-sum-h").setAttribute("tabindex", "-1");
    $("vc-sum-h").focus({ preventScroll: true });
  });
  $("vc-copy").addEventListener("click", async () => {
    const { s, c, v } = render();
    try { await navigator.clipboard.writeText(summaryText(s, c, v)); napeToast("Summary copied."); }
    catch (e) { napeToast("Copy isn't available in this browser."); }
  });
})();
