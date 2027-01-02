"use strict";

(() => {
  const { V, roles, defaults, World, chemokines, clamp, mix, view, vessel, random, markers } = Lumen;
  const { Flight, startFor, vessels } = Lumen.circulation;
  const { sub, add, mul, mad, len, dist, unit, basis, angles, angleDelta } = V;
  const $ = id => document.getElementById(id);
  const text = (id, value) => {
    const e = $(id);
    if (e.textContent !== value) e.textContent = value;
  };
  const icon = key => `<svg aria-hidden="true"><use href="#i-${key}"/></svg>`;
  const panel = $("panel"), game = $("game"), canvas = $("scene"), body = $("panelBody");
  const menuButton = $("menuButton"), destinations = $("destinations");
  const response = new Lumen.response.Player();
  let field, guided;
  const held = new Set(), touches = new Map();
  const startCamera = { yaw: -0.19, pitch: -0.085, zoom: 22.4, first: false, lock: 0, tilt: 0, observing: 0 };
  function arrival(world) {
    if (world.inside) return { ...startCamera };
    const [yaw, pitch] = angles(sub(world.target.pos, world.player.pos));
    return { ...startCamera, yaw: yaw - 0.16, pitch: pitch - 0.29 };
  }
  const orbit = {};
  const stick = [0, 0];
  const [requested, compartment, activityId] = window.location.hash.slice(1).split("/");
  const isCase = Object.hasOwn(Lumen.cases, requested);
  const initial = isCase ? Lumen.cases[requested] : Lumen.cases.neurocovid;
  const entry = !isCase ? "circuit" : ["circuit", "return", "loop", "blood", "pvs", "tissue"].includes(compartment) ?
    compartment : Lumen.defaultEntry(initial);
  let w = new World(initial.id, {}, entry), renderer, cam, god = false, rate = 1, dragging, notice = 0, picked = [];
  let trip = initialTrip(w), localPose, moored = null, sectionView = null;
  resetOrbit();
  const pilot = trip ? routePose() : arrival(w);
  let lastMission = "", lastLabel = "", modal = "", muted = true, audio, release = null;
  let lastFrame = 0, simDebt = 0, lastHud = 0, lost = false;
  const touch = matchMedia("(pointer: coarse)").matches;
  const compact = () => innerWidth <= 740 || innerHeight <= 500;
  const focus = () => trip ? trip.player : orbit.track === "pilot" ? w.player : w.agents[+orbit.track] || w.player;
  const selected = () => god ? orbit : pilot;
  const pad = i => String(i).padStart(2, "0");
  function initialTrip(world) {
    if (world.entry === "loop") return Flight.lap(world.site.id, world.params, world.player.type);
    if (world.entry !== "circuit" && world.entry !== "return") return null;
    const goal = world.site.id;
    return new Flight(goal, world.params, startFor(goal, world.entry === "return"), world.player.type);
  }
  function routePose() { return { ...startCamera, yaw: 0, pitch: 0 }; }
  function resetOrbit() {
    Object.assign(orbit, { pitch: trip ? -1.19 : -0.39, zoom: trip ? 133 : 87,
      yaw: trip ? 0.16 : w.neural ? -0.67 : 0.86, track: "pilot", pan: [0, 0, 0] });
  }

  function chime(event) {
    if (muted || !audio) return;
    const tones = {
      scan: [420, 690, 990], adhere: [280, 340], arrive: [675], enter: [440, 555, 660],
      clear: [494, 740], finish: [392, 494, 587, 784], warn: [196, 164], switch: [470], follow: [510],
      signal: [376, 564, 752], contact: [330, 493]
    }[event];
    tones?.forEach((hz, i) => {
      const osc = audio.createOscillator(), gain = audio.createGain(), start = audio.currentTime + i * 0.087;
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.052, start + 0.021);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.48);
      osc.connect(gain).connect(audio.destination);
      osc.start(start);
      osc.stop(start + 0.5);
    });
  }
  function sound() {
    if (!window.AudioContext) { feedback("Audio is unavailable in this browser"); return; }
    audio ??= new AudioContext();
    muted = !muted;
    if (!muted) audio.resume();
    else audio.suspend();
    $("sound").innerHTML = icon(muted ? "muted" : "sound");
    $("sound").setAttribute("aria-label", muted ? "Enable sound" : "Mute sound");
    $("sound").title = `${muted ? "Enable" : "Mute"} sound (M)`;
    chime("switch");
  }
  function feedback(message, warn = false) {
    notice = performance.now() + 2550;
    text("feedback", message);
    $("feedback").style.color = warn ? "var(--orange)" : "";
    $("feedback").classList.add("visible");
  }
  function clearInput() {
    held.clear();
    sectionView?.clear?.();
    stick.fill(0);
    dragging = null;
    touches.clear();
    $("stick").firstElementChild.style.transform = "";
  }
  function show(kind, kicker, title, html, width = "") {
    clearInput();
    sectionView?.dismiss?.();
    $("dismiss").before(menuButton);
    release?.();
    release = null;
    modal = kind;
    panel.className = width;
    text("panelTitle", title);
    text("panelKicker", kicker);
    body.innerHTML = html;
    panel.scrollTop = 0;
    if (!panel.open) panel.showModal();
    $("dismiss").focus({ preventScroll: true });
  }
  function close() {
    if (sectionView?.dismiss?.()) return;
    if (modal === "lens" && sectionView.origin) {
      const saved = sectionView.origin;
      if (saved.view.explorer) explore(saved);
      else encounter(saved.view.relay, saved);
      return;
    }
    if (modal !== "report" && !trip && w.outcome) { report(); return; }
    if (modal === "report") {
      if (w.outcome === "injury") { restart(); return; }
      w.outcome = "";
    }
    leavePanel();
  }
  function leavePanel() {
    sectionView?.dismiss?.();
    $("pause").before(menuButton);
    if (panel.open) panel.close();
    release?.();
    release = null;
    modal = "";
    lastFrame = lastHud = 0;
    canvas.focus({ preventScroll: true });
  }
  function button(action, label, glyph, accent = false) {
    return `<button data-do="${action}" class="${accent ? "accent" : ""}">${glyph ? icon(glyph) : ""}${label}</button>`;
  }
  function modeControls() {
    game.classList.toggle("sailing", !!trip);
    $("locator").hidden = $("flowInfo").hidden = $("flowProfile").hidden = !trip;
    $("branches").hidden = $("wave").hidden = true;
    $("fieldTrips").hidden = $("flowRail").hidden = true;
    $("use").hidden = $("talk").hidden = $("callStrip").hidden = true;
    $("use").disabled = false;
    $("follow").classList.remove("accent");
    $("follow").title = trip ? "Ride flow or hold position (F)" : "Follow the signal (F)";
    $("scan").disabled = $("cellButton").disabled = false;
    text("modelName", trip ? "Live flow" : "Live tissue");
    text("orbitHelp", `Drag to orbit  /  Scroll to zoom  /  ${trip ? "WASD to pan" : "Select a cell to inspect"}`);
    controls();
    roleDisplay();
  }
  function loadMode(pose) {
    lastMission = ""; lastLabel = ""; rate = 1;
    simDebt = 0;
    Object.assign(pilot, pose);
    resetOrbit();
    $("labels").replaceChildren();
    $("feedback").classList.remove("visible");
    changeRate(1);
    setGod(false);
    modeControls();
    leavePanel();
  }
  function restart(id = w.case.id, start = w.entry, from = null) {
    w = new World(id, w.params, start);
    trip = initialTrip(w);
    moored = trip ? null : from;
    if (moored && w.inside) w.switchTo(moored.player.type);
    localPose = null;
    loadMode(trip ? routePose() : arrival(w));
  }
  function resumeLocal() {
    if (!trip) return;
    if (trip.atBed && trip.node.site === w.site.id) moored = trip;
    if (w.inside && !w.crossing && w.player.type !== trip.player.type) w.switchTo(trip.player.type);
    trip = null;
    loadMode(localPose || { ...arrival(w), first: pilot.first });
    localPose = null;
    if (w.outcome) report();
  }
  function sail(goal, returning, stop) {
    if (trip) {
      if (trip.docked && trip.node.site === goal && stop) { activate(); return; }
      trip.docked = false;
      trip.plot(goal);
    } else {
      localPose = { ...pilot };
      if (returning && moored) {
        // Resume the original blood route, including its lung side and history.
        // A local macrophage or microglial pilot never becomes a passenger.
        trip = moored;
        moored = null;
        trip.params = w.params;
        if (w.inside && !w.crossing && w.player.type !== trip.player.type) trip.switchTo(w.player.type);
        trip.depart(goal);
      } else {
        const from = returning ? startFor(w.site.id, true) : startFor(goal);
        trip = new Flight(goal, w.params, from, w.inside && !w.crossing ? w.player.type : "neutrophil");
      }
    }
    trip.stop = stop;
    trip.cruise = true;
    loadMode({ ...routePose(), first: pilot.first, zoom: pilot.zoom });
  }
  function routes(returning = !trip && !!moored) {
    show("routes", "Immune Simulator / Vascular atlas", "Circulation", "", "navigator");
    Lumen.navigation.planner(body, w, trip, sail, site => {
      if (site === w.site.id) resumeLocal();
      else browse(site);
    }, returning, moored?.output, lap);
  }
  function lap(site) {
    if (!trip) localPose = { ...pilot };
    const role = trip?.player.type || (w.inside && !w.crossing ? w.player.type : moored?.player.type);
    trip = Flight.lap(site, w.params, role);
    loadMode({ ...routePose(), first: pilot.first });
  }
  function barrier(venule = trip?.node.id === "cortex" || (!trip && w.neural)) {
    show("barrier", "Immune Simulator / Neurovascular unit", "Blood-brain barrier", "", "neuro");
    sectionView = Lumen.barrier.open(body, venule);
    release = () => { sectionView = null; };
  }
  function encounter(relay = new Lumen.relays.Relay(), saved) {
    show("encounter", `Immune encounters / ${relay.path.place}`, relay.path.name, "", "neuro encounter");
    if (saved) body.replaceChildren(...saved.nodes);
    sectionView = saved ? saved.view : Lumen.cellView.encounter(body, relay, inspect, chime);
    guided = { view: sectionView, nodes: [...body.children] };
    $("relayStage").focus({ preventScroll: true });
    release = () => { sectionView = null; };
  }
  function explore(saved, site, activity) {
    show("explore", "Living tissues", "Tissue explorer", "", "neuro expedition");
    if (!field) {
      const view = Lumen.explorer.open(body, response, inspect, chime);
      field = { view, nodes: [...body.children] };
    } else body.replaceChildren(...field.nodes);
    sectionView = field.view;
    if (saved) sectionView.focus();
    else sectionView.enter(site, activity);
    release = () => { sectionView = null; };
  }
  function followResponse(variant) {
    explore(null, "response", variant);
  }
  function inspect(type = god ? focus().type : (trip || w).player.type, contact, direct = true) {
    // Suspend the whole scene, including its camera, selection and partial contacts.
    const origin = direct && (sectionView?.relay || sectionView?.explorer) ?
      { view: sectionView, nodes: [...body.children], contact } : null;
    show("lens", "Cell atlas / Membrane view", markers.cells[type].name, "", "neuro microscope");
    sectionView = Lumen.cellView.lens(body, type, origin);
    release = () => { sectionView = null; };
  }
  function surfaceButton(id, type) {
    const el = $(id);
    el.innerHTML = `${markers.strip(type)}${icon("search")}`;
    el.setAttribute("aria-label", `Inspect ${markers.cells[type].name} surface proteins: ${el.textContent}`);
  }
  function callStatus(c) {
    const a = c.recruit;
    const blood = a ? a.transit ? "Crossing wall" : a.blood ? "Approaching wall" :
      a.pvs ? "Recruit in PVS" : c.replies.has(a.id) ? "Recruit reached source" : "Recruit in tissue" :
      !w.params.recruitment ? "Local only" : "";
    const local = c.replies.size ? `${c.cue.target === "cd8" ? "IFN-\u03b3" : "Repair"} ${c.replies.size === 1 ?
      "reply" : `replies: ${c.replies.size}`}` : !w.params.taxis ? "Chemotaxis off" :
      c.sensed.size ? `${c.sensed.size} sensing cue` : "Diffusing";
    return [local, blood].filter(Boolean).join("  \u00b7  ");
  }
  function callStrip() {
    const call = w.dispatch, strip = $("callStrip");
    strip.hidden = !call;
    if (!call) return;
    strip.disabled = !!w.synapse;
    strip.style.setProperty("--cue", "#" + call.cue.color);
    text("callRoute", `${call.sourceName}  \u2192  ${call.cue.name}  \u2192  ${roles[call.cue.target].name}`);
    text("callStatus", callStatus(call));
  }
  function activity() {
    return `<ol id="callLog">${w.callLog.map(e => `<li><time>${e.time}s</time>${e.text}</li>`).join("")}</ol>`;
  }
  function signals() {
    if (trip || w.phase !== 1 || w.synapse) return;
    const rows = Object.entries(chemokines).map(([key, cue]) => {
      const c = w.calls.find(q => q.key === key), sender = w.callSource(key);
      const self = sender === w.player, type = sender?.type;
      const ask = type === "dc1" ? "cDC1" : roles[type]?.name;
      const canSend = sender && !w.answering && (!c || c.automatic || w.time - c.start >= 3);
      const canAnswer = c?.sender && !c.replies.has("pilot") && !w.answering;
      return `<article class="channel" style="--cue:#${cue.color}">
        <h3>${cue.name} &rarr; ${roles[cue.target].name}<small>${cue.receptor}+</small></h3>
        <p>${c ? `${c.sourceName} &middot; ${callStatus(c)}` : "No active call"}</p>
        <div class="buttonRow">
          ${canAnswer ? `<button data-answer="${key}" class="accent">Answer as ${cue.target === "cd8" ? "CD8" : "monocyte"}</button>` : ""}
          ${canSend ? `<button data-send="${key}">${self ? `Send ${cue.name}` : `Ask ${ask}`}</button>` : ""}
          ${c ? `<button data-watch="${key}">Watch field</button>` : ""}
          ${c?.recruit ? `<button data-arrival="${key}">Track recruit</button>` : ""}
        </div></article>`;
    }).join("");
    show("signals", `Tissue network / ${w.role.name}`, "Immune signals", `
      <p>Chemokines are cytokines that guide movement. Choose a responder to follow the signal, then use Answer at contact.</p>
      ${w.backupRisk ? `<p class="risk">No confirmed match. Asking for backup here can injure a healthy neighbor in this model. ${w.target.read ? "Spare this cell." : "Scan first to check."}</p>` : ""}
      ${w.answering ? `<div class="buttonRow"><button class="accent" data-do="resume">Resume approach</button>
        <button id="leaveCall">Return to target</button></div>` : ""}
      ${rows}
      <p>Send a pulse here, or ask an ally to signal from its position. Each request adds 2 inflammation points in this model. Recruits must cross the vessel wall${w.neural ? " and stop in the PVS" : ""}.</p>
      <h3>Recent activity</h3>${activity()}
      <div class="buttonRow">${button("node", "Visit helper T zone", "calls")}${button("surface", "Cell atlas", "cell")}</div>`, "radioPanel");
    if (w.answering) $("leaveCall").onclick = () => { w.selectSite(w.selectedSite); close(); };
    for (const el of body.querySelectorAll(".channel button")) el.onclick = () => {
      const { answer, send, watch, arrival } = el.dataset;
      close();
      if (answer) w.answerCall(answer);
      else if (send) w.sendCall(send);
      else {
        const c = w.calls.find(q => q.key === (watch || arrival));
        const cell = arrival ? c.recruit : c.listener || c.sender;
        setGod(true);
        $("layer").value = c.key;
        track(cell?.id ?? "pilot");
        orbit.zoom = arrival ? 58 : 68;
        if (!arrival) orbit.pan = mul(sub(c.pos, focus().pos), 0.5);
      }
    };
  }
  function browse(stop = null, category) {
    show("cases", "Immune Simulator / Field library", "Sites & infections", "", "library");
    Lumen.openCases(body, w, (id, start, target) => {
      // Render a fresh scene into the existing WebGL context. The live world stays paused.
      const sample = new World(id, w.params, start), pose = arrival(sample);
      const tour = initialTrip(sample);
      const preview = tour ? view(tour.player.pos, 0, 0, target.width, target.height, 53) :
        view(sample.player.pos, pose.yaw, pose.pitch + 0.2, target.width, target.height, 65);
      renderer.portrait(sample, preview, target, tour);
      renderer.render(w, cam, { god, first: pilot.first, field: $("layer").value, zoom: pilot.zoom, trip });
    }, (id, start) => restart(id, start, trip?.atBed && trip.node.site === Lumen.cases[id].site ? trip : null), stop, category);
  }
  function pause() {
    show("pause", "Immune Simulator", "Paused", `
      <p>${trip ? `${trip.location} &nbsp; / &nbsp; Course: ${Lumen.sites[trip.goal].name} &nbsp; / &nbsp; ${trip.clock.toFixed(1)} model seconds` :
        `${w.case.name} &nbsp; / &nbsp; ${w.location} &nbsp; / &nbsp; ${w.time.toFixed(1)} model seconds &nbsp; / &nbsp; ${w.cleared} of 3 ${w.patrol ? "cells checked" : "foci cleared"}`}</p>
      <div class="menu">
        ${button("resume", "Resume", "play", true)}
        ${button("response", response.live ? "Rejoin response" : "Immune response", "health")}
        ${button("explore", "Tissues &amp; cells", "orbit")}
        ${button("routes", "Circulation", "route")}
        ${button("barrier", "BBB layers", "layers")}
        ${button("node", "Helper T zone", "calls")}
        ${button("surface", "CD markers", "search")}
        ${button("patrol", "CD8 patrol", "cell")}
        ${trip ? button("local", "Local case", "locate") : button("return", "Venous return", "health")}
        ${button("browse", "Sites &amp; infections", "cases")}
        ${button("guide", "Field guide", "book")}
        ${button("lab", "Analysis lab", "flask")}
        ${button("camera", pilot.first ? "Chase camera" : "First person", "eye")}
        ${button("sound", muted ? "Enable sound" : "Mute sound", muted ? "muted" : "sound")}
        ${button("restart", trip ? "Restart case" : "Restart", "reset")}
        ${button("niche", w.neural ? "Barrier training" : "Brain training", "orbit")}
      </div>
      <p>Restarting or switching tissue starts a fresh run with the current model rates.</p>`);
  }
  function guide() {
    const commands = [
      ["All destinations", "U"], ["Follow immune response", "K"],
      ["Move / strafe", "W A S D"], ["Turn / pitch", "Drag or arrows"], ["Rise / dive", "Space / C"],
      ["Follow / cancel", "F"], ["Use cell action", "E"], ["Scan", "Q"], ["Immune signals", "Y"], ["Switch cell", "X"],
      ["Camera / zoom", "V / Scroll"], [trip ? "Other branch / face forward" : "Next focus / reorient", "T / R"], ["Analysis lab", "L"],
      ["God mode", "G"], ["Sites & infections", "I"], ["Circulation map", "B"], ["Choose branch", "1 / 2"],
      ["BBB layers", "N"], ["Tissues & cells", "O"], ["Helper T zone", "J"], ["CD markers", "Z"], ["Pause / return", "Esc"]
    ];
    const place = trip ? Lumen.sites[trip.goal] : w.site;
    const introduction = trip ? `<h3>${trip.location} &rarr; ${place.name}</h3>
      <p>${Lumen.navigation.describe(trip.node)} ${place.landscape}</p>` :
      `<h3>${w.case.name} &middot; ${place.name}</h3><p>${w.case.note}</p>
      <p>${w.patrol ? "" : place.landscape + " "}${Lumen.patterns[w.case.pattern].hint}</p>`;
    show("guide", "Immune Simulator / Field guide", trip ? "A journey through the bloodstream" : "A journey through tissue", `
      ${introduction}
      <div class="buttonRow">${button("routes", "Circulation map", "route", true)}${button("browse", "Sites &amp; infections", "cases")}</div>
      <h3>Follow a whole-body response</h3>
      <p>Press K to follow one model airway infection through lymph, a draining node, the heart and lungs and back to the airway. Track dendritic cell D4, then a CD8 clone and its daughter. Use P to pause, E to advance and Z to inspect. Timeline lets you review past events or compare a new run.</p>
      <p>Open Menu (U) in any view. The response keeps going while you visit other places. Rejoin with K. Timeline marks events that began while you were away. Direct inspection, menu, pause and review hold the response clock. Reloading clears the session.</p>
      <p>Back in the airway, choose Spare (1) or Engage (2) at each CD8 contact. Without a choice the cell acts on its own. A mismatched peptide blocks a hit. If you spare the matching cell, the alarm stays active until you re-engage.</p>
      <div class="buttonRow">${button("response", response.live ? "Rejoin response" : "Follow immune response", "health", true)}</div>
      <h3>Explore living tissues</h3>
      <p>Press O for a lymph node, thymus, spleen, airway or marrow. Choose a region, ride the flow or move freely with WASD and Space / C. Drag to turn and scroll or pinch to zoom. Tap a cell to follow it. Tap its label or press Z to inspect the membrane. Back retraces your views.</p>
      <p>Q scans neighbours. Find cells jumps to an interaction, including examples for public ImYoo blood labels. P freezes the tissue while you explore. T rejoins the current trace. A surviving thymocyte can continue to a lymph node. For a naive CD8 graduate, choose New response to follow its lineage through the body.</p>
      <div class="buttonRow">${button("explore", "Explore tissues", "orbit", true)}</div>
      <h3>Visit a lymph node</h3>
      <p>Press J to enter the helper T zone. Switch partners with T to compare a mismatched peptide with a match that lacks costimulation. In the follicle, capture gold antigen as a B cell. At the border, the helper checks a peptide (mint) from that antigen, not the intact protein.</p>
      <p>Follow one B-cell clone into two fates: a plasma cell secretes antibodies and a memory B cell retains its receptor. Choose <strong>Test memory</strong> to pilot that memory cell and meet a CD4 memory cell from the first response. Each handoff changes your viewpoint, not the cell&rsquo;s lineage.</p>
      <p>Choose another encounter to explore phagocytosis and complement, NK restraint, allergy or thymic selection. Follow a naive lymphocyte in through a high endothelial venule and watch a sinus macrophage hand intact antigen to a B cell; resolve a wound from neutrophil to macrophage, fibroblast and regulatory T cell; relay interferon into cross-priming and a precise CD8 kill; or test a tumor's PD-L1 brake and release it with a blocking antibody. F approaches, Q scans and E acts. P pauses a contact. Drag to orbit. Closing returns to the suspended flight.</p>
      <p>Z or the CD tags under your pilot open a 3D membrane. Tap a label to highlight the protein, or pick a different cell from the atlas. CD numbers name many kinds of molecules. TCR and BCR complexes are grouped with their signaling chains. Shapes, colors, locations and counts are schematic.</p>
      <div class="buttonRow">${button("node", "Visit helper T zone", "calls")}${button("surface", "Inspect CD markers", "search")}</div>
      <h3>Travel by blood</h3>
      <p>Choose Capillary lap at the aortic root or on the map. From a systemic bed, follow the highlighted stages through venules and veins, right heart, lungs, left heart and back to the aorta. Press G over a capillary to see both channels rejoin.</p>
      <p>Choose Circuit to start in a major vessel, or Blood to start at the local vessel wall. B opens the map. Ride flow (F) follows the mint course; tap again to hold position. W moves downstream, S brakes. Steer with A / D, tap a fork label or press 1 / 2 before the divider. R faces downstream.</p>
      <p>At your stop, E enters the local view. F continues into the draining veins instead. For a continuous circuit, uncheck the stop option on the map. If you miss a turn, select the destination again. The route follows blood flow, even if it takes another lap.</p>
      <p>Choose Lung for gas exchange: the right ventricle sends blood to the alveolar capillaries, then pulmonary veins carry it to the left atrium. Choose Airway for the bronchial arteries off the aorta. On the Intestine route, the portal vein leads to the liver before blood returns to the heart.</p>
      <p>From tissue, choose Venous return to follow a circulating cell. This pauses the local case; it does not move a resident cell into blood. Arteries carry blood away from the heart, even when oxygen-poor. Red and blue on the map indicate vessels, not blood color.</p>
      <p>G cuts away the vessel and shows two modeled heartbeats at the pilot&rsquo;s position. The map represents selected pathways. Cells are enlarged and distances and times compressed. Steering and pulse speeds are teaching aids, not a flow solver.</p>
      <h3>Arrive at a site</h3>
      <p>In the local view, follow the teal signal, adhere, then squeeze through the endothelial junction. Scan the venule wall: flattened pericytes sheath its outer surface, and migrating cells exit through the gaps in that sheath.</p>
      ${touch ? "<p>Use the left stick to move and the right arrows to rise or dive. Drag to turn, pinch to zoom and tap the glowing marker to approach it.</p>" : ""}
      <dl class="controls">${commands.map(([k, v]) => `<div><dt>${k}</dt><dd><kbd>${v}</kbd></dd></div>`).join("")}</dl>
      <h3>Inside the brain</h3>
      <div class="buttonRow">${button("barrier", "Examine BBB layers", "layers")}</div>
      <p>Press N to pause flight and compare a brain capillary with a postcapillary venule. Drag to rotate, zoom with the wheel or pinch, and select a layer to peel back the vessel. Endothelial cells form tight junctions. Pericytes lie within the vascular basement membrane.</p>
      <p>The two basement membranes lie close together at a capillary. At the venule they separate around a fluid-filled perivascular space (PVS). The outer border, the glia limitans, includes the second basement membrane and astrocyte endfeet.</p>
      <p>The white dot shows your radial position. Survey the border macrophage, then hand control to a resident microglial cell beyond the glial border. The original cell does not cross or transform.</p>
      <h3>Talk to other immune cells</h3>
      <p>In tissue, press Y or tap Signals. Cyan CXCL10 draws CXCR3-positive CD8 T cells. Their IFN-&gamma; reply briefly reinforces the call. Pink CCL2 draws CCR2-positive monocytes, which send a repair cue here. These are selected examples, not the only possible responders.</p>
      <p>Ask a neighbor to signal, or switch to a macrophage or microglia to send a pulse yourself. Answer a call to pilot a responder, watch its receptor occupancy meter and press E at the source. T returns to the original target. A reply helps local responders without clearing the target.</p>
      <p>Watch field opens the concentration map. Track recruit follows a cell through adhesion and crossing. Match its number in the activity log to the Track list in God mode. Entering tissue is not the same as reaching the caller. Brain recruits stop in the PVS. Try setting systemic recruitment to zero: local cells can still answer.</p>
      <h3>Patrol as a killer T cell</h3>
      <div class="buttonRow">${button("patrol", "New tumor patrol", "cell")}${button("infected", "New infected-cell patrol", "cell")}</div>
      <p>Follow each host cell with F. At contact, Q reads the peptide displayed on MHC I. Only a match lets a primed CD8 cell engage. Press E once, then stay still until the synapse completes. Moving away interrupts delivery. A nearby phagocyte collects the remnant. For a nonmatch, E spares the cell.</p>
      <p>A stress signal is not a target ID. In the game, requesting backup next to a healthy host can cause bystander injury even without a CD8 attack. Compare the report with a scan-first run. In Sites, choose Stray tumor cells &rarr; Blood to spot a circulating cell. A sighting does not establish metastasis.</p>
      <h3>Clear extracellular material</h3>
      <p>Choose Bacterial in Sites &amp; infections. Approach with F and scan up close with Q. Green marks the complement fragment iC3b. An activated phagocyte can bind this coating with CR3 (CD11b/CD18). Press E to engulf and stay still until uptake finishes.</p>
      <p>In the wound, one focus is a dying neutrophil, not a bacterium. Choose Macrophage to take control of a different cell, then Engulf. This form of cleanup is called efferocytosis. These fictional examples do not represent specific organisms or clinical outcomes.</p>
      <h3>Clear the stress, spare the tissue</h3>
      <p>Approach each amber focus in any order. Scan just before acting to distinguish stress from harmless blue remnants. Following stops in range; activate the highlighted action to finish. An indiscriminate response can injure bystanders. Switch to a regulatory T cell to limit inflammation and finish at the repair site.</p>
      <p>Click your cell portrait to transfer control. Enlarged symbols mark a scenario, not actual pathogens or their location. Alarms and challenge patterns represent illustrative host responses. Clearing them is not a cure.</p>
      <p>Start another wave after repair to keep your history. Two foci return to familiar sites and one moves. Compare how the same tissue responds with different memory retention settings.</p>
      <div class="buttonRow">${button("cells", "Switch cell", "pilot")}${button("camera", pilot.first ? "Chase camera" : "First person", "eye")}${button("god", "God mode", "orbit")}${button("lab", "Analysis lab", "flask")}</div>
      <br>
      <details><summary>Cell field notes</summary><dl class="guideList">${Object.values(roles).map(r =>
        `<dt>${r.name}</dt><dd>${r.description}</dd>`).join("")}</dl></details>
      <details><summary>What is being simulated?</summary>
        <p>A 3D lattice carries alarm, resolution, CXCL10 and CCL2. Cells sample concentrations and gradients, respond stochastically, retain spatial memory and recruit neighbors. In God mode drag to orbit, move with WASD, select a cell, or change the rate laws. Colored clouds sample field values. Particle trails show who is communicating, not individual molecules.</p>
        <p>The models are illustrative, not clinical or quantitatively calibrated. Scale, immune timing, navigation, presentation, clearance and repair are compressed. Distances are schematic micrometers. The scientific notes and source links ship with the game.</p>
      </details>`, "wide");
  }
  function chooseCell() {
    if (!trip && (w.crossing || w.synapse)) return;
    const options = Object.values(roles).filter(r => (trip || w).canPilot(r.id));
    show("cells", trip || w.inside ? "Circulating cells" : w.location, "Switch cell", `
      <p>${trip || w.inside ? "More roles become available in tissue. Switch here without losing your position." :
        "Transfer control at your current position. Your action, speed, reach and inflammatory cost change."}</p>
      <div class="cells">${options.map(r =>
        `<button data-cell="${r.id}" aria-pressed="${(trip || w).player.type === r.id}">
          <span class="cellDot" style="--cell:#${r.color}"></span>
          <span><strong>${r.name}</strong><span class="cdStrip">${markers.strip(r.id)}</span><small>${r.action} &nbsp;&middot;&nbsp; ${r.reach} &micro;m</small><small>${r.description}</small></span>
        </button>`).join("")}</div>
      <p>${w.neural ? "PVS macrophages stay at the vessel border. Microglia are available in the brain parenchyma." :
        "For microglia, choose Brain + PVS under Sites &amp; infections."}</p>
      <div class="buttonRow">${button("surface", "Full cell atlas", "search")}${button("node", "Helper T zone", "calls")}</div>`, "wide");
  }
  function report() {
    const won = w.outcome === "resolved";
    const success = w.patrol ? `You checked three host cells, triggered apoptosis in ${w.engaged} matching cells and spared ${w.spared} healthy neighbor.`
      : w.case.pattern === "wound" ? "You engulfed two tagged bacterial particles. A macrophage also cleared an apoptotic neutrophil, helping resolve the wound response."
      : w.bacterial ? "You engulfed three tagged bacterial particles and signalled for repair. Uptake alone does not prove an infection has cleared."
      : "You cleared three inflammatory foci and initiated repair in the model.";
    show("report", `${w.case.name} / ${w.tissue} / Wave ${w.wave}`, won ? "Balance restored" : "Tissue compromised", `
      <p>${won ? success :
        "Inflammation exhausted the model tissue's reserve. Scan before responding and recruit regulatory cells earlier."}</p>
      ${w.training ? "" : "<p>This score describes the game, not a clinical outcome.</p>"}
      <dl class="report">
        <div><dt>Tissue integrity</dt><dd>${Math.round(w.health)}%</dd></div>
        <div><dt>Inflammation</dt><dd>${Math.round(w.inflammation)}%</dd></div>
        <div><dt>Bystander events</dt><dd>${w.mistaken}</dd></div>
        <div><dt>Immune replies</dt><dd>${w.replies}</dd></div>
        <div><dt>Recruited in blood</dt><dd>${w.recruited}</dd></div>
        <div><dt>Entered ${w.neural ? "PVS" : "tissue"}</dt><dd>${w.arrivals}</dd></div>
      </dl>
      ${w.callLog.length ? `<details><summary>Recent activity</summary>${activity()}</details>` : ""}
      <div class="buttonRow">
        ${button(won ? "resume" : "restart", won ? "Explore tissue" : "Try again", "play", true)}
        ${won ? button("wave", "Next wave", "reset") : ""}
        ${w.patrol ? button(w.case.id === "tumor" ? "infected" : "patrol", w.case.id === "tumor" ? "Infected-cell patrol" : "Tumor patrol", "cell") : ""}
        ${won ? button("return", "Venous return", "route") : ""}
        ${button("browse", "Sites &amp; infections", "cases")}
        ${button("export", "Export run", "save")}
      </div>`);
  }
  function lab() {
    show("lab", "Immune Simulator / Analysis lab", "Explore the models", "", "lab");
    release = Lumen.openLab(body, w, save);
  }
  function save(filename, contents, type = "text/csv") {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([contents], { type }));
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
  }
  function exportRun() {
    if (trip) {
      save("immune-simulator-circulation.csv", ["model_time,vessel_id,vessel,role,course,aortic_returns",
        ...trip.history.map(row => row.join(","))].join("\n"));
      return;
    }
    const header = "simulation_time,role,phase,x,y,z,bound_fraction,tissue_integrity,inflammation,cleared,recruited,matrix,wave," +
      "tissue,signal,repair,memory1,memory2,memory3," + Object.keys(defaults).join(",") +
      ",case_id,challenge,compartment,objective_index,start,cxcl10,ccl2,replies,arrivals,cd8_engaged,spared,bystander_events,bound_to";
    save("immune-simulator-trajectory.csv", [header, ...w.history.map(row => row.join(","))].join("\n"));
  }

  // A small section through the selected cell for the HUD; the playable mesh is fully volumetric.
  function roleDisplay() {
    const r = (trip || w).role, c = $("portrait").getContext("2d"), rand = random(47 + r.shape);
    text("cellName", r.name);
    surfaceButton("pilotSurface", r.id);
    $("cellButton").setAttribute("aria-label", `${r.name}, switch playable cell`);
    if (!c) return;
    c.clearRect(0, 0, 144, 144);
    const fill = c.createRadialGradient(48, 43, 5, 72, 72, 63);
    fill.addColorStop(0, "#fff");
    fill.addColorStop(0.48, `#${r.color}`);
    fill.addColorStop(0.88, `#${r.color}a0`);
    fill.addColorStop(1, "#2c8a90");
    c.beginPath();
    for (let i = 0; i <= 128; i++) {
      const a = i * Math.PI / 64, s = 53 + 4 * Math.sin(a * 6) + 11 * rand();
      c.lineTo(72 + s * Math.cos(a), 72 + s * Math.sin(a));
    }
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = "#cefffa";
    c.lineWidth = 2;
    c.stroke();
    const lobes = r.id === "neutrophil" ? 3 : r.id === "eos" ? 2 : 1;
    for (let i = 0; i < lobes; i++) {
      const a = i * 2.14 + 0.35, d = lobes > 1 ? 20 : 6;
      c.beginPath();
      c.ellipse(72 + Math.cos(a) * d, 70 + Math.sin(a) * d, lobes > 1 ? 16 : 31, lobes > 1 ? 23 : 28, a + 0.3, 0, 6.29);
      c.fillStyle = "#334578cc";
      c.fill();
      c.strokeStyle = "#434e97aa";
      c.lineWidth = 3;
      c.stroke();
    }
    for (let i = 0; i < 370; i++) {
      const a = rand() * 6.29, d = Math.sqrt(rand()) * 54;
      c.beginPath();
      c.arc(72 + Math.cos(a) * d, 72 + Math.sin(a) * d, 0.7 + rand() * 2.6, 0, 6.29);
      c.fillStyle = i % 3 ? "#fff6" : "#0b3a6755";
      c.fill();
    }
  }

  const groups = [
    ["Reaction &amp; diffusion", "dC/dt = D &nabla;&sup2;C + S &minus; kC &minus; bRC", [
      ["diffusion", "Diffusion D", 0.05, 1.35], ["decay", "Signal decay k", 0.05, 0.78],
      ["feedback", "Resolution feedback b", 0, 1.5]
    ]],
    ["Sensing &amp; migration", "B = C<sup>n</sup> / (K<sup>n</sup> + C<sup>n</sup>)<br>v = &chi; &nabla;C / (0.07 + |&nabla;C|) + drift", [
      ["hill", "Hill exponent n", 1, 4, 0.25], ["affinity", "Half occupancy K", 0.05, 1],
      ["taxis", "Chemotaxis \u03c7", 0, 2], ["noise", "Stochastic amplitude", 0, 0.9]
    ]],
    ["Vessel &amp; memory", "v(r) = v<sub>0</sub> (1 &minus; r&sup2;/R&sup2;)<br>m<sub>other</sub> &larr; retention &times; m<sub>other</sub>", [
      ["flow", "Axial flow scale", 0, 2], ["recruitment", "Systemic recruitment", 0, 1.5],
      ["retention", "Memory retention", 0, 1]
    ]]
  ];
  function controls() {
    $("brake").value = w.params.brake;
    groups[0][1] = `dC/dt = D &nabla;&sup2;C + S &minus; kC &minus; bRC${w.params.brake === "saturating" ? " / (1 + R)" : ""}`;
    const visible = trip ? [["Flow pulse", "v = flow &times; pulse &times; radial profile", [groups[2][2][0]]]] : groups;
    $("equations").innerHTML = visible.map(([title, equation, sliders], i) => `
      <details ${i === 0 ? "open" : ""}><summary>${title}</summary>
      <div class="formula">${equation}</div>
      ${sliders.map(([id, label, min, max, step = 0.01]) => `
        <label class="slide"><span>${label}<output id="out-${id}">${w.params[id].toFixed(2)}</output></span>
        <input type="range" min="${min}" max="${max}" step="${step}" value="${w.params[id]}" data-param="${id}"></label>`).join("")}
      </details>`).join("");
  }
  function changeRate(v) {
    rate = v;
    document.querySelectorAll("[data-rate]").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.rate === v)));
  }
  function track(id) {
    orbit.track = String(id);
    orbit.pan = [0, 0, 0];
    $("track").value = orbit.track;
    const a = focus();
    text("observedName", roles[a.type].name);
    surfaceButton("trackedSurface", a.type);
    text("observedInfo", roles[a.type].description);
  }
  function trackingList() {
    if (trip) return;
    if ($("track").children.length === w.agents.length + 1) return;
    $("track").innerHTML = `<option value="pilot">Pilot / ${w.role.name}</option>` +
      w.agents.map(a => `<option value="${a.id}">${pad(a.id + 1)} / ${roles[a.type].name}</option>`).join("");
    $("track").value = orbit.track;
  }
  function setGod(on) {
    clearInput();
    god = on;
    w.follow = false;
    game.classList.toggle("science", god);
    $("pilot").setAttribute("aria-pressed", String(!god));
    $("god").setAttribute("aria-pressed", String(god));
    if (god) {
      if (!trip) w.started = true;
      $("track").replaceChildren();
      trackingList();
      track("pilot");
      if (trip?.node.micro || trip?.node.twin) {
        const n = trip.node;
        orbit.pitch = -1.36;
        orbit.yaw = 0;
        orbit.zoom = 142;
        orbit.pan = n.twin ? sub(V.toward(
          Lumen.circulation.point(trip.tile, n.end / 2),
          Lumen.circulation.point(trip.visibleTiles.find(t => t.n.id === n.twin), n.end / 2), 0.5
        ), trip.player.pos) : [0, 0, n.fork ? -43 : 35];
      } else if (trip?.node.fork) orbit.pan[2] = -clamp(trip.node.end + 10 - trip.s, 0, 49);
    }
    lastHud = 0;
  }
  function toggleView() {
    if (god) setGod(false);
    pilot.first = !pilot.first;
    feedback(pilot.first ? "First person" : "Chase camera");
  }
  function aimAt(point, s) {
    const [yaw, pitch] = angles(sub(point, w.player.pos));
    pilot.yaw += angleDelta(pilot.yaw, yaw) * s;
    pilot.pitch = mix(pilot.pitch, clamp(pitch, -1.49, 1.49), s);
  }
  function follow() {
    if (trip) {
      trip.ride();
      pilot.yaw = pilot.pitch = 0;
      return;
    }
    if (w.close) w.activate();
    else w.steer();
  }
  function activate() {
    if (!trip) { w.activate(); return; }
    if (!trip.atBed) { feedback("Stay in the lumen until a local bed is in range"); return; }
    if (trip.node.site === w.site.id) resumeLocal();
    else browse(trip.node.site);
  }
  function releaseAim() {
    if (trip) return;
    // Preserve the actual viewing direction when leaving the lifted approach camera.
    if (!pilot.first) pilot.pitch = clamp(pilot.pitch - pilot.tilt, -1.51, 1.51);
    pilot.lock = pilot.observing = pilot.tilt = 0;
    w.follow = false;
  }
  function command(dt) {
    const look = selected();
    const key = (a, b) => Number(held.has(a)) - Number(held.has(b));
    const dx = key("KeyD", "KeyA") + stick[0], dz = key("KeyW", "KeyS") - stick[1];
    const dy = key("Space", "KeyC") - (held.has("ShiftLeft") ? 1 : 0);
    if (!god && !w.crossing && (Math.hypot(dx, dy, dz) > 0.01 || [...held].some(code => code.startsWith("Arrow")))) {
      releaseAim();
    }
    look.yaw += key("ArrowRight", "ArrowLeft") * dt * 1.95;
    look.pitch = clamp(look.pitch + key("ArrowUp", "ArrowDown") * dt * 1.65, -1.51, 1.51);
    // In a throughway, movement stays relative to the lumen even when looking back.
    if (trip && !god) return [clamp(dx, -1, 1), clamp(dy, -1, 1), -clamp(dz, -1, 1)];
    const frame = basis(look.yaw, look.pitch);
    const v = add(add(mul(frame.forward, dz), mul(frame.right, dx)), [0, dy, 0]);
    if (god) {
      if (len(v)) orbit.pan = mad(orbit.pan, unit(v), dt * 25);
      if (len(orbit.pan) > 120) orbit.pan = mul(unit(orbit.pan), 120);
      return [0, 0, 0];
    }
    return v;
  }
  function camera(dt) {
    const look = selected(), width = innerWidth, height = innerHeight;
    const portrait = width / height < 0.85;
    if (trip && !god) {
      const ahead = trip.sample(23).center, behind = trip.sample(-11).center;
      let aim = unit(sub(ahead, behind));
      const n = trip.node;
      if (n.fork) {
        const s = n.end + n.fork.length * 0.65;
        const mid = V.toward(Lumen.circulation.point(trip.tile, s, 0), Lumen.circulation.point(trip.tile, s, 1), 0.5);
        const frameFork = Lumen.smooth(0, 18, trip.s) * Lumen.smooth(n.end + 24, n.end, trip.s);
        aim = V.toward(aim, add(unit(sub(mid, trip.player.pos)), [0, -0.08, 0]), frameFork);
      }
      const [y, p] = angles(aim);
      const yaw = y + look.yaw, pitch = clamp(p + look.pitch, -1.54, 1.54);
      const frame = basis(yaw, pitch);
      const offset = mul(sub(mul(frame.up, 0.218), frame.forward), Math.min(look.zoom, trip.profile.clearance * 2.45));
      const pos = trip.player.pos;
      const eye = look.first ? pos : trip.boom(add(pos, offset));
      return view(eye, yaw, pitch, width, height, portrait ? 80 : 64);
    }
    let tilt = 0;
    if (!god) {
      if (w.crossing) {
        const t = clamp(w.crossing * 2.1);
        aimAt(V.toward(gateBeyond(), w.neural ? vessel.pvs.sentinel : w.foci[0].pos, t), 1 - Math.exp(-dt * 4));
        tilt = 0.14;
      } else if (pilot.observing > 0 && !w.follow) {
        pilot.observing = Math.max(0, pilot.observing - dt);
        tilt = pilot.tilt;
      } else if (w.target) {
        if (w.follow || pilot.lock > 0) {
          const goal = w.inPvs && w.distance > 55 ? w.heading : w.target.pos;
          aimAt(goal, 1 - Math.exp(-dt * 4.8));
        }
        pilot.lock = Math.max(0, pilot.lock - dt);
        // Lift the camera as the pilot approaches a target, so the cell doesn't hide it.
        tilt = w.follow || (w.close && pilot.tilt > 0.01) || pilot.lock > 0 ? clamp(6.25 / w.distance, 0.25, 1.16) : 0;
      }
    }
    pilot.tilt = mix(pilot.tilt || 0, pilot.first ? 0 : tilt, 1 - Math.exp(-6 * dt));
    const pitch = clamp(look.pitch - (god || pilot.first ? 0 : pilot.tilt), -1.56, 1.56);
    const frame = basis(look.yaw, pitch);
    let eye;
    if (god) {
      const offset = compact() && width <= height ? mul(frame.up, -0.21) : mul(frame.right, 0.24);
      eye = add(add(focus().pos, orbit.pan), mul(sub(offset, frame.forward), orbit.zoom));
    } else if (pilot.first) eye = w.player.pos;
    else {
      const behind = mul(sub(mul(frame.up, 0.204), frame.forward), pilot.zoom);
      eye = vessel.boom(w.player.pos, add(w.player.pos, behind), w.inside, w.neural, w.inPvs);
      if (w.crossing) {
        const dir = vessel.gate.normal;
        const through = mad(w.player.pos, dir, -Math.min(16, pilot.zoom));
        const p = Math.sin(w.crossing * Math.PI);
        eye = V.toward(eye, mad(through, frame.up, 2.6), p * p);
      }
    }
    return view(eye, look.yaw, pitch, width, height, portrait ? 76 : 61);
  }
  function gateBeyond() { return mad(vessel.gate.exit, vessel.gate.normal, 15); }

  function crossSection() {
    $("compartments").hidden = !w.neural;
    if (!w.neural) return;
    const p = w.player.pos, delta = sub(p, vessel.axis(p[2])), gap = vessel.radial(p);
    const r = gap < 0 ? 18 * len(delta) / vessel.radius(p[2]) :
      gap < vessel.pvs.width ? 18 + 15 * gap / vessel.pvs.width : 38.5;
    const d = mul(unit(delta), r);
    $("pilotDot").setAttribute("cx", 45 + d[0]);
    $("pilotDot").setAttribute("cy", 45 - d[1]);
    const active = gap < 0 ? 0 : gap < vessel.pvs.width ? 1 : 2;
    $("compartments").querySelectorAll(".zones span").forEach((el, i) => el.classList.toggle("on", i === active));
  }
  function mission() {
    crossSection();
    callStrip();
    const flare = w.phase === 1 && !w.answering && w.case.pattern === "pulse" && w.intensity(w.target) > 1;
    const key = [w.objective, w.cleared, w.close, !!w.crossing, w.follow, w.player.type, !!w.scanLeft, w.wave, w.echo, flare,
      w.answering?.key, w.target?.name, !!w.synapse, w.passing?.seen].join(":");
    if (key === lastMission) return;
    lastMission = key;
    const total = w.neural ? 5 : 3;
    text("location", w.location);
    text("caseName", w.training ? "Objective" : `${w.case.name}  /  ${w.neural ? "Brain" : w.site.name}`);
    text("phaseNumber", w.phase < 3 ? `${pad(w.objective + 1)} / ${pad(total)}${w.wave > 1 ? `  \u00b7  Wave ${w.wave}` : ""}` : "Complete");
    [...$("steps").children].forEach((b, i) => { b.hidden = i >= total; b.classList.toggle("on", i <= w.objective); });
    const title = ["Cross the vessel wall", "Clear the stress foci", "Restore balance", "Explore the tissue"][w.phase];
    const directions = [
      `Follow the signal to the ${w.gateTarget.name.toLowerCase()}.`,
      `${w.cleared} / 3 cleared. ${w.scanLeft ? "Amber marks stress. Spare the blue remnants." : "Scan to distinguish stress from self."}`,
      "Reach the repair site and signal resolution.",
      "Scan nearby cells or open God mode to study the response."
    ];
    const patrol = w.surveyed ? "Reach the glia limitans" : "Patrol the PVS";
    text("goalTitle", w.crossing ? "Transmigration" : w.inPvs ? patrol : title);
    let step = directions[w.phase];
    if (w.close) step = w.phase === 1 && !w.scanLeft ? "Scan before responding to limit bystander injury." :
      `${w.ability} ${["to enter the tissue.", "to clear this focus.", "to start tissue repair."][w.phase]}`;
    if (w.inPvs) {
      step = w.surveyed ? "Hand control to microglia beyond the astrocyte endfeet." :
        "Find the border macrophage in the perivascular space around the venule.";
      if (w.close && !w.surveyed) step = "Survey this macrophage before entering brain tissue.";
    } else if (w.close && !w.phase && w.neural) step = "Adhere to enter the perivascular space.";
    if (w.phase === 1 && w.case.pattern === "verify" && !w.scanLeft) {
      step = `${w.cleared} / 3 cleared. Scan to identify faint alarms before acting.`;
    }
    if (w.phase === 1 && w.echo) step = "Respond to a focus, then follow its echo.";
    if (w.crossing) step = "Squeezing between endothelial cells.";
    $("caseHint").hidden = w.training || (w.phase !== 1 && !w.inPvs);
    text("caseHint", w.inPvs ? (w.case.glyph === "host" ? "Host response only" : "Brain venule  /  Outer sleeve") :
      w.case.pattern === "pulse" ? (flare ? "Bright flare  /  Scan or wait" : "Dim flare  /  Lower cost") :
      w.case.glyph === "host" ? "Host response only" : "Enlarged case symbols");
    if (w.answering) {
      const c = w.answering;
      text("goalTitle", `Answer ${c.cue.name}`);
      step = w.close ? `Respond to the ${c.sourceName.toLowerCase()}. This helps the local response without clearing a target.` :
        `Reach the ${c.sourceName.toLowerCase()} as a ${c.cue.receptor}+ ${w.role.name.toLowerCase()}.`;
      $("caseHint").hidden = true;
    } else if (w.patrol && w.phase === 1) {
      text("caseName", "Killer T-cell patrol");
      text("goalTitle", w.synapse ? "CD8 synapse" : w.case.name);
      step = w.synapse ? "Hold contact. Granules move to the interface." :
        w.role.id !== "cd8" ? "Switch to a CD8 T cell to check the target." :
        !w.close ? "Follow the marker. Scan each host cell up close." :
        !w.target.read ? "Scan the peptide on MHC I before engaging." :
        w.target.match ? "Peptide matches. Engage and hold contact." : "No peptide match. Spare this stressed cell.";
      text("caseHint", `${w.cleared} / 3 checked  \u00b7  ${w.engaged} engaged  \u00b7  ${w.spared} spared`);
    } else if (w.bacterial && w.phase === 1) {
      const { read, spent } = w.target;
      text("goalTitle", read && spent ? "Efferocytosis" : read ? "Phagocytosis" : "Identify the material");
      step = w.synapse ? "Hold contact as the membrane closes. Moving breaks contact." :
        !w.close ? "Follow the marker. Scan each focus up close." :
        !read ? "Inspect the material before acting." :
        !w.canEngulf ? "Choose Macrophage to switch to a phagocyte for this target." :
        spent ? "Clear the dying neutrophil to help resolve inflammation." :
        "CR3 can bind the green iC3b tags. Engulf and stay still.";
      text("caseHint", `${w.cleared} / 3 cleared  \u00b7  ${read && spent ? "Dying host cell" : "Model bacterial infection"}`);
    } else if (w.passing && w.inside && !w.crossing) {
      $("caseHint").hidden = false;
      text("caseHint", w.passing.seen ? "Blood sighting only / No spread inferred" : "Scan for a passing tumor cell");
    }
    text("instruction", step);
    text("bindingName", w.answering ? `${w.answering.cue.receptor} occupancy` : "Receptor occupancy");
    $("use").hidden = !w.close;
    $("use").disabled = !!w.synapse;
    $("talk").hidden = w.phase !== 1;
    $("talk").disabled = !!w.synapse;
    $("wave").hidden = w.phase !== 3;
    $("follow").hidden = w.close || !w.target || !!w.crossing;
    $("follow").classList.toggle("active", w.follow);
    $("follow").querySelector("span").textContent = w.follow ? "Stop following" : w.answering ? "Follow call" :
      (w.patrol || w.bacterial) && w.phase === 1 ? "Approach" : "Follow signal";
    $("use").querySelector("span").textContent = w.ability;
    $("scan").classList.toggle("active", w.scanLeft > 0);
    $("scan").disabled = $("cellButton").disabled = !!w.crossing || !!w.synapse;
  }
  function waypoint() {
    const el = $("waypoint"), target = w.target;
    el.hidden = !!trip || !target || !!w.crossing || god;
    if (trip) Lumen.navigation.signs(trip, cam, god);
    if (el.hidden) return;
    const p = cam.project(w.inside ? vessel.gate.pos : target.pos);
    const width = cam.width, height = cam.height;
    const minY = compact() ? 100 : 110, maxY = Math.max(minY, height - (compact() ? 168 : 152));
    let { x, y } = p;
    const edge = !p.visible || x < 48 || x > width - 48 || y < minY || y > maxY;
    if (edge) {
      const dx = Math.cos(p.theta), dy = Math.sin(p.theta);
      const d = Math.min((width / 2 - 46) / (Math.abs(dx) || 0.001),
        Math.max(8, dy < 0 ? height / 2 - minY : maxY - height / 2) / (Math.abs(dy) || 0.001));
      x = width / 2 + d * dx;
      y = height / 2 + d * dy;
      el.style.setProperty("--angle", `${p.theta}rad`);
    }
    const limit = compact() && !edge && w.dispatch ? $("callStrip").getBoundingClientRect().bottom + 5 : minY;
    el.classList.toggle("edge", edge);
    el.classList.toggle("low", y < limit + 68);
    const inspect = w.phase === 1 && (!w.training || w.answering) && !edge;
    const room = Math.max(0, y - limit - 78);
    const ring = inspect ? clamp(height * cam.scale * (w.patrol && !w.answering ? 2.63 : 1.8) / p.z, 24, height * 0.16) : 0;
    let offset = !edge && !w.phase && !w.close ? Math.min(height * (w.inPvs ? 0.04 : 0.113), room) : 0;
    if (inspect) offset = Math.min(room, Math.max(0, ring - 18));
    el.style.setProperty("--ring", `${2 * ring}px`);
    el.style.setProperty("--lift", `${offset}px`);
    el.style.setProperty("--shift", `${clamp(x, 86, width - 86) - x}px`);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.setProperty("--mark", w.answering ? "#" + w.answering.cue.color : w.bacterial && target.read ? "#82ffca" : target.read ?
      target.match ? "#ff9e85" : "#9be5ff" : w.phase === 1 ? "#ffd082" : "var(--mint)");
    el.classList.toggle("inspect", inspect);
    el.title = w.close ? `${w.ability} (E)` : "Follow the signal (F)";
    text("targetName", target.name);
    text("distance", w.synapse ? `${Math.round(100 * w.synapse.progress)}%` : w.close ?
      w.bacterial && target.read ? target.spent ? "Apoptosis" : "iC3b coat" :
      target.read ? target.match ? "MHC I match" : "No match" : "In range" : `${Math.ceil(w.distance)} \u00b5m`);
  }
  function drawLabels() {
    const items = [];
    const box = $("labels");
    picked = [];
    const scanning = !!(trip || w).scanLeft || god;
    if (!scanning && (trip || !w.dispatch)) {
      if (lastLabel) { box.replaceChildren(); lastLabel = ""; }
      return;
    }
    function addItem(obj, name, color, priority = 0, height = 2, type = obj.type || obj.profile) {
      const q = cam.project(renderer.positions.get(obj) || obj.pos);
      if (!q.visible || q.z < 2.5 || q.z > (god ? 170 : 65)) return;
      if (god && obj.type) picked.push({ id: obj.id, x: q.x, y: q.y, size: clamp(2.7 * cam.height / q.z, 12, 50) });
      const y = q.y - cam.height * cam.scale * height * 0.5 / q.z - 14;
      if (y < 117 || y > innerHeight - (god ? 48 : 143) || q.x < 80 || q.x > innerWidth - 80) return;
      if (god && (q.x < 296 && y < 393 || q.x > $("console").offsetLeft - 68 && y > $("console").offsetTop)) return;
      if (!god && ((q.x < 420 && y < (!trip && w.dispatch ? 349 : 267)) || (w.neural && q.x > innerWidth - 265 && y < 241) ||
        (!trip && w.target && dist(obj.pos, w.target.pos) < 7))) return;
      if (!god && !pilot.first && Math.abs(q.x - cam.width / 2) < cam.height * 0.142 + 46 && y > cam.height * 0.53) return;
      if (!trip && !god && w.target) {
        const target = cam.project(w.inside ? vessel.gate.pos : w.target.pos);
        if (Math.abs(q.x - target.x) < 143 && Math.abs(y - target.y + 32) < (w.phase ? 72 : 142)) return;
      }
      items.push({ obj, name, color, type, x: q.x, y, score: q.z - priority });
    }
    const live = trip || w;
    if (god) addItem(live.player, live.role.name, live.role.color, 115, 3);
    if (!trip) for (const a of w.agents) {
      const c = w.calls.find(c => c.sender === a || c.listener === a || c.recruit === a);
      if (!scanning && !c && !a.remnant) continue;
      if (!god && a.type !== "endo" && (a.blood !== w.inside || !!a.pvs !== w.inPvs)) continue;
      if (!god && w.neural && a.type === "endo" && !w.inside) {
        if (w.inPvs) addItem(a, "Vascular basement membrane", "ffac98", 4, 1.7, null);
        continue;
      }
      const r = roles[a.type];
      const label = a.remnant ? `${r.name} / Cleanup` : !c ? r.name : a === c.sender ? `${c.sourceName} / ${c.cue.name}` :
        `${r.name} / ${a === c.recruit ? "Recruit" : c.cue.receptor + "+"}`;
      addItem(a, label, c?.cue.color || r.color, a === focus() ? 105 : c ? 66 : 0, a.radius);
    }
    if (trip) {
      for (const o of renderer.landmarks) addItem(o, o.name, o.color, o.name === "Erythrocyte" ? 0 : 28, o.radius);
    } else if (w.inside && !god) {
      for (const a of w.blood) addItem(a, "Erythrocyte", "ff938d", -15, a.size * 0.65, "red");
    } else if (scanning && (god || w.phase)) {
      for (const f of [...w.decoys, ...w.foci]) if (!f.cleared || f.spared) {
        addItem(f, f.name, f.danger || w.patrol && !f.read ? "ffc05f" : "86cafe", 12, 2, w.patrol ? "host" : null);
      }
    }
    if (!trip && scanning) for (const o of renderer.landmarks) {
      if (god || !w.inside || o.name === "Tight junction" || o === w.passing) {
        addItem(o, o.name, o.color, o === w.passing ? 90 : 17, o.radius, o === w.passing ? "tumor" : o.mesh);
      }
    }
    const chosen = [], seen = new Set();
    for (const q of items.sort((a, b) => a.score - b.score)) {
      if (seen.has(q.name) || chosen.some(c => Math.abs(c.y - q.y) < 53 && Math.abs(c.x - q.x) < 148)) continue;
      seen.add(q.name);
      chosen.push(q);
      if (chosen.length >= (compact() ? 3 : god ? 8 : 5)) break;
    }
    const key = chosen.map(q => `${q.name}|${q.obj.id}|${q.type}`).join("/") + god + scanning;
    if (key !== lastLabel) {
      lastLabel = key;
      box.replaceChildren(...chosen.map(q => {
        const selectable = god && q.obj.type, profile = scanning && markers.cells[q.type];
        const label = document.createElement(selectable || profile ? "button" : "span");
        label.className = "tag";
        label.textContent = q.name;
        label.style.setProperty("--tag", "#" + q.color);
        if (profile) {
          const line = document.createElement("span");
          line.className = "cdStrip";
          line.innerHTML = markers.strip(q.type, 2);
          label.append(line);
          label.title = "Inspect surface proteins";
          label.onclick = () => inspect(q.type);
        }
        if (selectable) {
          label.title = "Track cell, then press Z to inspect";
          label.onclick = () => track(q.obj.id ?? "pilot");
        }
        return label;
      }));
    }
    chosen.forEach((q, i) => {
      box.children[i].style.left = q.x + "px";
      box.children[i].style.top = q.y + "px";
    });
  }
  function updateHud(now) {
    if (now > notice) $("feedback").classList.remove("visible");
    if (trip) {
      if (god) {
        text("location", trip.location);
        text("observedName", trip.location);
        text("observedInfo", Lumen.navigation.describe(trip.node));
        text("elapsed", `${trip.clock.toFixed(1)} s`);
        text("telemetry", `${trip.role.name} / ${trip.node.kind}\nNext: ${vessels[trip.output].name}\n` +
          `Course: ${Lumen.sites[trip.goal].name}\nAortic returns ${trip.laps}`);
        Lumen.navigation.pulse(trip);
      } else Lumen.navigation.readout(trip);
      drawLabels();
      return;
    }
    text("location", w.location);
    if (!god) {
      mission();
      for (const [id, bar, value] of [["bound", "bindingBar", w.binding * 100], ["alarm", "alarmBar", w.inflammation], ["health", "healthBar", w.health]]) {
        text(id, `${Math.round(value)}%`);
        $(bar).style.transform = `scaleX(${value / 100})`;
      }
      $("scan").querySelector("span").textContent = w.scanLeft && !w.patrol ? `Scan ${Math.ceil(w.scanLeft)}s` : "Scan";
    } else {
      trackingList();
      const a = focus(), c = w.field.sample(a.pos), r = w.field.sample(a.pos, w.field.repair);
      const key = $("layer").value, cue = chemokines[key];
      const replies = w.calls.find(c => c.key === key)?.replies.size || 0;
      const extra = cue ? `\n${cue.name} ${w.field.sample(a.pos, w.field[key]).toFixed(3)}  /  ${replies} ${replies === 1 ? "reply" : "replies"}` : "";
      const answered = w.calls.some(c => c.recruit === a && c.replies.has(a.id));
      const journey = a.cue ? `\n${a.transit ? "Transmigrating" : a.blood ? "In blood" : a.pvs ? "In PVS" :
        answered ? "In tissue / Reached source" : "In tissue"}` : "";
      text("elapsed", `${w.time.toFixed(1)} s`);
      text("telemetry", `C ${c.toFixed(3)}    R ${r.toFixed(3)}    B ${(100 * Lumen.occupancy(c, w.params)).toFixed(0)}%\n` +
        `Integrity ${Math.round(w.health)}%    Alarm ${Math.round(w.inflammation)}%\n` +
        `Recruited ${w.recruited}    Memory ${w.memory.map(x => Math.round(x * 100)).join(" / ")}${extra}${journey}`);
    }
    drawLabels();
  }

  function events() {
    for (const e of (trip || w).events.splice(0)) {
      if (e.type === "clear" || e.type === "enter" || e.type === "focus") {
        pilot.lock = 0.93;
        pilot.observing = e.type === "clear" ? 0.68 : 0;
      }
      if (e.type === "handoff") {
        Object.assign(pilot, arrival(w), { first: pilot.first });
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
          canvas.animate([{ opacity: 0.23 }, { opacity: 1 }], 480);
        }
      }
      chime(e.type);
      if (e.type === "finish") report();
      else if (e.type === "switch") roleDisplay();
      else feedback(e.text, e.type === "warn");
    }
  }
  let frameFailures = 0;
  let lastFrameError = "";
  function frame(now) {
    if (lost) return;
    try {
      advance(now);
      frameFailures = 0;
    } catch (error) {
      frameFailures++;
      const message = String(error?.message ?? error);
      if (message !== lastFrameError) {
        lastFrameError = message;
        console.error(error);
      }
      if (frameFailures >= 120) {
        $("loading").hidden = false;
        $("loading").querySelector("h2").textContent = "Something went wrong";
        $("loading").querySelector("p").textContent = "The simulation stopped after repeated errors. Reload the page to restart.";
        return;
      }
    }
    requestAnimationFrame(frame);
  }

  function advance(now) {
    if (destinations.open) {
      lastFrame = 0;
      return;
    }
    const dt = lastFrame ? clamp((now - lastFrame) * 0.001, 0, 0.12) : 0;
    lastFrame = now;
    if (!document.hidden && response.live && modal !== "pause" && !sectionView?.holding && !sectionView?.origin?.view.responseClock) {
      if (!sectionView?.following) response.review = null;
      const steps = response.tick(dt, !!sectionView?.following);
      if (steps) field.view.background(steps, sectionView === field.view);
    }
    if (sectionView && !document.hidden) {
      sectionView.draw(renderer, w, dt);
    } else if (!panel.open && (!document.hidden || !cam)) {
      const v = command(dt);
      simDebt += dt * (god ? rate : 1);
      while (simDebt >= 1 / 30) {
        (trip || w).step(1 / 30, v);
        simDebt -= 1 / 30;
      }
      events();
      cam = camera(dt);
      renderer.render(w, cam, { god, first: pilot.first, field: $("layer").value, zoom: pilot.zoom, trip });
      waypoint();
      if (now - lastHud > 55 || !lastHud) {
        updateHud(now);
        lastHud = now;
      }
    }
  }

  const actions = { resume: close, guide, barrier, node: () => encounter(guided?.view.relay, guided), explore: () => explore(), surface: () => inspect(),
    response: () => followResponse(), cells: chooseCell, lab, browse, export: exportRun, restart: () => restart(),
    patrol: () => restart("tumor", "tissue"), infected: () => restart("infected", "tissue"),
    routes, local: resumeLocal, return: () => { if (modal === "report") close(); routes(true); },
    niche: () => restart(w.neural ? "barrier" : "neural", "blood"), camera: () => { close(); toggleView(); }, god: () => { close(); setGod(true); },
    wave: () => { close(); w.repeatEncounter(); }, sound: () => { sound(); pause(); } };

  // This second dialog sits above whichever view owns the canvas. Cancelling
  // it never tears down a contact, a search, a scrolled panel or a report.
  function openMenu() {
    clearInput();
    const current = sectionView?.following ? "response" : sectionView?.organ || (modal === "report" ? "pilot" : modal || "pilot");
    Lumen.navigation.menu(current, w, trip, guided?.view.relay, response);
  }
  const destinationsById = {
    response: actions.response,
    pilot: () => !trip && w.outcome ? report() : leavePanel(),
    routes, cases: browse,
    venule: () => restart("neural", "blood"),
    pvs: () => restart("neural", "pvs"),
    barrier: () => barrier(true),
    explore: actions.explore,
    finder: () => {
      if (!sectionView?.explorer) explore();
      sectionView.dismiss();
      $("findCells").click();
    },
    lens: () => inspect(undefined, null, false),
    encounter: actions.node, lab, guide
  };
  menuButton.onclick = openMenu;
  $("closeMenu").onclick = () => destinations.close();
  destinations.onclick = e => {
    const b = e.target.closest("[data-go]");
    if (b) {
      destinations.close();
      if (b.getAttribute("aria-current") !== "page" || sectionView?.holding || response.review) {
        const id = b.dataset.go;
        if (Object.hasOwn(Lumen.tissues.organs, id)) explore(null, id);
        else destinationsById[id]();
      }
    } else if (e.target === destinations) {
      const r = destinations.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) destinations.close();
    }
  };
  body.addEventListener("click", event => {
    const b = event.target.closest("button");
    if (!b) return;
    if (b.dataset.journey) { encounter(new Lumen.relays.Relay(b.dataset.journey)); return; }
    if (b.dataset.cell && (trip || w).switchTo(b.dataset.cell)) {
      if (trip) roleDisplay();
      close();
    }
    if (b.dataset.do) actions[b.dataset.do]?.();
  });
  $("dismiss").onclick = close;
  panel.addEventListener("cancel", e => { e.preventDefault(); close(); });
  $("guide").onclick = guide;
  $("exploreBBB").onclick = $("compartments").onclick = () => barrier();
  $("quickNode").onclick = actions.node;
  $("quickExplore").onclick = actions.explore;
  $("quickResponse").onclick = actions.response;
  $("pilotSurface").onclick = $("trackedSurface").onclick = actions.surface;
  $("quickLap").onclick = () => lap(trip.goal);
  $("quickPatrol").onclick = actions.patrol;
  $("callStrip").onclick = $("talk").onclick = signals;
  $("browse").onclick = () => browse();
  $("routes").onclick = $("locator").onclick = () => routes();
  for (const b of $("branches").children) b.onclick = () => {
    trip?.turn(+b.dataset.lane);
    if (trip && !trip.cruise) follow();
  };
  $("pause").onclick = pause;
  $("sound").onclick = sound;
  $("pilot").onclick = () => setGod(false);
  $("god").onclick = () => setGod(true);
  $("changeCamera").onclick = toggleView;
  $("cellButton").onclick = chooseCell;
  $("scan").onclick = () => (trip || w).scan();
  $("use").onclick = activate;
  $("wave").onclick = actions.wave;
  $("waypoint").onclick = $("follow").onclick = follow;
  $("openLab").onclick = lab;
  $("center").onclick = () => track("pilot");
  $("track").onchange = e => track(e.target.value);
  $("export").onclick = exportRun;
  $("reset").onclick = () => {
    if (trip) w.params.flow = defaults.flow;
    else Object.assign(w.params, defaults);
    controls();
  };
  $("brake").onchange = e => { w.params.brake = e.target.value; controls(); };
  $("equations").oninput = e => {
    const id = e.target.dataset.param;
    if (!id) return;
    w.params[id] = e.target.valueAsNumber;
    text("out-" + id, w.params[id].toFixed(2));
  };
  document.querySelectorAll("[data-rate]").forEach(b => b.onclick = () => changeRate(+b.dataset.rate));

  window.addEventListener("keydown", e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (destinations.open) {
      if (["Escape", "KeyU", "KeyK"].includes(e.code)) {
        e.preventDefault();
        if (!e.repeat) {
          destinations.close();
          if (e.code === "KeyK") followResponse();
        }
      }
      return;
    }
    if (!e.target.matches("input, select, textarea") && (e.code === "KeyU" || e.code === "KeyK")) {
      if (!e.repeat) e.code === "KeyU" ? openMenu() : followResponse();
      e.preventDefault();
      return;
    }
    if (sectionView) {
      if (e.code === "Escape" || (!e.target.matches("input, select") &&
        e.code === ({ barrier: "KeyN", encounter: "KeyJ", lens: "KeyZ", explore: "KeyO" })[modal])) {
        e.preventDefault();
        if (!e.repeat) close();
      }
      else sectionView.key(e);
      return;
    }
    if (panel.open) return;
    const code = e.code;
    if (code === "Escape" || code === "KeyP") { e.preventDefault(); pause(); return; }
    if (e.target.matches("select, input")) return;
    if (["KeyW", "KeyA", "KeyS", "KeyD", "KeyC", "Space", "ShiftLeft", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(code)) {
      if (code === "Space" && e.target.matches("button:focus-visible")) return;
      held.add(code);
      e.preventDefault();
    }
    if (e.repeat) return;
    if (code === "KeyH" || code === "Slash") guide();
    if (code === "KeyG") setGod(!god);
    if (code === "KeyM") sound();
    if (code === "KeyL") lab();
    if (code === "KeyI") browse();
    if (code === "KeyB") routes();
    if (code === "KeyN") barrier();
    if (code === "KeyJ") actions.node();
    if (code === "KeyO") explore();
    if (code === "KeyZ") inspect();
    if (god) return;
    if (code === "KeyV") toggleView();
    if (code === "KeyY") signals();
    if (code === "KeyQ") (trip || w).scan();
    if (code === "KeyF") follow();
    if (code === "KeyE") activate();
    if (trip) {
      if (code === "Digit1" || code === "Digit2") trip.turn(code === "Digit1" ? 0 : 1);
      if (code === "KeyT") trip.turn(1 - trip.tile.output);
      if (code === "KeyR") pilot.yaw = pilot.pitch = 0;
    } else {
      if (code === "KeyT") w.nextSite();
      if (code === "KeyR" && w.target) aimAt(w.target.pos, 1);
    }
    if (code === "KeyX") chooseCell();
  });
  window.addEventListener("keyup", e => { held.delete(e.code); sectionView?.up?.(e); });
  window.addEventListener("blur", clearInput);
  document.addEventListener("visibilitychange", () => { lastFrame = 0; clearInput(); });
  function zoom(factor) {
    const c = selected();
    c.zoom = clamp(c.zoom * factor, god ? 8 : 9, god ? 170 : 36);
    if (!god) pilot.first = false;
  }
  canvas.addEventListener("wheel", e => {
    e.preventDefault();
    zoom(Math.exp(clamp(e.deltaY, -130, 130) * 0.0016));
  }, { passive: false });
  canvas.onpointerdown = e => {
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    dragging = { id: e.pointerId, moved: touches.size > 1 };
  };
  canvas.onpointermove = e => {
    const before = touches.get(e.pointerId);
    if (!dragging || !before) return;
    const now = [e.clientX, e.clientY];
    touches.set(e.pointerId, now);
    if (touches.size === 2) {
      const other = [...touches.values()].find(p => p !== now);
      const gap = p => Math.max(8, Math.hypot(p[0] - other[0], p[1] - other[1]));
      zoom(gap(before) / gap(now));
      return;
    }
    const dx = now[0] - before[0], dy = now[1] - before[1];
    if (Math.hypot(dx, dy) > 1) dragging.moved = true;
    const c = selected(), s = e.pointerType === "touch" ? 0.007 : 0.0048;
    c.yaw += (god ? -1 : 1) * dx * s;
    c.pitch = clamp(c.pitch + (god ? 1 : -1) * dy * s, -1.51, 1.51);
    if (!god && dragging.moved && !w.crossing) releaseAim();
  };
  canvas.onpointerup = canvas.onpointercancel = e => {
    if (god && dragging && !dragging.moved) {
      const q = picked.find(p => Math.hypot(e.clientX - p.x, e.clientY - p.y) < p.size);
      if (q) track(q.id ?? "pilot");
    }
    touches.delete(e.pointerId);
    if (!touches.size) dragging = null;
  };
  function joystick(e) {
    const el = $("stick");
    if (!el.hasPointerCapture(e.pointerId)) return;
    const box = el.getBoundingClientRect(), radius = box.width * 0.32;
    const x = e.clientX - box.left - box.width / 2, y = e.clientY - box.top - box.height / 2;
    const m = Math.max(radius, Math.hypot(x, y));
    stick[0] = x / m; stick[1] = y / m;
    el.firstElementChild.style.transform = `translate(${stick[0] * radius}px,${stick[1] * radius}px)`;
  }
  $("stick").onpointerdown = e => { $("stick").setPointerCapture(e.pointerId); joystick(e); };
  $("stick").onpointermove = joystick;
  $("stick").onlostpointercapture = () => { stick.fill(0); $("stick").firstElementChild.style.transform = ""; };
  for (const [id, key] of [["rise", "Space"], ["dive", "KeyC"]]) {
    $(id).onpointerdown = e => { $(id).setPointerCapture(e.pointerId); held.add(key); };
    $(id).onlostpointercapture = () => held.delete(key);
  }
  window.addEventListener("resize", () => { renderer?.resize(); lastHud = 0; });
  canvas.addEventListener("webglcontextlost", e => {
    e.preventDefault(); lost = true;
    $("loading").hidden = false;
    $("loading").querySelector("h2").textContent = "Graphics paused";
    $("loading").querySelector("p").textContent = "Waiting for the browser to restore WebGL.";
  });
  canvas.addEventListener("webglcontextrestored", init);
  function init() {
    try {
      renderer = new Lumen.Renderer(canvas);
      modeControls();
      lost = false;
      frame(performance.now());
      $("loading").hidden = true;
    } catch (error) {
      console.error(error);
      $("loading").querySelector("h2").textContent = "Unable to start the 3D view";
      $("loading").querySelector("p").textContent = error.message;
    }
  }
  init();
  if (renderer && requested === "response") followResponse(compartment);
  else if (renderer && requested === "menu") openMenu();
  else if (renderer && requested === "infections") browse(null, compartment);
  else if (renderer && requested === "circulation") routes();
  else if (renderer && requested === "explore") explore(null, compartment, activityId);
  else if (renderer && compartment === "bbb") barrier();
  else if (renderer && requested === "node") {
    encounter(new Lumen.relays.Relay(Object.hasOwn(Lumen.relays.journeys, compartment) ? compartment : "helper"));
  } else if (renderer && requested === "cells") inspect(Object.hasOwn(markers.cells, compartment) ? compartment : "helper");
})();
