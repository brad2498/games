/* Wildbound run, map, and 3-monster tactical combat engine. */
(function (global) {
  const D = global.WBData;
  const COLS = 6;
  const ROWS = 6;
  const SAVE_KEY = "wildbound-run-v6";
  const OLD_SAVE_KEYS = ["wildbound-run-v5", "wildbound-run-v4", "wildbound-run-v3"];
  const XP_NEED = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 6, 6: 7, 7: 8 };
  const MAX_LEVEL = 8;

  let rngState = 1;
  function seedRng(n) { rngState = (n >>> 0) || 1; }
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
  function uid(prefix) { return prefix + "-" + Math.floor(rand() * 1e9).toString(36); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function hasRelic(run, id) { return run.relics.indexOf(id) !== -1; }

  function monsterMaxHp(run, def, level) {
    let hp = def.hp + Math.max(0, (level || 1) - 1) * 6;
    if (hasRelic(run, "stone_idol")) hp += 6;
    return hp;
  }

  function makeSquadMember(run, monsterId) {
    const def = D.MONSTERS[monsterId];
    const maxHp = monsterMaxHp(run, def, 1);
    return {
      uid: uid("sq"),
      monsterId,
      hp: maxHp,
      maxHp,
      fainted: false,
      level: 1,
      xp: 0,
      atkBonus: 0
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

  function toast(run, text) {
    run.toast = text;
  }

  function ownedMembers(run) {
    return (run.squad || []).concat(run.reserve || []);
  }

  function findOwned(run, monsterId) {
    return ownedMembers(run).find((s) => s.monsterId === monsterId) || null;
  }

  function upgradeSignature(run, monsterId) {
    const ids = D.MONSTERS[monsterId].cards;
    const card = run.deck.find((c) => ids.indexOf(c.cardId) !== -1 && !c.upgraded);
    if (card) card.upgraded = true;
    return card;
  }

  function grantXp(run, member, amount) {
    if (!member) return;
    member.xp = (member.xp || 0) + amount;
    while (member.level < MAX_LEVEL && member.xp >= XP_NEED[member.level]) {
      member.xp -= XP_NEED[member.level];
      member.level += 1;
      member.atkBonus = (member.atkBonus || 0) + 2;
      const def = D.MONSTERS[member.monsterId];
      const nextMax = monsterMaxHp(run, def, member.level);
      const gained = nextMax - member.maxHp;
      member.maxHp = nextMax;
      member.hp = Math.min(member.maxHp, member.hp + Math.max(0, gained));
      upgradeSignature(run, member.monsterId);
      toast(run, def.name + " reached level " + member.level + ".");
    }
    markEvolveReady(member);
  }

  function markEvolveReady(member) {
    if (!member) return;
    const line = D.EVOLINES[member.monsterId];
    member.evolveReady = !!(line && member.level >= line.level);
  }

  function readyEvolutions(run) {
    return ownedMembers(run).filter((s) => {
      markEvolveReady(s);
      return s.evolveReady;
    });
  }

  function empowerDuplicate(run, monsterId) {
    const member = findOwned(run, monsterId);
    if (!member) return false;
    grantXp(run, member, XP_NEED[Math.min(member.level, 5)] || 2);
    if (member.level < MAX_LEVEL) grantXp(run, member, 1);
    toast(run, D.MONSTERS[monsterId].name + " is empowered by the duplicate capture.");
    run.captures += 1;
    return true;
  }

  function newRun(seed) {
    seedRng(seed == null ? (Date.now() % 1e9) : seed);
    return {
      seed: rngState,
      screen: "title",
      starter: null,
      starterPick: D.STARTERS.slice(),
      squad: [],
      reserve: [],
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
      squadPick: null,
      log: [],
      toast: null,
      muted: false,
      wins: 0,
      captures: 0,
      act: 1,
      evolved: false,
      evolutionTier: 1,
      quest: defaultQuest(1)
    };
  }

  function defaultQuest(act) {
    const info = D.ACTS[act] || D.ACTS[1];
    return {
      act: info.id,
      main: info.quest,
      sideId: info.side.id,
      sideName: info.side.name,
      need: info.side.need,
      progress: 0,
      done: false,
      claimed: false,
      caches: 0,
      elites: 0
    };
  }

  function wildPool(run) {
    const act = run.act || 1;
    if (act === 3) return D.ACT3_WILD_POOL;
    if (act === 2) return D.ACT2_WILD_POOL;
    return D.WILD_POOL;
  }

  function elitePool(run) {
    const act = run.act || 1;
    if (act === 3) return D.ACT3_ELITE_POOL;
    if (act === 2) return D.ACT2_ELITE_POOL;
    return D.ELITE_POOL;
  }

  function currentStarterForm(run) {
    return run.starterEvolved || run.starter;
  }

  function noteQuest(run, kind) {
    if (!run.quest) run.quest = defaultQuest(run.act || 1);
    if (kind === "capture") run.quest.progress += (run.quest.sideId === "capture2" ? 1 : 0);
    if (kind === "elite") {
      run.quest.elites = (run.quest.elites || 0) + 1;
      if (run.quest.sideId === "elite1") run.quest.progress += 1;
    }
    if (kind === "cache") run.quest.caches = (run.quest.caches || 0) + 1;
    if (!run.quest.done && run.quest.progress >= run.quest.need) {
      run.quest.done = true;
      if (!run.quest.claimed) {
        run.quest.claimed = true;
        if (D.ACTS[run.act || 1].side.reward === "relic") {
          const relic = pickRelicOffer(run)[0];
          if (relic) applyRelic(run, relic);
          toast(run, "Side quest complete. A relic answers the call.");
        } else {
          ownedMembers(run).forEach((s) => { s.fainted = false; s.hp = Math.min(s.maxHp, s.hp + 10); });
          toast(run, "Side quest complete. The squad recovers 10 HP.");
        }
      }
    }
  }

  function startRun(run, starterId) {
    const id = Array.isArray(starterId) ? starterId[0] : starterId;
    const def = D.MONSTERS[id];
    if (!def || def.role !== "starter") return run;
    run.starter = id;
    run.starterPick = [id];
    run.squad = [makeSquadMember(run, id)];
    markCaught(id);
    run.reserve = [];
    run.active = 0;
    run.deck = D.SHARED_STARTER_DECK.concat(def.cards).map((cid) => makeCardInst(cid, false));
    run.relics = [];
    run.perk = run.perk || null;
    run.act = 1;
    run.evolved = false;
    run.evolutionTier = 1;
    run.starterEvolved = null;
    run.quest = defaultQuest(1);
    run.map = generateMap(1);
    run.nodeId = null;
    run.path = [];
    run.screen = "map";
    run.battle = null;
    run.reward = null;
    run.toast = null;
    run.log = [def.name + " stepped onto the wild road. Capture wild monsters to grow the squad."];
    save(run);
    return run;
  }

  function generateMap(act) {
    const rows = [];
    const rowTypes = [
      ["battle", "battle", "battle"],
      ["battle", "battle", "shrine"],
      ["battle", "camp", "battle"],
      ["battle", "battle", "battle"],
      ["elite", "battle", "shrine"],
      ["battle", "camp", "battle"],
      ["battle", "shrine", "battle"],
      ["elite", "battle", "camp"],
      ["battle", "camp", "shrine"],
      ["battle", "battle", "elite"],
      ["camp", "shrine", "battle"],
      ["boss"]
    ];
    for (let r = 0; r < rowTypes.length; r++) {
      const types = rowTypes[r];
      rows.push(types.map((type, i) => ({
        id: "n" + r + "-" + i,
        row: r,
        col: types.length === 1 ? 1 : i,
        type,
        next: []
      })));
    }
    for (let r = 0; r < rows.length - 1; r++) {
      const a = rows[r];
      const b = rows[r + 1];
      a.forEach((node, i) => {
        if (b.length === 1) node.next = [b[0].id];
        else {
          const links = new Set();
          links.add(b[Math.min(i, b.length - 1)].id);
          if (i + 1 < b.length) links.add(b[i + 1].id);
          if (i > 0) links.add(b[i - 1].id);
          node.next = Array.from(links);
        }
      });
      b.forEach((node) => {
        if (!a.some((n) => n.next.indexOf(node.id) !== -1)) a[irand(a.length)].next.push(node.id);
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
  function orthoAdj(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1; }

  function tileAt(battle, x, y) { return battle.tiles[y][x]; }

  function livingAllies(battle) {
    return (battle.allies || []).filter((a) => a.hp > 0);
  }

  function allyAt(battle, x, y) {
    return livingAllies(battle).find((a) => a.x === x && a.y === y) || null;
  }

  function enemyAt(battle, x, y) {
    return battle.enemies.find((e) => e.hp > 0 && e.x === x && e.y === y) || null;
  }

  function cacheAt(battle, x, y) {
    return (battle.caches || []).find((c) => c.hp > 0 && c.x === x && c.y === y) || null;
  }

  function pickupAt(battle, x, y) {
    return (battle.pickups || []).find((p) => p.x === x && p.y === y) || null;
  }

  function unitAt(battle, x, y) {
    return allyAt(battle, x, y) || enemyAt(battle, x, y);
  }

  function occupied(battle, x, y, ignoreId) {
    if (tileAt(battle, x, y).terrain === "pillar") return true;
    if (cacheAt(battle, x, y)) return true;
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
    for (let y = 0; y < ROWS; y++) for (let x = 2; x <= 3; x++) spots.push({ x, y });
    const shuffled = shuffle(spots);
    const kinds = shuffle(["high", "water", "vent", "thicket", "high"]);
    const count = 3 + irand(3);
    for (let i = 0; i < count && i < shuffled.length; i++) {
      tiles[shuffled[i].y][shuffled[i].x].terrain = kinds[i % kinds.length];
    }
    if (shuffled[count]) tiles[shuffled[count].y][shuffled[count].x].terrain = "pillar";
    return tiles;
  }

  function emptySpawn(battle, preferRight) {
    const xs = preferRight ? [5, 4, 3, 2] : [0, 1];
    const order = [];
    xs.forEach((x) => { for (let y = 0; y < ROWS; y++) order.push({ x, y }); });
    for (let i = 0; i < order.length; i++) {
      const p = order[i];
      if (!occupied(battle, p.x, p.y) && tileAt(battle, p.x, p.y).terrain !== "pillar") return p;
    }
    return preferRight ? { x: 5, y: 0 } : { x: 0, y: 0 };
  }

  function makeEnemy(monsterId, battle, hpScale) {
    const def = D.MONSTERS[monsterId];
    const spawn = emptySpawn(battle, true);
    const hp = Math.max(8, Math.round(def.hp * (hpScale || 1)));
    return {
      id: uid("en"),
      side: "enemy",
      monsterId,
      name: def.name,
      element: def.element,
      role: def.archetype || "striker",
      x: spawn.x,
      y: spawn.y,
      hp,
      maxHp: hp,
      armour: def.trait.id === "pebblehide" || def.trait.id === "ironbriar" ? 4 : 0,
      atk: def.atk,
      statuses: {},
      intent: null,
      lastIntent: null,
      guardCooldown: 0,
      trait: def.trait
    };
  }

  function encounterFor(node, run) {
    const size = run.squad.length;
    const wild = wildPool(run);
    const elite = elitePool(run);
    const act = run.act || 1;
    const boss = (D.ACTS[act] && D.ACTS[act].boss) || "cinderwyrm";
    if (node.type === "boss") return { kind: "boss", ids: [boss, pick(wild)], hpScale: 1 };
    if (node.type === "elite") return { kind: "elite", ids: [pick(elite), pick(wild), pick(wild)], hpScale: act === 3 ? 1.05 : (act === 2 ? 1.02 : 1) };
    if (act === 1 && (run.wins < 2 || size === 1)) return { kind: "wild", ids: [pick(wild)], hpScale: run.wins === 0 ? 0.62 : 0.78 };
    const n = size >= 3 ? 3 : 2;
    const ids = [];
    for (let i = 0; i < n; i++) ids.push(pick(wild));
    return { kind: "wild", ids, hpScale: act === 3 ? 1.08 : (act === 2 ? 1.03 : 1) };
  }

  function livingSquad(run) {
    return run.squad.filter((s) => !s.fainted && s.hp > 0);
  }

  function selectedAlly(battle) {
    if (!battle) return null;
    return livingAllies(battle).find((a) => a.id === battle.selectedAlly) || livingAllies(battle)[0] || null;
  }

  function cardNeedsElement(def) {
    return D.cardElement(def);
  }

  function livingOfElement(battle, element) {
    return livingAllies(battle).filter((a) => a.element === element);
  }

  function cardUsable(run, inst) {
    const def = cardDef(inst);
    const el = cardNeedsElement(def);
    if (!el) return !!selectedAlly(run.battle);
    return livingOfElement(run.battle, el).length > 0;
  }

  function casterFor(run, inst) {
    const def = cardDef(inst);
    const el = cardNeedsElement(def);
    if (!el) return selectedAlly(run.battle);
    const selected = selectedAlly(run.battle);
    if (selected && selected.element === el) return selected;
    return livingOfElement(run.battle, el)[0] || null;
  }

  function syncSquadFromBattle(run) {
    if (!run.battle) return;
    run.battle.allies.forEach((a) => {
      const m = run.squad.find((s) => s.uid === a.squadUid);
      if (!m) return;
      m.hp = Math.max(0, a.hp);
      m.fainted = m.hp <= 0;
    });
  }

  function deployAllies(run, battle) {
    const spots = [{ x: 0, y: 1 }, { x: 0, y: 2 }, { x: 0, y: 3 }, { x: 0, y: 4 }, { x: 1, y: 2 }];
    battle.allies = [];
    run.squad.forEach((m, i) => {
      if (m.fainted || m.hp <= 0) return;
      const def = D.MONSTERS[m.monsterId];
      const spot = spots[i] || emptySpawn(battle, false);
      battle.allies.push({
        id: "ally-" + m.uid,
        side: "ally",
        squadUid: m.uid,
        monsterId: m.monsterId,
        name: def.name,
        element: def.element,
        x: spot.x,
        y: spot.y,
        hp: m.hp,
        maxHp: m.maxHp,
        armour: (def.trait.id === "pebblehide" ? 4 : 0) + (def.trait.id === "ironbriar" ? 3 : 0) + (def.trait.id === "briarhide" ? 2 : 0) + (hasRelic(run, "thorn_crown") ? 4 : 0) + (hasRelic(run, "citadel_key") ? 2 : 0),
        statuses: {},
        trait: def.trait,
        role: def.archetype || "striker",
        firstHitUsed: false,
        atkBonus: m.atkBonus || 0
      });
    });
    battle.selectedAlly = battle.allies[0] ? battle.allies[0].id : null;
  }

  function startBattle(run, node) {
    const enc = encounterFor(node, run);
    const battle = {
      kind: enc.kind,
      tiles: generateTiles(),
      allies: [],
      enemies: [],
      pickups: [],
      caches: [],
      berryBoost: false,
      cacheBroken: false,
      stallTurns: 0,
      autoPause: false,
      lastHpSnap: null,
      energy: 4 + (hasRelic(run, "tag_bell") ? 1 : 0) + (run.perk === "tempest_crown" ? 1 : 0),
      maxEnergy: 4 + (hasRelic(run, "tag_bell") ? 1 : 0) + (run.perk === "tempest_crown" ? 1 : 0),
      drawPile: shuffle(run.deck.map((c) => c.uid)),
      discard: [],
      hand: [],
      turn: 0,
      phase: "formation",
      selected: null,
      selectedAlly: null,
      formationPick: null,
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
    deployAllies(run, battle);
    enc.ids.forEach((id) => battle.enemies.push(makeEnemy(id, battle, enc.hpScale)));
    spawnBoardObjects(run, battle, node);
    battle.enemies.forEach((e) => {
      rollIntent(run, e);
      markSeen(e.monsterId);
    });
    run.squad.forEach((s) => markSeen(s.monsterId));
    run.screen = "battle";
    run.pendingCapture = null;
    battle.log.push("Set your formation, then start the hunt.");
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

  function openTile(battle) {
    const spots = [];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 1; x < COLS - 1; x++) {
        if (!occupied(battle, x, y) && !pickupAt(battle, x, y) && tileAt(battle, x, y).terrain !== "pillar") spots.push({ x, y });
      }
    }
    return spots.length ? pick(spots) : null;
  }

  function spawnBoardObjects(run, battle, node) {
    const kinds = ["potion", "crystal", "berry"];
    const n = 1 + irand(3);
    for (let i = 0; i < n; i++) {
      const spot = openTile(battle);
      if (!spot) break;
      battle.pickups.push({ x: spot.x, y: spot.y, kind: kinds[i % kinds.length] });
    }
    const actNow = run.act || 1;
    const cacheKinds = actNow === 3 ? ["barnacle", "rune", "vault"] : (actNow === 2 ? ["driftwood", "shellcache", "tidecrate"] : ["vines", "crystal", "cage"]);
    const cacheKind = node && node.type === "elite" ? (actNow === 3 ? "vault" : (actNow === 2 ? "tidecrate" : "cage")) : cacheKinds[irand(cacheKinds.length)];
    const cspot = openTile(battle);
    if (cspot) {
      const def = D.CACHES[cacheKind];
      battle.caches.push({
        id: uid("ch"),
        kind: cacheKind,
        name: def.name,
        x: cspot.x,
        y: cspot.y,
        hp: def.hp,
        maxHp: def.hp,
        weak: def.weak || null
      });
    }
  }

  function ensureStarterCardInHand(run) {
    const b = run.battle;
    const starter = run.starter;
    if (!starter) return;
    const has = b.hand.some((uid) => {
      const def = cardDef(instByUid(run, uid));
      return def.owner === starter;
    });
    if (has) return;
    const pool = b.drawPile.concat(b.discard);
    const found = pool.find((uid) => cardDef(instByUid(run, uid)).owner === starter);
    if (!found || !b.hand.length) return;
    const swap = b.hand[0];
    b.hand[0] = found;
    const di = b.drawPile.indexOf(found);
    if (di !== -1) b.drawPile[di] = swap;
    else {
      const xi = b.discard.indexOf(found);
      if (xi !== -1) b.discard[xi] = swap;
    }
  }

  function ensureCaptureInHand(run) {
    const b = run.battle;
    const has = b.hand.some((uid) => cardDef(instByUid(run, uid)).kind === "capture");
    if (has) return;
    const pool = b.drawPile.concat(b.discard);
    const found = pool.find((uid) => cardDef(instByUid(run, uid)).kind === "capture");
    if (!found || !b.hand.length) return;
    const swap = b.hand[b.hand.length - 1];
    b.hand[b.hand.length - 1] = found;
    const di = b.drawPile.indexOf(found);
    if (di !== -1) b.drawPile[di] = swap;
    else {
      const xi = b.discard.indexOf(found);
      if (xi !== -1) b.discard[xi] = swap;
    }
  }

  function collectPickup(run, unit) {
    const b = run.battle;
    const p = pickupAt(b, unit.x, unit.y);
    if (!p) return;
    b.pickups = b.pickups.filter((x) => x !== p);
    if (p.kind === "potion") {
      unit.hp = Math.min(unit.maxHp, unit.hp + 8);
      b.fx.push({ type: "heal", x: unit.x, y: unit.y, amount: 8 });
      b.log.push(unit.name + " drank a Health Potion.");
    } else if (p.kind === "crystal") {
      if (unit.side === "ally") b.energy += 1;
      b.log.push(unit.name + " claimed an Energy Crystal.");
    } else if (p.kind === "berry") {
      if (unit.side === "ally") b.berryBoost = true;
      b.log.push(unit.name + " ate a Capture Berry.");
    }
  }

  function hitCache(run, attacker, cache, base, element) {
    const b = run.battle;
    let dmg = base || 5;
    if (element === "ember" && cache.weak === "ember") dmg = Math.round(dmg * 1.5);
    cache.hp = Math.max(0, cache.hp - dmg);
    b.fx.push({ type: "dmg", x: cache.x, y: cache.y, amount: dmg, label: "" });
    b.fx.push({ type: "hit", x: cache.x, y: cache.y });
    b.fx.push({ type: "lunge", x: attacker.x, y: attacker.y });
    if (cache.hp <= 0) {
      b.cacheBroken = true;
      noteQuest(run, "cache");
      b.log.push(cache.name + " shattered.");
    }
  }

  function cycleCard(run, cardUid) {
    const b = run.battle;
    if (!b || b.over) return { ok: false, reason: "Not your turn." };
    if (b.phase === "formation") beginBattle(run);
    if (b.phase !== "player") return { ok: false, reason: "Not your turn." };
    const ix = b.hand.indexOf(cardUid);
    if (ix === -1) return { ok: false, reason: "Card is not in hand." };
    const inst = instByUid(run, cardUid);
    if (cardUsable(run, inst)) return { ok: false, reason: "That card can still be played." };
    const caster = selectedAlly(b);
    b.hand.splice(ix, 1);
    b.discard.push(cardUid);
    if (caster) gainArmour(caster, 2);
    b.selected = null;
    b.log.push("Cycled an unusable card for 2 armour.");
    save(run);
    return { ok: true, cycled: true };
  }

  function formationSwapReserve(run, reserveUid, squadUid) {
    const b = run.battle;
    if (!b || b.phase !== "formation") return { ok: false, reason: "Reserve swaps are only during formation." };
    swapSquadSlots(run, reserveUid, squadUid);
    deployAllies(run, b);
    b.enemies.forEach((e) => rollIntent(run, e));
    save(run);
    return { ok: true };
  }

  function beginBattle(run) {
    const b = run.battle;
    if (!b || b.phase !== "formation") return { ok: false };
    b.phase = "player";
    b.turn = 1;
    b.formationPick = null;
    startPlayerTurn(run, true);
    b.log.push("The hunt begins.");
    save(run);
    return { ok: true };
  }

  function startPlayerTurn(run, first) {
    const b = run.battle;
    b.phase = "player";
    b.energy = b.maxEnergy;
    b.freeMoveUsed = false;
    b.selected = null;
    const drawN = 6 + (hasRelic(run, "storm_coil") ? 1 : 0);
    if (!first) {
      b.hand.forEach((id) => b.discard.push(id));
      b.hand = [];
    }
    drawCards(run, drawN);
    b.berryBoost = false;
    if (run.wins < 2) ensureCaptureInHand(run);
    ensureStarterCardInHand(run);
    livingAllies(b).forEach((a) => {
      if (D.MONSTERS[a.monsterId].trait.id === "dewdrops") a.hp = Math.min(a.maxHp, a.hp + 1);
    });
    if (!selectedAlly(b) && livingAllies(b)[0]) b.selectedAlly = livingAllies(b)[0].id;
    syncSquadFromBattle(run);
  }

  function selectAlly(run, allyId) {
    const b = run.battle;
    if (!b) return;
    const ally = livingAllies(b).find((a) => a.id === allyId);
    if (!ally) return;
    b.selectedAlly = ally.id;
    if (b.phase === "formation") b.formationPick = ally.id;
  }

  function reposition(run, x, y) {
    const b = run.battle;
    if (!b || b.phase !== "formation") return { ok: false, reason: "Formation is locked." };
    const ally = livingAllies(b).find((a) => a.id === b.formationPick);
    if (!ally) return { ok: false, reason: "Select a monster first." };
    if (x > 1) return { ok: false, reason: "Formation tiles are the left two columns." };
    if (!inBounds(x, y) || tileAt(b, x, y).terrain === "pillar") return { ok: false, reason: "That tile is blocked." };
    const other = allyAt(b, x, y);
    if (other && other.id !== ally.id) {
      const ox = ally.x;
      const oy = ally.y;
      ally.x = other.x;
      ally.y = other.y;
      other.x = ox;
      other.y = oy;
    } else if (!other) {
      ally.x = x;
      ally.y = y;
    }
    b.enemies.forEach((e) => rollIntent(run, e));
    save(run);
    return { ok: true };
  }

  function instByUid(run, cardUid) {
    return run.deck.find((c) => c.uid === cardUid) || { uid: cardUid, cardId: "step", upgraded: false };
  }

  function cardCost(run, inst) {
    const b = run.battle;
    const def = cardDef(inst);
    const caster = casterFor(run, inst);
    let cost = def.cost;
    if (def.kind === "capture" && hasRelic(run, "lucky_seal") && !b.freeCaptureUsed) cost = 0;
    if ((def.range === "move1" || def.range === "move2") && caster &&
        D.MONSTERS[caster.monsterId].trait.id === "slipstream" && !b.freeMoveUsed) cost = 0;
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

  function enemiesInRange(battle, caster, range) {
    if (!caster) return [];
    return battle.enemies.filter((e) => {
      if (e.hp <= 0) return false;
      if (range === "melee") return cheby(caster, e) === 1;
      if (range === "ranged") return cheby(caster, e) >= 1 && cheby(caster, e) <= 3 && losClear(battle, caster, e);
      if (range === "line") return (caster.x === e.x || caster.y === e.y) && losClear(battle, caster, e) && cheby(caster, e) >= 1;
      if (range === "diag") {
        const dx = Math.abs(caster.x - e.x);
        const dy = Math.abs(caster.y - e.y);
        return dx === dy && dx >= 1 && losClear(battle, caster, e);
      }
      if (range === "aoe") return cheby(caster, e) === 1;
      if (range === "capture") return cheby(caster, e) <= 2;
      if (range === "capture3") return cheby(caster, e) <= 3;
      return false;
    });
  }

  function validTargets(run, inst) {
    const b = run.battle;
    const def = cardDef(inst);
    const caster = casterFor(run, inst);
    if (!caster) return [];
    const chill = caster.statuses.chill ? 1 : 0;
    if (def.range === "self") return [{ x: caster.x, y: caster.y, self: true }];
    if (def.range === "move1") return reachable(b, caster, Math.max(0, 1 - chill), caster.id);
    if (def.range === "move2") return reachable(b, caster, Math.max(0, 2 - chill), caster.id);
    const hits = enemiesInRange(b, caster, def.range).map((e) => ({ x: e.x, y: e.y, enemyId: e.id }));
    if (def.kind === "attack" || def.dmg) {
      (b.caches || []).forEach((c) => {
        if (c.hp <= 0) return;
        const fake = { x: c.x, y: c.y };
        let ok = false;
        if (def.range === "melee") ok = cheby(caster, fake) === 1;
        else if (def.range === "ranged") ok = cheby(caster, fake) <= 3 && losClear(b, caster, fake);
        else if (def.range === "line") ok = (caster.x === c.x || caster.y === c.y) && losClear(b, caster, fake);
        else if (def.range === "aoe") ok = cheby(caster, fake) === 1;
        if (ok) hits.push({ x: c.x, y: c.y, cacheId: c.id });
      });
    }
    return hits;
  }

  function captureOdds(run, enemy, inst) {
    if (!enemy || enemy.hp <= 0) return 0;
    const def = inst ? cardDef(inst) : D.CARDS.capture_seal;
    const hpFactor = 1 - enemy.hp / enemy.maxHp;
    let odds = 0.12 + hpFactor * 0.58;
    ["burn", "chill", "shock", "blight", "wet"].forEach((s) => {
      if (enemy.statuses[s]) odds += 0.08;
    });
    const tile = tileAt(run.battle, enemy.x, enemy.y);
    if (tile.terrain === "grass") odds += 0.08;
    if (hasRelic(run, "binding_charm")) odds += 0.12;
    if (hasRelic(run, "blight_vial") && enemy.statuses.blight) odds += 0.18;
    if (def.bonus) odds += def.bonus;
    if (D.MONSTERS[enemy.monsterId].role === "elite") odds -= 0.12;
    if (D.MONSTERS[enemy.monsterId].role === "boss") odds -= 0.28;
    if (run.battle && run.battle.berryBoost) odds += 0.2;
    if (run.perk === "tide_compass") odds += 0.08;
    if (run.wins < 2) odds += 0.12;
    return Math.max(0.05, Math.min(0.95, odds));
  }

  function isFlanked(battle, attacker, target) {
    if (!attacker || attacker.side !== "ally") return false;
    return livingAllies(battle).some((a) => a.id !== attacker.id && orthoAdj(a, target));
  }

  function previewDamage(run, attacker, target, base, element) {
    let dmg = base + (attacker.atkBonus || 0);
    if (element === "ember" && hasRelic(run, "ember_heart") && attacker.side === "ally") dmg += 2;
    if (element === "storm" && hasRelic(run, "storm_lantern") && attacker.side === "ally") dmg += 2;
    if (attacker.statuses && attacker.statuses.blight) dmg = Math.max(1, dmg - 2);
    dmg = Math.round(dmg * D.matchup(element, target.element));
    if (isFlanked(run.battle, attacker, target)) dmg += Math.max(2, Math.ceil(dmg * 0.3));
    if (target.statuses.vulnerable) dmg += 4;
    return dmg;
  }

  function applyStatus(run, unit, status) {
    if (!status || !unit || unit.hp <= 0) return;
    const had = Object.assign({}, unit.statuses);
    unit.statuses[status] = (unit.statuses[status] || 0) + 2;
    react(run, unit, status, null, had);
  }

  function react(run, unit, status, element, had) {
    const b = run.battle;
    had = had || {};
    if ((status === "shock" && (had.chill || unit.statuses.chill)) || (status === "chill" && (had.shock || unit.statuses.shock))) {
      dealRaw(unit, 6, b, "Shatter");
      unit.statuses.vulnerable = 1;
      b.fx.push({ type: "combo", name: "Shatter", x: unit.x, y: unit.y });
      b.log.push("Shatter!");
    }
    const thornHit = element === "thorn";
    if ((unit.statuses.burn || had.burn) && (status === "blight" || thornHit || had.blight && status === "burn")) {
      b.enemies.concat(livingAllies(b)).forEach((u) => {
        if (u.id !== unit.id && u.hp > 0 && cheby(u, unit) === 1) dealRaw(u, 3, b, "Wildfire");
      });
      b.fx.push({ type: "combo", name: "Wildfire", x: unit.x, y: unit.y });
      b.log.push("Wildfire!");
    }
    if (status === "shock" && (had.wet || unit.statuses.wet || element === "tide")) {
      const other = b.enemies.find((e) => e.hp > 0 && e.id !== unit.id) || livingAllies(b).find((a) => a.id !== unit.id);
      if (other) dealRaw(other, 4, b, "Conduct");
      b.fx.push({ type: "combo", name: "Conduct", x: unit.x, y: unit.y });
      b.log.push("Conduct!");
    }
  }

  function checkSignatureCombos(run, attacker, target, element, had) {
    const b = run.battle;
    had = had || {};
    if (element === "storm" && (had.wet || target.statuses.wet)) {
      dealRaw(target, 6, b, "ELECTROSHOCK");
      target.statuses.stun = 1;
      b.fx.push({ type: "combo", name: "ELECTROSHOCK!", x: target.x, y: target.y });
      b.fx.push({ type: "shake" });
      b.log.push("ELECTROSHOCK!");
    }
    if (element === "thorn" && (had.burn || target.statuses.burn)) {
      dealRaw(target, 5, b, "WILDFIRE");
      b.enemies.concat(livingAllies(b)).forEach((u) => {
        if (u.id !== target.id && u.hp > 0 && cheby(u, target) === 1) dealRaw(u, 4, b, "Wildfire");
      });
      b.fx.push({ type: "combo", name: "WILDFIRE!", x: target.x, y: target.y });
      b.fx.push({ type: "shake" });
      b.log.push("WILDFIRE!");
    }
    if (element === "shadow" && (had.burn || had.wet || target.statuses.burn || target.statuses.wet)) {
      dealRaw(target, 4, b, "ECLIPSE");
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + 4);
      b.fx.push({ type: "combo", name: "ECLIPSE DRAIN!", x: target.x, y: target.y });
      b.fx.push({ type: "heal", x: attacker.x, y: attacker.y, amount: 4 });
      b.log.push("ECLIPSE DRAIN!");
    }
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
    let dmg = base + (attacker.atkBonus || 0);
    if (element === "ember" && hasRelic(run, "ember_heart") && attacker.side === "ally") dmg += 2;
    if (element === "storm" && hasRelic(run, "storm_lantern") && attacker.side === "ally") dmg += 2;
    if (attacker.statuses && attacker.statuses.blight) dmg = Math.max(1, dmg - 2);
    if (element === "ember" && run.perk === "ember_crest" && attacker.side === "ally") dmg += 1;
    const atkTile = tileAt(b, attacker.x, attacker.y);
    if (atkTile.terrain === "high") dmg = Math.round(dmg * 1.2);
    if (atkTile.terrain === "water" && (element === "tide" || element === "storm")) dmg = Math.round(dmg * 1.2);
    if (atkTile.terrain === "vent" && element === "ember") dmg = Math.round(dmg * 1.2);
    if ((atkTile.terrain === "thicket" || atkTile.terrain === "grass") && element === "thorn") dmg = Math.round(dmg * 1.2);
    const mult = D.matchup(element, target.element);
    dmg = Math.round(dmg * mult);
    const flank = isFlanked(b, attacker, target);
    if (flank) {
      const bonus = Math.max(2, Math.ceil(dmg * 0.3));
      dmg += bonus;
      b.fx.push({ type: "flank", x: target.x, y: target.y, amount: bonus });
    }
    if (target.statuses.shock) {
      dmg += 3;
      delete target.statuses.shock;
    }
    if (target.statuses.vulnerable) {
      dmg += 4;
      delete target.statuses.vulnerable;
    }
    if (target.trait && target.trait.id === "bedrock") dmg = Math.max(1, dmg - 2);
    const dealt = dealRaw(target, dmg, b, flank ? "FLANK" : (mult > 1 ? "Super" : ""));
    if (mult > 1) b.fx.push({ type: "super", x: target.x, y: target.y });
    b.fx.push({ type: "hit", x: target.x, y: target.y });
    b.fx.push({ type: "lunge", x: attacker.x, y: attacker.y, tx: target.x, ty: target.y });
    const had = Object.assign({}, target.statuses);
    if (status) {
      target.statuses[status] = (target.statuses[status] || 0) + 2;
    }
    if (element === "tide") target.statuses.wet = 2;
    if (element === "tide" && hasRelic(run, "tide_pearl") && attacker.side === "ally") {
      target.statuses.chill = (target.statuses.chill || 0) + 2;
    }
    if (attacker.side === "ally") {
      const trait = D.MONSTERS[attacker.monsterId].trait.id;
      if (!attacker.firstHitUsed && (trait === "kindling")) { target.statuses.burn = (target.statuses.burn || 0) + 2; attacker.firstHitUsed = true; }
      if (trait === "pyreheart" && (attacker.pyreHits || 0) < 2) { target.statuses.burn = (target.statuses.burn || 0) + 2; attacker.pyreHits = (attacker.pyreHits || 0) + 1; }
      if (!attacker.firstHitUsed && trait === "undertow") { target.statuses.chill = (target.statuses.chill || 0) + 2; attacker.firstHitUsed = true; }
      if (!attacker.firstHitUsed && trait === "crestguard") { target.statuses.chill = (target.statuses.chill || 0) + 2; attacker.firstHitUsed = true; }
      if (trait === "crestguard" && element === "tide" && !attacker.crestUsed) { gainArmour(attacker, 2); attacker.crestUsed = true; }
      if (!attacker.firstHitUsed && trait === "deepcurrent") { target.statuses.chill = (target.statuses.chill || 0) + 2; attacker.firstHitUsed = true; }
      if (trait === "deepcurrent" && element === "tide") attacker.hp = Math.min(attacker.maxHp, attacker.hp + 1);
      if (trait === "rime") target.statuses.chill = (target.statuses.chill || 0) + 2;
      if (!attacker.firstHitUsed && hasRelic(run, "shadow_veil")) { target.statuses.blight = (target.statuses.blight || 0) + 2; attacker.firstHitUsed = true; }
      if (element === "tide" && hasRelic(run, "coral_charm")) attacker.hp = Math.min(attacker.maxHp, attacker.hp + 2);
    }
    if (attacker.trait && attacker.trait.id === "nightbloom") target.statuses.blight = (target.statuses.blight || 0) + 2;
    if (target.side === "enemy") {
      if (target.trait && target.trait.id === "staticcoat" && cheby(attacker, target) === 1) {
        attacker.statuses.shock = (attacker.statuses.shock || 0) + 2;
      }
      if (target.trait && (target.trait.id === "sporeveil" || target.trait.id === "lanternfade")) attacker.statuses.blight = (attacker.statuses.blight || 0) + 2;
    }
    if (target.thorns && cheby(attacker, target) === 1) dealRaw(attacker, target.thorns, b, "Thorns");
    if (status) react(run, target, status, element, had);
    else if (element === "thorn" && (target.statuses.burn || had.burn)) react(run, target, null, "thorn", had);
    else if (element === "tide" && (target.statuses.shock || had.shock)) react(run, target, "shock", "tide", had);
    checkSignatureCombos(run, attacker, target, element, had);
    return { dmg: dealt, mult, flank };
  }

  function afterMove(caster, from, battle, run) {
    const tile = tileAt(battle, from.x, from.y);
    if (D.MONSTERS[caster.monsterId].trait.id === "cinderdust") tile.burn = 2;
    if (run) collectPickup(run, caster);
    const now = tileAt(battle, caster.x, caster.y);
    if (now.terrain === "water") caster.statuses.wet = 2;
  }

  function gainArmour(unit, n) {
    unit.armour = Math.min(16, (unit.armour || 0) + n);
    if (D.MONSTERS[unit.monsterId] && D.MONSTERS[unit.monsterId].trait.id === "sunbask") {
      unit.hp = Math.min(unit.maxHp, unit.hp + 2);
    }
  }

  function harvestCard(run, monsterId) {
    const id = pick(D.MONSTERS[monsterId].cards);
    run.deck.push(makeCardInst(id, false));
    return id;
  }

  function addSignatureCards(run, monsterId) {
    D.MONSTERS[monsterId].cards.forEach((cid) => run.deck.push(makeCardInst(cid, false)));
  }

  function scaleCapturedMember(run, member) {
    const actNow = run.act || 1;
    const cap = actNow === 3 ? 8 : (actNow === 2 ? 6 : 4);
    const target = Math.min(cap, 1 + Math.floor((run.wins || 0) / 3) + (actNow === 3 ? 3 : (actNow === 2 ? 1 : 0)));
    while (member.level < target) {
      member.level += 1;
      member.atkBonus = (member.atkBonus || 0) + 2;
      const def = D.MONSTERS[member.monsterId];
      const nextMax = monsterMaxHp(run, def, member.level);
      member.maxHp = nextMax;
      member.hp = nextMax;
      upgradeSignature(run, member.monsterId);
    }
    return member;
  }

  function addToSquad(run, monsterId) {
    const member = scaleCapturedMember(run, makeSquadMember(run, monsterId));
    if (run.squad.length < 3) run.squad.push(member);
    else run.reserve.push(member);
    addSignatureCards(run, monsterId);
    run.captures += 1;
    return member;
  }

  function deployCapturedAlly(run, member) {
    const b = run.battle;
    if (!b || b.over || !member) return;
    const def = D.MONSTERS[member.monsterId];
    const spot = emptySpawn(b, false);
    b.allies.push({
      id: "ally-" + member.uid,
      side: "ally",
      squadUid: member.uid,
      monsterId: member.monsterId,
      name: def.name,
      element: def.element,
      x: spot.x,
      y: spot.y,
      hp: member.hp,
      maxHp: member.maxHp,
      armour: 0,
      statuses: {},
      trait: def.trait,
      role: def.archetype || "striker",
      firstHitUsed: false,
      atkBonus: member.atkBonus || 0
    });
  }

  function autoClaimCapture(run, monsterId) {
    if (findOwned(run, monsterId)) {
      empowerDuplicate(run, monsterId);
      return "duplicate";
    }
    const before = run.squad.length;
    const member = addToSquad(run, monsterId);
    if (before < 3) {
      deployCapturedAlly(run, member);
      toast(run, D.MONSTERS[monsterId].name + " joined your squad!");
      return "squad";
    }
    toast(run, D.MONSTERS[monsterId].name + " joined your Reserve Box!");
    return "reserve";
  }

  function markDeadEnemies(run) {
    const b = run.battle;
    b.enemies.filter((e) => e.hp <= 0 && !e.gone).forEach((e) => {
      e.gone = true;
      if (!e.captured) b.defeated.push(e.monsterId);
    });
  }

  function checkBattleEnd(run) {
    const b = run.battle;
    markDeadEnemies(run);
    livingAllies(b).forEach((a) => {
      if (a.hp <= 0) a.hp = 0;
    });
    b.allies.forEach((a) => { if (a.hp <= 0) a.fainted = true; });
    if (!livingAllies(b).length) {
      syncSquadFromBattle(run);
      b.over = true;
      b.victory = false;
      b.phase = "done";
      run.screen = "defeat";
      clearSave();
      return true;
    }
    if (!b.enemies.filter((e) => e.hp > 0).length) {
      b.over = true;
      b.victory = true;
      b.phase = "done";
      syncSquadFromBattle(run);
      run.wins += 1;
      if (b.kind === "elite") noteQuest(run, "elite");
      livingSquad(run).forEach((m) => grantXp(run, m, b.kind === "boss" ? 4 : (b.kind === "elite" ? 3 : 2)));
      openReward(run);
      return true;
    }
    if (!selectedAlly(b) && livingAllies(b)[0]) b.selectedAlly = livingAllies(b)[0].id;
    return false;
  }

  function ensureBattleStarted(run) {
    if (run.battle && run.battle.phase === "formation") beginBattle(run);
  }

  function playCard(run, cardUid, tx, ty) {
    const b = run.battle;
    if (!b || b.over) return { ok: false, reason: "Not your turn." };
    if (b.phase === "formation") beginBattle(run);
    if (b.phase !== "player") return { ok: false, reason: "Not your turn." };
    const handIx = b.hand.indexOf(cardUid);
    if (handIx === -1) return { ok: false, reason: "Card is not in hand." };
    const inst = instByUid(run, cardUid);
    const def = cardDef(inst);
    if (!cardUsable(run, inst)) return { ok: false, reason: "Needs " + (D.ELEMENTS[cardNeedsElement(def)] || {}).name + "." };
    const caster = casterFor(run, inst);
    if (!caster) return { ok: false, reason: "No living monster can cast that card." };
    const cost = cardCost(run, inst);
    if (b.energy < cost) return { ok: false, reason: "Not enough energy." };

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
    b.selectedAlly = caster.id;

    if (def.range === "move1" || def.range === "move2") {
      const from = { x: caster.x, y: caster.y };
      caster.x = tx;
      caster.y = ty;
      afterMove(caster, from, b, run);
      b.fx.push({ type: "move", x: tx, y: ty });
      if (def.armour) gainArmour(caster, def.armour);
      if (def.heal) caster.hp = Math.min(caster.maxHp, caster.hp + def.heal);
      if (def.dmg) {
        const foe = b.enemies.find((e) => e.hp > 0 && cheby(caster, e) === 1);
        if (foe) dealAttack(run, caster, foe, def.dmg, def.element || caster.element, def.status);
      } else if (def.status) {
        const foe = b.enemies.find((e) => e.hp > 0 && cheby(caster, e) === 1);
        if (foe) applyStatus(run, foe, def.status);
      }
    } else if (def.range === "self") {
      if (def.armour) gainArmour(caster, def.armour);
      if (def.heal) caster.hp = Math.min(caster.maxHp, caster.hp + def.heal);
    } else if (def.kind === "capture") {
      const enemy = enemyAt(b, tx, ty);
      return finishCapture(run, inst, enemy);
    } else if (def.range === "aoe") {
      b.enemies.filter((e) => e.hp > 0 && cheby(caster, e) === 1).forEach((e) => {
        dealAttack(run, caster, e, def.dmg, def.element, def.status);
      });
    } else {
      const enemy = enemyAt(b, tx, ty);
      const cache = cacheAt(b, tx, ty);
      if (enemy) {
        if (def.armour) gainArmour(caster, def.armour);
        if (def.thorns) caster.thorns = def.thorns;
        if (def.dmg) dealAttack(run, caster, enemy, def.dmg, def.element, def.status);
        else if (def.status) applyStatus(run, enemy, def.status);
        if (def.splash) {
          b.enemies.filter((e) => e.hp > 0 && e.id !== enemy.id && cheby(e, enemy) === 1).forEach((e) => {
            dealAttack(run, caster, e, def.splash, def.element, def.status);
          });
        }
        if (def.allyArmour || def.allyHeal) {
          livingAllies(b).forEach((ally) => {
            if (def.allyArmour) gainArmour(ally, def.allyArmour);
            if (def.allyHeal) ally.hp = Math.min(ally.maxHp, ally.hp + def.allyHeal);
          });
        }
      } else if (cache) {
        hitCache(run, caster, cache, def.dmg || 5, def.element || caster.element);
      }
    }

    syncSquadFromBattle(run);
    checkBattleEnd(run);
    save(run);
    return { ok: true };
  }

  function finishCapture(run, inst, enemy) {
    const b = run.battle;
    const odds = captureOdds(run, enemy, inst);
    b.fx.push({ type: "capture", x: enemy.x, y: enemy.y, odds });
    if (rand() <= odds) {
      enemy.hp = 0;
      enemy.gone = true;
      enemy.captured = true;
      b.captured.push(enemy.monsterId);
      b.log.push(enemy.name + " was bound. (" + Math.round(odds * 100) + "%)");
      const dest = autoClaimCapture(run, enemy.monsterId);
      markCaught(enemy.monsterId);
      noteQuest(run, "capture");
      checkBattleEnd(run);
      if (dest === "squad") toast(run, enemy.name + " joined your squad!");
      else if (dest === "reserve") toast(run, enemy.name + " joined your Reserve Box!");
      save(run);
      return { ok: true, captured: true, duplicate: dest === "duplicate", joined: dest, odds };
    }
    b.log.push(enemy.name + " broke free. (" + Math.round(odds * 100) + "%)");
    save(run);
    return { ok: true, captured: false, odds };
  }

  function resolveCaptureChoice(run, choice) {
    const pending = run.pendingCapture;
    if (!pending) return run;
    const id = pending.monsterId;
    if (choice === "join") addToSquad(run, id);
    else if (choice === "reserve") {
      run.reserve.push(makeSquadMember(run, id));
      addSignatureCards(run, id);
      run.captures += 1;
    } else if (choice === "harvest") harvestCard(run, id);
    run.pendingCapture = null;
    if (run.battle && !run.battle.over) run.screen = "battle";
    else if (run.battle && run.battle.victory) openReward(run);
    if (run.screen !== "reward") save(run);
    return run;
  }

  function pickEnemyTarget(battle, enemy) {
    const allies = livingAllies(battle);
    if (!allies.length) return null;
    const role = enemy.role || D.MONSTERS[enemy.monsterId].archetype;
    allies.sort((a, c) => {
      if (role === "agile" || role === "striker") {
        const exposedA = livingAllies(battle).some((o) => o.id !== a.id && orthoAdj(o, a)) ? 1 : 0;
        const exposedC = livingAllies(battle).some((o) => o.id !== c.id && orthoAdj(o, c)) ? 1 : 0;
        if (exposedA !== exposedC) return exposedA - exposedC;
        if (a.hp !== c.hp) return a.hp - c.hp;
      }
      const da = cheby(enemy, a);
      const dc = cheby(enemy, c);
      if (da !== dc) return da - dc;
      return a.hp - c.hp;
    });
    return allies[0];
  }

  function nearestPickup(battle, unit, preferPotion) {
    const list = (battle.pickups || []).slice();
    if (!list.length) return null;
    list.sort((a, c) => {
      if (preferPotion) {
        if (a.kind === "potion" && c.kind !== "potion") return -1;
        if (c.kind === "potion" && a.kind !== "potion") return 1;
      }
      return cheby(unit, a) - cheby(unit, c);
    });
    return list[0];
  }

  function rollIntent(run, enemy) {
    const b = run.battle;
    const def = D.MONSTERS[enemy.monsterId];
    const role = enemy.role || def.archetype || "striker";
    const target = pickEnemyTarget(b, enemy);
    const dist = target ? cheby(enemy, target) : 9;
    const hurt = enemy.hp < enemy.maxHp * 0.55;
    const potion = nearestPickup(b, enemy, true);
    const canGuard = enemy.lastIntent !== "guard" && (enemy.guardCooldown || 0) <= 0 && (enemy.armour || 0) < 10;
    if (role === "tank" && canGuard && ((hurt && rand() < 0.45) || rand() < 0.22)) {
      enemy.intent = { kind: "guard", armour: 4 + (def.role === "elite" || def.role === "boss" ? 2 : 0), label: "Guard" };
      enemy.lastIntent = "guard";
      enemy.guardCooldown = 2;
      return;
    }
    if (enemy.guardCooldown > 0) enemy.guardCooldown -= 1;
    if (def.role === "boss") {
      const beat = (enemy.bossBeat || 0) % 3;
      enemy.bossBeat = (enemy.bossBeat || 0) + 1;
      if (beat === 0 && target) {
        const storm = enemy.monsterId === "tempestus";
        const tide = enemy.monsterId === "tidaltalon";
        enemy.intent = { kind: "heavy", dmg: storm ? 8 : 7, label: storm ? "Surge" : (tide ? "Riptide" : "Inferno"), targetId: target.id, targetName: target.name, tx: target.x, ty: target.y };
        enemy.lastIntent = "heavy";
        return;
      }
      if (beat === 1) {
        enemy.intent = { kind: "guard", armour: 4, label: "Recover" };
        enemy.lastIntent = "recover";
        return;
      }
    }
    if (role === "agile" && potion && (hurt && potion.kind === "potion" || rand() < 0.45)) {
      enemy.intent = { kind: "pickup", label: "Pickup", tx: potion.x, ty: potion.y, pickup: potion.kind };
      return;
    }
    if ((def.role === "elite" || def.role === "boss") && rand() < 0.28 && target) {
      const st = def.element === "ember" ? "burn" : def.element === "tide" ? "chill" : def.element === "storm" ? "shock" : "blight";
      enemy.intent = { kind: "status", status: st, label: D.STATUS_INFO[st].name, targetId: target.id, targetName: target.name, tx: target.x, ty: target.y };
      return;
    }
    if (role === "striker" && target && dist > 1 && dist <= 3) {
      let dmg = enemy.atk;
      if (enemy.statuses.blight) dmg = Math.max(1, dmg - 2);
      enemy.intent = { kind: "attack", dmg, label: "Strike " + dmg, targetId: target.id, targetName: target.name, tx: target.x, ty: target.y, ranged: true };
      return;
    }
    if (!target) {
      enemy.intent = { kind: "guard", armour: 4, label: "Guard" };
      enemy.lastIntent = "guard";
    } else if (dist > 1) {
      enemy.intent = { kind: "advance", label: role === "tank" ? "Hold" : "Advance", dmg: enemy.atk, targetId: target.id, targetName: target.name, tx: target.x, ty: target.y };
    } else {
      let dmg = enemy.atk;
      if (enemy.statuses.blight) dmg = Math.max(1, dmg - 2);
      enemy.intent = { kind: "attack", dmg, label: "Strike " + dmg, targetId: target.id, targetName: target.name, tx: target.x, ty: target.y };
    }
    if (enemy.intent) enemy.lastIntent = enemy.intent.kind;
  }

  function resolveIntentTarget(battle, enemy) {
    const intent = enemy.intent || {};
    let target = livingAllies(battle).find((a) => a.id === intent.targetId);
    if (!target) target = pickEnemyTarget(battle, enemy);
    return target;
  }

  function stepToward(battle, enemy, tx, ty) {
    const chill = enemy.statuses.chill ? 1 : 0;
    const steps = Math.max(0, (D.MONSTERS[enemy.monsterId].move || 1) - chill);
    for (let s = 0; s < steps; s++) {
      let best = null;
      let bestD = cheby(enemy, { x: tx, y: ty });
      [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].forEach((d) => {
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

  function tickBurn(unit, battle) {
    if (unit.statuses.burn) {
      dealRaw(unit, 2, battle, "Burn");
      unit.statuses.burn -= 1;
      if (unit.statuses.burn <= 0) delete unit.statuses.burn;
    }
  }

  function endTurn(run) {
    const b = run.battle;
    if (!b || b.over) return { ok: false };
    if (b.phase === "formation") beginBattle(run);
    if (b.phase !== "player") return { ok: false };
    b.phase = "enemy";
    b.selected = null;
    b.hand.forEach((id) => b.discard.push(id));
    b.hand = [];

    livingAllies(b).forEach((a) => {
      const tile = tileAt(b, a.x, a.y);
      const traitId = D.MONSTERS[a.monsterId].trait.id;
      if (traitId === "leaflitter" && (tile.terrain === "grass" || tile.terrain === "thicket")) a.hp = Math.min(a.maxHp, a.hp + 2);
      if (traitId === "ironbriar" && (tile.terrain === "grass" || tile.terrain === "thicket")) a.hp = Math.min(a.maxHp, a.hp + 3);
      if (traitId === "briarhide" && (tile.terrain === "grass" || tile.terrain === "thicket")) a.hp = Math.min(a.maxHp, a.hp + 2);
      if (tile.terrain === "thicket" || tile.terrain === "grass") gainArmour(a, 3);
      if (tile.terrain === "water") a.statuses.wet = 2;
    });

    b.enemies.filter((e) => e.hp > 0).forEach((enemy) => {
      if (enemy.statuses.stun) {
        delete enemy.statuses.stun;
        b.log.push(enemy.name + " is stunned and skips a turn.");
        return;
      }
      const intent = enemy.intent || { kind: "attack", dmg: enemy.atk };
      const target = resolveIntentTarget(b, enemy);
      if (intent.kind === "guard") enemy.armour = Math.min(12, (enemy.armour || 0) + intent.armour);
      else if (intent.kind === "heavy") {
        livingAllies(b).forEach((ally) => {
          if (cheby(enemy, ally) <= 2) dealAttack(run, enemy, ally, intent.dmg || 7, enemy.element, enemy.monsterId === "tempestus" ? "shock" : (enemy.monsterId === "tidaltalon" ? "chill" : "burn"));
        });
      } else if (intent.kind === "pickup") {
        stepToward(b, enemy, intent.tx, intent.ty);
        collectPickup(run, enemy);
      } else if (target && intent.kind === "status") {
        if (cheby(enemy, target) <= 2) applyStatus(run, target, intent.status);
        else stepToward(b, enemy, target.x, target.y);
      } else if (target && intent.kind === "advance") {
        if (enemy.role === "tank") {
          const wounded = b.enemies.filter((e) => e.hp > 0 && e.id !== enemy.id).sort((a, c) => a.hp - c.hp)[0];
          if (wounded && target) {
            const bx = Math.round((wounded.x + target.x) / 2);
            const by = Math.round((wounded.y + target.y) / 2);
            stepToward(b, enemy, bx, by);
          } else stepToward(b, enemy, target.x, target.y);
        } else stepToward(b, enemy, target.x, target.y);
        collectPickup(run, enemy);
        if (cheby(enemy, target) === 1) dealAttack(run, enemy, target, intent.dmg || enemy.atk, enemy.element, null);
      } else if (target) {
        const reach = intent.ranged ? 3 : 1;
        if (cheby(enemy, target) > reach) stepToward(b, enemy, target.x, target.y);
        collectPickup(run, enemy);
        const now = livingAllies(b).find((a) => a.id === target.id) || pickEnemyTarget(b, enemy);
        if (now && cheby(enemy, now) <= reach) {
          let st = enemy.trait.id === "rime" ? "chill" : null;
          dealAttack(run, enemy, now, intent.dmg || enemy.atk, enemy.element, st);
        }
      }
      tickBurn(enemy, b);
      if (enemy.armour) enemy.armour = Math.max(0, enemy.armour - 4);
      const et = tileAt(b, enemy.x, enemy.y);
      if (et.terrain === "vent") {
        if (enemy.trait.id === "furnaceheart") enemy.hp = Math.min(enemy.maxHp, enemy.hp + 3);
        else if (enemy.trait.id === "stormcore") enemy.statuses.shock = 0;
        else if (enemy.trait.id === "tidecore") enemy.hp = Math.min(enemy.maxHp, enemy.hp + 2);
        else if (enemy.element !== "ember") {
          dealRaw(enemy, 2, b, "Vent");
          enemy.statuses.burn = (enemy.statuses.burn || 0) + 2;
        }
      }
      if (et.terrain === "water") enemy.statuses.wet = 2;
      if (et.terrain === "thicket") enemy.armour = Math.min(12, (enemy.armour || 0) + 3);
      if (et.burn) { dealRaw(enemy, 2, b, "Ash"); et.burn -= 1; }
    });

    livingAllies(b).forEach((a) => {
      const tile = tileAt(b, a.x, a.y);
      if (tile.terrain === "vent" && a.element !== "ember") {
        dealRaw(a, 2, b, "Vent");
        a.statuses.burn = (a.statuses.burn || 0) + 2;
      }
      if (tile.terrain === "water") a.statuses.wet = 2;
      if (tile.burn) { dealRaw(a, 2, b, "Ash"); tile.burn -= 1; }
      tickBurn(a, b);
      if (a.statuses.chill) {
        a.statuses.chill -= 1;
        if (a.statuses.chill <= 0) delete a.statuses.chill;
      }
      if (a.statuses.wet) {
        a.statuses.wet -= 1;
        if (a.statuses.wet <= 0) delete a.statuses.wet;
      }
    });
    b.enemies.forEach((e) => {
      if (e.statuses.chill) {
        e.statuses.chill -= 1;
        if (e.statuses.chill <= 0) delete e.statuses.chill;
      }
    });

    syncSquadFromBattle(run);
    if (checkBattleEnd(run)) return { ok: true };
    noteStall(run);
    b.turn += 1;
    b.enemies.filter((e) => e.hp > 0).forEach((e) => rollIntent(run, e));
    startPlayerTurn(run, false);
    save(run);
    return { ok: true };
  }

  function cardRewardPool(run) {
    const pool = ["dash", "guard", "greater_seal", "bind_pulse", "tag_strike", "step", "rally", "capture_seal"];
    const ownedEls = {};
    ownedMembers(run).forEach((s) => {
      ownedEls[D.MONSTERS[s.monsterId].element] = true;
      D.MONSTERS[s.monsterId].cards.forEach((c) => pool.push(c));
    });
    wildPool(run).concat(elitePool(run)).forEach((id) => {
      if (ownedEls[D.MONSTERS[id].element] || (run.act || 1) >= 2) D.MONSTERS[id].cards.forEach((c) => pool.push(c));
    });
    if ((run.act || 1) === 2) {
      ["ember_pounce", "riptide_surge", "thorn_charge", "talon_rake", "gale_tide"].forEach((id) => {
        if (D.CARDS[id]) pool.push(id);
      });
    }
    if ((run.act || 1) === 3) {
      ["magma_nova", "abyssal_deluge", "briar_bastion", "tempest_lash", "sky_surge"].forEach((id) => {
        if (D.CARDS[id]) pool.push(id);
      });
    }
    return pool;
  }

  function openReward(run) {
    const b = run.battle;
    const node = findNode(run.map, run.nodeId);
    const nCards = hasRelic(run, "hunters_pack") ? 4 : 3;
    const pool = shuffle(cardRewardPool(run));
    const cards = [];
    pool.forEach((id) => { if (cards.length < nCards && cards.indexOf(id) === -1) cards.push(id); });
    let special = !!(node && (node.type === "elite" || node.type === "boss"));
    if (b.cacheBroken) {
      const bonus = pick(["card", "relic", "monster"]);
      if (bonus === "card") {
        const extra = shuffle(cardRewardPool(run)).find((id) => cards.indexOf(id) === -1);
        if (extra) cards.push(extra);
      } else if (bonus === "relic") special = true;
      else autoClaimCapture(run, pick(wildPool(run)));
    }
    run.reward = { cards, recruitIds: [], special: true, essence: true, taken: false, nodeType: node ? node.type : "battle", bossClear: !!(node && node.type === "boss"), cacheBroken: !!b.cacheBroken };
    run.screen = "reward";
    if (!run.toast) toast(run, "Saved");
    save(run);
  }

  function recruitMonster(run, monsterId) {
    if (findOwned(run, monsterId)) {
      empowerDuplicate(run, monsterId);
      return;
    }
    addToSquad(run, monsterId);
    if (run.squad.length > 3) {
      const extra = run.squad.pop();
      run.reserve.push(extra);
    }
  }

  function claimReward(run, choice) {
    if (!run.reward) return run;
    if (choice.type === "card") run.deck.push(makeCardInst(choice.cardId, false));
    else if (choice.type === "heal") {
      ownedMembers(run).forEach((s) => {
        s.fainted = false;
        s.hp = Math.min(s.maxHp, s.hp + Math.ceil(s.maxHp * 0.3));
      });
    } else if (choice.type === "recruit") recruitMonster(run, choice.monsterId);
    else if (choice.type === "upgrade") {
      const up = run.deck.find((c) => c.uid === choice.uid && !c.upgraded) || run.deck.find((c) => !c.upgraded);
      if (up) up.upgraded = true;
    } else if (choice.type === "essence") {
      const relic = pickRelicOffer(run)[0];
      if (relic && run.relics.indexOf(relic) === -1) applyRelic(run, relic);
      else ownedMembers(run).forEach((s) => { s.hp = Math.min(s.maxHp, s.hp + 8); });
    }
    const node = findNode(run.map, run.nodeId);
    run.reward = null;
    run.battle = null;
    if (node && node.type === "boss") {
      unlockActClear(run.act || 1);
      if ((run.act || 1) < 3) {
        run.screen = "evolve";
        save(run);
      } else {
        run.screen = "victory";
        clearSave();
      }
    } else {
      run.screen = "map";
      save(run);
    }
    return run;
  }

  function evolveStarter(run) {
    const fromId = currentStarterForm(run);
    const evo = D.EVOLUTIONS[fromId];
    if (!evo) return run;
    const member = ownedMembers(run).find((s) => s.monsterId === fromId) || run.squad[0];
    if (member) {
      member.monsterId = evo.into;
      member.maxHp += evo.hp;
      member.hp = member.maxHp;
      member.atkBonus = (member.atkBonus || 0) + evo.atk;
      member.fainted = false;
    }
    if (!run.deck.find((c) => c.cardId === evo.card)) run.deck.push(makeCardInst(evo.card, false));
    markCaught(evo.into);
    ownedMembers(run).forEach((s) => {
      s.fainted = false;
      s.hp = s.maxHp;
    });
    run.evolved = true;
    run.evolutionTier = evo.tier;
    run.starterEvolved = evo.into;
    run.act = evo.nextAct;
    run.quest = defaultQuest(evo.nextAct);
    run.map = generateMap(evo.nextAct);
    run.nodeId = null;
    run.path = [];
    run.battle = null;
    run.reward = null;
    run.screen = "map";
    toast(run, D.MONSTERS[evo.into].name + " is ready. Act " + evo.nextAct + " begins.");
    save(run);
    return run;
  }

  function pickRelicOffer(run) {
    return shuffle(Object.keys(D.RELICS).filter((id) => run.relics.indexOf(id) === -1)).slice(0, 3);
  }

  function applyRelic(run, id) {
    if (run.relics.indexOf(id) !== -1) return;
    run.relics.push(id);
    if (id === "stone_idol") {
      ownedMembers(run).forEach((s) => { s.maxHp += 6; s.hp += 6; });
    }
  }

  function enterNode(run, nodeId) {
    const avail = availableNodes(run);
    if (avail.indexOf(nodeId) === -1) return { ok: false, reason: "That path is closed." };
    const node = findNode(run.map, nodeId);
    run.nodeId = nodeId;
    run.path.push(nodeId);
    if (node.type === "battle" || node.type === "elite" || node.type === "boss") startBattle(run, node);
    else if (node.type === "camp") { run.camp = { done: false }; run.screen = "camp"; }
    else if (node.type === "shrine") { run.shrine = { offers: pickRelicOffer(run) }; run.screen = "shrine"; }
    save(run);
    return { ok: true };
  }

  function campHeal(run) {
    ownedMembers(run).forEach((s) => {
      s.fainted = false;
      s.hp = Math.min(s.maxHp, s.hp + Math.ceil(s.maxHp * 0.4));
    });
    run.camp = null;
    run.screen = "map";
    save(run);
    return run;
  }

  function campEvolve(run, uid) {
    const member = ownedMembers(run).find((s) => s.uid === uid);
    if (!member) return run;
    markEvolveReady(member);
    const line = D.EVOLINES[member.monsterId];
    if (!line || !member.evolveReady) return run;
    const from = member.monsterId;
    member.monsterId = line.next;
    member.maxHp += line.hp;
    member.hp = member.maxHp;
    member.atkBonus = (member.atkBonus || 0) + line.atk;
    member.evolveReady = false;
    D.MONSTERS[line.next].cards.forEach((cid) => {
      if (!run.deck.find((c) => c.cardId === cid)) run.deck.push(makeCardInst(cid, false));
    });
    markCaught(line.next);
    markEvolveReady(member);
    toast(run, D.MONSTERS[from].name + " evolved into " + D.MONSTERS[line.next].name + "!");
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
    if (!b || b.over) return;
    if (b.phase === "formation") beginBattle(run);
    if (b.phase !== "player") return;
    if (b.selected === cardUid) { b.selected = null; return; }
    b.selected = cardUid;
    const inst = instByUid(run, cardUid);
    const def = cardDef(inst);
    const caster = casterFor(run, inst);
    if (caster) b.selectedAlly = caster.id;
    if (!cardUsable(run, inst)) {
      cycleCard(run, cardUid);
      return;
    }
    if (def.range === "self") playCard(run, cardUid, caster ? caster.x : 0, caster ? caster.y : 0);
  }

  function openSquad(run) {
    run.squadPick = null;
    run.screen = "squad";
    save(run);
  }

  function closeSquad(run) {
    run.squadPick = null;
    run.screen = "map";
    save(run);
  }

  function pickSquadMember(run, uid) {
    run.squadPick = run.squadPick === uid ? null : uid;
    save(run);
  }

  function swapSquadSlots(run, uidA, uidB) {
    const all = ownedMembers(run);
    const a = all.find((s) => s.uid === uidA);
    const b = all.find((s) => s.uid === uidB);
    if (!a || !b) return run;
    const aActive = run.squad.findIndex((s) => s.uid === uidA);
    const bActive = run.squad.findIndex((s) => s.uid === uidB);
    const aRes = run.reserve.findIndex((s) => s.uid === uidA);
    const bRes = run.reserve.findIndex((s) => s.uid === uidB);
    if (aActive !== -1 && bRes !== -1) {
      run.squad[aActive] = b;
      run.reserve[bRes] = a;
    } else if (bActive !== -1 && aRes !== -1) {
      run.squad[bActive] = a;
      run.reserve[aRes] = b;
    } else if (aActive !== -1 && bActive !== -1) {
      run.squad[aActive] = b;
      run.squad[bActive] = a;
    }
    run.squadPick = null;
    save(run);
    return run;
  }

  function hpSnap(battle) {
    return {
      ally: livingAllies(battle).reduce((n, a) => n + a.hp, 0),
      enemy: battle.enemies.filter((e) => e.hp > 0).reduce((n, e) => n + e.hp, 0)
    };
  }

  function noteStall(run) {
    const b = run.battle;
    const snap = hpSnap(b);
    if (b.lastHpSnap && snap.ally === b.lastHpSnap.ally && snap.enemy === b.lastHpSnap.enemy) {
      b.stallTurns = (b.stallTurns || 0) + 1;
    } else {
      b.stallTurns = 0;
    }
    b.lastHpSnap = snap;
    if (b.stallTurns >= 3) {
      b.autoPause = true;
      toast(run, "Auto paused: the fight stalled with no HP lost. Take control.");
    }
  }

  function tryPlay(run, uid, x, y) {
    const res = playCard(run, uid, x, y);
    return !!(res && res.ok);
  }

  function autoAct(run) {
    const b = run.battle;
    if (!b || b.over || run.screen !== "battle") return { done: true };
    if (b.autoPause) return { done: true, paused: true };
    if (b.phase === "formation") {
      beginBattle(run);
      return { acted: "start" };
    }
    if (b.phase !== "player") return { done: true };

    const hand = b.hand.map((uid) => ({ uid, inst: instByUid(run, uid), def: cardDef(instByUid(run, uid)) }));
    const heavy = b.enemies.find((e) => e.hp > 0 && e.intent && e.intent.kind === "heavy");
    if (heavy) {
      const guard = hand.find((c) => c.def.armour && cardUsable(run, c.inst) && cardCost(run, c.inst) <= b.energy);
      const threatened = livingAllies(b).find((a) => cheby(a, heavy) <= 2 && (a.armour || 0) < 4);
      if (guard && threatened) {
        b.selectedAlly = threatened.id;
        if (tryPlay(run, guard.uid, 0, 0)) return { acted: "guard" };
      }
      const step = hand.find((c) => (c.def.range === "move1" || c.def.range === "move2") && cardUsable(run, c.inst) && cardCost(run, c.inst) <= b.energy);
      if (step && threatened) {
        b.selectedAlly = threatened.id;
        const tiles = validTargets(run, step.inst);
        tiles.sort((a, c) => cheby(c, heavy) - cheby(a, heavy));
        if (tiles.length && cheby(tiles[0], heavy) > cheby(threatened, heavy) && tryPlay(run, step.uid, tiles[0].x, tiles[0].y)) {
          return { acted: "dodge" };
        }
      }
    }
    const unusable = hand.find((c) => !cardUsable(run, c.inst));
    const seal = hand.find((c) => c.def.kind === "capture" && cardUsable(run, c.inst) && cardCost(run, c.inst) <= b.energy);
    const foes = b.enemies.filter((e) => e.hp > 0).sort((a, c) => {
      const ab = D.MONSTERS[a.monsterId].role === "boss" ? 0 : 1;
      const cb = D.MONSTERS[c.monsterId].role === "boss" ? 0 : 1;
      if (ab !== cb) return ab - cb;
      if (a.hp !== c.hp) return a.hp - c.hp;
      return (a.armour || 0) - (c.armour || 0);
    });
    const prey = foes[0];
    if (seal && prey && D.MONSTERS[prey.monsterId].role !== "boss" && run.squad.length < 3 && prey.hp <= Math.ceil(prey.maxHp * 0.55)) {
      const caster = casterFor(run, seal.inst);
      if (caster) {
        b.selectedAlly = caster.id;
        const tiles = validTargets(run, seal.inst);
        const hit = tiles.find((t) => t.x === prey.x && t.y === prey.y);
        if (hit && tryPlay(run, seal.uid, prey.x, prey.y)) return { acted: "capture" };
      }
    }

    const attacks = hand.filter((c) => (c.def.dmg || c.def.status) && cardUsable(run, c.inst) && cardCost(run, c.inst) <= b.energy)
      .sort((a, c) => ((c.def.dmg || 0) + (c.def.status ? 3 : 0) + (c.def.cost === 2 ? 2 : 0)) - ((a.def.dmg || 0) + (a.def.status ? 3 : 0) + (a.def.cost === 2 ? 2 : 0)));
    for (let i = 0; i < attacks.length; i++) {
      const attack = attacks[i];
      const caster = casterFor(run, attack.inst);
      if (!caster) continue;
      b.selectedAlly = caster.id;
      const tiles = validTargets(run, attack.inst).filter((t) => t.enemyId);
      if (!tiles.length) continue;
      tiles.sort((a, c) => {
        const ea = enemyAt(b, a.x, a.y);
        const ec = enemyAt(b, c.x, c.y);
        const fa = ea && isFlanked(b, caster, ea) ? 0 : 1;
        const fc = ec && isFlanked(b, caster, ec) ? 0 : 1;
        if (fa !== fc) return fa - fc;
        const ba = ea && D.MONSTERS[ea.monsterId].role === "boss" ? 0 : 1;
        const bc = ec && D.MONSTERS[ec.monsterId].role === "boss" ? 0 : 1;
        if (ba !== bc) return ba - bc;
        return (ea ? ea.hp : 99) - (ec ? ec.hp : 99);
      });
      if (tryPlay(run, attack.uid, tiles[0].x, tiles[0].y)) return { acted: "attack" };
    }

    const step = hand.find((c) => (c.def.range === "move1" || c.def.range === "move2") && cardUsable(run, c.inst) && cardCost(run, c.inst) <= b.energy);
    if (step && prey) {
      const caster = casterFor(run, step.inst) || selectedAlly(b);
      if (caster) {
        b.selectedAlly = caster.id;
        const tiles = validTargets(run, step.inst);
        tiles.sort((a, c) => {
          const flankA = livingAllies(b).some((o) => o.id !== caster.id && orthoAdj(o, prey)) && orthoAdj(a, prey) ? 0 : 1;
          const flankC = livingAllies(b).some((o) => o.id !== caster.id && orthoAdj(o, prey)) && orthoAdj(c, prey) ? 0 : 1;
          if (flankA !== flankC) return flankA - flankC;
          const highA = tileAt(b, a.x, a.y).terrain === "high" ? 0 : 1;
          const highC = tileAt(b, c.x, c.y).terrain === "high" ? 0 : 1;
          if (highA !== highC) return highA - highC;
          const hazardA = tileAt(b, a.x, a.y).terrain === "vent" && caster.element !== "ember" ? 1 : 0;
          const hazardC = tileAt(b, c.x, c.y).terrain === "vent" && caster.element !== "ember" ? 1 : 0;
          if (hazardA !== hazardC) return hazardA - hazardC;
          return cheby(a, prey) - cheby(c, prey);
        });
        const dest = tiles.find((t) => !(b.lastAutoMove && b.lastAutoMove.x === t.x && b.lastAutoMove.y === t.y && b.lastAutoMove.id === caster.id)) || tiles[0];
        if (dest && tryPlay(run, step.uid, dest.x, dest.y)) {
          b.lastAutoMove = { id: caster.id, x: dest.x, y: dest.y };
          return { acted: "advance" };
        }
      }
    }

    const mover = livingAllies(b).find((a) => (a.role || D.MONSTERS[a.monsterId].archetype) === "agile") || selectedAlly(b);
    const pickup = mover && mover.hp < mover.maxHp * 0.55 ? nearestPickup(b, mover, true) : null;
    if (pickup && step && mover) {
      b.selectedAlly = mover.id;
      const tiles = validTargets(run, step.inst);
      tiles.sort((a, c) => cheby(a, pickup) - cheby(c, pickup));
      if (tiles.length && cheby(tiles[0], pickup) < cheby(mover, pickup) && tryPlay(run, step.uid, tiles[0].x, tiles[0].y)) {
        return { acted: "pickup" };
      }
    }

    const wounded = livingAllies(b).find((a) => a.hp < a.maxHp * 0.4);
    const guard = hand.find((c) => c.def.armour && cardUsable(run, c.inst) && cardCost(run, c.inst) <= b.energy);
    if (guard && wounded) {
      b.selectedAlly = wounded.id;
      if (tryPlay(run, guard.uid, 0, 0)) return { acted: "guard" };
    }

    if (unusable) {
      cycleCard(run, unusable.uid);
      return { acted: "cycle" };
    }

    endTurn(run);
    return { acted: "end" };
  }

  const META_KEY = "wildbound-meta-v1";

  function loadMeta() {
    try {
      const raw = localStorage.getItem(META_KEY);
      const meta = raw ? JSON.parse(raw) : {};
      meta.seen = meta.seen || {};
      meta.caught = meta.caught || {};
      meta.clears = meta.clears || {};
      return meta;
    } catch (e) {
      return { seen: {}, caught: {}, clears: {} };
    }
  }

  function saveMeta(meta) {
    try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) { /* ignore */ }
  }

  function markSeen(id) {
    if (!id) return;
    const meta = loadMeta();
    meta.seen[id] = true;
    saveMeta(meta);
  }

  function markCaught(id) {
    if (!id) return;
    const meta = loadMeta();
    meta.seen[id] = true;
    meta.caught[id] = true;
    saveMeta(meta);
  }

  function unlockActClear(act) {
    const meta = loadMeta();
    meta.clears[String(act)] = true;
    saveMeta(meta);
  }

  function unlockedPerks() {
    const meta = loadMeta();
    return Object.keys(D.PERKS).filter((id) => meta.clears[String(D.PERKS[id].act)]);
  }

  function save(run) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(clone(run))); } catch (e) { /* ignore */ }
  }

  function migrateRun(run) {
    if (!run) return null;
    if (!run.act) run.act = 1;
    if (run.evolved == null) run.evolved = false;
    if (!run.evolutionTier) {
      const form = run.starterEvolved || (run.squad && run.squad[0] && run.squad[0].monsterId) || run.starter;
      if (form === "pyrofang" || form === "tidereign" || form === "thornwarden") run.evolutionTier = 3;
      else if (form === "flarelynx" || form === "crestfin" || form === "briarbuck") run.evolutionTier = 2;
      else run.evolutionTier = run.evolved ? 2 : 1;
    }
    if (run.act === 2 && run.evolutionTier === 3 && (run.starterEvolved === "pyrofang" || run.starterEvolved === "tidereign" || run.starterEvolved === "thornwarden")) {
      run.act = 3;
    }
    if (!run.quest || run.quest.act !== run.act) run.quest = defaultQuest(run.act);
    if (!run.reserve) run.reserve = [];
    return run;
  }

  function load() {
    try {
      let raw = localStorage.getItem(SAVE_KEY);
      if (!raw) {
        for (let i = 0; i < OLD_SAVE_KEYS.length; i++) {
          raw = localStorage.getItem(OLD_SAVE_KEYS[i]);
          if (raw) break;
        }
      }
      if (!raw) return null;
      const run = migrateRun(JSON.parse(raw));
      if (run && run.seed) seedRng(run.seed);
      return run;
    } catch (e) { return null; }
  }

  function clearSave() {
    try {
      localStorage.removeItem(SAVE_KEY);
      OLD_SAVE_KEYS.forEach((k) => localStorage.removeItem(k));
    } catch (e) { /* ignore */ }
  }

  function hasSave() {
    const run = load();
    return !!(run && run.squad && run.squad.length && run.screen !== "victory" && run.screen !== "defeat" && run.screen !== "title" && run.screen !== "starters");
  }

  function saveSummary(run) {
    if (!run) return "";
    const node = run.map && run.nodeId ? findNode(run.map, run.nodeId) : null;
    const step = node ? ("Node " + (node.row + 1)) : "Start";
    const names = (run.squad || []).map((s) => D.MONSTERS[s.monsterId].name).join(", ");
    const reserve = (run.reserve || []).length;
    const actName = (D.ACTS[run.act || 1] && D.ACTS[run.act || 1].name) || "Act 1";
    return "Act " + (run.act || 1) + " · " + actName + " · " + step + " · " + names + (reserve ? (" · Reserve " + reserve) : "");
  }

  global.WBEngine = {
    COLS, ROWS, SAVE_KEY, XP_NEED,
    seedRng, rand, newRun, startRun, generateMap, availableNodes, findNode, grantXp,
    enterNode, startBattle, beginBattle, playCard, selectCard, selectAlly, reposition, endTurn,
    validTargets, captureOdds, cardDef, instByUid, cardCost, enemiesInRange, casterFor, selectedAlly,
    cardUsable, cycleCard, formationSwapReserve, autoAct, cacheAt, pickupAt,
    isFlanked, previewDamage, applyStatus, resolveCaptureChoice, claimReward, campHeal, campUpgrade, campEvolve, chooseRelic, evolveStarter,
    loadMeta, markSeen, markCaught, unlockActClear, unlockedPerks, readyEvolutions,
    openSquad, closeSquad, pickSquadMember, swapSquadSlots, ownedMembers, findOwned,
    save, load, clearSave, hasSave, saveSummary, livingSquad, livingAllies, tileAt, unitAt, allyAt, enemyAt, occupied,
    hasRelic, matchup: D.matchup
  };
})(window);
