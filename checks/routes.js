"use strict";

// Load space, cases, ecology, meshes, circulation and vasculature in order.
(() => {
  const { V, defaults, sites, circulation, vasculature } = Lumen;
  const { Flight, vessels, beds, startFor, capillaryFor, path, section, point, oxygen } = circulation;
  const check = (ok, message) => { if (!ok) throw Error(message); };
  const names = Object.keys(sites), network = Object.values(vessels);
  const still = [0, 0, 0];
  function advance(f, condition, maxSeconds = 180, command = still) {
    for (let i = 0; i < maxSeconds * 30; i++) {
      if (condition()) return;
      const before = f.player.pos;
      f.step(1 / 30, command);
      check(V.dist(f.player.pos, before) < 9, `Jump or invalid point at ${f.location} ${f.s}`);
      check(f.profile.clearance > 3.4, `Pilot does not fit ${f.location}`);
    }
    throw Error(`Stuck at ${f.location} en route to ${f.goal}`);
  }
  function mesh(m, description) {
    check(m.vertices.length > 0 && !(m.vertices.length % 8) && m.vertices.every(Number.isFinite), description);
    check(m.indices.length > 0 && !(m.indices.length % 3) &&
      m.indices.every(i => i * 8 < m.vertices.length), `Index outside ${description}`);
  }
  for (const cusps of [2, 3]) mesh(vasculature.valve(cusps), "valve");
  for (const n of network) {
    check(n.next.length <= 2 && n.prev.length <= 2 && n.prev.length, `Invalid degree: ${n.name}`);
    for (const goal of names) check(vessels[path(n.id, goal).pop()].site === goal, `No ${goal} from ${n.id}`);
    mesh(vasculature.wall(n), `Nonfinite wall ${n.id}`);
    for (const [i, id] of n.next.entries()) {
      const next = vessels[id], lane = next.prev.indexOf(n.id);
      const a = section(n, n.length, i), b = section(next, 0, lane);
      check(Math.abs(a.rx - b.rx) < 1e-6 && Math.abs(a.ry - b.ry) < 1e-6, `Gap at ${n.id} -> ${id}`);
      const f = new Flight("brain", defaults, n.id);
      f.turn(i);
      check(f.output === id, `Cannot take ${n.id} -> ${id}`);
      check(V.dist(point(f.tile, n.length), point(f.tiles[f.past.length + 1], 0)) < 1e-6, `Disconnected ${id}`);
    }
  }
  for (const n of network.filter(n => n.micro && n.fork)) {
    const flight = new Flight("joint", defaults, n.id);
    const outlet = vessels[vessels[n.next[0]].next[0]];
    const origin = flight.tiles[flight.past.length + 2].origin;
    const other = flight.visibleTiles.find(t => t.n.id === n.next[1]);
    flight.turn(1);
    check(flight.goal === "joint" && flight.routeTo("joint")[1] === other.n.id, `Lost branch at ${n.id}`);
    check(V.dist(other.origin, flight.tiles[flight.past.length + 1].origin) < 1e-6 &&
      V.dist(origin, flight.tiles[flight.past.length + 2].origin) < 1e-6, `Unjoined capillary at ${n.id}`);
    flight.ride();
    advance(flight, () => flight.node === outlet && flight.s >= outlet.start);
    check(flight.history[1][1] === other.n.id && flight.tile.input === 1, "Wrong venule inlet");
  }
  for (const site of names) {
    const lap = Flight.lap(site, defaults, "cd8");
    check(lap.node.material === 2 && lap.node.id === capillaryFor(site), `Not a bed start: ${site}`);
    advance(lap, () => lap.laps > 0);
    const ids = lap.history.map(row => row[1]);
    check(lap.cruise && !lap.stop && ids.slice(-3).join(" ") === "la lv root", `Bad arterial return: ${site}`);
    if (site !== "lung") check(ids.join(" ").includes("ra rv trunk") &&
      ids.indexOf("trunk") < ids.indexOf("rightLung"), `Bypassed pulmonary bed: ${site}`);
    const trip = new Flight(site, defaults);
    trip.ride();
    advance(trip, () => trip.docked);
    check(trip.node.site === site && !trip.cruise && trip.atBed, `Missed ${site}`);
    const p = trip.player.pos;
    trip.step(1 / 30, [0, 0, -1]);
    check(V.dist(trip.player.pos, p) === 0, `Drift at ${site}`);
    trip.ride();
    advance(trip, () => trip.laps > 0);
    const log = trip.history.map(row => row[1]);
    check(log.includes("la") && log.includes("lv") && log.at(-1) === "root", `Missing left heart from ${site}`);
    if (site !== "lung") check(["ra", "rv", "trunk"].every(s => log.includes(s)), `Missing right heart from ${site}`);
    if (site === "gut") check(log.join(" ").includes("smv portal sinus central hepaticV ivcUpper"), "Portal bypass");
    if (site === "brain") check(log.join(" ").includes("corticalVein sagittal transverse sigmoid jugular leftBC svc"), "Cranial drainage");
    if (site === "heart") check(log.join(" ").includes("cardiacVein cs ra"), "Coronary drainage");
    const returning = new Flight(site, defaults, startFor(site, true));
    returning.ride();
    advance(returning, () => returning.docked);
    check(returning.node.site === site && returning.laps === 1, `Bad return to ${site}`);
  }
  for (const id of beds.lung) {
    const n = vessels[id];
    check(oxygen(n, 0) === 0 && oxygen(n, n.end) === 1, "Pulmonary oxygen direction");
  }
  const pulmonary = new Flight("lung", defaults, "trunk", "micro");
  check(pulmonary.role.id === "neutrophil" && !pulmonary.switchTo("pvm") && pulmonary.switchTo("mono"),
    "Carried a resident into blood");
  pulmonary.turn(1);
  check(pulmonary.routeTo("lung")[1] === "leftPA", "Replanning changed sides");
  pulmonary.ride();
  advance(pulmonary, () => pulmonary.docked);
  pulmonary.depart("brain");
  check(pulmonary.node.id === "leftOut" && pulmonary.role.id === "mono" && pulmonary.output === "leftPV" &&
    pulmonary.history.some(row => row[1] === "leftLung"), "Lost the flight at the local handoff");
  const parked = new Flight("liver", { ...defaults, flow: 0 });
  const origin = parked.player.pos;
  parked.ride();
  for (let i = 0; i < 90; i++) parked.step(1 / 30);
  check(V.dist(origin, parked.player.pos) === 0 && !parked.flowTime, "Unpowered drift after flow was disabled");
  advance(parked, () => parked.node.id === "ascending", 10, [0, 0, -1]);
  const steer = new Flight("brain", defaults);
  advance(steer, () => steer.node.id === "coronary", 30, [-0.8, 0.6, -0.8]);
  check(steer.goal === "heart", "Manual branch ignored");
  const late = new Flight("heart", defaults, "cardiac", "mono", false);
  late.ride();
  advance(late, () => late.s > late.node.start + late.node.span * 0.8);
  const here = late.s;
  late.stop = true;
  late.step(1 / 30);
  check(late.docked && late.s >= here, "Turning on stops moved upstream");
  const turn = new Flight("brain", defaults, "arch");
  turn.ride();
  advance(turn, () => !turn.canTurn);
  const before = turn.player.pos;
  turn.plot("gut");
  check(turn.output === "carotid" && V.dist(before, turn.player.pos) === 0, "Reroute reversed a committed fork");
  advance(turn, () => turn.docked);
  check(turn.node.site === "gut" && turn.laps === 1, "Rerouting skipped the return");
  const loop = new Flight("joint", defaults, "root", "mono", false);
  loop.ride();
  advance(loop, () => loop.laps === 2, 320);
  check(!loop.docked && loop.role.id === "mono" && loop.tiles.length <= 8, "Continuous circulation failed");
  print(`PASS: ${network.length} vascular sections, ${network.filter(n => n.fork).length} forks, ${names.length} beds, all returns, reroutes and two uninterrupted laps`);
})();
