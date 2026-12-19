/* Wildbound run, map, and tactical combat engine. */
(function (global) {
  const D = global.WBData;
  const COLS = 6;
  const ROWS = 4;
  const SAVE_KEY = "wildbound-run-v1";

  let rngState = 1;
  function seedRng(n) {
    rngState = (n >>> 0) || 1;
  }
  function rand() {
    rngState |= 0;
    rngState = (rngState + 0x6d2b79f5) | 0;
    let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function irand(n) { return Math.floor(rand() * n); }
  function pick(arr) { return arr[irand(arr.length)]; }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = irand(i + 1);
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }
  function uid(prefix) {
    return prefix + "-" + Math.floor(rand() * 1e9).toString(36);
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function hasRelic(run, id) {
    return run.relics.indexOf(id) !== -1;
  }

  function monsterMaxHp(run, def) {
    let hp = def.hp;
    if (hasRelic(run, "stone_idol")) hp += 6;
    return hp;
  }

  function makeSquadMember(run, monsterId) {
    const def = D.MONSTERS[monsterId];
    const maxHp = monsterMaxHp(run, def);
    return {
      uid: uid("sq"),
      monsterId,
      hp: maxHp,
      maxHp,
      fainted: false
    };
  }

  function makeCardInst(cardId, upgraded) {
    return { uid: uid("cd"), cardId, upgraded: !!upgraded };
  }

  function cardDef(inst) {
    const base = D.CARDS[inst.cardId];
    if (!inst.upgraded) return base;
    const c = Object.assign({}, base);
    if (c.dmg) c.dmg += 3;
    if (c.armour) c.armour += 3;
    if (c.heal) c.heal += 2;
    if (c.bonus) c.bonus += 0.08;
    if (c.cost > 0 && !c.dmg && !c.armour && !c.heal) c.cost -= 1;
    c.name = base.name + "+";
    c.text = base.text + " Upgraded.";
    return c;
  }

  function newRun(seed) {
    seedRng(seed == null ? (Date.now() % 1e9) : seed);
    return {
      seed: rngState,
      screen: "title",
      starter: null,
      squad: [],
      active: 0,
      deck: [],
      relics: [],
      map: null,
      nodeId: null,
      path: [],
      battle: null,
      reward: null,
      camp: null,
      shrine: null,
      log: [],
      muted: false,
      wins: 0,
      captures: 0
    };
  }

  function startRun(run, starterId) {
    const def = D.MONSTERS[starterId];
    if (!def || def.role !== "starter") return run;
    run.starter = starterId;
    run.squad = [makeSquadMember(run, starterId)];
    run.active = 0;
    run.deck = D.SHARED_STARTER_DECK.concat(def.cards).map((id) => makeCardInst(id, false));
    run.relics = [];
    run.map = generateMap();
    run.nodeId = null;
    run.path = [];
    run.screen = "map";
    run.battle = null;
    run.reward = null;
    run.log = ["You bound " + def.name + " and stepped onto the wild road."];
    save(run);
    return run;
  }

  function generateMap() {
    const rows = [];
    const rowTypes = [
      ["battle", "battle", "battle"],
      ["battle", "battle", "shrine"],
      ["battle", "camp", "battle"],
      ["elite", "battle", "battle"],
      ["battle", "shrine", "battle"],
      ["camp", "battle", "elite"],
      ["battle", "battle", "shrine"],
      ["elite", "camp", "battle"],
      ["boss"]
    ];
    for (let r = 0; r < rowTypes.length; r++) {
      const types = rowTypes[r];
      const nodes = types.map((type, i) => ({
        id: "n" + r + "-" + i,
        row: r,
        col: types.length === 1 ? 1 : i,
        type,
        next: []
      }));
      rows.push(nodes);
    }
    for (let r = 0; r < rows.length - 1; r++) {
      const a = rows[r];
      const b = rows[r + 1];
      a.forEach((node, i) => {
        if (b.length === 1) {
          node.next = [b[0].id];
        } else {
          const links = new Set();
          links.add(b[Math.min(i, b.length - 1)].id);
          if (i + 1 < b.length) links.add(b[i + 1].id);
          if (i > 0) links.add(b[i - 1].id);
          node.next = Array.from(links);
        }
      });
      b.forEach((node) => {
        const incoming = a.some((n) => n.next.indexOf(node.id) !== -1);
        if (!incoming) a[irand(a.length)].next.push(node.id);
      });
    }
    return { rows, cols: 3 };
  }

  function findNode(map, id) {
    for (let r = 0; r < map.rows.length; r++) {
      for (let i = 0; i < map.rows[r].length; i++) {
        if (map.rows[r][i].id === id) return map.rows[r][i];
      }
    }
    return null;
  }

  function availableNodes(run) {
    if (!run.map) return [];
    if (!run.nodeId) return run.map.rows[0].map((n) => n.id);
    const cur = findNode(run.map, run.nodeId);
    return cur ? cur.next.slice() : [];
  }

  function key(x, y) { return x + "," + y; }
  function inBounds(x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS; }
  function cheby(a, b) { return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)); }
  function manh(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }

  function tileAt(battle, x, y) {
    return battle.tiles[y][x];
  }

  function unitAt(battle, x, y) {
    if (battle.player.x === x && battle.player.y === y && battle.player.hp > 0) return battle.player;
    return battle.enemies.find((e) => e.hp > 0 && e.x === x && e.y === y) || null;
  }

  function occupied(battle, x, y, ignoreId) {
    if (tileAt(battle, x, y).terrain === "pillar") return true;
    const u = unitAt(battle, x, y);
    if (!u) return false;
    if (ignoreId && u.id === ignoreId) return false;
    return true;
  }

  function losClear(battle, a, b) {
    const dx = Math.sign(b.x - a.x);
    const dy = Math.sign(b.y - a.y);
    let x = a.x + dx;
    let y = a.y + dy;
    while (x !== b.x || y !== b.y) {
      if (!inBounds(x, y)) return false;
      if (tileAt(battle, x, y).terrain === "pillar") return false;
      x += dx;
      y += dy;
    }
    return true;
  }

  function generateTiles() {
    const tiles = [];
    for (let y = 0; y < ROWS; y++) {
      const row = [];
      for (let x = 0; x < COLS; x++) row.push({ x, y, terrain: "plain", burn: 0 });
      tiles.push(row);
    }
    const spots = [];
    for (let y = 0; y < ROWS; y++) for (let x = 1; x < COLS - 1; x++) spots.push({ x, y });
    const shuffled = shuffle(spots);
    shuffled.slice(0, 4).forEach((p) => { tiles[p.y][p.x].terrain = "grass"; });
    shuffled.slice(4, 6).forEach((p) => { tiles[p.y][p.x].terrain = "vent"; });
    shuffled.slice(6, 8).forEach((p) => { tiles[p.y][p.x].terrain = "pillar"; });
    tiles[1][0].terrain = "plain";
    tiles[2][0].terrain = "plain";
    return tiles;
  }

  function emptySpawn(battle, preferRight) {
    const xs = preferRight ? [5, 4, 3, 2] : [0, 1, 2];
    const order = [];
    xs.forEach((x) => {
      for (let y = 0; y < ROWS; y++) order.push({ x, y });
    });
    for (let i = 0; i < order.length; i++) {
      const p = order[i];
      if (!occupied(battle, p.x, p.y) && tileAt(battle, p.x, p.y).terrain !== "pillar") return p;
    }
    return { x: 5, y: 0 };
  }

  function makeEnemy(run, monsterId, battle, eliteScale) {
    const def = D.MONSTERS[monsterId];
    const spawn = emptySpawn(battle, true);
    const hp = Math.round(def.hp * (eliteScale || 1));
    return {
      id: uid("en"),
      monsterId,
      name: def.name,
      element: def.element,
      x: spawn.x,
      y: spawn.y,
      hp,
      maxHp: hp,
      armour: def.trait.id === "pebblehide" ? 4 : 0,
      atk: def.atk,
      statuses: {},
      intent: null,
      trait: def.trait
    };
  }

  function encounterFor(node, run) {
    if (node.type === "boss") return { kind: "boss", ids: ["cinderwyrm", pick(["ashwing", "sparkmite"])] };
    if (node.type === "elite") return { kind: "elite", ids: [pick(D.ELITE_POOL), pick(D.WILD_POOL)] };
    const n = run.wins < 2 ? 1 : (rand() < 0.45 ? 2 : 1);
    const ids = [];
    for (let i = 0; i < n; i++) ids.push(pick(D.WILD_POOL));
    return { kind: "wild", ids };
  }

  function livingSquad(run) {
    return run.squad.filter((s) => !s.fainted && s.hp > 0);
  }

  function activeMember(run) {
    return run.squad[run.active];
  }

  function syncActiveFromBattle(run) {
    const m = activeMember(run);
    if (!m || !run.battle) return;
    m.hp = Math.max(0, run.battle.player.hp);
    m.fainted = m.hp <= 0;
  }

  function loadActiveIntoBattle(run) {
    const m = activeMember(run);
    const def = D.MONSTERS[m.monsterId];
    const b = run.battle;
    b.player.monsterId = m.monsterId;
    b.player.name = def.name;
    b.player.element = def.element;
    b.player.hp = m.hp;
    b.player.maxHp = m.maxHp;
    b.player.trait = def.trait;
    b.player.squadUid = m.uid;
  }

  function startBattle(run, node) {
    const enc = encounterFor(node, run);
    const battle = {
      kind: enc.kind,
      tiles: generateTiles(),
      player: {
        id: "player",
        x: 0,
        y: 1,
        armour: 0,
        statuses: {},
        firstHitUsed: false
      },
      enemies: [],
      energy: 3,
      maxEnergy: 3,
      drawPile: shuffle(run.deck.map((c) => c.uid)),
      discard: [],
      hand: [],
      exhaust: [],
      turn: 1,
      phase: "player",
      selected: null,
      pendingTag: false,
      swappedThisTurn: false,
      freeSwapUsed: false,
      freeCaptureUsed: false,
      freeMoveUsed: false,
      captured: [],
      defeated: [],
      fx: [],
      log: [],
      over: false,
      victory: false
    };
    run.battle = battle;
    loadActiveIntoBattle(run);
    if (hasRelic(run, "thorn_crown")) battle.player.armour += 4;
    enc.ids.forEach((id) => {
      battle.enemies.push(makeEnemy(run, id, battle, enc.kind === "boss" && id === "cinderwyrm" ? 1 : 1));
    });
    battle.enemies.forEach((e) => rollIntent(run, e));
    startPlayerTurn(run, true);
    run.screen = "battle";
    run.pendingCapture = null;
    battle.log.push("A wild hunt begins.");
    save(run);
    return run;
  }

  function drawCards(run, n) {
    const b = run.battle;
    for (let i = 0; i < n; i++) {
      if (!b.drawPile.length) {
        if (!b.discard.length) break;
        b.drawPile = shuffle(b.discard);
        b.discard = [];
      }
      b.hand.push(b.drawPile.pop());
    }
  }

  function startPlayerTurn(run, first) {
    const b = run.battle;
    b.phase = "player";
    b.energy = b.maxEnergy;
    b.swappedThisTurn = false;
    b.freeMoveUsed = false;
    b.selected = null;
    b.pendingTag = false;
    const drawN = 5 + (hasRelic(run, "storm_coil") ? 1 : 0);
    if (!first) {
      b.hand.forEach((uid) => b.discard.push(uid));
      b.hand = [];
    }
    drawCards(run, drawN);
    const m = D.MONSTERS[b.player.monsterId];
    if (m.trait.id === "dewdrops" && b.player.hp > 0) {
      b.player.hp = Math.min(b.player.maxHp, b.player.hp + 1);
    }
    syncActiveFromBattle(run);
  }

  function tickStatusesOn(unit, battle, isPlayer) {
    if (unit.statuses.burn) {
      dealRaw(unit, 2, battle, "Burn");
      unit.statuses.burn -= 1;
      if (unit.statuses.burn <= 0) delete unit.statuses.burn;
    }
  }

  function findCardInst(run, cardUid) {
    return run.deck.find((c) => c.uid === cardUid) ||
      (run.battle && run.battle._tmp && run.battle._tmp[cardUid]) ||
      null;
  }

  function instByUid(run, cardUid) {
    const fromDeck = run.deck.find((c) => c.uid === cardUid);
    if (fromDeck) return fromDeck;
    return { uid: cardUid, cardId: "step", upgraded: false };
  }

  function cardCost(run, inst) {
    const b = run.battle;
    const def = cardDef(inst);
    let cost = def.cost;
    if (def.kind === "capture" && hasRelic(run, "lucky_seal") && !b.freeCaptureUsed) cost = 0;
    if ((def.range === "move1" || def.range === "move2") &&
        D.MONSTERS[b.player.monsterId].trait.id === "slipstream" && !b.freeMoveUsed) cost = 0;
    return cost;
  }

  function reachable(battle, from, steps, ignoreId) {
    const out = [];
    const seen = {};
    const q = [{ x: from.x, y: from.y, d: 0 }];
    seen[key(from.x, from.y)] = true;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    while (q.length) {
      const cur = q.shift();
      if (cur.d > 0) out.push({ x: cur.x, y: cur.y });
      if (cur.d === steps) continue;
      dirs.forEach((d) => {
        const nx = cur.x + d[0];
        const ny = cur.y + d[1];
        if (!inBounds(nx, ny) || seen[key(nx, ny)]) return;
        if (occupied(battle, nx, ny, ignoreId)) return;
        seen[key(nx, ny)] = true;
        q.push({ x: nx, y: ny, d: cur.d + 1 });
      });
    }
    return out;
  }

  function enemiesInRange(battle, range) {
    const p = battle.player;
    return battle.enemies.filter((e) => {
      if (e.hp <= 0) return false;
      if (range === "melee") return cheby(p, e) === 1;
      if (range === "ranged") return cheby(p, e) >= 1 && cheby(p, e) <= 3 && losClear(battle, p, e);
      if (range === "line") {
        const aligned = p.x === e.x || p.y === e.y;
        return aligned && losClear(battle, p, e) && cheby(p, e) >= 1;
      }
      if (range === "diag") {
        const dx = Math.abs(p.x - e.x);
        const dy = Math.abs(p.y - e.y);
        return dx === dy && dx >= 1 && losClear(battle, p, e);
      }
      if (range === "aoe") return cheby(p, e) === 1;
      if (range === "capture") return cheby(p, e) <= 2;
      if (range === "capture3") return cheby(p, e) <= 3;
      return false;
    });
  }

  function validTargets(run, inst) {
    const b = run.battle;
    const def = cardDef(inst);
    const chill = b.player.statuses.chill ? 1 : 0;
    if (def.range === "self") return [{ x: b.player.x, y: b.player.y, self: true }];
    if (def.range === "move1") return reachable(b, b.player, Math.max(0, 1 - chill), b.player.id);
    if (def.range === "move2") return reachable(b, b.player, Math.max(0, 2 - chill), b.player.id);
    if (def.kind === "tag") return [{ x: b.player.x, y: b.player.y, self: true }];
    return enemiesInRange(b, def.range).map((e) => ({ x: e.x, y: e.y, enemyId: e.id }));
  }

  function captureOdds(run, enemy, inst) {
    if (!enemy || enemy.hp <= 0) return 0;
    const def = inst ? cardDef(inst) : D.CARDS.capture_seal;
    const hpFactor = 1 - enemy.hp / enemy.maxHp;
    let odds = 0.12 + hpFactor * 0.58;
    ["burn", "chill", "shock", "blight"].forEach((s) => {
      if (enemy.statuses[s]) odds += 0.1;
    });
    const tile = tileAt(run.battle, enemy.x, enemy.y);
    if (tile.terrain === "grass") odds += 0.08;
    if (hasRelic(run, "binding_charm")) odds += 0.12;
    if (hasRelic(run, "blight_vial") && enemy.statuses.blight) odds += 0.18;
    if (def.bonus) odds += def.bonus;
    if (D.MONSTERS[enemy.monsterId].role === "elite") odds -= 0.12;
    if (D.MONSTERS[enemy.monsterId].role === "boss") odds -= 0.28;
    return Math.max(0.05, Math.min(0.95, odds));
  }

  function applyStatus(unit, status) {
    if (!status) return;
    unit.statuses[status] = (unit.statuses[status] || 0) + (status === "burn" ? 2 : 2);
  }

  function dealRaw(unit, amount, battle, label) {
    let dmg = amount;
    if (unit.armour) {
      const soak = Math.min(unit.armour, dmg);
      unit.armour -= soak;
      dmg -= soak;
    }
    unit.hp = Math.max(0, unit.hp - dmg);
    battle.fx.push({ type: "dmg", x: unit.x, y: unit.y, amount: dmg || amount, label: label || "" });
    return dmg;
  }

  function dealAttack(run, attacker, target, base, element, status) {
    const b = run.battle;
    let dmg = base;
    if (element === "ember" && hasRelic(run, "ember_heart") && attacker.id === "player") dmg += 2;
    if (attacker.statuses && attacker.statuses.blight) dmg = Math.max(1, dmg - 2);
    const mult = D.matchup(element, target.element);
    dmg = Math.round(dmg * mult);
    if (target.statuses.shock) {
      dmg += 3;
      delete target.statuses.shock;
    }
    if (target.trait && target.trait.id === "bedrock") dmg = Math.max(1, dmg - 2);
    const dealt = dealRaw(target, dmg, b, mult > 1 ? "Super" : "");
    if (mult > 1) b.fx.push({ type: "super", x: target.x, y: target.y });
    b.fx.push({ type: "hit", x: target.x, y: target.y });
    b.fx.push({ type: "lunge", x: attacker.x, y: attacker.y, tx: target.x, ty: target.y });
    if (status) applyStatus(target, status);
    if (element === "tide" && hasRelic(run, "tide_pearl") && attacker.id === "player") applyStatus(target, "chill");
    if (attacker.id === "player") {
      const trait = D.MONSTERS[attacker.monsterId].trait.id;
      if (!b.player.firstHitUsed && trait === "kindling") { applyStatus(target, "burn"); b.player.firstHitUsed = true; }
      if (!b.player.firstHitUsed && trait === "undertow") { applyStatus(target, "chill"); b.player.firstHitUsed = true; }
      if (trait === "rime") applyStatus(target, "chill");
    }
    if (target.id === "player") {
      const et = target.trait && target.trait.id;
      if (attacker.trait && attacker.trait.id === "nightbloom") applyStatus(target, "blight");
    } else {
      if (target.trait && target.trait.id === "staticcoat" && cheby(attacker, target) === 1) applyStatus(attacker, "shock");
      if (target.trait && target.trait.id === "sporeveil") applyStatus(attacker, "blight");
    }
    return { dmg: dealt, mult };
  }

  function afterMove(run, from) {
    const b = run.battle;
    const tile = tileAt(b, from.x, from.y);
    if (D.MONSTERS[b.player.monsterId].trait.id === "cinderdust") tile.burn = 2;
  }

  function movePlayer(run, x, y) {
    const b = run.battle;
    const from = { x: b.player.x, y: b.player.y };
    b.player.x = x;
    b.player.y = y;
    afterMove(run, from);
    b.fx.push({ type: "move", x, y });
  }

  function gainArmour(run, unit, n) {
    unit.armour = (unit.armour || 0) + n;
    if (unit.id === "player" && D.MONSTERS[unit.monsterId].trait.id === "sunbask") {
      unit.hp = Math.min(unit.maxHp, unit.hp + 2);
    }
  }

  function harvestCard(run, monsterId) {
    const def = D.MONSTERS[monsterId];
    const id = pick(def.cards);
    run.deck.push(makeCardInst(id, false));
    return id;
  }

  function addToSquad(run, monsterId) {
    const member = makeSquadMember(run, monsterId);
    run.squad.push(member);
    const def = D.MONSTERS[monsterId];
    def.cards.forEach((cid) => run.deck.push(makeCardInst(cid, false)));
    run.captures += 1;
    return member;
  }

  function removeEnemy(battle, enemy) {
    enemy.hp = 0;
  }

  function checkBattleEnd(run) {
    const b = run.battle;
    const live = b.enemies.filter((e) => e.hp > 0);
    if (!live.length) {
      b.over = true;
      b.victory = true;
      b.phase = "done";
      syncActiveFromBattle(run);
      run.wins += 1;
      if (run.pendingCapture) run.screen = "capture";
      else openReward(run);
      return true;
    }
    if (b.player.hp <= 0) {
      syncActiveFromBattle(run);
      const next = run.squad.findIndex((s, i) => i !== run.active && !s.fainted && s.hp > 0);
      if (next === -1) {
        b.over = true;
        b.victory = false;
        b.phase = "done";
        run.screen = "defeat";
        save(run);
        return true;
      }
      run.active = next;
      loadActiveIntoBattle(run);
      b.player.armour = 0;
      b.player.statuses = {};
      b.log.push(D.MONSTERS[b.player.monsterId].name + " tags in!");
      b.fx.push({ type: "swap" });
    }
    return false;
  }

  function playCard(run, cardUid, tx, ty, extra) {
    const b = run.battle;
    if (!b || b.phase !== "player" || b.over) return { ok: false, reason: "Not your turn." };
    const handIx = b.hand.indexOf(cardUid);
    if (handIx === -1) return { ok: false, reason: "Card is not in hand." };
    const inst = instByUid(run, cardUid);
    const def = cardDef(inst);
    const cost = cardCost(run, inst);
    if (b.energy < cost) return { ok: false, reason: "Not enough energy." };

    if (def.kind === "tag") {
      const living = run.squad.filter((s, i) => i !== run.active && !s.fainted && s.hp > 0);
      if (!living.length) return { ok: false, reason: "No squadmate to tag in." };
      if (!extra || extra.squadIndex == null) {
        b.selected = cardUid;
        b.pendingTag = true;
        return { ok: true, needSquad: true };
      }
      return resolveTag(run, inst, extra.squadIndex, true);
    }

    const targets = validTargets(run, inst);
    if (def.range !== "self") {
      const hit = targets.find((t) => t.x === tx && t.y === ty);
      if (!hit) return { ok: false, reason: "Invalid target." };
    }

    b.energy -= cost;
    if (def.kind === "capture" && cost === 0) b.freeCaptureUsed = true;
    if ((def.range === "move1" || def.range === "move2") && cost === 0) b.freeMoveUsed = true;
    b.hand.splice(handIx, 1);
    b.discard.push(cardUid);
    b.selected = null;

    if (def.range === "move1" || def.range === "move2") {
      movePlayer(run, tx, ty);
      if (def.armour) gainArmour(run, b.player, def.armour);
      if (def.heal) b.player.hp = Math.min(b.player.maxHp, b.player.hp + def.heal);
      if (def.dmg) {
        const foe = b.enemies.find((e) => e.hp > 0 && cheby(b.player, e) === 1);
        if (foe) dealAttack(run, b.player, foe, def.dmg, def.element || b.player.element, def.status);
      } else if (def.status) {
        const foe = b.enemies.find((e) => e.hp > 0 && cheby(b.player, e) === 1);
        if (foe) applyStatus(foe, def.status);
      }
    } else if (def.range === "self") {
      if (def.armour) gainArmour(run, b.player, def.armour);
      if (def.heal) b.player.hp = Math.min(b.player.maxHp, b.player.hp + def.heal);
    } else if (def.kind === "capture") {
      const enemy = b.enemies.find((e) => e.hp > 0 && e.x === tx && e.y === ty);
      return finishCapture(run, inst, enemy);
    } else if (def.range === "aoe") {
      b.enemies.filter((e) => e.hp > 0 && cheby(b.player, e) === 1).forEach((e) => {
        dealAttack(run, b.player, e, def.dmg, def.element, def.status);
      });
    } else {
      const enemy = b.enemies.find((e) => e.hp > 0 && e.x === tx && e.y === ty);
      if (enemy) {
        if (def.dmg) dealAttack(run, b.player, enemy, def.dmg, def.element, def.status);
        else if (def.status) applyStatus(enemy, def.status);
      }
    }

    b.enemies.filter((e) => e.hp <= 0 && !e.gone).forEach((e) => {
      e.gone = true;
      b.defeated.push(e.monsterId);
    });
    syncActiveFromBattle(run);
    checkBattleEnd(run);
    save(run);
    return { ok: true };
  }

  function finishCapture(run, inst, enemy) {
    const b = run.battle;
    const odds = captureOdds(run, enemy, inst);
    b.fx.push({ type: "capture", x: enemy.x, y: enemy.y, odds });
    const roll = rand();
    if (roll <= odds) {
      enemy.hp = 0;
      enemy.gone = true;
      enemy.captured = true;
      b.captured.push(enemy.monsterId);
      b.log.push(enemy.name + " was bound! (" + Math.round(odds * 100) + "%)");
      run.pendingCapture = {
        monsterId: enemy.monsterId,
        from: "midfight"
      };
      run.screen = "capture";
      checkBattleEnd(run);
      if (run.screen !== "defeat") run.screen = "capture";
      save(run);
      return { ok: true, captured: true, odds };
    }
    b.log.push(enemy.name + " broke free. (" + Math.round(odds * 100) + "%)");
    save(run);
    return { ok: true, captured: false, odds };
  }

  function resolveCaptureChoice(run, choice) {
    const pending = run.pendingCapture;
    if (!pending) return run;
    const id = pending.monsterId;
    if (choice === "join") {
      if (run.squad.length < 3) addToSquad(run, id);
      else harvestCard(run, id);
    } else if (choice && typeof choice === "object" && choice.replace != null) {
      const ix = choice.replace;
      if (ix >= 0 && ix < run.squad.length) {
        const wasActive = run.active === ix;
        run.squad[ix] = makeSquadMember(run, id);
        D.MONSTERS[id].cards.forEach((cid) => run.deck.push(makeCardInst(cid, false)));
        run.captures += 1;
        if (wasActive && run.battle) loadActiveIntoBattle(run);
      }
    } else if (choice === "harvest") {
      harvestCard(run, id);
    }
    run.pendingCapture = null;
    if (run.battle && !run.battle.over) run.screen = "battle";
    else if (run.battle && run.battle.victory) openReward(run);
    save(run);
    return run;
  }

  function resolveTag(run, inst, squadIndex, fromCard) {
    const b = run.battle;
    const member = run.squad[squadIndex];
    if (!member || member.fainted || member.hp <= 0 || squadIndex === run.active) {
      return { ok: false, reason: "Cannot tag that monster." };
    }
    if (fromCard) {
      const cost = cardCost(run, inst);
      if (b.energy < cost) return { ok: false, reason: "Not enough energy." };
      b.energy -= cost;
      const ix = b.hand.indexOf(inst.uid);
      if (ix !== -1) b.hand.splice(ix, 1);
      b.discard.push(inst.uid);
    }
    syncActiveFromBattle(run);
    run.active = squadIndex;
    loadActiveIntoBattle(run);
    b.player.armour = 0;
    b.swappedThisTurn = true;
    b.pendingTag = false;
    b.selected = null;
    b.fx.push({ type: "swap" });
    if (fromCard) {
      const foe = b.enemies.find((e) => e.hp > 0 && cheby(b.player, e) === 1);
      if (foe) dealAttack(run, b.player, foe, 5, b.player.element, null);
    }
    const trait = D.MONSTERS[b.player.monsterId].trait.id;
    if (trait === "kindling" || trait === "undertow") b.player.firstHitUsed = false;
    b.enemies.filter((e) => e.hp <= 0 && !e.gone).forEach((e) => {
      e.gone = true;
      b.defeated.push(e.monsterId);
    });
    checkBattleEnd(run);
    save(run);
    return { ok: true };
  }

  function swapActive(run, squadIndex) {
    const b = run.battle;
    if (!b || b.phase !== "player" || b.over) return { ok: false, reason: "Not your turn." };
    if (b.swappedThisTurn) return { ok: false, reason: "Already swapped this turn." };
    let cost = 1;
    if (hasRelic(run, "tag_bell") && !b.freeSwapUsed) cost = 0;
    if (b.energy < cost) return { ok: false, reason: "Not enough energy." };
    const member = run.squad[squadIndex];
    if (!member || member.fainted || squadIndex === run.active) return { ok: false, reason: "Cannot swap." };
    b.energy -= cost;
    if (cost === 0) b.freeSwapUsed = true;
    return resolveTag(run, { uid: "swap" }, squadIndex, false);
  }

  function rollIntent(run, enemy) {
    const b = run.battle;
    const p = b.player;
    const dist = cheby(enemy, p);
    const roll = rand();
    const def = D.MONSTERS[enemy.monsterId];
    if (roll < 0.18) {
      enemy.intent = { kind: "guard", armour: 5 + (def.role === "elite" || def.role === "boss" ? 3 : 0), label: "Guard" };
    } else if (roll < 0.32) {
      const st = def.element === "ember" ? "burn" : def.element === "tide" ? "chill" : def.element === "storm" ? "shock" : "blight";
      enemy.intent = { kind: "status", status: st, label: D.STATUS_INFO[st].name, range: 2 };
    } else if (dist > 1) {
      enemy.intent = { kind: "advance", label: "Advance", dmg: enemy.atk };
    } else {
      let dmg = enemy.atk;
      if (enemy.statuses.blight) dmg = Math.max(1, dmg - 2);
      enemy.intent = { kind: "attack", dmg, label: "Strike " + dmg, tx: p.x, ty: p.y };
    }
  }

  function stepToward(battle, enemy, tx, ty) {
    const chill = enemy.statuses.chill ? 1 : 0;
    const steps = Math.max(0, (D.MONSTERS[enemy.monsterId].move || 1) - chill);
    for (let s = 0; s < steps; s++) {
      let best = null;
      let bestD = cheby(enemy, { x: tx, y: ty });
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      dirs.forEach((d) => {
        const nx = enemy.x + d[0];
        const ny = enemy.y + d[1];
        if (!inBounds(nx, ny) || occupied(battle, nx, ny, enemy.id)) return;
        const dist = cheby({ x: nx, y: ny }, { x: tx, y: ty });
        if (dist < bestD) { bestD = dist; best = { x: nx, y: ny }; }
      });
      if (!best) break;
      enemy.x = best.x;
      enemy.y = best.y;
    }
  }

  function endTurn(run) {
    const b = run.battle;
    if (!b || b.phase !== "player" || b.over) return { ok: false };
    b.phase = "enemy";
    b.selected = null;
    b.hand.forEach((id) => b.discard.push(id));
    b.hand = [];

    const trait = D.MONSTERS[b.player.monsterId].trait.id;
    const ptile = tileAt(b, b.player.x, b.player.y);
    if (trait === "leaflitter" && ptile.terrain === "grass") {
      b.player.hp = Math.min(b.player.maxHp, b.player.hp + 2);
    }

    b.enemies.filter((e) => e.hp > 0).forEach((enemy) => {
      const intent = enemy.intent || { kind: "attack", dmg: enemy.atk };
      if (intent.kind === "guard") {
        enemy.armour += intent.armour;
      } else if (intent.kind === "status") {
        if (cheby(enemy, b.player) <= 2) applyStatus(b.player, intent.status);
        else stepToward(b, enemy, b.player.x, b.player.y);
      } else if (intent.kind === "advance") {
        stepToward(b, enemy, b.player.x, b.player.y);
        if (cheby(enemy, b.player) === 1) {
          dealAttack(run, enemy, b.player, intent.dmg || enemy.atk, enemy.element, null);
        }
      } else {
        if (cheby(enemy, b.player) > 1) stepToward(b, enemy, b.player.x, b.player.y);
        if (cheby(enemy, b.player) === 1) {
          let st = null;
          if (enemy.trait.id === "rime") st = "chill";
          dealAttack(run, enemy, b.player, intent.dmg || enemy.atk, enemy.element, st);
        }
      }
      tickStatusesOn(enemy, b, false);
      const et = tileAt(b, enemy.x, enemy.y);
      if (et.terrain === "vent") {
        if (enemy.trait.id === "furnaceheart") enemy.hp = Math.min(enemy.maxHp, enemy.hp + 3);
        else dealRaw(enemy, 2, b, "Vent");
      }
      if (et.burn) {
        dealRaw(enemy, 2, b, "Ash");
        et.burn -= 1;
      }
    });

    const tile = tileAt(b, b.player.x, b.player.y);
    if (tile.terrain === "vent") dealRaw(b.player, 2, b, "Vent");
    if (tile.burn) { dealRaw(b.player, 2, b, "Ash"); tile.burn -= 1; }
    tickStatusesOn(b.player, b, true);
    if (b.player.statuses.chill) {
      b.player.statuses.chill -= 1;
      if (b.player.statuses.chill <= 0) delete b.player.statuses.chill;
    }
    b.enemies.forEach((e) => {
      if (e.statuses.chill) {
        e.statuses.chill -= 1;
        if (e.statuses.chill <= 0) delete e.statuses.chill;
      }
    });

    b.enemies.filter((e) => e.hp <= 0 && !e.gone).forEach((e) => {
      e.gone = true;
      b.defeated.push(e.monsterId);
    });

    syncActiveFromBattle(run);
    if (checkBattleEnd(run)) return { ok: true };
    b.turn += 1;
    b.enemies.filter((e) => e.hp > 0).forEach((e) => rollIntent(run, e));
    startPlayerTurn(run, false);
    save(run);
    return { ok: true };
  }

  function cardRewardPool(run) {
    const pool = ["dash", "guard", "greater_seal", "bind_pulse", "tag_strike", "step"];
    run.squad.forEach((s) => {
      D.MONSTERS[s.monsterId].cards.forEach((c) => pool.push(c));
    });
    D.WILD_POOL.concat(D.ELITE_POOL).forEach((id) => {
      D.MONSTERS[id].cards.forEach((c) => pool.push(c));
    });
    return pool;
  }

  function openReward(run) {
    const b = run.battle;
    const node = findNode(run.map, run.nodeId);
    const nCards = hasRelic(run, "hunters_pack") ? 4 : 3;
    const pool = shuffle(cardRewardPool(run));
    const cards = [];
    pool.forEach((id) => {
      if (cards.length < nCards && cards.indexOf(id) === -1) cards.push(id);
    });
    const recruitIds = [];
    (b.captured || []).concat(b.defeated || []).forEach((id) => {
      if (recruitIds.indexOf(id) === -1 && D.MONSTERS[id].role !== "boss") recruitIds.push(id);
    });
    const special = node && (node.type === "elite" || node.type === "boss");
    if (special && !recruitIds.length) {
      recruitIds.push(node.type === "boss" ? pick(D.ELITE_POOL) : pick(D.WILD_POOL));
    }
    run.reward = {
      cards,
      recruitIds,
      special,
      essence: special,
      taken: false,
      nodeType: node ? node.type : "battle"
    };
    run.screen = "reward";
    if (node && node.type === "boss") {
      run.reward.bossClear = true;
    }
    save(run);
  }

  function claimReward(run, choice) {
    if (!run.reward) return run;
    if (choice.type === "card") {
      run.deck.push(makeCardInst(choice.cardId, false));
    } else if (choice.type === "heal") {
      run.squad.forEach((s) => {
        if (!s.fainted) s.hp = Math.min(s.maxHp, s.hp + Math.ceil(s.maxHp * 0.3));
      });
    } else if (choice.type === "upgrade") {
      const up = run.deck.find((c) => c.uid === choice.uid && !c.upgraded);
      if (up) up.upgraded = true;
    } else if (choice.type === "recruit") {
      const already = run.squad.some((s) => s.monsterId === choice.monsterId);
      if (!already && run.squad.length < 3) addToSquad(run, choice.monsterId);
      else harvestCard(run, choice.monsterId);
    } else if (choice.type === "essence") {
      const relic = pickRelicOffer(run)[0];
      if (relic && run.relics.indexOf(relic) === -1) applyRelic(run, relic);
      else run.squad.forEach((s) => { s.hp = Math.min(s.maxHp, s.hp + 8); });
    } else if (choice.type === "skip") {
      /* skip */
    }
    const node = findNode(run.map, run.nodeId);
    run.reward = null;
    run.battle = null;
    if (node && node.type === "boss") {
      run.screen = "victory";
    } else {
      run.screen = "map";
    }
    save(run);
    return run;
  }

  function pickRelicOffer(run) {
    const ids = Object.keys(D.RELICS).filter((id) => run.relics.indexOf(id) === -1);
    return shuffle(ids).slice(0, 3);
  }

  function applyRelic(run, id) {
    if (run.relics.indexOf(id) !== -1) return;
    run.relics.push(id);
    if (id === "stone_idol") {
      run.squad.forEach((s) => {
        s.maxHp += 6;
        s.hp += 6;
      });
    }
  }

  function enterNode(run, nodeId) {
    const avail = availableNodes(run);
    if (avail.indexOf(nodeId) === -1) return { ok: false, reason: "That path is closed." };
    const node = findNode(run.map, nodeId);
    run.nodeId = nodeId;
    run.path.push(nodeId);
    if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
      startBattle(run, node);
    } else if (node.type === "camp") {
      run.camp = { done: false };
      run.screen = "camp";
    } else if (node.type === "shrine") {
      run.shrine = { offers: pickRelicOffer(run) };
      run.screen = "shrine";
    }
    save(run);
    return { ok: true };
  }

  function campHeal(run) {
    run.squad.forEach((s) => {
      s.fainted = false;
      s.hp = Math.min(s.maxHp, s.hp + Math.ceil(s.maxHp * 0.4));
      if (s.hp > 0) s.fainted = false;
    });
    run.camp = null;
    run.screen = "map";
    save(run);
    return run;
  }

  function campUpgrade(run, cardUid) {
    const c = run.deck.find((x) => x.uid === cardUid);
    if (c) c.upgraded = true;
    run.camp = null;
    run.screen = "map";
    save(run);
    return run;
  }

  function chooseRelic(run, id) {
    applyRelic(run, id);
    run.shrine = null;
    run.screen = "map";
    save(run);
    return run;
  }

  function selectCard(run, cardUid) {
    const b = run.battle;
    if (!b || b.phase !== "player") return;
    if (b.selected === cardUid) {
      b.selected = null;
      b.pendingTag = false;
      return;
    }
    b.selected = cardUid;
    const inst = instByUid(run, cardUid);
    const def = cardDef(inst);
    if (def.range === "self" && def.kind !== "tag") {
      playCard(run, cardUid, b.player.x, b.player.y);
    } else if (def.kind === "tag") {
      b.pendingTag = true;
    }
  }

  function save(run) {
    try {
      const copy = clone(run);
      localStorage.setItem(SAVE_KEY, JSON.stringify(copy));
    } catch (e) { /* ignore quota */ }
  }

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const run = JSON.parse(raw);
      if (run && run.seed) seedRng(run.seed);
      return run;
    } catch (e) {
      return null;
    }
  }

  function clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  }

  global.WBEngine = {
    COLS, ROWS, SAVE_KEY,
    seedRng, rand, newRun, startRun, generateMap, availableNodes, findNode,
    enterNode, startBattle, playCard, selectCard, swapActive, endTurn,
    validTargets, captureOdds, cardDef, instByUid, cardCost, enemiesInRange,
    resolveCaptureChoice, claimReward, campHeal, campUpgrade, chooseRelic,
    save, load, clearSave, livingSquad, activeMember, tileAt, unitAt,
    hasRelic, matchup: D.matchup
  };
})(window);
