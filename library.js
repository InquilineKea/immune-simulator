"use strict";

(() => {
  const { cases, sites, patterns, defaultEntry } = Lumen;
  const $ = id => document.getElementById(id);
  const all = Object.values(cases);
  const kinds = { all: "All", viral: "Viral", bacterial: "Bacterial", patrol: "Patrols" };
  const keywords = {
    viral: "viral infections viruses", bacterial: "bacterial infections bacteria phagocytosis complement iC3b CR3",
    patrol: "cytotoxic T lymphocyte CD8 CTL patrol", training: "training"
  };
  const badges = {
    all: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
    brain: "M12 4C10 0 6 3 6 6 2 6 1 11 4 13c-3 3 0 7 3 6 1 4 5 3 5 0V4c2-4 6-1 6 2 4 0 5 5 2 7 3 3 0 7-3 6-1 4-5 3-5 0M6 6q4 0 3 4m-5 3q4-2 5 2m9-9q-4 0-3 4m5 3q-4-2-5 2",
    lung: "M12 2v7l-5 5m5-5 5 5M9 6Q4 6 2 17q-1 6 6 3l2-1V6zm6 0q5 0 7 11 1 6-6 3l-2-1V6z",
    airway: "M9 2v10L3 18l3 3 6-6 6 6 3-3-6-6V2M9 5h6M9 8h6",
    gut: "M5 18V6c0-4 5-4 5 0v10c0 3 4 3 4 0V6c0-4 5-4 5 0v12q0 3-3 3H8",
    liver: "M3 10Q5 2 20 6q3 1 0 5l-5 4c-5 0-7 7-12 4zM12 5q3 4 1 10",
    heart: "M12 21C9 18 1 13 2 7q2-7 10-2 8-5 10 2 1 6-10 14ZM4 12h4l2-4 3 8 2-4h5",
    skin: "M2 5q3-3 6 0t6 0 7 0M2 10q3-3 6 0t6 0 7 0M2 15h19M2 19h19",
    joint: "M6 2l3 4q3 2 1 5-3 2-5-1L2 7m16 15-3-4q-3-2-1-5 3-2 5 1l3 3M15 3q5 1 6 6M3 15q1 5 6 6",
    stroma: "M3 4l18 16m0-16L3 20M3 12h18M12 3v18M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0"
  };
  const clean = text => text.toLowerCase().replace(/[^a-z0-9]/g, "");
  const terms = new Map(all.map(c => {
    const site = sites[c.site];
    return [c, [c.name, c.agent, c.site, site.name, site.tissue, c.site === "brain" ? "perivascular space microglia CNS BBB" : "",
      keywords[c.kind],
      c.id === "tumor" ? "tumour" : ""].map(clean)];
  }));

  Lumen.openCases = (body, world, paint, start, stop, category) => {
    let selected = stop ? all.find(c => c.site === stop) : world.case;
    let entry = stop ? "blood" : ["return", "loop"].includes(world.entry) ? "circuit" : world.entry;
    let region = stop || "all", deep = false, painted = "";
    let kind = Object.hasOwn(kinds, category) ? category : "all";
    const categories = [{ id: "all", name: "All sites" }, ...Object.values(sites)];
    body.innerHTML = `
      <div class="libraryGrid">
        <nav id="siteNav" aria-label="Filter by tissue">${categories.map(s => `
          <button data-site="${s.id}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${badges[s.id]}"/></svg>
          ${s.name}<small></small></button>`).join("")}
        </nav>
        <div class="directory">
          <label class="searchBox"><svg aria-hidden="true"><use href="#i-search"/></svg>
            <input id="caseSearch" type="search" aria-label="Find a case, patrol or tissue" placeholder="Case, patrol or tissue" autocomplete="off" spellcheck="false">
          </label>
          <div id="caseKinds" role="group" aria-label="Filter by case type">${Object.entries(kinds).map(([id, name]) =>
            `<button data-kind="${id}">${name}</button>`).join("")}</div>
          <div class="directoryFilter"><span id="matchCount" role="status"></span>
            <button id="lesser" aria-pressed="false" title="An editorial selection, not a measure of incidence">Lesser-known</button>
          </div>
          <div id="caseList" role="group" aria-label="Matching cases"></div>
        </div>
        <article id="dossier">
          <div class="caseScene">
            <canvas id="caseView" width="880" height="356" role="img"></canvas>
            <span id="badgeKey"></span><span id="sceneName"></span>
          </div>
          <h3 id="selectedName"></h3><div id="agentName"></div>
          <p id="caseFact"></p>
          <div id="challenge"><strong></strong><span></span></div>
          <div class="launch">
            <span class="eyebrow">Start in</span>
            <div id="entryPoints" role="group" aria-label="Starting compartment"></div>
            <button id="startCase" class="accent"><svg><use href="#i-play"/></svg>Start case</button>
          </div>
          <small>Starts a fresh run with your model settings. Challenges are illustrative, not predictions.</small>
          <button class="relatedCase" id="tryCleanup" data-journey="cleanup" hidden>Related encounter: complement &amp; uptake</button>
          <button class="relatedCase" id="tryAntiviral" data-journey="virus" hidden>Related encounter: interferon &amp; CD8</button>
          <details id="caseNotes">
            <summary>Scene &amp; source</summary>
            <p id="siteNote"></p><p id="caseSource"></p>
          </details>
        </article>
        <div id="noMatch" hidden>
          <h3>No matching cases</h3><p>Try another name, case type or site.</p>
          <button class="small glass" id="clearFilter">Clear filters</button>
        </div>
      </div>`;

    function preview() {
      const site = sites[selected.site], view = $("caseView");
      const label = entry === "circuit" ? Lumen.circulation.vessels[Lumen.circulation.startFor(site.id)].name :
        entry === "blood" ? "Local vessel" : entry === "pvs" ? "Perivascular space" : site.tissue;
      for (const b of $("entryPoints").children) b.setAttribute("aria-pressed", String(b.dataset.entry === entry));
      $("badgeKey").textContent = entry === "circuit" ? "Circulation" : selected.glyph === "host" ? "Host signals only" :
        selected.kind === "patrol" ? "CD8 patrol" : selected.kind === "training" ? "Training" : "Enlarged symbol";
      if (painted === `${selected.id}/${entry}`) return;
      view.setAttribute("aria-label", `${selected.name}, ${label}. ${site.landscape}`);
      $("sceneName").textContent = label;
      paint(selected.id, entry, view);
      painted = `${selected.id}/${entry}`;
    }
    function inspect(next) {
      if (next !== selected) entry = stop === next.site ? "blood" : defaultEntry(next);
      selected = next;
      const site = sites[selected.site], pattern = patterns[selected.pattern];
      for (const b of $("caseList").children) b.setAttribute("aria-pressed", String(b.dataset.case === selected.id));
      $("selectedName").textContent = selected.name;
      $("agentName").textContent = `${selected.agent}  /  ${site.name}`;
      $("caseFact").textContent = selected.note;
      $("siteNote").textContent = selected.id === "tumor" ?
        "Choose Blood and scan for a passing tumor cell, or Tissue for the patrol. These are separate examples, not stages of tumor spread." : site.landscape;
      $("caseSource").textContent = selected.source;
      $("tryCleanup").hidden = selected.kind !== "bacterial";
      $("tryAntiviral").hidden = selected.kind !== "viral";
      $("challenge").firstElementChild.textContent = `Game rule: ${pattern.name}`;
      $("challenge").lastElementChild.textContent = pattern.hint;
      const brain = selected.site === "brain";
      $("entryPoints").innerHTML = `<button data-entry="circuit" title="Fly from the heart through major vessels">Circuit</button>` +
        `<button data-entry="blood" title="Start in the local microvessel">Blood</button>` +
        (brain ? `<button data-entry="pvs">PVS</button>` : "") +
        `<button data-entry="tissue">${brain ? "Brain" : "Tissue"}</button>`;
      preview();
    }
    function filter() {
      const words = $("caseSearch").value.split(/\s+/).map(clean);
      // Prefer names over incidental mentions, e.g. a comparison with SARS-CoV-2.
      const available = all.filter(c => (kind === "all" || c.kind === kind) && (!deep || c.deep));
      let pool = available.filter(c => words.every(word => terms.get(c).some(term => term.includes(word))));
      if (!pool.length) pool = available.filter(c => words.every(word =>
        clean(c.note).includes(word) || terms.get(c).some(term => term.includes(word))));
      const atSite = id => id === "all" ? pool : pool.filter(c => c.site === id);
      const matches = atSite(region);
      for (const b of $("siteNav").children) {
        b.setAttribute("aria-pressed", String(b.dataset.site === region));
        b.querySelector("small").textContent = atSite(b.dataset.site).length;
      }
      for (const b of $("caseKinds").children) b.setAttribute("aria-pressed", String(b.dataset.kind === kind));
      $("lesser").setAttribute("aria-pressed", String(deep));
      $("matchCount").textContent = `${matches.length} ${matches.length === 1 ? "case" : "cases"}`;
      $("dossier").hidden = !matches.length;
      $("noMatch").hidden = !!matches.length;
      // Only catalog strings appear in this markup, never search text or imported data.
      const list = $("caseList");
      list.innerHTML = matches.map(c => `<button data-case="${c.id}">
        <span>${c.name}<small>${sites[c.site].name} &middot; ${patterns[c.pattern].name}</small></span>
        <svg aria-hidden="true"><use href="#i-up"/></svg></button>`).join("");
      if (matches.length) {
        inspect(matches.includes(selected) ? selected : matches[0]);
        const active = list.querySelector('[aria-pressed="true"]');
        list.scrollTop = Math.max(0, active.offsetTop - list.clientHeight / 3);
      }
    }
    $("siteNav").onclick = e => {
      const b = e.target.closest("[data-site]");
      if (!b) return;
      region = b.dataset.site;
      filter();
    };
    for (const b of $("caseKinds").children) b.onclick = () => { kind = b.dataset.kind; filter(); };
    $("caseList").onclick = e => {
      const b = e.target.closest("[data-case]");
      if (b) inspect(cases[b.dataset.case]);
    };
    $("entryPoints").onclick = e => {
      const b = e.target.closest("[data-entry]");
      if (b) { entry = b.dataset.entry; preview(); }
    };
    $("lesser").onclick = () => { deep = !deep; filter(); };
    $("clearFilter").onclick = () => { region = kind = "all"; deep = false; $("caseSearch").value = ""; filter(); };
    $("caseSearch").oninput = filter;
    $("startCase").onclick = () => start(selected.id, entry);
    filter();
  };
})();
