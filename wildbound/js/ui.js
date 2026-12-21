/* Wildbound UI: screens, targeting, animation, and input. */
(function (global) {
  const D = global.WBData;
  const E = global.WBEngine;
  const Art = global.WBArt;
  const Sfx = global.WBAudio;

  let run = null;
  let hint = "Choose one starter and begin the hunt.";
  let autoOn = false;
  let speed = 1;
  let autoTimer = null;
  let camera = "3d";
  let pediaBack = "title";
  try { camera = localStorage.getItem("wildbound-camera") === "top" ? "top" : "3d"; } catch (e) { camera = "3d"; }

  const $ = (id) => document.getElementById(id);

  function show(screen) {
    document.querySelectorAll(".screen").forEach((el) => el.classList.remove("on"));
    const el = $("screen-" + screen);
    if (el) el.classList.add("on");
  }

  function elemBadge(el) {
    const info = D.ELEMENTS[el];
    return '<span class="elem ' + el + '">' + (info ? info.name : el) + "</span>";
  }

  function hpPct(hp, max) {
    return Math.max(0, Math.round((hp / max) * 100));
  }

  function statusPips(st) {
    if (!st) return "";
    return '<div class="status-pips">' + Object.keys(st).map((k) =>
      '<span class="pip">' + ((D.STATUS_INFO[k] && D.STATUS_INFO[k].name) || k) + "</span>"
    ).join("") + "</div>";
  }

  function showToast() {
    const el = $("toast");
    if (!el) return;
    if (run && run.toast) {
      el.textContent = run.toast;
      el.classList.add("on");
      if (/level|empowered/i.test(run.toast)) Sfx.level();
      run.toast = null;
      setTimeout(() => el.classList.remove("on"), 2200);
    }
  }

  function renderTitle() {
    show("title");
    $("mute-btn").textContent = Sfx.isMuted() ? "Muted" : "Sound";
    const saved = E.hasSave() ? E.load() : null;
    $("btn-continue").style.display = saved ? "inline-block" : "none";
    $("continue-summary").style.display = saved ? "block" : "none";
    $("continue-summary").textContent = saved ? E.saveSummary(saved) : "";
  }

  function renderStarters() {
    show("starters");
    const perks = E.unlockedPerks();
    $("perk-pick").innerHTML = perks.length
      ? "<h3>Starting perk</h3>" + perks.map((id) => {
        const p = D.PERKS[id];
        const on = run.perk === id ? " chosen" : "";
        return '<button class="pick' + on + '" data-perk="' + id + '" data-testid="perk-' + id + '"><b>' + p.name + "</b><p>" + p.text + "</p></button>";
      }).join("")
      : "";
    $("starter-grid").innerHTML = D.STARTERS.map((id) => {
      const m = D.MONSTERS[id];
      return (
        '<button class="pick" data-starter="' + id + '" data-testid="starter-' + id + '">' +
        '<div class="portrait">' + Art.creature(id) + "</div>" +
        "<b>" + m.name + "</b> " + elemBadge(m.element) +
        '<p class="sub">' + m.blurb + "</p>" +
        '<p class="meta">HP ' + m.hp + " · " + D.roleName(m.archetype) + " · " + m.trait.name + ": " + m.trait.text + "</p>" +
        "</button>"
      );
    }).join("");
  }

  function applyTheme() {
    const act = (run && run.act) || 1;
    document.body.classList.toggle("act-1", act === 1);
    document.body.classList.toggle("act-2", act === 2);
    document.body.classList.toggle("act-3", act === 3);
    const panel = document.querySelector(".grid-panel");
    if (panel) panel.dataset.act = String(act);
  }

  function questProgress() {
    const node = run.map && run.nodeId ? E.findNode(run.map, run.nodeId) : null;
    const row = node ? node.row + 1 : (run.path && run.path.length ? 1 : 0);
    return Math.min(12, row);
  }

  function renderMap() {
    show("map");
    applyTheme();
    const act = D.ACTS[run.act || 1];
    $("map-title").textContent = act.name;
    $("map-quest-blurb").textContent = act.blurb;
    const q = run.quest || { sideName: act.side.name, progress: 0, need: act.side.need, done: false };
    const main = questProgress();
    $("quest-tracker").innerHTML =
      "<h3>Quest Tracker</h3>" +
      "<p><b>" + act.quest + "</b></p>" +
      '<div class="quest-bar"><i style="width:' + Math.round((main / 12) * 100) + '%"></i></div>' +
      '<p class="meta">Main goal: reach Row 12 and defeat the Act boss. Progress ' + main + " / 12.</p>" +
      "<p><b>Side quest:</b> " + q.sideName + " · " + Math.min(q.progress, q.need) + " / " + q.need +
      (q.done ? " · Complete" : "") + "</p>";
    const avail = E.availableNodes(run);
    $("map").innerHTML = run.map.rows.map((row) => {
      return '<div class="map-row">' + row.map((n) => {
        const open = avail.indexOf(n.id) !== -1;
        const done = run.path.indexOf(n.id) !== -1;
        const cls = ["node", n.type, open ? "open" : "", done ? "done" : "", !open && !done ? "locked" : ""].join(" ");
        const labels = { battle: "Wild", elite: "Elite", camp: "Camp", shrine: "Shrine", boss: "Boss" };
        return (
          '<button class="' + cls + '" data-node="' + n.id + '" data-testid="node-' + n.id + '" ' +
          (open ? "" : "disabled") + ">" +
          Art.nodeIcon(n.type) + "<small>" + labels[n.type] + "</small></button>"
        );
      }).join("") + "</div>";
    }).join("");
    $("map-squad").innerHTML = squadStrip(run.squad, true);
    $("map-reserve").innerHTML = run.reserve.length ? squadStrip(run.reserve, false) : '<p class="meta">Reserve Box is empty.</p>';
    $("map-relics").innerHTML = relicStrip();
    $("map-deck").textContent = "Deck: " + run.deck.length + " cards";
    const wrap = document.querySelector(".map-wrap");
    if (wrap) wrap.scrollTop = wrap.scrollHeight;
    const openNode = document.querySelector(".node.open");
    if (openNode) openNode.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function squadStrip(list, active) {
    return list.map((s) => {
      const m = D.MONSTERS[s.monsterId];
      return (
        '<div class="squad-slot' + (s.fainted ? " fainted" : "") + '">' +
        '<div class="portrait">' + Art.creature(s.monsterId) + "</div>" +
        "<b>" + m.name + "</b> " + elemBadge(m.element) +
        '<div class="hpbar"><i style="width:' + hpPct(s.hp, s.maxHp) + '%"></i></div>' +
        '<div class="meta">Lv ' + (s.level || 1) + " · " + D.roleName(m.archetype) + " · " + s.hp + "/" + s.maxHp + (active ? " · Active" : " · Reserve") + "</div></div>"
      );
    }).join("");
  }

  function relicStrip() {
    if (!run.relics.length) return '<span class="meta">No relics yet.</span>';
    return run.relics.map((id) => {
      const r = D.RELICS[id];
      return '<span class="relic" title="' + r.text + '">' + r.name + "</span>";
    }).join("");
  }

  function selectedInst() {
    if (!run.battle || !run.battle.selected) return null;
    return E.instByUid(run, run.battle.selected);
  }

  function highlightMap() {
    const b = run.battle;
    const marks = {};
    if (b.phase === "formation" && b.formationPick) {
      for (let y = 0; y < E.ROWS; y++) {
        for (let x = 0; x < 2; x++) {
          if (b.tiles[y][x].terrain !== "pillar") marks[x + "," + y] = "hl-move";
        }
      }
      return marks;
    }
    const inst = selectedInst();
    if (!inst) return marks;
    const def = E.cardDef(inst);
    E.validTargets(run, inst).forEach((t) => {
      let kind = "hl-atk";
      if (def.kind === "move" || def.range === "move1" || def.range === "move2") kind = "hl-move";
      if (def.kind === "capture") kind = "hl-cap";
      marks[t.x + "," + t.y] = kind;
    });
    return marks;
  }

  function intentText(enemy) {
    const it = enemy.intent;
    if (!it) return "";
    const who = it.targetName ? " → " + it.targetName : "";
    if (it.kind === "attack") return "Strike " + it.dmg + who;
    if (it.kind === "guard") return (it.label === "Recover" ? "Recover" : ("Guard " + it.armour));
    if (it.kind === "status") return it.label + who;
    if (it.kind === "advance") return (it.label || "Advance") + who;
    if (it.kind === "pickup") return "Pickup";
    if (it.kind === "heavy") return (it.label || "Inferno") + who;
    return (it.label || "") + who;
  }

  function targetedBy(battle, ally) {
    return battle.enemies.filter((e) => e.hp > 0 && e.intent && e.intent.targetId === ally.id);
  }

  function renderBattle() {
    show("battle");
    window.scrollTo(0, 0);
    const b = run.battle;
    const caster = E.selectedAlly(b);
    $("battle-squad").innerHTML = b.allies.map((a) => {
      const m = D.MONSTERS[a.monsterId];
      const sel = caster && caster.id === a.id;
      return (
        '<button class="squad-slot' + (sel ? " active" : "") + (a.hp <= 0 ? " fainted" : "") +
        '" data-ally="' + a.id + '" data-testid="ally-' + a.monsterId + '">' +
        '<div class="portrait">' + Art.creature(a.monsterId) + "</div>" +
        "<b>" + m.name + "</b> " + elemBadge(m.element) +
        '<div class="hpbar"><i style="width:' + hpPct(Math.max(0, a.hp), a.maxHp) + '%"></i></div>' +
        '<div class="meta">' + Math.max(0, a.hp) + "/" + a.maxHp + " · Armour " + (a.armour || 0) + "</div>" +
        statusPips(a.statuses) +
        '<div class="meta">' + D.roleName(m.archetype) + " · " + m.trait.name + "</div></button>"
      );
    }).join("");

    const marks = highlightMap();
    const inst = selectedInst();
    const def = inst ? E.cardDef(inst) : null;
    $("formation-bar").style.display = b.phase === "formation" ? "flex" : "none";
    const reserveBox = $("formation-reserve");
    if (b.phase === "formation" && run.reserve.length) {
      reserveBox.classList.add("on");
      reserveBox.innerHTML = '<span class="meta">Reserve:</span>' + run.reserve.map((s) =>
        '<button class="ghost" data-reserve-swap="' + s.uid + '" data-testid="reserve-swap-' + s.monsterId + '">' +
        D.MONSTERS[s.monsterId].name + "</button>"
      ).join("") + run.squad.map((s) =>
        '<button class="ghost" data-active-swap="' + s.uid + '" data-testid="active-swap-' + s.monsterId + '">' +
        D.MONSTERS[s.monsterId].name + "</button>"
      ).join("");
    } else {
      reserveBox.classList.remove("on");
      reserveBox.innerHTML = "";
    }
    $("btn-auto").textContent = autoOn ? "Auto: On" : "Auto: Off";
    $("btn-speed").textContent = "Speed " + speed + "x";
    document.body.classList.toggle("cam-3d", camera === "3d");
    document.body.classList.toggle("cam-top", camera === "top");
    if ($("btn-camera")) $("btn-camera").textContent = camera === "3d" ? "3D Board" : "Top-Down";

    let grid = "";
    for (let y = 0; y < E.ROWS; y++) {
      for (let x = 0; x < E.COLS; x++) {
        const tile = b.tiles[y][x];
        const mark = marks[x + "," + y] || "";
        const ally = E.allyAt(b, x, y);
        const enemy = E.enemyAt(b, x, y);
        const cache = E.cacheAt(b, x, y);
        const pickup = E.pickupAt(b, x, y);
        let inner = "";
        if (tile.terrain === "pillar") inner += '<div class="pillar-block"></div>';
        const terrainInfo = D.TERRAIN[tile.terrain];
        if (terrainInfo && tile.terrain !== "plain" && tile.terrain !== "pillar") {
          inner += '<span class="terrain-label" title="' + terrainInfo.text + '">' + terrainInfo.name + "</span>";
        }
        if (pickup && !ally && !enemy) inner += '<div class="pickup" title="' + D.PICKUPS[pickup.kind].name + '">' + Art.pickupIcon(pickup.kind) + "</div>";
        if (cache) {
          inner += '<div class="cache" title="' + cache.name + '">' + Art.cacheIcon(cache.kind) + "</div>";
          inner += '<div class="cache-hp"><i style="width:' + hpPct(cache.hp, cache.maxHp) + '%"></i></div>';
          inner += '<div class="uname">' + cache.name + " " + cache.hp + "</div>";
        }
        if (ally) {
          const selected = caster && caster.id === ally.id;
          const casting = def && E.casterFor(run, inst) && E.casterFor(run, inst).id === ally.id;
          const allyRole = D.MONSTERS[ally.monsterId].role;
          inner += '<div class="unit idle' + (selected ? " selected" : "") + (casting ? " casting" : "") + (allyRole === "evolved" ? " evolved" : "") + '" data-unit="' + ally.id + '">' +
            Art.creature(ally.monsterId, { face: "right", scale: allyRole === "evolved" ? "evolved" : "" }) + "</div>";
          const threats = targetedBy(b, ally);
          if (threats.length) inner += '<div class="target-badge">Target</div>';
          inner += '<div class="mini-hp"><i style="width:' + hpPct(ally.hp, ally.maxHp) + '%"></i></div>';
          inner += '<div class="uname">' + ally.name + " " + ally.hp + "</div>";
        } else if (enemy) {
          const role = D.MONSTERS[enemy.monsterId].role;
          const scale = role === "elite" || role === "boss" ? role : "";
          inner += '<div class="intent-tag">' + intentText(enemy) + "</div>";
          if (def && def.kind === "capture" && mark) {
            inner += '<div class="odds">' + Math.round(E.captureOdds(run, enemy, inst) * 100) + "%</div>";
          }
          if (def && def.dmg && mark && caster && E.isFlanked(b, caster, enemy)) {
            inner += '<div class="flank-badge">FLANK</div>';
          }
          inner += '<div class="unit idle enemy' + (scale ? " " + scale : "") + '" data-unit="' + enemy.id + '">' +
            Art.creature(enemy.monsterId, { face: "left", scale: scale }) + "</div>";
          inner += '<div class="mini-hp"><i style="width:' + hpPct(enemy.hp, enemy.maxHp) + '%"></i></div>';
          inner += '<div class="uname">' + enemy.name + " " + enemy.hp + "</div>";
        }
        const shade = (x + y) % 2 === 1 ? " shade" : "";
        grid +=
          '<button class="tile ' + tile.terrain + shade + " " + mark + (enemy ? " enemy" : "") + (ally ? " ally" : "") + (cache ? " has-cache" : "") + (pickup ? " has-pickup" : "") +
          '" data-x="' + x + '" data-y="' + y + '" data-testid="tile-' + x + "-" + y + '" title="' + ((terrainInfo && terrainInfo.text) || "Open ground.") + '">' +
          inner + "</button>";
      }
    }
    $("grid").innerHTML = grid;
    $("energy").textContent = "Energy " + (b.phase === "formation" ? b.maxEnergy : b.energy) + "/" + b.maxEnergy;
    $("armour").textContent = caster ? ("Caster " + caster.name + " · Armour " + (caster.armour || 0)) : "No caster";
    $("turn-label").textContent = b.phase === "formation" ? "Formation" : ("Turn " + b.turn);
    $("player-status").innerHTML = caster ? statusPips(caster.statuses) : "";
    $("hint").textContent = hint;
    $("battle-log").textContent = (b.log || []).slice(-3).join(" ");
    $("battle-relics").innerHTML = relicStrip();

    $("hand").innerHTML = b.hand.map((uid) => {
      const cInst = E.instByUid(run, uid);
      const c = E.cardDef(cInst);
      const el = D.cardElement(c);
      const theme = el || "neutral";
      const cost = E.cardCost(run, cInst);
      const sel = b.selected === uid ? " sel" : "";
      const usable = E.cardUsable(run, cInst);
      const lock = !usable && el ? '<span class="lock">Needs ' + D.ELEMENTS[el].name + "</span>" : "";
      return (
        '<button class="card ' + theme + sel + (usable ? "" : " locked") + '" data-card="' + uid + '" data-testid="card-' + c.id + '">' +
        '<span class="cost">' + cost + "</span>" +
        '<div class="badge">' + (el ? D.ELEMENTS[el].name : "Neutral") + (c.owner !== "shared" && D.MONSTERS[c.owner] ? " · " + D.roleName(D.MONSTERS[c.owner].archetype) : "") + "</div>" +
        "<h3>" + c.name + "</h3><p>" + c.text + "</p>" + lock + "</button>"
      );
    }).join("");

    playFx(b);
  }

  function playFx(b) {
    const fx = b.fx || [];
    if (!fx.length) return;
    fx.forEach((f) => {
      if (f.type === "shake") {
        document.body.classList.add("shake");
        setTimeout(() => document.body.classList.remove("shake"), 280);
      }
      if (f.type === "move") Sfx.hop();
      if (f.type === "heal" || f.type === "armour") {
        const tile = document.querySelector('.tile[data-x="' + f.x + '"][data-y="' + f.y + '"]');
        if (tile) {
          const n = document.createElement("div");
          n.className = "float-dmg " + f.type;
          n.textContent = (f.type === "heal" ? "+" : "") + f.amount + (f.type === "armour" ? " Armour" : "");
          n.style.left = "18%";
          n.style.top = "8%";
          tile.appendChild(n);
          setTimeout(() => n.remove(), 800);
        }
        if (f.type === "armour") Sfx.armour();
        else Sfx.heal();
      }
      if (f.type === "hit") {
        Sfx.hit();
        const unit = document.querySelector('.tile[data-x="' + f.x + '"][data-y="' + f.y + '"] .unit');
        if (unit) {
          unit.classList.add("hit");
          setTimeout(() => unit.classList.remove("hit"), 280);
        }
      }
      if (f.type === "super") Sfx.superHit();
      if (f.type === "flank") Sfx.flank();
      if (f.type === "combo") Sfx.combo();
      if (f.type === "lunge") {
        const unit = document.querySelector('.tile[data-x="' + f.x + '"][data-y="' + f.y + '"] .unit');
        if (unit) {
          unit.classList.add("lunge");
          setTimeout(() => unit.classList.remove("lunge"), 280);
        }
      }
      if (f.type === "dmg" || f.type === "flank" || f.type === "combo") {
        const tile = document.querySelector('.tile[data-x="' + f.x + '"][data-y="' + f.y + '"]');
        if (tile) {
          const n = document.createElement("div");
          n.className = "float-dmg" + (f.label === "Super" || f.type === "flank" || f.type === "combo" ? " super" : "");
          n.textContent = f.type === "combo" ? f.name : (f.type === "flank" ? "FLANK" : ("-" + f.amount));
          const burst = document.createElement("div");
          burst.className = "fx-burst " + (f.element || "ember");
          tile.appendChild(burst);
          setTimeout(() => burst.remove(), 450);
          n.style.left = "18%";
          n.style.top = "12%";
          tile.appendChild(n);
          setTimeout(() => n.remove(), 800);
        }
      }
      if (f.type === "capture") Sfx.captureShake();
    });
    b.fx = [];
  }

  function renderCapture() {
    show("capture");
    $("seal-overlay").classList.remove("on");
    const p = run.pendingCapture;
    if (!p) { render(); return; }
    const m = D.MONSTERS[p.monsterId];
    $("capture-art").innerHTML = Art.creature(p.monsterId);
    $("capture-name").textContent = m.name + " is bound.";
    $("capture-blurb").textContent = m.blurb + " " + m.trait.name + ": " + m.trait.text;
    const full = run.squad.length >= 3;
    $("capture-actions").innerHTML = full
      ? '<button data-reserve="1" data-testid="send-reserve">Send to Reserve Box</button>' +
        '<button data-harvest="1" data-testid="harvest-card">Harvest a signature card</button>'
      : '<button data-join="1" data-testid="join-squad">Add to squad</button>' +
        '<button data-harvest="1" data-testid="harvest-card">Harvest a signature card</button>';
  }

  function renderReward() {
    show("reward");
    const r = run.reward;
    $("reward-title").textContent = r.bossClear ? "The caldera falls silent" : "Hunt rewards";
    $("reward-cards").innerHTML = r.cards.map((id) => {
      const c = D.CARDS[id];
      return '<button class="pick" data-reward-card="' + id + '" data-testid="reward-card-' + id + '"><b>' + c.name + "</b><p>" + c.text + "</p></button>";
    }).join("");
    $("reward-recruit").innerHTML = "";
    $("reward-special").style.display = "block";
  }

  function memberCard(s, zone) {
    const m = D.MONSTERS[s.monsterId];
    const picked = run.squadPick === s.uid;
    return (
      '<button class="pick' + (picked ? " chosen" : "") + '" data-squad-uid="' + s.uid + '" data-testid="' + zone + "-" + s.monsterId + '">' +
      '<div class="portrait">' + Art.creature(s.monsterId) + "</div>" +
      "<b>" + m.name + "</b> " + elemBadge(m.element) +
      '<p class="meta">Level ' + (s.level || 1) + " · XP " + (s.xp || 0) + " · HP " + s.hp + "/" + s.maxHp +
      " · Attack +" + (s.atkBonus || 0) + " · " + D.roleName(m.archetype) +
      (s.evolveReady ? ' · <span class="evolve-ready">Evolve Ready!</span>' : "") + "</p>" +
      '<p class="meta">' + m.trait.name + ": " + m.trait.text + "</p>" +
      '<p class="meta">Cards: ' + m.cards.map((id) => D.CARDS[id].name).join(", ") + "</p>" +
      "</button>"
    );
  }

  function renderSquad() {
    show("squad");
    $("squad-active").innerHTML = run.squad.map((s) => memberCard(s, "active")).join("");
    $("squad-reserve").innerHTML = run.reserve.length
      ? run.reserve.map((s) => memberCard(s, "reserve")).join("")
      : '<p class="meta">No monsters in the Reserve Box.</p>';
  }

  function renderCamp() {
    show("camp");
    const ready = E.readyEvolutions(run);
    $("camp-evolves").innerHTML = ready.length
      ? ready.map((s) => {
        const line = D.EVOLINES[s.monsterId];
        const next = D.MONSTERS[line.next];
        return '<button class="pick" data-evolve-uid="' + s.uid + '" data-testid="camp-evolve-' + s.monsterId + '"><b>Evolve Ready! ' + D.MONSTERS[s.monsterId].name + " to " + next.name + "</b><p>+" + line.hp + " Max HP · +" + line.atk + " Attack</p></button>";
      }).join("")
      : '<p class="meta">No wild monster is ready to evolve.</p>';
    $("camp-upgrades").innerHTML = run.deck.filter((c) => !c.upgraded).slice(0, 12).map((c) => {
      const d = D.CARDS[c.cardId];
      return '<button class="pick" data-upgrade="' + c.uid + '"><b>' + d.name + "</b><p>" + d.text + "</p></button>";
    }).join("");
  }

  function renderShrine() {
    show("shrine");
    $("shrine-offers").innerHTML = run.shrine.offers.map((id) => {
      const r = D.RELICS[id];
      return '<button class="pick" data-relic="' + id + '" data-testid="relic-' + id + '"><b>' + r.name + "</b><p>" + r.text + "</p></button>";
    }).join("");
  }

  function renderPedia() {
    show("pedia");
    const meta = E.loadMeta();
    $("pedia-grid").innerHTML = D.PEDIA_GROUPS.map((group) => {
      return '<div class="pedia-group"><h3>' + group.title + '</h3><div class="pedia-grid">' + group.ids.map((id) => {
        const m = D.MONSTERS[id];
        const caught = !!meta.caught[id];
        const seen = !!meta.seen[id] || caught;
        const line = D.EVOLINES[id];
        const cls = "pedia-card" + (caught ? " caught" : (seen ? " seen" : " unseen"));
        return '<div class="' + cls + '" data-testid="pedia-' + id + '">' +
          '<div class="portrait">' + Art.creature(id) + "</div>" +
          "<b>" + (seen ? m.name : "Unknown") + "</b>" +
          (caught ? ('<p class="meta">HP ' + m.hp + " · Attack " + m.atk + " · " + m.trait.name + "</p>" +
            (line ? ('<p class="meta">Evolves into ' + D.MONSTERS[line.next].name + " at Level " + line.level + "</p>") : "")) : '<p class="meta">' + (seen ? "Seen" : "Not yet seen") + "</p>") +
          "</div>";
      }).join("") + "</div></div>";
    }).join("");
  }

  function renderEvolve() {
    show("evolve");
    applyTheme();
    const fromId = run.starterEvolved || run.starter;
    const evo = D.EVOLUTIONS[fromId];
    if (!evo) { renderMap(); return; }
    const from = D.MONSTERS[fromId];
    const to = D.MONSTERS[evo.into];
    const card = D.CARDS[evo.card];
    $("evolve-blurb").textContent = evo.nextAct === 3
      ? "The Rising Tide is crossed. Your starter answers the call once more."
      : "The Ember Rift is sealed. Your starter answers the call.";
    $("btn-evolve").textContent = "Evolve & Enter Act " + evo.nextAct;
    $("evolve-from").innerHTML = Art.creature(fromId);
    $("evolve-to").innerHTML = Art.creature(evo.into, { scale: "evolved" });
    $("evolve-from-name").textContent = from.name;
    $("evolve-to-name").textContent = to.name;
    $("evolve-stats").textContent = "+" + evo.hp + " Max HP · +" + evo.atk + " Attack · " + to.trait.name + ": " + to.trait.text;
    $("evolve-card").innerHTML = "<b>" + card.name + "</b><p>" + card.text + "</p>";
  }

  function renderVictory() {
    show("victory");
    applyTheme();
    const evoId = run.starterEvolved || run.starter;
    $("victory-art").innerHTML = evoId ? Art.creature(evoId, { scale: "evolved" }) : "";
    const names = (run.squad || []).map((s) => D.MONSTERS[s.monsterId].name + " Lv " + (s.level || 1)).join(", ");
    $("victory-stats").textContent = "Wins " + (run.wins || 0) + " · Captures " + (run.captures || 0) + " · Relics " + (run.relics || []).length + " · " + names;
  }

  function render() {
    if (!run) run = E.newRun();
    applyTheme();
    $("mute-btn").textContent = Sfx.isMuted() ? "Muted" : "Sound";
    document.body.classList.toggle("cam-3d", camera === "3d");
    document.body.classList.toggle("cam-top", camera === "top");
    const s = run.screen;
    if (s === "title") renderTitle();
    else if (s === "starters") renderStarters();
    else if (s === "map") renderMap();
    else if (s === "squad") renderSquad();
    else if (s === "battle") renderBattle();
    else if (s === "capture") renderCapture();
    else if (s === "reward") renderReward();
    else if (s === "camp") renderCamp();
    else if (s === "pedia") renderPedia();
    else if (s === "shrine") renderShrine();
    else if (s === "evolve") renderEvolve();
    else if (s === "victory") renderVictory();
    else if (s === "defeat") show(s);
    else renderTitle();
    showToast();
  }

  function setHint(t, monsterId) {
    hint = t;
    if ($("hint")) $("hint").textContent = t;
    const art = $("hint-art");
    if (!art) return;
    if (monsterId) {
      art.innerHTML = Art.creature(monsterId);
      art.classList.add("on");
    } else {
      art.innerHTML = "";
      art.classList.remove("on");
    }
  }

  function onClick(ev) {
    const t = ev.target.closest("button, .card, .tile, .node, .pick, .squad-slot");
    if (ev.target.id === "help-close" || ev.target.id === "help-overlay") {
      $("help-overlay").classList.remove("on");
      return;
    }
    if (!t) return;
    Sfx.unlock();

    if (t.id === "mute-btn") {
      const m = Sfx.toggle();
      if (run) run.muted = m;
      render();
      return;
    }
    if (t.id === "pedia-btn" || t.id === "btn-pedia" || t.id === "btn-pedia-map") {
      pediaBack = run && run.screen === "map" ? "map" : "title";
      if (run) run.screen = "pedia";
      render();
      return;
    }
    if (t.id === "btn-pedia-back") {
      if (run) run.screen = pediaBack;
      render();
      return;
    }
    if (t.dataset.perk) {
      run.perk = t.dataset.perk;
      render();
      return;
    }
    if (t.id === "btn-camera") {
      camera = camera === "3d" ? "top" : "3d";
      try { localStorage.setItem("wildbound-camera", camera); } catch (e) { /* ignore */ }
      render();
      return;
    }
    if (t.id === "btn-combos") {
      $("help-overlay").classList.add("on");
      return;
    }
    if (t.dataset.evolveUid) {
      E.campEvolve(run, t.dataset.evolveUid);
      Sfx.evolve();
      render();
      return;
    }
    if (t.id === "help-btn") {
      $("help-overlay").classList.add("on");
      return;
    }
    if (t.id === "btn-start") {
      E.clearSave();
      run = E.newRun();
      run.screen = "starters";
      render();
      return;
    }
    if (t.id === "btn-continue") {
      const loaded = E.load();
      if (loaded && loaded.squad && loaded.squad.length && loaded.screen !== "victory" && loaded.screen !== "defeat") {
        run = loaded;
        Sfx.setMuted(!!run.muted);
        render();
      }
      return;
    }
    if (t.dataset.starter) {
      Sfx.map();
      E.startRun(run, t.dataset.starter);
      hint = "Choose a path on the wild road.";
      render();
      return;
    }
    if (t.id === "btn-squad") {
      E.openSquad(run);
      render();
      return;
    }
    if (t.id === "btn-squad-back") {
      E.closeSquad(run);
      render();
      return;
    }
    if (t.dataset.squadUid) {
      if (run.squadPick && run.squadPick !== t.dataset.squadUid) E.swapSquadSlots(run, run.squadPick, t.dataset.squadUid);
      else E.pickSquadMember(run, t.dataset.squadUid);
      render();
      return;
    }
    if (t.dataset.node) {
      Sfx.map();
      const res = E.enterNode(run, t.dataset.node);
      if (!res.ok) setHint(res.reason);
      hint = "Set formation, then play cards.";
      render();
      return;
    }
    if (t.id === "btn-start-battle") {
      E.beginBattle(run);
      setHint("Tap a card, then a highlighted tile.");
      render();
      if (autoOn) scheduleAuto();
      return;
    }
    if (t.dataset.reserveSwap) {
      run._reservePick = t.dataset.reserveSwap;
      setHint("Now tap an active monster to swap in from the Reserve Box.");
      render();
      return;
    }
    if (t.dataset.activeSwap && run._reservePick) {
      E.formationSwapReserve(run, run._reservePick, t.dataset.activeSwap);
      run._reservePick = null;
      setHint("Reserve swap complete.");
      render();
      return;
    }
    if (t.dataset.ally && run.screen === "battle") {
      E.selectAlly(run, t.dataset.ally);
      const ally = run.battle.allies.find((a) => a.id === t.dataset.ally);
      if (ally) setHint(ally.name + " is the selected caster.", ally.monsterId);
      render();
      return;
    }
    if (t.dataset.card && run.screen === "battle") {
      Sfx.card();
      E.selectCard(run, t.dataset.card);
      const inst = E.instByUid(run, t.dataset.card);
      const def = E.cardDef(inst);
      if (run.battle && run.battle.selected) {
        const caster = E.casterFor(run, inst);
        if (!E.cardUsable(run, inst)) setHint("Needs " + D.ELEMENTS[D.cardElement(def)].name + ". Tap Cycle for 2 armour.");
        else if (def.kind === "capture") setHint("Tap a wild monster in range. Odds are shown on the tile.");
        else setHint((caster ? caster.name + " will cast " : "Cast ") + def.name + ". Tap a highlighted tile.");
      }
      render();
      return;
    }
    if (t.dataset.x != null && run.screen === "battle") {
      const x = Number(t.dataset.x);
      const y = Number(t.dataset.y);
      const ally = E.allyAt(run.battle, x, y);
      if (run.battle.phase === "formation") {
        if (ally) {
          E.selectAlly(run, ally.id);
          setHint("Tap another left-column tile to move or swap " + ally.name + ".", ally.monsterId);
        } else {
          const res = E.reposition(run, x, y);
          if (!res.ok) setHint(res.reason);
          else setHint("Formation updated.");
        }
        render();
        return;
      }
      if (!run.battle.selected) {
        if (ally) {
          E.selectAlly(run, ally.id);
          setHint(ally.name + " selected. Shared cards cast from this monster.", ally.monsterId);
        } else {
          const enemy = E.enemyAt(run.battle, x, y);
          if (enemy) {
            const caster = E.selectedAlly(run.battle);
            const flank = caster && E.isFlanked(run.battle, caster, enemy);
            setHint(enemy.name + " · " + intentText(enemy) + " · HP " + enemy.hp + "/" + enemy.maxHp +
              " · Capture " + Math.round(E.captureOdds(run, enemy, null) * 100) + "%" +
              (flank ? " · FLANK" : ""), enemy.monsterId);
          } else {
            const cache = E.cacheAt(run.battle, x, y);
            const pickup = E.pickupAt(run.battle, x, y);
            if (cache) setHint(cache.name + " · HP " + cache.hp + "/" + cache.maxHp + ". Attack it to break the cache.");
            else if (pickup) setHint(D.PICKUPS[pickup.kind].name + ": " + D.PICKUPS[pickup.kind].text);
            else {
              const tile = run.battle.tiles[y][x];
              const info = D.TERRAIN[tile.terrain];
              setHint(info ? (info.name + ": " + info.text) : "Open ground.");
            }
          }
        }
        renderBattle();
        return;
      }
      const res = E.playCard(run, run.battle.selected, x, y);
      if (!res.ok) setHint(res.reason);
      else if (res.captured) { Sfx.captureClick(); setHint(res.duplicate ? "Duplicate empowered." : "The seal holds."); }
      else if (res.captured === false) { Sfx.captureFail(); setHint("The seal failed."); }
      else setHint("Card played.");
      render();
      return;
    }
    if (t.id === "btn-end") {
      E.endTurn(run);
      setHint("The wild monsters act. Your turn again.");
      render();
      if (autoOn) scheduleAuto();
      return;
    }
    if (t.id === "btn-auto") {
      autoOn = !autoOn;
      render();
      if (autoOn) scheduleAuto();
      else if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
      return;
    }
    if (t.id === "btn-speed") {
      speed = speed === 1 ? 2 : (speed === 2 ? 3 : 1);
      document.documentElement.style.setProperty("--battle-speed", String(speed));
      render();
      return;
    }
    if (t.id === "btn-cycle") {
      if (run.battle && run.battle.selected) E.cycleCard(run, run.battle.selected);
      else setHint("Select a locked card, or tap it to cycle for 2 armour.");
      render();
      return;
    }
    if (t.dataset.join) { E.resolveCaptureChoice(run, "join"); render(); return; }
    if (t.dataset.reserve) { E.resolveCaptureChoice(run, "reserve"); render(); return; }
    if (t.dataset.harvest) { E.resolveCaptureChoice(run, "harvest"); render(); return; }
    if (t.dataset.rewardCard) { E.claimReward(run, { type: "card", cardId: t.dataset.rewardCard }); render(); return; }
    if (t.dataset.recruit) { E.claimReward(run, { type: "recruit", monsterId: t.dataset.recruit }); render(); return; }
    if (t.id === "reward-upgrade") {
      const card = run.deck.find((c) => !c.upgraded);
      E.claimReward(run, card ? { type: "upgrade", uid: card.uid } : { type: "heal" });
      render();
      return;
    }
    if (t.id === "reward-heal") { E.claimReward(run, { type: "heal" }); render(); return; }
    if (t.id === "reward-essence") { E.claimReward(run, { type: "essence" }); render(); return; }
    if (t.id === "reward-skip") { E.claimReward(run, { type: "skip" }); render(); return; }
    if (t.id === "camp-heal") { E.campHeal(run); Sfx.heal(); render(); return; }
    if (t.dataset.upgrade) { E.campUpgrade(run, t.dataset.upgrade); render(); return; }
    if (t.dataset.relic) { E.chooseRelic(run, t.dataset.relic); render(); return; }
    if (t.id === "btn-evolve") {
      E.evolveStarter(run);
      render();
      return;
    }
    if (t.id === "btn-again" || t.id === "btn-again-2") {
      E.clearSave();
      run = E.newRun();
      autoOn = false;
      run.screen = "starters";
      render();
    }
  }

  function scheduleAuto() {
    if (autoTimer) clearTimeout(autoTimer);
    if (!autoOn) return;
    autoTimer = setTimeout(() => {
      if (!autoOn || !run || run.screen !== "battle" || !run.battle || run.battle.over) return;
      const result = E.autoAct(run);
      if (result && result.paused) {
        autoOn = false;
        setHint("Auto paused: the fight stalled with no HP lost. Take control.");
      }
      render();
      if (autoOn && run.screen === "battle" && run.battle && !run.battle.over) scheduleAuto();
    }, Math.round(520 / speed));
  }

  function boot() {
    document.body.addEventListener("click", onClick);
    run = E.newRun();
    $("help-body").innerHTML = D.COMBOS.map((c) => "<p><b>" + c.name + ".</b> " + c.text + "</p>").join("");
    render();
  }

  global.Wildbound = {
    get run() { return run; },
    setRun(r) { run = r; render(); },
    render,
    boot,
    engine: E,
    newGame(seed) {
      E.clearSave();
      run = E.newRun(seed);
      autoOn = false;
      run.screen = "starters";
      render();
      return run;
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(window);
