"use strict";

Lumen.responseView = (() => {
  const { V, clamp, view, response, circulation } = Lumen;
  const { sub, mad, angles, basis } = V;
  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, "0");
  const icon = id => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const choices = { spare: "Spare", engage: "Engage" };
  const tools = `
    <button id="rejoinResponse" hidden>${icon("health")}Rejoin response</button>
    <div id="responseTools" hidden>
      <button id="goLive" hidden>Go live</button>
      <button id="responseRate" title="Change response speed">1x</button>
      <button id="timeline" title="Review events or restart with a different outcome">${icon("route")}Timeline<span id="missedEvents" hidden></span></button>
    </div>`;

  function open(player, show, dismiss, rejoin) {
    const rail = $("tissueNav"), history = $("responseHistory"), diagram = $("fieldDiagram");
    const stops = response.phases.map((label, i) => {
      const b = document.createElement("button");
      b.dataset.phase = i;
      b.textContent = label;
      b.hidden = true;
      b.onclick = () => select(player.live.log.findIndex(e => e.phase === i));
      rail.append(b);
      return b;
    });
    history.innerHTML = `
      <div class="findHead"><h2>Response timeline</h2>
        <button id="hideTimeline" class="round" aria-label="Close timeline">${icon("close")}</button></div>
      <p id="timelineHelp"></p>
      <div id="responseEvents"></div>
      <label for="responseVariant" class="eyebrow">Compare a new run</label>
      <div class="newResponse">
        <select id="responseVariant">${Object.entries(response.variants).map(([id, name]) =>
          `<option value="${id}">${name}</option>`).join("")}</select>
        <button id="restartResponse" class="accent">${icon("reset")}Restart</button>
      </div>`;
    function select(i) {
      if (!history.hidden) dismiss();
      player.revisit(i);
      rejoin();
    }
    $("goLive").onclick = () => select(player.live.index);
    $("hideTimeline").onclick = dismiss;
    $("restartResponse").onclick = () => {
      player.start($("responseVariant").value);
      dismiss();
      rejoin();
    };
    $("responseRate").onclick = () => {
      player.rate = player.rate === 1 ? 2 : player.rate === 2 ? 0.5 : 1;
      $("responseRate").textContent = player.rate + "x";
    };
    $("timeline").onclick = () => {
      const list = $("responseEvents");
      list.replaceChildren();
      $("timelineHelp").textContent = (player.live.log.some(e => e.away) ?
        "Gold marks events that began while you were away. " : "Review a past event without changing your run. ") +
        "Go live returns to the current event.";
      player.unseen = 0;
      $("missedEvents").hidden = true;
      for (const [i, event] of player.live.log.entries()) {
        const b = document.createElement("button");
        const current = i === player.current.index;
        b.dataset.event = i;
        b.classList.toggle("away", !!event.away);
        b.setAttribute("aria-pressed", current);
        b.innerHTML = `<span>${pad(i + 1)}</span><strong>${event.title}</strong>
          <small>${response.phases[event.phase]} &middot; ${event.actor}${event.choice ?
            ` &middot; Chose ${choices[event.choice]}` : ""}${event.away ? " &middot; Away" : ""}</small>
          ${i === player.live.index ? "<b>Live</b>" : icon("up")}`;
        b.onclick = () => select(i);
        list.append(b);
      }
      $("responseVariant").value = player.live.variant;
      show(history);
      const current = list.children[player.current.index];
      list.scrollTop = current.offsetTop - list.clientHeight / 2;
      current.focus({ preventScroll: true });
    };

    function details() {
      const r = player.current, { stage, index, trace } = r;
      const state = player.review ? "Review" : stage.deferred ? "On hold" :
        r.waiting ? stage.recall ? "Memory" : "End" : player.paused ? "Paused" : "Live";
      const action = player.review ? index + 1 === player.live.index ? "Go live" : "Next event" :
        stage.decision ? choices[stage.decision] : stage.deferred ? "Re-engage" : stage.recall ? "Test recall" :
          !r.waiting ? "Next" : r.variant === "help" ? "Replay" : "Try full run";
      let note = stage.note;
      if (stage.decision) {
        const choice = player.live.log[index].choice;
        note += player.review ? (choice ? ` You chose ${choices[choice]}.` : " The cell acted on its own.") :
          ` Choose Spare (1) or Engage (2)${player.paused ? "." : ", or wait for the cell to act."}`;
      }
      const id = stage.a.clone || stage.b?.clone;
      return [`${state} ${pad(index + 1)}${id ? " / " + id : ""}`, stage.title, note, action, r.waiting ? 1 : trace.progress];
    }
    let last = "";
    function update(following) {
      const r = player.current;
      const key = following ? `${r.phase}/${player.live.phase}/${!!player.review}/${player.decision}/${player.unseen}` : `off/${!!r}`;
      if (last === key) return;
      last = key;
      if (r) {
        $("quickPrefix").textContent = "Rejoin ";
        $("quickResponse").title = "Rejoin immune response (K)";
        $("menuButton").classList.add("tracking");
        $("menuButton").title = "All destinations (U) / Rejoin immune response (K)";
      }
      $("responseTools").hidden = !following;
      $("rejoinResponse").hidden = following || !r;
      $("missedEvents").hidden = !player.unseen;
      $("missedEvents").textContent = `+${player.unseen}`;
      $("otherChoice").hidden = !following || !player.decision;
      $("otherChoice").textContent = choices[player.decision === "spare" ? "engage" : "spare"];
      // Keep Spare to the left of Engage as the suggested action changes.
      $("otherChoice").style.order = player.decision === "spare" ? "1" : "";
      rail.classList.toggle("responseRail", following);
      rail.setAttribute("aria-label", following ? "Response route. Revisit a reached phase" : "Explore a tissue");
      for (const b of rail.querySelectorAll("[data-organ]")) b.hidden = following;
      for (const [i, b] of stops.entries()) {
        b.hidden = !following;
        if (!following) continue;
        b.disabled = i > player.live.phase;
        if (i === r.phase) b.setAttribute("aria-current", "step");
        else b.removeAttribute("aria-current");
      }
      $("goLive").hidden = !player.review;
      $("responseRate").hidden = !!player.review;
    }
    function transport(flight) {
      if (diagram.dataset.leg !== flight.node.id) {
        diagram.dataset.leg = flight.node.id;
        diagram.innerHTML = Lumen.navigation.diagram(flight.route, false);
        $("vesselNow").textContent = flight.location;
        $("vesselNext").textContent = flight.node.site === "airway" ? "Airway wall" : circulation.vessels[flight.output].name;
      }
      Lumen.navigation.locate(diagram, flight);
    }
    return { details, update, transport };
  }

  function flightView(flight, box, look, cutaway) {
    const pos = flight.player.pos;
    const [y, p] = angles(sub(flight.sample(22).center, flight.sample(-9).center));
    const yaw = look.yaw + (cutaway ? 0.15 : y);
    const pitch = clamp(look.pitch + (cutaway ? -1.18 : p), -1.54, 1.54);
    const direction = basis(yaw, pitch).forward;
    const eye = cutaway ? mad(pos, direction, -119 / look.zoom) :
      flight.boom(mad(pos, direction, -Math.min(22, flight.profile.clearance * 2.4)));
    const focal = Math.min(box.width * 0.86, box.height * 1.19) * (cutaway ? 1 : look.zoom);
    return view(eye, yaw, pitch, innerWidth, innerHeight, 360 / Math.PI * Math.atan(innerHeight / (2 * focal)), box);
  }
  return { open, tools, flightView };
})();
