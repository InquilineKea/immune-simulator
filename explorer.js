"use strict";

Lumen.explorer = (() => {
  const { V, view, clamp, tissues, traces, residents, tissueFinder, cellView, markers, responseView } = Lumen;
  const { add, sub, mul, mad, dot, len, dist, basis, toward } = V;
  const { organs, closest } = tissues;
  const $ = id => document.getElementById(id);
  const icon = id => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const set = (id, value) => { if ($(id).textContent !== value) $(id).textContent = value; };
  const label = o => (o.clone ? `${o.clone} / ` : "") + residents.names(o);
  const inView = o => o && !o.hidden && o.size >= 0.04;
  const traceAction = { goblet: "Trace mucus", cilia: "Trace mucus", mega: "Trace platelets" };
  const axisKeys = ["KeyW", "KeyA", "KeyS", "KeyD", "Space", "KeyC", "ShiftLeft"];
  const phaseNames = { approach: "Approaching", sample: "Sampling", respond: "Responding", return: "Moving on" };
  const intro = {
    node: "Follow aquamarine lymph beneath the capsule or descend to the T cells around a red high endothelial venule.",
    thymus: "Compare the dense outer cortex with the medulla and its concentric epithelial whorls. Pick a region to move closer.",
    spleen: "Blood leaves a small artery for open cords before returning to a venous sinus. White pulp surrounds the arterial branches.",
    airway: "The airway faces up. Mucus moves over the cilia; immune sentinels patrol beneath the lining.",
    marrow: "Look between the bone struts for precursor niches. Platelets enter the blood at the central sinusoid."
  };
  function diagram(site) {
    const routes = site.streams.map(line => {
      const pts = Array.from({ length: 65 }, (_, i) => line.at(i / 64).slice(0, 2).join(",")).join(" ");
      return `<polyline points="${pts}" stroke="${line.fluid === "blood" ? "#ff808d" : "#77fce4"}"/>`;
    });
    return `<svg viewBox="-59 -40 118 80" aria-hidden="true"><g transform="scale(1 -1)">
      <path d="${site.outline}" fill="currentColor" fill-opacity=".12" opacity=".73"/>
      ${routes.join("")}${site.zones.map(([, p]) => `<circle cx="${p[0]}" cy="${p[1]}" r="1.7" fill="currentColor" stroke="none"/>`).join("")}
      <circle id="fieldDot" r="4.1" stroke="white" fill="#102233"/></g></svg>`;
  }
  function layout(body) {
    body.innerHTML = `
      <nav id="tissueNav" class="glass" aria-label="Explore a tissue">
        ${["node", "thymus", "spleen", "airway", "marrow"].map(id =>
          `<button data-organ="${id}">${organs[id].name}</button>`).join("")}
      </nav>
      <div id="fieldTools">
        <button id="findCells" class="glass" title="Find cells (/)" aria-label="Find cells">${icon("search")}<span>Find<span> cells</span></span></button>
        <button id="tissuePause" class="round" title="Pause or resume (P)" aria-label="Pause tissue">${icon("pause")}</button>
      </div>
      <div id="tissueStage" class="turnStage" tabindex="-1" aria-label="Drag to look, tap to follow or move with WASD">
        <div id="fieldWindow"></div>
        <div id="fieldPalette">
          <button id="fieldMap" class="glass" aria-label="Whole tissue overview"><span id="fieldDiagram"></span>${icon("orbit")}<span id="fieldMapName">Overview</span></button>
          <label class="glass" title="Jump to a region">
            ${icon("locate")}<span id="fieldZone"></span>${icon("up")}
            <select id="jumpZone" aria-label="Jump to a tissue region"></select>
          </label>
          <button class="glass" id="rideFlow" title="Follow the flow (F)">${icon("follow")}<span id="rideName"></span></button>
          <button class="glass" id="fieldScan" title="Show or hide nearby cells (Q)">${icon("scan")}Scan</button>
        </div>
        <aside id="fieldFeed" aria-label="Recent activity">
          <div class="eyebrow">Local activity <span id="activityCount"></span></div>
          <div id="liveJobs"></div>
        </aside>
        <aside id="vesselFeed" class="glass" hidden>
          <span class="eyebrow">In blood</span><strong id="vesselNow"></strong>
          ${icon("up")}<span id="vesselNext"></span>
        </aside>
        <div id="fieldPins"></div>
        <div id="fieldStick" data-hold role="group" aria-label="Drag to move"><i></i></div>
        <div id="fieldLift">
          <button class="round" id="fieldUp" aria-label="Rise">${icon("up")}</button>
          <button class="round" id="fieldDown" aria-label="Dive">${icon("up")}</button>
        </div>
        <button id="fieldBack" class="glass" title="Return to the last cell or viewpoint (B)">${icon("up")}Back</button>
        ${cellView.tools()}
        <button id="roam" class="glass" title="Fly freely with WASD or the movement pad">${icon("pilot")}Free flight</button>
      </div>
      <section id="fieldDock" class="glass">
        <div class="fieldStatus">
          <div class="eyebrow" id="fieldKind"></div>
          <div id="fieldProgress"><i></i></div>
          <div id="traceOptions">
            <label>${icon("route")}<span id="traceName"></span>${icon("up")}<select id="tracePicker" aria-label="Compare traces"></select></label>
            <button id="traceRestart" title="Restart trace" aria-label="Restart trace">${icon("reset")}</button>
          </div>
          <button id="traceReturn" title="Return to the current trace (T)">${icon("route")}Rejoin trace</button>
          ${responseView.tools}
        </div>
        <div class="fieldTask">
          <div><h3 id="fieldTitle"></h3><p id="fieldNote"></p></div>
          <div class="fieldActions">
            <button id="inspectCell" title="Inspect surface proteins (Z)">${icon("cell")}Inspect</button>
            <button id="graduateResponse" hidden>New response</button>
            <button id="otherChoice" hidden></button>
            <button id="fieldAction" class="accent" title="Next action (E)"></button>
          </div>
        </div>
      </section>
      <div class="fieldFoot"><span id="fieldHelp">Drag to turn &nbsp; / &nbsp; WASD fly &nbsp; / &nbsp; Space C rise, dive</span>
        <span id="fieldTap">Tap a cell to track &nbsp; / &nbsp; Tap its label to inspect</span><span>Illustrative cells &nbsp; / &nbsp; Time and scale compressed</span></div>
      <section id="fieldFinder" aria-label="Find a cell in tissue" hidden></section>
      <section id="responseHistory" aria-label="Response timeline" hidden></section>`;
  }

  function open(body, player, inspect, chime) {
    layout(body);
    const stage = $("tissueStage"), drawer = $("fieldFinder"), feed = $("liveJobs"), pins = $("fieldPins"), pad = $("fieldStick");
    const cache = new Map(), history = [], held = new Set(), stick = [0, 0], visible = [];
    const { look, key: turn, clear: stopTurning } = cellView.orbit(stage, tap);
    const tissue = id => {
      if (!cache.has(id)) cache.set(id, new tissues.Tissue(id));
      return cache.get(id);
    };
    let w, mode, target, frame, focusPoint, subjects = [], range, debt = 0, paused = false, scan = false;
    let wave = 0, feedAt = -1, freeEye, focal, currentZone, padPointer, overlay, flight, cutaway;
    const following = () => mode === "response";
    const trackedSite = () => mode === "watch" && player.live?.siteOf(target);
    const responseClock = () => following() || !!trackedSite();
    const frozen = () => responseClock() ? player.paused || !!player.review : paused;
    const scene = { journey: true, paint(r, cam) {
      const run = following() ? player.current : player.live;
      const local = mode === "trace" || mode === "watch" && w.story.actors.includes(target);
      const showRun = run && (w.id === "airway" || w.id === "node" && !local);
      Lumen.tissueArt.paint(r, cam, w, subjects, visible, showRun ? run : null);
    } };
    const tracker = responseView.open(player, show, dismiss, () => join(false));
    const showFinder = tissueFinder.open(drawer, item => {
      const world = tissue(item.site);
      follow(item.locate(world), world);
    }, dismiss);
    function releasePad() {
      padPointer = null;
      stick.fill(0);
      pad.firstElementChild.style.transform = "";
    }
    function clear() {
      held.clear();
      stopTurning();
      releasePad();
    }
    function focus() {
      set("panelKicker", following() ? "Immune response" : "Living tissues");
      set("panelTitle", flight ? "Bloodstream" : w.site.name);
      $("panel").style.setProperty("--organ", flight ? "#ffb39e" : "#" + w.site.color);
      if (!overlay) stage.focus({ preventScroll: true });
    }
    function show(el) {
      clear();
      overlay = el;
      el.querySelector(".findHead .round").before($("menuButton"));
      for (const child of body.children) child.inert = child !== el;
      el.hidden = false;
    }
    function dismiss() {
      if (!overlay) return false;
      $("dismiss").before($("menuButton"));
      overlay.hidden = true;
      overlay = null;
      for (const el of body.children) el.inert = false;
      focus();
      return true;
    }
    $("findCells").onclick = () => {
      show(drawer);
      showFinder(w.id);
    };
    function regionMenu() {
      for (const b of $("tissueNav").querySelectorAll("[data-organ]")) b.setAttribute("aria-pressed", b.dataset.organ === w.id);
      delete $("fieldDiagram").dataset.leg;
      $("fieldDiagram").innerHTML = diagram(w.site);
      $("jumpZone").innerHTML = `<option value="" disabled selected>Jump to region</option>` +
        w.site.zones.map(([name], i) => `<option value="${i}">${name}</option>`).join("");
      $("tracePicker").innerHTML = Object.entries(traces.variants[w.id]).map(([id, name]) =>
        `<option value="${id}">${name}</option>`).join("");
      set("activityCount", String(w.jobs.length));
    }
    function save() {
      if (history.length === 20) history.shift();
      history.push({ world: w, mode, target, freeEye, scan, look: { ...look }, story: w.story,
        actor: mode === "trace" ? w.story.stage.a : null, tracked: trackedSite() });
    }
    function go(world, next, item, remember = true) {
      if (w && remember) save();
      const changed = world !== w;
      if (following() && next !== "response") player.review = null;
      w = world;
      mode = next;
      target = item;
      clear();
      if (changed || flight) {
        scan = false;
        regionMenu();
      }
      flight = following() ? player.current.flight : null;
      cutaway = false;
      focusPoint = null;
      frame = null;
      feedAt = -1;
      wave = debt = 0;
      Object.assign(look, { yaw: 0, pitch: 0, zoom: 1 });
      $("tracePicker").value = w.story.variant;
      set("traceName", traces.variants[w.id][w.story.variant]);
      $("fieldBack").hidden = !history.length;
      $("fieldMap").setAttribute("aria-pressed", mode === "overview");
      $("rideFlow").setAttribute("aria-pressed", mode === "ride");
      $("roam").setAttribute("aria-pressed", mode === "free");
      controls();
      focus();
    }
    function join(remember = !following()) {
      if (!player.live) player.start();
      go(tissue(player.current.site), "response", null, remember);
    }
    function enter(site, activity) {
      dismiss();
      if (site === "response") {
        if (!player.live) player.start(activity);
        const reviewing = !!player.review;
        player.review = null;
        if (reviewing || !following() || w.id !== player.live.site || flight !== player.live.flight) join();
        else focus();
        return;
      }
      if (!site && w) {
        if (following()) {
          if (history.length) back();
          else go(w, "trace");
        } else focus();
        return;
      }
      const initial = tissue(Object.hasOwn(organs, site) ? site : "node");
      const item = tissueFinder.catalog.find(c => c.site === initial.id && c.id === activity);
      if (Object.hasOwn(traces.variants[initial.id], activity)) initial.start(activity);
      go(initial, "trace");
      if (item) follow(item.locate(initial));
    }
    $("rejoinResponse").onclick = () => join();
    $("graduateResponse").onclick = () => {
      player.start("help", w.story.graduate);
      join();
    };
    function back() {
      const s = history.pop();
      if (!s) return;
      if (s.mode === "response" || s.tracked && !player.live.siteOf(s.target)) { join(false); return; }
      let next = s.mode, o = s.target;
      // A contact can finish while the observer is elsewhere. Follow the same
      // living cell instead of silently switching to the trace's next actor.
      if (s.actor && s.actor !== s.world.story.stage.a && inView(s.actor)) { next = "watch"; o = s.actor; }
      if (s.story !== s.world.story && s.story.actors.includes(o)) { next = "trace"; o = null; }
      go(s.world, next, o, false);
      freeEye = s.freeEye;
      Object.assign(look, s.look);
      scan = s.scan;
    }
    function follow(o, world = w) {
      // Historical cells are reconstructions, not live targets for the camera.
      if (player.review?.siteOf(o)) { read(o); return; }
      if (flight && world === w && !o.job && !w.story.actors.includes(o)) { read(o); return; }
      if (!inView(o) && o.job) o = o.job.a;
      go(world, o.stream ? "ride" : "watch", o);
    }
    function replay(variant = w.story.variant) {
      const visitor = w.story.visitor;
      w.start(variant, visitor && (visitor.type === "treg") === (variant === "regulate") ? visitor : null);
      go(w, "trace", null, false);
    }
    function overview() {
      if (flight) {
        cutaway = !cutaway;
        $("orient").click();
        controls();
      } else if (mode === "overview" && history.length) back();
      else go(w, "overview");
    }
    function jump(zone) { go(w, "zone", zone); }
    function rejoin() { if (mode !== "trace") go(w, "trace"); }
    for (const b of $("tissueNav").querySelectorAll("[data-organ]")) b.onclick = () => {
      if (w.id === b.dataset.organ) rejoin();
      else go(tissue(b.dataset.organ), "trace");
    };
    $("jumpZone").onchange = e => {
      jump(w.site.zones[Number(e.target.value)]);
      e.target.selectedIndex = 0;
    };
    $("tracePicker").onchange = e => replay(e.target.value);
    $("traceRestart").onclick = () => replay();
    $("traceReturn").onclick = rejoin;
    $("fieldBack").onclick = back;
    $("fieldMap").onclick = overview;
    $("rideFlow").onclick = () => mode === "ride" && history.length ? back() : follow(w.ride());
    $("fieldScan").onclick = () => {
      scan = !scan;
      wave = scan ? 0.01 : 0;
      if (scan) chime("scan");
      focus();
    };
    function controls() {
      const active = following(), stop = frozen();
      tracker.update(active);
      $("tissuePause").hidden = active && !!player.review;
      $("tissuePause").innerHTML = icon(stop ? "play" : "pause");
      $("tissuePause").setAttribute("aria-label", `${stop ? "Resume" : "Pause"} ${responseClock() ? "response" : "tissue"}`);
      $("tissuePause").setAttribute("aria-pressed", stop);
      $("vesselFeed").hidden = !flight;
      for (const el of [$("fieldFeed"), $("jumpZone").parentNode, $("rideFlow"), pad, $("fieldLift"), $("roam")]) el.hidden = !!flight;
      const map = flight ? cutaway ? "Chase view" : "Cutaway" : "Overview";
      set("fieldMapName", map);
      $("fieldMap").setAttribute("aria-label", flight ? map : "Whole tissue overview");
      $("fieldMap").setAttribute("aria-pressed", flight ? cutaway : mode === "overview");
      stage.classList.toggle("inBlood", !!flight);
      set("fieldHelp", flight ? "Drag to orbit  /  G for cutaway  /  Q to scan" : "Drag to turn  /  WASD fly  /  Space C rise, dive");
      set("fieldTap", flight ? "Tap a labelled cell to inspect its surface" : "Tap a cell to track  /  Tap its label to inspect");
    }
    $("tissuePause").onclick = () => {
      if (responseClock()) player.paused = !player.paused;
      else paused = !paused;
      controls();
      focus();
    };

    function pair() {
      if (following()) return player.current.stage;
      const step = w.story.stage;
      if (mode === "trace" || (mode === "watch" && (target === step.a || target === step.b))) return step;
      if (mode === "watch") return target.job || { a: target, b: target.caller };
      if (mode === "ride") return { a: target };
      return {};
    }
    function bonds() {
      const contact = pair();
      if (contact.effect !== "contact") return [];
      return contact.bonds || contact.spec?.bonds || [];
    }
    function read(o) {
      if (!o || o.hidden || !markers.cells[o.type]) return;
      const side = o === pair().a ? 0 : 1;
      const contact = bonds().at(-1);
      inspect(o.type, contact && {
        type: o.type, id: contact[side],
        text: `At contact: ${contact.map(id => id === "CD3" ? "TCR-CD3" : markers.proteins[id].label).join(" / ")}`
      });
    }
    function primary() {
      return mode === "watch" && inView(target) && markers.cells[target.type] ? target : subjects.find(o => markers.cells[o.type]);
    }
    $("inspectCell").onclick = () => read(primary());
    function advanceResponse(choice) {
      player.next(choice);
      focusPoint = null;
      sync();
      controls();
    }
    $("otherChoice").onclick = () => {
      if (following() && player.decision) advanceResponse(player.decision === "spare" ? "engage" : "spare");
      focus();
    };
    $("fieldAction").onclick = () => {
      if (following()) {
        advanceResponse(player.decision);
      } else if (mode === "trace") {
        if (w.story.graduate) {
          const node = tissue("node");
          if (w.toNode(node)) go(node, "trace");
        } else if (w.story.stage.duration) {
          w.next();
          focusPoint = null;
        } else replay();
      } else if (mode === "watch" && target.job) {
        const job = target.job;
        if (!job.tests && job.reply) follow(job.reply);
        else {
          job.start(!job.tests || !job.match);
          focusPoint = null;
        }
      } else if (mode === "watch" && target.caller) {
        follow(target.caller);
      } else if (mode === "watch" && traceAction[target.type]) {
        replay();
      } else if (mode === "ride") {
        target = w.ride(w.site.streams.indexOf(target.stream));
        focusPoint = null;
      } else if (mode === "overview") jump(w.site.zones[0]);
      else $("findCells").click();
      if (!overlay) focus();
    };
    function tap(x, y) {
      if (!frame) return;
      let hit, near = Infinity;
      for (const o of visible) {
        const p = frame.project(o.pos), radius = Math.max(9, o.radius * o.size * focal / p.z);
        if (p.visible && p.z < near && Math.hypot(x - p.x, y - p.y) < radius * 1.1) {
          hit = o; near = p.z;
        }
      }
      if (hit) {
        if (flight || hit === target && mode === "watch" || following() && subjects.includes(hit)) read(hit);
        else follow(hit);
      }
    }

    function detach() {
      if (mode === "free" || !frame || flight) return;
      save();
      freeEye = frame.eye;
      // The orbit already applies zoom to the camera's distance from the cell.
      // Do not apply it a second time as a field-of-view change on release.
      const box = $("fieldWindow").getBoundingClientRect();
      look.zoom = focal / Math.min(box.width * 1.13, box.height * 1.37);
      mode = "free";
      player.review = null;
      target = null;
      $("fieldBack").hidden = false;
      for (const id of ["fieldMap", "rideFlow"]) $(id).setAttribute("aria-pressed", false);
      $("roam").setAttribute("aria-pressed", true);
      controls();
      focus();
    }
    $("roam").onclick = () => mode === "free" ? back() : detach();
    function steer(e) {
      if (padPointer !== e.pointerId) return;
      const box = pad.getBoundingClientRect(), r = box.width * 0.35;
      const x = e.clientX - box.left - box.width / 2, y = e.clientY - box.top - box.height / 2;
      const d = Math.max(r, Math.hypot(x, y));
      stick[0] = x / d; stick[1] = y / d;
      pad.firstElementChild.style.transform = `translate(${r * stick[0]}px,${r * stick[1]}px)`;
    }
    pad.onpointerdown = e => {
      if (padPointer != null) return;
      padPointer = e.pointerId;
      pad.setPointerCapture(e.pointerId);
      steer(e);
    };
    pad.onpointermove = steer;
    pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = e => {
      if (padPointer === e.pointerId) releasePad();
    };
    for (const [id, code] of [["fieldUp", "Space"], ["fieldDown", "KeyC"]]) {
      $(id).onpointerdown = e => { $(id).setPointerCapture(e.pointerId); held.add(code); };
      $(id).onpointerup = $(id).onpointercancel = $(id).onlostpointercapture = () => held.delete(code);
    }
    function key(e) {
      if (overlay || e.target.matches("select, input")) return;
      if (following() && player.decision && (e.code === "Digit1" || e.code === "Digit2")) {
        e.preventDefault();
        if (!e.repeat) advanceResponse(e.code === "Digit1" ? "spare" : "engage");
        return;
      }
      if (axisKeys.includes(e.code)) {
        if (e.code === "Space" && e.target.matches("button:focus-visible")) return;
        e.preventDefault();
        held.add(e.code);
        return;
      }
      const id = { KeyQ: "fieldScan", KeyF: "rideFlow", KeyP: "tissuePause", KeyZ: "inspectCell",
        KeyB: "fieldBack", KeyE: "fieldAction", KeyT: "traceReturn", KeyG: "fieldMap", Slash: "findCells" }[e.code];
      if (id) {
        e.preventDefault();
        if (!e.repeat && !$(id).hidden) $(id).click();
      } else turn(e);
    }
    function move(dt) {
      const axis = (a, b) => held.has(a) - held.has(b);
      const dx = axis("KeyD", "KeyA") + stick[0], dy = axis("Space", "KeyC") - held.has("ShiftLeft");
      const dz = axis("KeyW", "KeyS") - stick[1];
      if (!(dx || dy || dz) || !frame) return;
      detach();
      const velocity = mad(mad([0, dy, 0], frame.right, dx), frame.forward, dz);
      freeEye = mad(freeEye, velocity, dt * 16 / Math.max(1, len(velocity))).map((v, i) =>
        clamp(v, Math.min(freeEye[i], [-73, -55, -42][i]), Math.max(freeEye[i], [73, 55, 102][i])));
    }
    function camera(box, dt) {
      const { yaw } = look, pitch = clamp(look.pitch - 0.13, -1.55, 1.55);
      const axes = basis(yaw, pitch), { a, b } = pair();
      subjects = [a, b].filter(inView);
      scene.contact = subjects.length === 2 ? toward(a.pos, b.pos, 0.5) : null;
      focal = Math.min(box.width * 1.13, box.height * 1.37);
      let eye;
      if (mode === "free") {
        eye = freeEye;
        range = 16;
        focusPoint = mad(eye, axes.forward, range);
        focal *= look.zoom;
      } else {
        let center, reach;
        if (mode === "overview") {
          center = [0, 0, -2];
          reach = 95;
          focal = Math.min(box.width * 0.75, box.height * 1.16);
        } else if (mode === "zone") {
          center = target[1]; reach = 39;
        } else {
          center = scene.contact || subjects[0].pos;
          reach = mode === "ride" ? 24 : 15;
          for (const o of subjects) {
            const offset = sub(o.pos, center);
            const radius = o.radius * (markers.cells[o.type]?.shape === 2 ? 1.53 : 1.23);
            const x = Math.abs(dot(offset, axes.right)) + radius, y = Math.abs(dot(offset, axes.up)) +
              (["cilia", "goblet"].includes(o.type) ? 6 : radius);
            reach = Math.max(reach, focal * Math.max(x / (box.width * 0.45), y / (box.height * 0.34)) - dot(offset, axes.forward));
          }
        }
        const blend = focusPoint && !frozen() ? 1 - Math.exp(-dt * 10) : 1;
        range = blend === 1 ? reach : range + (reach - range) * blend;
        focusPoint = blend === 1 ? center : toward(focusPoint, center, blend);
        eye = mad(focusPoint, axes.forward, -range / look.zoom);
      }
      scene.focus = focusPoint;
      scene.survey = Math.max(2, dist(eye, focusPoint) - 9);
      currentZone = mode === "zone" ? target : closest(w.site.zones, focusPoint);
      return view(eye, yaw, pitch, innerWidth, innerHeight, 360 / Math.PI * Math.atan(innerHeight / (2 * focal)), box);
    }

    function details() {
      if (following()) return tracker.details();
      const { stage, index, progress, visitor, graduate } = w.story;
      if (mode === "trace") {
        const code = visitor?.clone || stage.a.clone;
        return [`Trace ${String(index + 1).padStart(2, "0")}${code ? " / " + code : ""}`, stage.title, stage.note,
          graduate ? "Follow to node" : stage.duration ? "Next" : "Replay", stage.duration ? progress : 1];
      }
      if (mode === "overview") return ["Whole tissue", w.site.name, intro[w.id], w.site.zones[0][0]];
      if (mode === "zone") return ["Region", target[0], target[2], "Find cells"];
      if (mode === "free") return ["Free flight", currentZone[0], "Move with WASD or the pad. Drag to look around, scan nearby cells and tap one to follow it. Back restores your previous view.", "Find cells"];
      if (mode === "ride") return ["Riding flow", target.stream.name, w.stalled && target.stream.fluid === "mucus" ?
        "Transport is stalled here. Rejoin the trace and compare beating cilia." : currentZone[2], "New tracer", target.u];
      const job = target.job;
      if (target.caller) return ["Responding", label(target), `${label(target.caller)} sent a local signal. Follow the blue trail as this neighbor moves toward the source.`, "View sender", 1 - target.lit / 6];
      if (!job) {
        const detail = pair() === stage ? stage.note : markers.cells[target.type]?.description;
        return ["Tracking", label(target), detail || "Follow this particle as it travels through the tissue.", traceAction[target.type] || "Find cells"];
      }
      const { spec, match, tests, phase } = job;
      const action = !tests ? job.reply ? "Follow reply" : "Replay" : match ? spec.off || "Try a mismatch" : "Try a match";
      const status = phase === "respond" && !job.success ? "No response" : phaseNames[phase];
      const who = spec.proxy ? `Proxy / ${spec.map}` : `${status} / ${label(inView(target) ? target : job.a)}`;
      return [who, job.caption, job.note, action, phase === "return" ? 1 : job.progress];
    }
    function hud() {
      const [kind, title, text, action, fraction] = details();
      set("fieldKind", !following() && frozen() ? `Paused / ${kind}` : kind);
      set("fieldTitle", title);
      const graduate = mode === "trace" && w.story.graduate;
      $("graduateResponse").hidden = graduate?.type !== "naive8";
      set("fieldNote", graduate?.type === "naive8" ?
        `Follow ${graduate.clone} straight to a node, or start a new airway response with this clone. The blood trip to the node is compressed.${player.live ? " New response replaces the current timeline." : ""}` : text);
      set("fieldAction", action);
      if (!flight) set("fieldZone", currentZone[0]);
      set("rideName", mode === "ride" ? "Leave flow" : "Ride " + w.site.streams[0].fluid);
      $("fieldProgress").style.setProperty("--done", `${100 * (fraction || 0)}%`);
      $("fieldProgress").style.visibility = fraction == null ? "hidden" : "";
      $("fieldScan").setAttribute("aria-pressed", scan);
      $("tissueStage").dataset.mode = mode;
      $("traceOptions").hidden = mode !== "trace";
      $("traceReturn").hidden = mode === "trace" || following();
      $("inspectCell").hidden = !primary();
      if (flight) { tracker.transport(flight); return; }
      $("fieldDot").setAttribute("cx", clamp(focusPoint[0], -54, 54));
      $("fieldDot").setAttribute("cy", clamp(focusPoint[1], -35, 35));
      if (feedAt < 0 || w.clock > feedAt + 2.8 && !feed.matches(":hover, :focus-within")) {
        const recent = w.recent.filter(job => job !== target?.job).slice(0, 3);
        if (recent.length) feedAt = w.clock;
        feed.replaceChildren();
        for (const job of recent) {
          const b = document.createElement("button");
          b.dataset.activity = job.spec.id;
          b.style.setProperty("--cell", "#" + markers.cells[job.a.type].color);
          b.innerHTML = `<strong>${label(job.a)}</strong><small>${job.caption}</small>`;
          b.onclick = () => follow(job.a);
          feed.append(b);
        }
      }
    }
    function pinCells(box) {
      const area = stage.getBoundingClientRect(), used = [];
      const controls = [pad, $("fieldLift"), $("fieldPalette"), $("fieldFeed"), $("vesselFeed")]
        .map(el => el.getBoundingClientRect()).filter(b => b.width && b.right > box.left && b.left < box.right);
      const tiny = box.width < 480 || box.height < 260;
      const centers = subjects.map(o => {
        const q = frame.project(o.pos);
        return { x: q.x, y: q.y, radius: o.radius * o.size * focal / q.z };
      });
      let count = 0;
      function place(pos, radius, html, color, kind, click, below = false) {
        const p = frame.project(pos);
        if (!p.visible || p.x < box.left || p.x > box.right || p.y < box.top || p.y > box.bottom) return;
        const el = pins.children[count] || pins.appendChild(document.createElement("button"));
        el.hidden = false;
        if (el.content !== html) { el.innerHTML = html; el.content = html; }
        el.className = `fieldPin ${kind}`;
        el.style.setProperty("--pin", "#" + color);
        const width = el.offsetWidth, height = el.offsetHeight;
        const r = radius * focal / p.z, main = kind === "mainPin";
        for (const down of [below, !below]) {
          const y = clamp(p.y + (down ? r + 17 : -height - r - 17), box.top, box.bottom - height);
          let left = box.left, right = box.right;
          for (const b of controls) {
            if (y >= b.bottom + 5 || y + height <= b.top - 5) continue;
            if (b.left < box.left + box.width / 2) left = Math.max(left, b.right + 5);
            else right = Math.min(right, b.left - 5);
          }
          if (right - left < width) continue;
          const x = clamp(p.x - width * 0.5, left, right - width);
          if (!main && (p.x < x || p.x > x + width)) continue;
          if (used.some(q => x < q.right && q.x < x + width && y < q.bottom && q.y < y + height)) continue;
          if (!main && centers.some(q => x < q.x + q.radius && x + width > q.x - q.radius &&
            y < q.y + q.radius && y + height > q.y - q.radius)) continue;
          el.classList.toggle("under", down);
          el.style.left = `${x - area.left}px`;
          el.style.top = `${y - area.top}px`;
          el.style.setProperty("--anchor", `${clamp(p.x - x, 8, width - 8)}px`);
          el.onclick = click;
          used.push({ x: x - 5, y: y - 7, right: x + width + 5, bottom: y + height + 7 });
          count++;
          return;
        }
      }
      for (const [i, o] of subjects.entries()) {
        const profile = markers.cells[o.type], links = bonds().map(pair => pair[i]);
        const strip = profile && (scan || links.length) && box.height > 245 ?
          `<span class="cdStrip">${markers.strip(o.type, tiny ? 2 : 3, links)}</span>` : "";
        const down = subjects.length === 2 ? centers[i].y > centers[1 - i].y || (i === 0 && centers[i].y === centers[1].y) : false;
        place(o.pos, o.radius * o.size * (o.type === "goblet" || o.type === "cilia" ? 1.6 : 1),
          `<strong>${label(o)}</strong>${strip}`, profile?.color || "ffcd68", "mainPin", () => profile ? read(o) : follow(o), down);
      }
      if (mode === "overview") for (const zone of w.site.zones) {
        place(zone[1], 0, zone[0], w.site.color, "zonePin", () => jump(zone));
      }
      if (scan) {
        const seen = new Set(subjects.map(o => o.type));
        const candidates = visible.filter(o => markers.cells[o.type] && !seen.has(o.type));
        candidates.sort((a, b) => Number(!!b.job) - Number(!!a.job) || dist(a.pos, focusPoint) - dist(b.pos, focusPoint));
        for (const o of candidates) {
          if (count >= (tiny ? 6 : 13)) break;
          if (seen.has(o.type)) continue;
          const before = count;
          place(o.pos, o.radius, label(o), markers.cells[o.type].color, "scanPin", () => follow(o));
          if (count > before) seen.add(o.type);
        }
      }
      for (let i = count; i < pins.children.length; i++) pins.children[i].hidden = true;
    }
    function sync() {
      // A cell picked in free flight can cross a boundary independently of
      // the narrated event. D4 stays in the node when its passenger leaves.
      const site = trackedSite();
      if (site === "blood" || site && !inView(target)) join(false);
      else if (site && site !== w.id) go(tissue(site), "watch", target, false);
      if (!following()) return;
      const run = player.current;
      if (w.id !== run.site || flight !== run.flight) join(false);
      tracker.update(true);
    }
    function background(steps, visible) {
      for (const world of cache.values()) {
        if (world === w && visible && !flight || !["airway", "node"].includes(world.id)) continue;
        for (let i = 0; i < steps; i++) world.step(1/30, false);
      }
    }
    function draw(renderer, world, dt) {
      sync();
      const active = !overlay && !frozen();
      if (flight) {
        const box = $("fieldWindow").getBoundingClientRect();
        if (!box.width || !box.height) return;
        frame = responseView.flightView(flight, box, look, cutaway);
        focal = frame.scale * frame.height / 2;
        subjects = [flight.player];
        focusPoint = flight.player.pos;
        flight.scanLeft = scan ? 1 : 0;
        renderer.render(world, frame, { trip: flight, god: cutaway, zoom: 22 });
        visible.length = 0;
        visible.push(flight.player);
        if (scan) for (const mark of renderer.landmarks) {
          if (mark.profile) visible.push(tissues.cell(mark.profile, mark.pos, mark.radius));
        }
        hud();
        pinCells(box);
        return;
      }
      if (active) {
        const previous = mode === "ride" ? target.u : 0;
        debt += dt * (following() ? player.rate : 1);
        while (debt >= 1/30) { w.step(1/30, !following()); debt -= 1/30; }
        if (mode === "ride" && target.u < previous) focusPoint = null;
      }
      if (mode === "watch" && !inView(target) && !target.job) go(w, "trace", null, false);
      if (!overlay) move(dt);
      const box = $("fieldWindow").getBoundingClientRect();
      if (!box.width || !box.height) return;
      frame = camera(box, dt);
      if (wave > 0) wave = wave > 95 ? 0 : wave + 32 * dt;
      scene.time = w.clock;
      scene.fog = w.site.fog;
      scene.scan = scan;
      scene.wave = wave;
      scene.gel = w.id === "airway" ? { time: w.mucusTime, load: w.mucusLoad } : null;
      renderer.render(world, frame, { section: scene });
      hud();
      pinCells(box);
    }
    return { explorer: true, enter, focus, draw, key, clear, dismiss, background,
      get organ() { return w.id; }, get responseClock() { return responseClock(); },
      get following() { return following(); }, get holding() { return !!overlay; },
      up: e => held.delete(e.code) };
  }
  return { open };
})();
