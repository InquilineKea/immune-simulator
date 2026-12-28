"use strict";

Lumen.cellView = (() => {
  const { V, clamp, smooth, view, random, markers, relays, relayArt } = Lumen;
  const { sub, add, mul, mad, dot, dist, angles, basis, toward, direction } = V;
  const { cells } = markers;
  const $ = id => document.getElementById(id);
  const icon = id => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const set = (id, text) => {
    if ($(id).textContent !== text) $(id).textContent = text;
  };
  const tools = origin => `<div class="sliceTools glass">
    <button id="minus" aria-label="Zoom out">&minus;</button>
    <button id="orient" title="Reset view (R)">${icon("reset")} View</button>
    <button id="plus" aria-label="Zoom in">+</button>
    ${origin ? `<button data-do="resume">${icon("up")}Back to ${origin.view.following ? "response" : origin.view.explorer ? "tissue" : "encounter"}</button>` : ""}
  </div>`;

  function orbit(stage, tap) {
    const look = { yaw: 0, pitch: 0, zoom: 1 };
    const pointers = new Map();
    let moved;
    const turn = (x, y) => {
      look.yaw -= x * 0.008;
      look.pitch = clamp(look.pitch + y * 0.008, -1.46, 1.46);
    };
    const magnify = k => { look.zoom = clamp(look.zoom * k, 0.58, 2.65); };
    $("orient").onclick = () => Object.assign(look, { yaw: 0, pitch: 0, zoom: 1 });
    $("minus").onclick = () => magnify(0.81);
    $("plus").onclick = () => magnify(1.23);
    stage.onwheel = e => { e.preventDefault(); magnify(Math.exp(-0.0018 * e.deltaY)); };
    stage.onpointerdown = e => {
      if (e.target.closest("button, select, [data-hold]")) return;
      stage.setPointerCapture(e.pointerId);
      moved = pointers.size ? 12 : 0;
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
    };
    stage.onpointercancel = stage.onlostpointercapture = e => pointers.delete(e.pointerId);
    stage.onpointerup = e => {
      if (pointers.has(e.pointerId) && moved < 5) tap(e.clientX, e.clientY);
      pointers.delete(e.pointerId);
    };
    stage.onpointermove = e => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      const q = [e.clientX, e.clientY];
      pointers.set(e.pointerId, q);
      if (pointers.size === 2) {
        const other = [...pointers.values()].find(point => point !== q);
        const gap = a => Math.max(9, Math.hypot(a[0] - other[0], a[1] - other[1]));
        magnify(gap(q) / gap(p));
      } else {
        moved += Math.hypot(q[0] - p[0], q[1] - p[1]);
        turn(q[0] - p[0], q[1] - p[1]);
      }
    };
    function key(e) {
      if (e.code.startsWith("Arrow")) {
        e.preventDefault();
        turn(13 * ((e.code === "ArrowRight") - (e.code === "ArrowLeft")),
          13 * ((e.code === "ArrowDown") - (e.code === "ArrowUp")));
      } else if (e.code === "KeyR") $("orient").click();
      else if (e.code === "Equal" || e.code === "Minus") magnify(e.code === "Equal" ? 1.12 : 0.89);
    }
    return { look, key, clear: () => pointers.clear() };
  }

  function lens(body, type, origin) {
    const groups = new Map();
    for (const c of Object.values(cells)) {
      if (!groups.has(c.group)) groups.set(c.group, []);
      groups.get(c.group).push(c);
    }
    body.innerHTML = `
      <div id="lensStage" class="turnStage">
        <div id="proteinPins"></div>${tools(origin)}
      </div>
      <section class="surfaceKey glass">
        <div class="eyebrow">Cell atlas <span id="atlasCount"></span></div>
        <div class="profileNav">
          <button id="prevProfile" aria-label="Previous cell">${icon("up")}</button>
          <select id="profiles" aria-label="Cell profile">${[...groups].map(([group, entries]) =>
            `<optgroup label="${group}">${entries.map(c => `<option value="${c.id}">${c.name}</option>`).join("")}</optgroup>`).join("")}</select>
          <button id="nextProfile" aria-label="Next cell">${icon("up")}</button>
        </div>
        <p id="cellFact"></p>
        ${origin?.contact ? `<button class="small" id="contactMarker">${icon("calls")}${origin.contact.text}</button>` : ""}
        <div class="proteinHeading"><div class="eyebrow">Surface proteins</div><button id="showAll">Show all</button></div>
        <div id="proteinList" role="group" aria-label="Highlight a protein"></div>
        <div id="proteinFact" aria-live="polite">
          <h3 id="proteinName"></h3><p id="proteinDetail"></p>
        </div>
        <small>Drag to turn &middot; Pinch or scroll to zoom. Representative human markers, enlarged and color-coded. Counts are illustrative.</small>
      </section>`;
    const stage = $("lensStage"), select = $("profiles"), list = $("proteinList"), pins = $("proteinPins");
    const state = { active: "", tips: [] }, panel = { time: 0, lens: state, paint };
    const { look, key } = orbit(stage, (x, y) => {
      const near = state.tips.map(o => ({ ...o, distance: Math.hypot(o.x - x, o.y - y) }))
        .sort((a, b) => a.distance - b.distance)[0];
      if (near && near.distance < 30) highlight(near.marker.id);
    });
    function highlight(id) {
      state.active = id;
      const c = cells[type], marker = markers.proteins[id];
      for (const b of list.children) b.setAttribute("aria-pressed", String(b.dataset.protein === id));
      for (const b of pins.children) b.classList.toggle("lit", b.dataset.protein === id);
      $("showAll").disabled = !id;
      $("proteinFact").style.setProperty("--protein", marker ? "#" + marker.color : "var(--mint)");
      const full = $("cellFact").offsetHeight > 0;
      set("proteinName", marker ? `${marker.label} / ${marker.name}` : full ? "Read the membrane" : c.name);
      set("proteinDetail", marker?.detail || (full ?
        "Select a pin or a name in the key. CD numbers identify molecules, not just receptors. Different cell types can share them." : c.description));
    }
    function change(id) {
      type = id;
      const c = cells[id];
      select.value = type;
      set("panelTitle", c.name);
      set("atlasCount", `${String(select.selectedIndex + 1).padStart(2, "0")} / ${select.options.length}`);
      set("cellFact", c.description);
      list.innerHTML = c.markers.map(m => `<button data-protein="${m.id}" style="--protein:#${m.color}">
        <i></i><strong>${m.label}</strong><span>${m.name}</span></button>`).join("");
      pins.innerHTML = c.markers.map(m => `<button class="proteinPin" data-protein="${m.id}" style="--protein:#${m.color}" hidden>
        <i></i><b>${m.label}</b></button>`).join("");
      $("orient").click();
      const match = origin?.contact?.type === type;
      if (origin?.contact) $("contactMarker").hidden = !match;
      highlight(match ? origin.contact.id : "");
    }
    function cycle(step) {
      const n = select.options.length;
      change(select.options[(select.selectedIndex + step + n) % n].value);
    }
    $("nextProfile").onclick = () => cycle(1);
    $("prevProfile").onclick = () => cycle(-1);
    $("showAll").onclick = () => highlight("");
    if (origin?.contact) $("contactMarker").onclick = () => highlight(origin.contact.id);
    select.onchange = () => change(select.value);
    list.onclick = pins.onclick = e => {
      const id = e.target.closest("button")?.dataset.protein;
      if (id) highlight(state.active === id ? "" : id);
    };
    change(type);
    const rand = random(815);
    const dust = Array.from({ length: 650 }, () => [mul(direction(rand), 27 + rand() * 36), 0.05 + 0.48 * rand()]);
    function paint(r, cam) {
      r.ball.push(cam.eye, 289, [0, 0, 0], [1, 1, 1], 9);
      state.tips.length = 0;
      r.specimen(type, [0, 0, 0], 3, [0.22, -0.34, 0.24], 0.53, 0, true);
      for (const [p, size] of dust) r.point(p, size, "abdde6", 0.46);
    }
    function placePins(cam, box) {
      const mid = box.width * 0.5, bottom = box.height - 65, used = [];
      for (const tip of state.tips) Object.assign(tip, cam.project(tip.tip));
      // Prefer an exposed tip near the edge, keeping the same site while
      // turning. Never pull a pin through the opposite side of the cell.
      const ordered = [...pins.children].sort((a, b) => Number(b.dataset.protein === state.active) - Number(a.dataset.protein === state.active));
      for (const el of ordered) {
        let best, score = -Infinity;
        for (const q of state.tips) {
          if (!q.visible || q.marker.id !== el.dataset.protein) continue;
          const x = q.x - box.left, y = q.y - box.top;
          if (x < 6 || x > box.width - 6 || y < 5 || y > bottom + 7) continue;
          const side = x < mid ? -1 : 1;
          const endX = clamp(x + side * Math.min(120, box.width * 0.15), 45, box.width - 45);
          const endY = clamp(y + (y < box.height * 0.47 ? -49 : 49), 18, bottom);
          if (used.some(v => Math.abs(endX - v.endX) < 92 && Math.abs(endY - v.endY) < 38)) continue;
          const merit = Math.abs(mid - x) + 0.4 * Math.abs(box.height / 2 - y) + 26 * q.facing +
            (q.site === el.site ? 48 : 0) - 0.48 * Math.abs(Math.abs(endX - x) - 90);
          if (merit > score) { best = { x, y, endX, endY, site: q.site }; score = merit; }
        }
        el.hidden = !best;
        if (!best) continue;
        used.push(best);
        el.site = best.site;
        el.style.left = `${best.endX}px`;
        el.style.top = `${best.endY}px`;
        const dx = best.x - best.endX, dy = best.y - best.endY;
        const link = el.firstElementChild;
        link.style.width = `${Math.hypot(dx, dy)}px`;
        link.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
      }
    }
    function draw(renderer, world) {
      const box = stage.getBoundingClientRect(), taller = box.height > box.width;
      const pitch = look.pitch - 0.1, frame = basis(look.yaw, pitch);
      const fit = Math.max(1, Math.min(box.width * (taller ? 0.72 : 0.79), (box.height - 54) * 0.83));
      const span = type === "neuron" ? 15 : type === "astro" ? 12 : cells[type].shape === 2 ? 10.5 :
        cells[type].shape === 3 || type === "cilia" || type === "goblet" ? 9 : 7.8;
      const cam = view(mul(frame.forward, -18), look.yaw, pitch, innerWidth, innerHeight,
        360 / Math.PI * Math.atan(innerHeight * span / (36 * fit * look.zoom)),
        { left: box.left, top: box.top, width: box.width, height: box.height - 47 });
      renderer.render(world, cam, { section: panel });
      placePins(cam, box);
    }
    return { draw, origin, key(e) {
      if (e.target.matches("select")) return;
      if (e.code === "BracketRight" || e.code === "BracketLeft") cycle(e.code === "BracketLeft" ? -1 : 1);
      else if (e.code.startsWith("Digit")) highlight(cells[type].markers[+e.code.slice(-1) - 1]?.id || "");
      else key(e);
    } };
  }

  function encounter(body, relay, inspect, chime) {
    const w = relay, scene = relayArt.landscape(w.id), visible = [], held = new Set();
    body.innerHTML = `
      <nav id="journeys" aria-label="Immune encounters" class="glass">
        ${Object.entries(relays.journeys).map(([id, path]) => `<button data-journey="${id}" aria-pressed="${id === w.id}" title="${path.name}">${({ helper: "Helper T", cleanup: "Cleanup", nk: "NK", allergy: "Allergy", thymus: "Thymus", arrival: "Node entry", wound: "Wound", virus: "Interferon", checkpoint: "Checkpoint" })[id] || path.name}</button>`).join("")}
      </nav>
      <div id="relayHeader"><div class="eyebrow" id="relayZone"></div><h2 id="relayTitle"></h2></div>
      <div class="relayTools">
        <button class="round" id="relayReplay" title="Restart encounter" aria-label="Restart encounter">${icon("reset")}</button>
        <button class="round" id="relayPause" title="Pause encounter (P)" aria-label="Pause encounter">${icon("pause")}</button>
      </div>
      <div id="relayStage" class="turnStage" tabindex="-1" aria-label="Orbit the encounter or move the active cell">
        <div id="otherCells"></div>
        <button class="cellPin" id="pilotPin"></button>
        <button class="cellPin" id="partnerPin"></button>
        <button class="cellPin" id="memoryPin" hidden>Memory B cell</button>
        ${tools()}
      </div>
      <section id="relayDock" class="glass">
        <div id="relayProgress"></div>
        <div class="relayTask"><div aria-live="polite"><h3 id="relaySignal"></h3><p id="relayText"></p></div>
          <div class="relayActions">
            <button id="relayOther" title="Try another nearby partner (T)">Other cell <kbd>T</kbd></button>
            <button id="relayScan" title="Scan nearby cells (Q)">Scan <kbd>Q</kbd></button>
            <button id="relaySpare">Spare <kbd>S</kbd></button>
            <button id="relayRecall" class="accent" hidden>Test memory <kbd>T</kbd></button>
            <button id="relayAct" class="accent"></button>
          </div>
        </div>
      </section>
      <div class="relayFoot"><span>Drag to orbit &nbsp; / &nbsp; <b>WASD</b> move &nbsp; / &nbsp; <b>Space C</b> rise, dive</span>
        <button id="relayLens">${icon("cell")} Inspect CD markers <kbd>Z</kbd></button>
        <span>Independent scene &nbsp; / &nbsp; Time and scale compressed</span>
      </div>`;
    const stage = $("relayStage"), pins = $("otherCells"), progress = $("relayProgress");
    let debt = 0, frame, signature = "", last = w.history.length, paused = false;
    const painted = { journey: true, fog: w.path.fog, paint: (r, cam) => relayArt.draw(r, cam, w, scene, visible) };
    const { look, key: turn } = orbit(stage, (x, y) => {
      const hits = [w.pilot, w.target, ...visible].filter(a => cells[a.type] && !a.hidden).map(a => {
        const q = frame.project(a.pos);
        return { type: a.type, depth: q.z, distance: Math.hypot(x - q.x, y - q.y) / (frame.scale * innerHeight * 0.5 * a.radius / q.z) };
      }).filter(h => h.depth > 0 && h.distance < 1.08).sort((a, b) => a.depth - b.depth);
      if (hits.length) inspect(hits[0].type);
    });
    $("relayLens").onclick = $("pilotPin").onclick = () => inspect(w.pilot.type);
    $("partnerPin").onclick = () => { if (cells[w.target.type]) inspect(w.target.type); };
    $("memoryPin").onclick = () => inspect(w.actors.memory.type);
    $("relayReplay").dataset.journey = w.id;
    $("relayPause").onclick = () => {
      paused = !paused;
      $("relayPause").innerHTML = icon(paused ? "play" : "pause");
      $("relayPause").setAttribute("aria-label", paused ? "Resume encounter" : "Pause encounter");
      held.clear();
    };
    function interact(method, spare) {
      if (paused || w.progress || w.moving || w.complete) return;
      w[method](spare);
      chime(w.message || w.read && w.block ? "warn" : w.progress ? "contact" : w.read ? "scan" : "follow");
      if (w.follow) $("orient").click();
      update();
    }
    $("relayOther").onclick = () => interact("nextPartner");
    $("relayScan").onclick = () => interact("sample");
    $("relaySpare").onclick = () => interact("act", true);
    $("relayRecall").onclick = () => {
      if (paused || !w.showFates) return;
      w.recall();
      held.clear();
      $("orient").click();
      stage.focus({ preventScroll: true });
      update();
    };
    $("relayAct").onclick = () => {
      if (paused) $("relayPause").click();
      else if (w.complete) $("relayReplay").click();
      else interact("act");
    };
    function key(e) {
      const { code } = e;
      if (["KeyW", "KeyA", "KeyS", "KeyD", "Space", "KeyC"].includes(code)) {
        if (code === "Space" && e.target.matches("button:focus-visible")) return;
        e.preventDefault();
        if (code === "KeyS" && w.id === "nk" && w.read && !w.progress) {
          if (!e.repeat) $("relaySpare").click();
        } else held.add(code);
      } else if (!e.repeat && code === "KeyP") $("relayPause").click();
      else if (!e.repeat && code === "KeyT") $(w.showFates ? "relayRecall" : "relayOther").click();
      else if (!e.repeat && code === "KeyZ") $("relayLens").click();
      else if (!e.repeat && code === "KeyQ") $("relayScan").click();
      else if (!e.repeat && (code === "KeyE" || code === "KeyF")) $("relayAct").click();
      else turn(e);
    }
    function move() {
      const axis = (a, b) => held.has(a) - held.has(b);
      if (!held.size || !frame) return [0, 0, 0];
      const v = add(mul(frame.forward, axis("KeyW", "KeyS")), mul(frame.right, axis("KeyD", "KeyA")));
      return add(v, [0, axis("Space", "KeyC"), 0]);
    }
    function camera(box) {
      const a = w.pilot, b = w.target, d = sub(b.pos, a.pos), tall = box.width < box.height;
      const close = smooth(24, 7, w.distance);
      const [bearing, elevation] = angles(d);
      const yaw = bearing - (tall ? 0.23 + 0.73 * close : 0.63 + 0.76 * close) + look.yaw;
      const pitch = clamp(elevation - (tall ? 0.47 : 0.21) + look.pitch, -1.5, 1.5);
      const axes = basis(yaw, pitch), subjects = [a, b];
      let center = toward(a.pos, b.pos, 0.4 + 0.1 * close);
      if (w.showFates) {
        subjects.push(w.actors.memory);
        center = toward(center, w.actors.memory.pos, 0.38);
      }
      const fov = 53, focal = 0.5 * innerHeight / Math.tan(fov * Math.PI / 360);
      let range = 0;
      for (const o of subjects) {
        const offset = sub(o.pos, center), radius = o.radius + (cells[o.type]?.shape === 2 ? 2.1 : 1.1);
        const x = Math.abs(dot(offset, axes.right)) + radius, y = Math.abs(dot(offset, axes.up)) + radius;
        const z = dot(offset, axes.forward);
        range = Math.max(range, focal * Math.max(x / (0.45 * box.width), y / (0.42 * box.height)) - z);
      }
      const eye = mad(center, axes.forward, -range / look.zoom);
      painted.focus = subjects.reduce((far, o) => dist(eye, o.pos) > dist(eye, far) ? o.pos : far, a.pos);
      return view(eye, yaw, pitch, innerWidth, innerHeight, fov, box);
    }
    function pin(id, o, box) {
      const el = $(id), p = frame.project(o.pos);
      el.hidden = o.hidden || !p.visible;
      if (el.hidden) return;
      const x = p.x - box.left, y = p.y - box.top;
      const r = frame.scale * innerHeight * 0.5 * o.radius / p.z;
      const below = o === w.pilot || (w.showFates && o === w.target);
      el.classList.toggle("below", below);
      const left = clamp(x, el.offsetWidth / 2 + 2, box.width - el.offsetWidth / 2 - 2);
      const bound = below && Math.abs(left - box.width / 2) < el.offsetWidth / 2 + 73 ? 48 : 0;
      const half = el.offsetHeight / 2 + 2;
      const top = clamp(y + (below ? 1 : -1) * (r + 47), half, box.height - half - bound);
      el.style.left = `${left}px`;
      el.style.top = `${top}px`;
      el.style.setProperty("--lineX", `${clamp(x-left, 16-el.offsetWidth/2, el.offsetWidth/2-16)}px`);
      el.title = o.type === "cargo" ? o.name : `Inspect ${o.name || cells[o.type].name}`;
    }
    function update() {
      const busy = !!w.progress || !!w.moving;
      const text = paused ? "Paused. Orbit the cells, or choose a label to inspect its surface." : w.complete ? w.step.result :
        w.moving ? w.history.at(-1)?.result : w.progress ? w.step.result : w.message || (w.read ? w.reading : w.step.hint);
      const signatureNow = [w.index, w.choice, w.read, w.inRange, w.follow, busy, paused, text, w.complete, !!w.scan].join("|");
      if (signature === signatureNow) return;
      signature = signatureNow;
      set("relayZone", `${w.complete ? "Complete" : `${w.index + 1} / ${w.steps.length}`}  \u00b7  ${w.step.zone}`);
      set("relayTitle", w.complete ? "Encounter complete" : w.step.title);
      const result = w.showFates ? "One B-cell clone, two fates" : w.recalling ? "Two memory cells, two checks" : `${w.history.length} interactions observed`;
      const line = w.complete ? result : w.read && w.block ? "Activation blocked" :
        w.progress || w.read ? w.step.signal : w.moving ? "Following the next cell" :
        w.inRange ? "In range / scan your partner" : w.follow ? "Approaching" : "Your next contact";
      set("relaySignal", line);
      set("relayText", text);
      const performing = w.pilot.type === "plasma" ? "Secreting" : w.remote ? "Signaling" : "In contact";
      const action = paused ? "Resume" : w.complete ? "Replay" : w.moving ? "Moving" : w.progress ? performing :
        w.read ? w.block ? "Try next" : w.step.action : w.inRange ? "Scan" : w.follow ? "Stop" : "Approach";
      const shortcut = paused ? "P" : w.inRange || w.complete ? "E" : "F";
      $("relayAct").innerHTML = `${action} <kbd>${shortcut}</kbd>`;
      $("relayAct").disabled = busy && !paused;
      $("relayRecall").hidden = !w.showFates || paused;
      $("relayAct").classList.toggle("accent", $("relayRecall").hidden);
      if (!w.showFates) $("memoryPin").hidden = true;
      $("relayOther").hidden = w.step.partners.length < 2 || busy || w.complete || paused || w.read && !!w.block;
      $("relayScan").hidden = w.inRange || busy || w.complete || paused;
      $("relaySpare").hidden = !w.read || w.id !== "nk" || busy || paused;
      if (progress.children.length !== w.steps.length) {
        progress.innerHTML = w.steps.map((s, i) => `<span><i></i><b>${i+1}</b> ${s.zone}</span>`).join("");
      }
      for (const [i, s] of [...progress.children].entries()) {
        s.className = i < w.index || w.complete ? "done" : i === w.index ? "now" : "";
      }
      for (const [id, o] of [["pilotPin", w.pilot], ["partnerPin", w.target]]) {
        const el = $(id);
        const featured = w.step.bonds.map(pair => pair[o === w.pilot ? 0 : 1]);
        el.disabled = o.type === "cargo";
        el.style.setProperty("--pin", id === "pilotPin" ? "var(--mint)" : "#ffce82");
        el.innerHTML = `<small>${id === "pilotPin" ? "You" : "Partner"}</small>${o.name || cells[o.type].name}` +
          (cells[o.type] && (w.scan || w.read || w.progress) ? `<span class="cdStrip">${markers.strip(o.type, 3, featured)}</span>` : "");
      }
      pins.replaceChildren();
    }
    function labels(box) {
      if (w.progress || w.complete) return;
      const used = [$("pilotPin"), $("partnerPin"), $("relayHeader"), $("orient").parentElement].map(e => e.getBoundingClientRect());
      // A background cell can project behind either participant even when
      // its label misses both nameplates. Reserve the cell bodies as well.
      for (const o of [w.pilot, w.target]) {
        const p = frame.project(o.pos);
        if (p.z <= 0) continue;
        const r = frame.scale * innerHeight * 0.6 * o.radius / p.z;
        used.push({ left: p.x - r, right: p.x + r, top: p.y - r, bottom: p.y + r });
      }
      let n = 0;
      const seen = new Set([w.pilot.type, w.target.type]);
      for (const a of visible) {
        if (!cells[a.type] || seen.has(a.type) || !w.scan && !["sister", "memory", "plasma"].includes(a.key)) continue;
        const p = frame.project(a.pos), y = p.y - 0.5 * frame.scale * innerHeight * a.radius / p.z - 18;
        if (!p.visible || p.z > 51 || y < box.top + 20 || y > box.bottom - 45 ||
          p.x < box.left + 90 || p.x > box.right - 90 ||
          used.some(q => p.x > q.left - 100 && p.x < q.right + 100 && p.y > q.top - 12 && y < q.bottom + 32)) continue;
        const el = pins.children[n] || pins.appendChild(document.createElement("button"));
        el.className = "tag";
        el.hidden = false;
        el.textContent = a.name || cells[a.type].name;
        el.style.setProperty("--tag", "#" + cells[a.type].color);
        el.style.left = `${p.x - box.left}px`;
        el.style.top = `${y - box.top}px`;
        el.onclick = () => inspect(a.type);
        seen.add(a.type);
        used.push(el.getBoundingClientRect());
        if (++n >= (box.width < 600 ? 2 : 5)) break;
      }
      for (let i = n; i < pins.children.length; i++) pins.children[i].hidden = true;
    }
    function draw(renderer, world, dt) {
      debt += paused ? 0 : dt;
      const command = move();
      while (debt >= 1 / 30) {
        w.advance(1 / 30, command);
        debt -= 1 / 30;
      }
      if (last !== w.history.length) {
        last = w.history.length;
        held.clear();
        $("orient").click();
        chime(w.complete ? "finish" : "enter");
      }
      update();
      const box = stage.getBoundingClientRect();
      frame = camera(box);
      painted.time = w.time;
      painted.scan = !!w.scan;
      renderer.render(world, frame, { section: painted });
      pin("pilotPin", w.pilot, box);
      pin("partnerPin", w.target, box);
      if (w.showFates) pin("memoryPin", w.actors.memory, box);
      labels(box);
      progress.style.setProperty("--fraction", `${Math.round(100 * w.progress)}%`);
    }
    update();
    return { draw, key, relay: w, up: e => held.delete(e.code), clear: () => held.clear() };
  }
  return { lens, encounter, tools, orbit };
})();
