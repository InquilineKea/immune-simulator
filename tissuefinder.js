"use strict";

Lumen.tissueFinder = (() => {
  const { tissues, residents, markers } = Lumen;
  const $ = id => document.getElementById(id);
  const normalize = text => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/\u03b3/g, "gamma ").replace(/\u03b4/g, "delta ").replace(/\u03b5/g, "e")
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/\bcells\b/g, "cell")
    .replace(/\b(cd|il|ctla|pd|tim|siglec) (?=\d)/g, "$1").replace(/\bcd56(bright|dim)\b/g, "cd56 $1")
    .replace(/\bcd40l\b/g, "cd154").replace(/\bt ?regs?\b/g, "treg")
    .replace(/\bmhc (?:class )?(ii?)\b/g, "mhc$1").replace(/\bgammadelta\b/g, "gamma delta");

  // Links point at a persistent actor in a live pair, a trace or a stream.
  // Index partners too, without assigning the speaker's map label to them.
  const catalog = [];
  const aliases = {
    mait: "MAIT MR1", inkt: "iNKT natural killer T", plasma: "Plamsa B Cells",
    bright: "natural killer", dim: "natural killer", adaptive: "natural killer",
    asdc: "AS DC", goblet: "mucus mucin MUC5AC", cilia: "cilia mucociliary",
    ilc2: "innate lymphoid cell IL-5 IL-13 IL-33", th2: "IL-5 IL-13", th1: "interferon gamma",
    ctec: "positive selection", mtec: "negative selection", mega: "proplatelets"
  };
  function add(site, id, type, title, locate, map, proxy) {
    const cell = markers.cells[type], label = map || cell.name;
    const panel = cell.markers.map(m => normalize(m.id));
    const dc = ["dc", "dc1", "dc2", "dc3", "asdc", "pdc"].includes(type);
    // Keep the internal AS DC key out of searches for the report's asDC.
    const search = normalize([id !== "asdc" ? id : "", label, aliases[type], cell.name,
      dc ? "dendritic cell DC" : cell.group.split(" and ")[0], title, tissues.organs[site].name,
      ...panel, ...cell.markers.map(m => m.name), map && "ImYoo", proxy && "proxy"].join(" ")).split(" ");
    catalog.push({ site, id, type, label, title, locate, map, proxy, search, panel, key: normalize(label) });
  }
  for (const [site, jobs] of Object.entries(residents.sites)) {
    for (const [i, spec] of jobs.entries()) {
      add(site, spec.id, spec.type, spec.title, world => world.jobs[i].a, spec.map, spec.proxy);
    }
    for (const [i, spec] of jobs.entries()) {
      const type = spec.other;
      if (type === "cargo" || type === "host" || catalog.some(c => c.site === site && c.type === type)) continue;
      // A Treg can temporarily strip the partner's displayed CD86.
      if (!["brake", "eat", "kill"].includes(spec.mode)) add(site, type, type, spec.title, world => world.jobs[i].b);
    }
  }
  for (const [site, type, title] of [
    ["airway", "goblet", "Release mucins into the airway"],
    ["airway", "cilia", "Move the mucus blanket"],
    ["marrow", "mega", "Release platelets into blood"]
  ]) add(site, type, type, title, world => world.story.actors.find(o => o.type === type));
  add("marrow", "platelet", "platelet", "Flow through a sinusoid", world => world.traffic.find(o => o.type === "platelet"));
  add("spleen", "red", "red", "Red cell filtration", world => world.traffic[0]);
  catalog.sort((a, b) => a.label.localeCompare(b.label));
  function search(query, filter) {
    const term = normalize(query), words = term.split(" ");
    // Keep lineage initials, class numbers and marker families distinct while typing.
    function matches(c, word) {
      if (word === "t" || word === "b") return markers.cells[c.type].group.startsWith(word.toUpperCase() + " ");
      if (/^cd\d+$/.test(word)) return c.panel.some(s => s.replace(/[a-z]+$/, "") === word);
      if (/^(mhcii?|cd\d+[a-z])$/.test(word)) return c.panel.includes(word);
      if (word.length === 1 || /^(nk|ii|il\d+)$/.test(word)) return c.search.includes(word);
      return c.search.some(s => s.startsWith(word));
    }
    const rank = c => c.key === term ? 2 : c.key.startsWith(term) ? 1 : 0;
    return catalog.filter(c => (filter === "all" || filter === c.site || (filter === "map" && c.map)) &&
      words.every(word => matches(c, word)))
      .sort((a, b) => rank(b) - rank(a));
  }

  function open(drawer, visit, dismiss) {
    const count = catalog.filter(c => c.map).length;
    drawer.innerHTML = `
      <div class="findHead"><h2>Find cells</h2><button id="hideFinder" class="round" aria-label="Close cell finder"><svg><use href="#i-close"/></svg></button></div>
      <input id="findQuery" type="search" placeholder="Cell, protein or activity" aria-label="Search cell names, markers and activities" autocomplete="off" spellcheck="false">
      <div id="findFilters">
        <button data-scope="all">All tissues</button><button data-scope="local">Here</button>
        <button data-scope="map">ImYoo labels &middot; ${count}</button>
      </div>
      <p id="findNote">Follow a cell in action. ImYoo names come from public blood labels. Sites and behaviors are illustrations, not study findings. <strong>Proxy</strong> means a broader example.</p>
      <div id="findResults"></div>`;
    const input = $("findQuery"), list = $("findResults");
    let scope = "all", current;
    function update() {
      for (const b of $("findFilters").children) b.setAttribute("aria-pressed", b.dataset.scope === scope);
      const entries = search(input.value, scope === "local" ? current : scope);
      list.replaceChildren();
      if (!entries.length) {
        if (/\bhsp\b/.test(normalize(input.value))) {
          list.textContent = "Classical Monocytes HSP artifact is a processing label, not a cell type. Search for Classical Monocytes instead.";
        } else list.textContent = scope === "all" ? "No match. Try another name, CD number or tissue." :
          "No match in this list. Choose All tissues to include other cells.";
      }
      for (const item of entries) {
        const b = document.createElement("button"), c = markers.cells[item.type];
        b.dataset.find = `${item.site}/${item.id}`;
        b.style.setProperty("--cell", "#" + c.color);
        b.innerHTML = `<span><strong>${item.label}${item.type === "mait" ? " (MAIT)" : ""}</strong>
          ${item.proxy ? "<em>Proxy</em>" : item.map && scope !== "map" ? "<em>ImYoo</em>" : ""}
          <small>${tissues.organs[item.site].name} &middot; ${item.title}</small></span>
          <svg aria-hidden="true"><use href="#i-follow"/></svg>`;
        b.onclick = () => { dismiss(); visit(item); };
        list.append(b);
      }
      list.scrollTop = 0;
    }
    $("hideFinder").onclick = dismiss;
    for (const b of $("findFilters").children) b.onclick = () => { scope = b.dataset.scope; update(); };
    input.oninput = update;
    input.onkeydown = e => { if (e.key === "Enter") list.firstElementChild?.click(); };
    return site => {
      current = site;
      drawer.hidden = false;
      update();
      input.focus({ preventScroll: true });
      input.select();
    };
  }
  return { open, catalog, search };
})();
