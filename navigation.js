"use strict";

Lumen.navigation = (() => {
  const { sites, clamp, mix, circulation } = Lumen;
  const { vessels, beds, point, path, startFor } = circulation;
  const $ = id => document.getElementById(id);
  function text(el, value) {
    if (el.textContent !== value) el.textContent = value;
  }
  const labels = {
    brain: [271, 33], lung: [49, 126], airway: [51, 74], heart: [306, 146],
    skin: [309, 258], stroma: [49, 180], gut: [57, 284], liver: [55, 232], joint: [300, 344],
    kidney: [312, 204], foot: [290, 410]
  };
  const landmarks = {
    infra: "Mesenteric origin", lowerAorta: "Renal and iliac branches", svcLower: "Azygos junction", ivcUpper: "Hepatic junction", ra: "Tricuspid inflow"
  };
  const areas = {
    root: ["Heart muscle", "Head, arms & trunk"],
    ascending: ["Right arm", "Head & body"],
    arch: ["Brain", "Arm & trunk"],
    distalArch: ["Left arm", "Chest & abdomen"],
    descending: ["Airway", "Abdomen & legs"],
    abdomen: ["Liver", "Intestine & legs"],
    infra: ["Intestine", "Kidney & legs"],
    lowerAorta: ["Kidney", "Legs"],
    popliteal: ["Knee", "Lower leg & foot"],
    trunk: ["Right lung", "Left lung"]
  };
  const facts = {
    artery: "Elastic walls expand with each pressure pulse.",
    vein: "Blood returns toward the heart. It is dark red, not blue.",
    portal: "This vein connects two beds: intestinal capillaries and liver sinusoids.",
    capillary: "Red cells move single file. Oxygen passes into the tissue.",
    sinusoid: "Hepatic arterial and portal blood mix here.",
    right: "The right heart sends oxygen-poor blood to the lungs.",
    left: "The left heart sends oxygen-rich blood to the body.",
    pulmonary: "This artery carries oxygen-poor blood to the lungs.",
    alveolar: "Blood picks up oxygen from the air sacs.",
    pulmonaryVein: "This vein carries oxygen-rich blood to the left atrium."
  };
  const notes = {
    root: "Blood enters the coronary arteries just beyond the aortic valve.",
    arch: "The left common carotid branches between the brachiocephalic trunk and left subclavian artery.",
    coronary: "The left coronary artery supplies heart muscle, not the inside of a chamber.",
    cs: "The coronary sinus empties directly into the right atrium.",
    mca: "This branch of the internal carotid supplies much of the lateral cerebral cortex.",
    cortex: "The perivascular space lies outside the venule, not in the bloodstream.",
    jugular: "Dural sinuses drain into the internal jugular vein through the sigmoid sinus.",
    bronchial: "This artery supplies the airway wall. Gas exchange takes place in a different circuit.",
    bronchialV: "This route carries blood from the right airway wall to the azygos vein.",
    portal: "The portal vein brings intestinal blood to the liver before it reaches the heart.",
    hepaticV: "Hepatic veins drain the liver into the inferior vena cava.",
    renalA: "The left renal artery branches from the abdominal aorta. The kidney is a waypoint here, with no local scene.",
    renalV: "The left renal vein passes in front of the aorta to join the inferior vena cava.",
    tibial: "The anterior tibial artery runs down the front of the lower leg.",
    dorsalis: "The dorsalis pedis artery, its continuation, supplies the top of the foot. The foot is a waypoint with no local scene.",
    dorsalVein: "The dorsal venous arch collects blood from the foot and drains into leg veins.",
    trunk: "The pulmonary trunk divides into right and left pulmonary arteries."
  };
  const describe = n => notes[n.id] || (n.micro && n.fork ? "The arteriole divides. Both channels drain to the same venule." :
    n.micro ? "Two capillaries converge here. Watch the cells spread out in the widening lumen." :
    n.valve === "Venous valve" ?
    "Paired valve leaflets help limit reverse flow in this limb vein." : facts[n.type]);
  const shortName = goal => goal === "brain" ? "Brain" : circulation.goalName(goal);
  const xy = n => `${n.x} ${n.y}`;
  const silhouette = `
    <path class="bodyOutline" d="M180 4C152 4 148 23 153 43Q156 59 168 65L166 76L123 85Q102 88 98 108L83 162Q75 171 72 189L56 230Q43 243 45 257L44 272Q52 279 60 264L69 247L72 227Q96 196 102 172L125 129Q128 153 137 178L132 225Q119 253 128 287L144 351Q142 372 155 411L149 430Q153 437 171 433L174 414L173 355L178 280H182L187 355L186 414L189 433Q207 437 211 430L205 411Q218 372 216 351L232 287Q241 253 228 225L223 178Q232 153 235 129L258 172Q264 196 288 227L291 247L300 264Q308 279 316 272L315 257Q317 243 304 230L288 189Q285 171 277 162L262 108Q258 88 237 85L194 76L192 65Q204 59 207 43C212 23 208 4 180 4Z"/>
    <g class="organs">
      <path d="M180 12C165 5 150 18 158 38Q161 43 180 44Q199 43 202 38C210 18 195 5 180 12ZM180 12V44"/>
      <path d="M151 101C136 94 120 137 125 159Q130 169 154 155L163 132Q165 117 151 101ZM209 101C224 94 240 137 235 159Q230 169 206 155L197 132Q195 117 209 101Z"/>
      <path d="M177 125C149 104 147 150 194 165C228 119 193 105 177 125Z"/>
      <path d="M136 181Q146 166 193 179Q201 184 177 195L138 209Z"/>
      <path d="M151 213C141 220 150 251 159 252H196Q205 252 205 245V215Q205 209 199 209Z"/>
    </g>`;
  const network = Object.values(vessels).map(n => {
    const kind = n.material === 2 ? "bed" : n.material === 1 || n.type === "right" ? "venous" : "arterial";
    return n.next.map(id => `<path class="${kind}" d="M${xy(n)}L${xy(vessels[id])}"/>`).join("");
  }).join("");

  // The large planner and the live locator use the same edges as the flight.
  function diagram(route, large) {
    const first = vessels[route[0]], target = vessels[route[route.length - 1]];
    const leaders = large ? Object.entries(labels).map(([site, [x, y]]) => {
      const n = vessels[beds[site].find(id => route.includes(id)) || beds[site][0]];
      return `<path class="leader" d="M${x} ${y}L${xy(n)}"/><circle class="pin" cx="${n.x}" cy="${n.y}" r="3.2"/>`;
    }).join("") : "";
    const course = `M${route.map(id => xy(vessels[id])).join("L")}`;
    return `<svg viewBox="0 0 360 440" class="bodyMap" aria-hidden="true">
      ${silhouette}<g class="vessels">${network}</g>${leaders}
      <path class="plotted" d="${course}"/>
      ${large ? `<path class="direction" d="${course}"/>` : ""}
      <circle class="terminus" cx="${target.x}" cy="${target.y}" r="8"/>
      <circle class="here" cx="${first.x}" cy="${first.y}" r="${large ? 5 : 12}"/>
    </svg>`;
  }
  function locate(el, trip) {
    const node = trip.node, next = vessels[trip.output], near = el.querySelector(".here");
    // Both branches share the same inlet until the pilot crosses the divider.
    const start = node.fork ? node.end : 0;
    const t = trip.route.length === 1 ? 0 : clamp((trip.s - start) / (node.length - start));
    near.setAttribute("cx", mix(node.x, next.x, t));
    near.setAttribute("cy", mix(node.y, next.y, t));
  }

  function planner(body, world, trip, launch, resume, returnOnly, outflow, lap) {
    let goal = trip?.goal || world.site.id;
    let returning = !!returnOnly, fromBrain = false;
    const links = Object.entries(labels).map(([site, [x, y]]) =>
      `<button data-bed="${site}" style="left:${x / 3.6}%;top:${y / 4.4}%">${shortName(site)}</button>`).join("");
    body.innerHTML = `
      <div class="routePlan">
        <div class="routeFigure">
          <div id="networkMap"></div>
          <div id="bedLinks" role="group" aria-label="Destination">${links}</div>
        </div>
        <div class="course">
          <div class="mapKey"><span>Artery</span><span>Vein</span><span>Course</span></div>
          <div class="eyebrow">Destination</div>
          <h3 id="courseTitle"></h3>
          ${trip ? "" : `<div id="departures" role="group" aria-label="Start from">
            <button data-from="heart">Heart</button><button data-from="vein">Venous return</button><button data-from="brain">Brain</button></div>`}
          <p id="courseDetail"></p>
          <ol id="itinerary" aria-label="Vessels in flow order" tabindex="0"></ol>
          <label class="courseStop"><input type="checkbox" id="interrupt" ${trip && !trip.stop ? "" : "checked"}>Stop at the selected tissue or waypoint</label>
          <div class="buttonRow"><button id="sail" class="accent"><svg><use href="#i-follow"/></svg><span></span></button>
          ${trip ? `<button id="backToSite"></button>` : ""}</div>
          <button id="startLap"><svg><use href="#i-loop"/></svg><span></span></button>
        </div>
      </div>
      <p class="routeNote">Front view. White marks ${trip ? "your position" : "the start"}. Cells are enlarged, lengths and travel times compressed. Foot and Kidney are fixed teaching waypoints with no local scene. ${trip ?
        "Changing course follows the flow, even if that means another lap." : "Your local case pauses. Resident cells stay in tissue."}</p>`;
    function refresh() {
      const start = fromBrain ? circulation.capillaryFor("brain") : returning ? outflow || startFor(world.site.id, true) : startFor(goal);
      const route = trip ? trip.routeTo(goal) : path(start, goal);
      const target = vessels[route[route.length - 1]];
      $("networkMap").innerHTML = diagram(route, true);
      if (trip) locate($("networkMap"), trip);
      for (const b of $("bedLinks").children) b.setAttribute("aria-pressed", String(goal === b.dataset.bed));
      if (!trip) for (const b of $("departures").children) b.setAttribute("aria-pressed", String(b.dataset.from === (fromBrain ? "brain" : returning ? "vein" : "heart")));
      text($("courseTitle"), shortName(goal));
      text($("startLap").querySelector("span"), `New lap from ${vessels[circulation.capillaryFor(goal)].name.toLowerCase()}`);
      const origin = vessels[route[0]].name;
      const via = route.includes("trunk") && route.includes("root", 1) ? " via the lungs and back through the aorta" :
        route.includes("cs") && goal === "lung" ? " via coronary return" : "";
      const leg = route.length === 1 ? `At ${target.name.toLowerCase()}.` :
        `${origin} to ${target.name.toLowerCase()}${via}.`;
      text($("courseDetail"), `${leg} ${goal === world.site.id ? `Case: ${world.case.name}.` : sites[goal] ? "Choose a local case on arrival." : "Fixed waypoint, no local scene."}`);
      const enter = trip?.docked && trip.node.site === goal && $("interrupt").checked;
      text($("sail").querySelector("span"), enter ? `Enter ${shortName(goal)}` : trip ? "Follow course" : "Enter circulation");
      if (trip) {
        const paused = world.started || !world.inside;
        text($("backToSite"), paused ? `Resume ${shortName(world.site.id)}` : `Skip to ${shortName(goal)}`);
        $("backToSite").hidden = !paused && (enter || !sites[goal]);
        $("backToSite").onclick = () => resume(paused ? world.site.id : goal);
      }
      $("itinerary").innerHTML = route.map(id => {
        const n = vessels[id];
        return `<li>${n.name}${landmarks[id] ? ` / ${landmarks[id]}` : ""}${n.valve ? `<small>${n.valve}</small>` : ""}</li>`;
      }).join("") + `<li class="afterStop">Then ${vessels[target.next[0]].name.toLowerCase()}</li>`;
      $("itinerary").scrollTop = 0;
    }
    $("bedLinks").onclick = event => {
      const site = event.target.closest("[data-bed]")?.dataset.bed;
      if (site) { goal = site; refresh(); }
    };
    $("interrupt").onchange = refresh;
    if (!trip) $("departures").onclick = event => {
      const from = event.target.closest("[data-from]")?.dataset.from;
      if (from) { returning = from === "vein"; fromBrain = from === "brain"; refresh(); }
    };
    $("sail").onclick = () => launch(goal, returning, $("interrupt").checked, fromBrain ? "brain" : undefined);
    $("startLap").onclick = () => lap(goal);
    refresh();
  }

  function signs(trip, cam, god) {
    const box = $("branches");
    box.hidden = !trip.canTurn || god;
    if (box.hidden) return;
    const n = trip.node, width = cam.width;
    const span = Math.min(203, width * 0.47);
    for (const [i, button] of [...box.children].entries()) {
      const q = cam.project(point(trip.tile, n.end + n.fork.length * 0.68, i));
      const fallback = !q.visible || q.y < cam.height * 0.22 || q.y > cam.height * 0.74;
      const x = fallback ? width * (i ? 0.75 : 0.25) : q.x;
      const y = fallback ? cam.height * 0.54 : q.y;
      const anchor = clamp(x, span / 2 + 4, width - span / 2 - 4);
      const label = i ? Math.max(width / 2 + span / 2 + 2, anchor) : Math.min(width / 2 - span / 2 - 2, anchor);
      const lift = clamp(cam.height * 0.44 * cam.scale * n.fork.radii[i] / Math.max(1, q.z), 36, cam.height * 0.16);
      button.style.left = `${label}px`;
      button.style.top = `${Math.max(cam.height * 0.34, y - lift)}px`;
      button.style.setProperty("--tip", `${clamp(x - label, -span / 2 + 9, span / 2 - 9)}px`);
      button.style.setProperty("--stem", `${lift}px`);
      button.setAttribute("aria-pressed", String(i === trip.tile.output));
      text(button.querySelector("strong"), n.micro ? `Capillary ${i ? "B" : "A"}` : vessels[n.next[i]].name);
      text(button.querySelector("small"), n.micro ? "Same venous outlet" : areas[n.id][i]);
    }
  }
  function readout(trip) {
    const n = trip.node;
    const opening = n.id === "root" && !trip.laps && !trip.cruise && trip.s === 42 && trip.stop;
    $("fieldTrips").hidden = !opening;
    $("flowRail").hidden = trip.stop;
    if (!trip.stop) {
      const stage = ["pulmonary", "alveolar", "pulmonaryVein"].includes(n.type) ? 3 :
        n.type === "right" ? 2 : n.type === "left" ? 4 : n.material === 2 ? 0 : n.material === 1 ? 1 : 5;
      for (const [i, el] of [...$("flowRail").children].entries()) {
        if (i === stage) el.setAttribute("aria-current", "step");
        else el.removeAttribute("aria-current");
      }
    }
    const oxygen = n.material === 2 ? (n.type === "alveolar" ? "Taking up oxygen" :
      n.type === "sinusoid" ? "Mixing" : "Releasing oxygen") : trip.oxygen ? "O\u2082 rich" : "O\u2082 poor";
    text($("location"), n.type === "portal" ? "Portal system" : n.material === 3 ? "Heart" :
      ["pulmonary", "pulmonaryVein", "alveolar"].includes(n.type) ? "Pulmonary circuit" : "Systemic circuit");
    text($("caseName"), n.kind);
    text($("phaseNumber"), oxygen);
    text($("goalTitle"), n.name);
    const step = trip.docked ? n.site ? "Enter the local vessel or continue downstream." : "Waypoint reached. Continue downstream." :
      !trip.params.flow ? "Flow is off. Move manually or raise flow in God mode." :
      trip.atBed ? "Enter this site now, or stay in the current." :
      trip.canTurn ? n.micro ? describe(n) : "Choose a branch or follow the marked course." :
      n.valve && trip.s < n.valveAt ? `Pass through the ${n.valve.toLowerCase()}.` : describe(n);
    text($("instruction"), step);
    $("caseHint").hidden = !trip.canTurn && !trip.scanLeft && !n.twin;
    text($("caseHint"), trip.scanLeft ? (step === describe(n) ? `Next: ${vessels[trip.output].name}` : describe(n)) :
      n.twin ? `Channel ${n.channel ? "B" : "A"}  /  Single file  /  G for cutaway` :
      "Steer left or right, or tap a vessel");
    $("follow").hidden = false;
    $("follow").classList.toggle("accent", !trip.cruise && !trip.atBed);
    $("follow").classList.toggle("active", trip.cruise);
    text($("follow").querySelector("span"), trip.docked ? "Continue" : trip.cruise ? "Hold position" : "Ride flow");
    $("use").hidden = !trip.atBed;
    text($("use").querySelector("span"), "Enter " + (n.site ? shortName(n.site) : "site"));
    $("scan").classList.toggle("active", trip.scanLeft > 0);
    text($("scan").querySelector("span"), trip.scanLeft ? `Scan ${Math.ceil(trip.scanLeft)}s` : "Scan");
    const map = $("miniMap"), key = trip.route.join("/");
    if (map.dataset.route !== key) {
      map.innerHTML = diagram(trip.route, false);
      map.dataset.route = key;
    }
    locate(map, trip);
    text($("destinationLabel"), trip.stop ? "Course" : "Loop");
    // trip.route is replanned from the current vessel, so it shrinks as the pilot advances.
    const left = trip.route.length - 1;
    text($("destinationName"), left > 0 ? `${shortName(trip.goal)} / ${left} ${left === 1 ? "vessel" : "vessels"} to go` : shortName(trip.goal));
    text($("flowState"), trip.docked ? n.site ? "At site" : "At waypoint" : trip.cruise && trip.params.flow ? "Riding flow" : trip.speed > 1 ? "Manual" : "Holding");
    text($("nextLabel"), n.valve && trip.s < n.valveAt ? n.valve : "Up next");
    const next = vessels[trip.output];
    text($("nextVessel"), next.name === n.name ? landmarks[next.id] : next.name);
    $("vesselProgress").style.transform = `scaleX(${trip.s / n.length})`;
  }
  function pulse(trip) {
    const y = beat => 82 - trip.flowAt(beat) * 0.5;
    const curve = Array.from({ length: 127 }, (_, i) => `${4 + 2 * i},${y(i / 63).toFixed(2)}`);
    $("flowCurve").setAttribute("points", curve.join(" "));
    $("flowDot").setAttribute("cx", 4 + 126 * (trip.beat % 2));
    $("flowDot").setAttribute("cy", y(trip.beat));
    text($("flowValue"), `${trip.current.toFixed(1)} model units/s`);
  }

  function menu(active, world, trip, relay, player) {
    const dialog = $("destinations"), run = player.live, pilot = trip || world;
    text($("pilotLink"), trip ? "Resume flight" : world.outcome ? "Case report" : "Resume case");
    text($("pilotDetail"), `${pilot.location} / ${pilot.role.name}`);
    text($("encounterDetail"), relay ? `Resume: ${relay.path.name}` : "Nine guided interactions");
    text($("responseLink"), run ? "Rejoin response" : "Follow immune response");
    if (run) {
      const event = run.log.at(-1);
      const state = run.stage.deferred ? "On hold" : run.waiting ? run.stage.recall ? "Memory" : "Complete" :
        player.paused ? "Paused" : "Live";
      text($("responseDetail"), `${state} / ${event.actor} / ${event.title}${player.unseen ? ` / +${player.unseen} new` : ""}`);
    }
    $("responsePath").innerHTML = Lumen.response.phases.map((name, i) =>
      `<span${i === run?.phase ? ' aria-current="step"' : i < run?.phase ? ' class="past"' : ""}>${name}</span>`).join("");
    for (const b of dialog.querySelectorAll("[data-go]")) {
      if (b.dataset.go === active) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    }
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  return { menu, planner, signs, readout, describe, pulse, diagram, locate, areas };
})();
