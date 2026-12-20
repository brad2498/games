/* Wildbound UI: screens, targeting, animation, and input. */
(function (global) {
  const D = global.WBData;
  const E = global.WBEngine;
  const Art = global.WBArt;
  const Sfx = global.WBAudio;

  let run = null;
  let hint = "Choose a starter to begin the hunt.";
  let lastFx = [];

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
      '<span class="pip">' + D.STATUS_INFO[k].name + "</span>"
    ).join("") + "</div>";
  }

  function renderTitle() {
    show("title");
    $("mute-btn").textContent = Sfx.isMuted() ? "Unmute" : "Mute";
  }

  function renderStarters() {
    show("starters");
    $("starter-grid").innerHTML = D.STARTERS.map((id) => {
      const m = D.MONSTERS[id];
      return (
        '<button class="pick" data-starter="' + id + '" data-testid="starter-' + id + '">' +
        '<div class="portrait">' + Art.creature(id) + "</div>" +
        "<b>" + m.name + "</b> " + elemBadge(m.element) +
        '<p class="sub">' + m.blurb + "</p>" +
        '<p class="meta">HP ' + m.hp + " · " + m.trait.name + ": " + m.trait.text + "</p>" +
        "</button>"
      );
    }).join("");
  }

  function renderMap() {
    show("map");
    const avail = E.availableNodes(run);
    const html = run.map.rows.map((row) => {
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
    $("map").innerHTML = html;
    $("map-squad").innerHTML = squadStrip();
    $("map-relics").innerHTML = relicStrip();
    $("map-deck").textContent = "Deck: " + run.deck.length + " cards";
    const wrap = document.querySelector(".map-wrap");
    if (wrap) wrap.scrollTop = wrap.scrollHeight;
    const openNode = document.querySelector(".node.open");
    if (openNode) openNode.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function squadStrip() {
    return run.squad.map((s, i) => {
      const m = D.MONSTERS[s.monsterId];
      return (
        '<div class="squad-slot' + (i === run.active ? " active" : "") + (s.fainted ? " fainted" : "") + '">' +
        '<div class="portrait">' + Art.creature(s.monsterId) + "</div>" +
        "<b>" + m.name + "</b> " + elemBadge(m.element) +
        '<div class="hpbar"><i style="width:' + hpPct(s.hp, s.maxHp) + '%"></i></div>' +
        '<div class="meta">' + s.hp + "/" + s.maxHp + (i === run.active ? " · Active" : "") + "</div></div>"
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
    const inst = selectedInst();
    const marks = {};
    if (!inst) return marks;
    const def = E.cardDef(inst);
    const targets = E.validTargets(run, inst);
    targets.forEach((t) => {
      let kind = "hl-atk";
      if (def.kind === "move" || def.range === "move1" || def.range === "move2") kind = "hl-move";
      if (def.kind === "capture") kind = "hl-cap";
      marks[t.x + "," + t.y] = kind;
    });
    return marks;
  }

  function renderBattle() {
    show("battle");
    window.scrollTo(0, 0);
    const b = run.battle;
    $("battle-squad").innerHTML = run.squad.map((s, i) => {
      const m = D.MONSTERS[s.monsterId];
      return (
        '<button class="squad-slot' + (i === run.active ? " active" : "") + (s.fainted ? " fainted" : "") +
        '" data-swap="' + i + '" data-testid="swap-' + i + '">' +
        '<div class="portrait">' + Art.creature(s.monsterId) + "</div>" +
        "<b>" + m.name + "</b> " + elemBadge(m.element) +
        '<div class="hpbar"><i style="width:' + hpPct(s.hp, s.maxHp) + '%"></i></div>' +
        '<div class="meta">' + Math.max(0, i === run.active ? b.player.hp : s.hp) + "/" + s.maxHp +
        (i === run.active ? " · Active" : " · Bench") + "</div>" +
        '<div class="meta">' + m.trait.name + "</div></button>"
      );
    }).join("");

    const marks = highlightMap();
    const inst = selectedInst();
    const def = inst ? E.cardDef(inst) : null;

    let intents = "";
    for (let x = 0; x < E.COLS; x++) {
      const foe = b.enemies.find((e) => e.hp > 0 && e.x === x && e.intent);
      intents += '<div class="intent-cell">' + (foe ? intentText(foe) : "") + "</div>";
    }
    $("intent-row").innerHTML = intents;

    let grid = "";
    for (let y = 0; y < E.ROWS; y++) {
      for (let x = 0; x < E.COLS; x++) {
        const tile = b.tiles[y][x];
        const mark = marks[x + "," + y] || "";
        const playerHere = b.player.x === x && b.player.y === y && b.player.hp > 0;
        const enemy = b.enemies.find((e) => e.hp > 0 && e.x === x && e.y === y);
        let inner = "";
        if (tile.terrain === "pillar") inner += '<div class="pillar-block"></div>';
        if (tile.terrain === "grass") inner += '<span class="terrain-label">Grass</span>';
        if (tile.terrain === "vent") inner += '<span class="terrain-label">Vent</span>';
        if (playerHere) {
          inner += '<div class="unit idle" data-unit="player">' + Art.creature(b.player.monsterId, { face: "right" }) + "</div>";
          inner += '<div class="mini-hp"><i style="width:' + hpPct(b.player.hp, b.player.maxHp) + '%"></i></div>';
          inner += '<div class="uname">' + b.player.name + " " + b.player.hp + "</div>";
        } else if (enemy) {
          const role = D.MONSTERS[enemy.monsterId].role;
          const scale = role === "elite" || role === "boss" ? role : "";
          inner += '<div class="intent-tag">' + intentText(enemy) + "</div>";
          if (def && def.kind === "capture" && mark) {
            inner += '<div class="odds">' + Math.round(E.captureOdds(run, enemy, inst) * 100) + "%</div>";
          }
          inner += '<div class="unit idle enemy' + (scale ? " " + scale : "") + '" data-unit="' + enemy.id + '">' +
            Art.creature(enemy.monsterId, { face: "left", scale: scale }) + "</div>";
          inner += '<div class="mini-hp"><i style="width:' + hpPct(enemy.hp, enemy.maxHp) + '%"></i></div>';
          inner += '<div class="uname">' + enemy.name + " " + enemy.hp + "</div>";
        }
        grid +=
          '<button class="tile ' + tile.terrain + " " + mark + (enemy ? " enemy" : "") +
          '" data-x="' + x + '" data-y="' + y + '" data-testid="tile-' + x + "-" + y + '">' +
          inner + "</button>";
      }
    }
    $("grid").innerHTML = grid;
    $("energy").textContent = "Energy " + b.energy + "/" + b.maxEnergy;
    $("armour").textContent = "Armour " + (b.player.armour || 0);
    $("turn-label").textContent = "Turn " + b.turn;
    $("player-status").innerHTML = statusPips(b.player.statuses);
    $("hint").textContent = hint;
    $("battle-log").textContent = (b.log || []).slice(-3).join(" ");
    $("battle-relics").innerHTML = relicStrip();

    $("hand").innerHTML = b.hand.map((uid) => {
      const cInst = E.instByUid(run, uid);
      const c = E.cardDef(cInst);
      const owner = c.owner === "shared" ? "shared" : (D.MONSTERS[c.owner] ? D.MONSTERS[c.owner].element : "shared");
      const cost = E.cardCost(run, cInst);
      const sel = b.selected === uid ? " sel" : "";
      return (
        '<button class="card ' + owner + sel + '" data-card="' + uid + '" data-testid="card-' + c.id + '">' +
        '<span class="cost">' + cost + "</span>" +
        '<div class="badge">' + (c.owner === "shared" ? "Squad" : D.MONSTERS[c.owner].name) + "</div>" +
        "<h3>" + c.name + "</h3><p>" + c.text + "</p></button>"
      );
    }).join("");

    playFx(b);
  }

  function intentText(enemy) {
    const it = enemy.intent;
    if (!it) return "";
    if (it.kind === "attack") return "Strike " + it.dmg;
    if (it.kind === "guard") return "Guard " + it.armour;
    if (it.kind === "status") return it.label;
    if (it.kind === "advance") return "Advance";
    return it.label || "";
  }

  function playFx(b) {
    const fx = b.fx || [];
    if (!fx.length) return;
    fx.forEach((f) => {
      if (f.type === "hit") {
        Sfx.hit();
        const tile = document.querySelector('.tile[data-x="' + f.x + '"][data-y="' + f.y + '"] .unit');
        if (tile) {
          tile.classList.add("hit");
          setTimeout(() => tile.classList.remove("hit"), 280);
        }
      }
      if (f.type === "super") Sfx.superHit();
      if (f.type === "lunge") {
        const tile = document.querySelector('.tile[data-x="' + f.x + '"][data-y="' + f.y + '"] .unit');
        if (tile) {
          tile.classList.add("lunge");
          setTimeout(() => tile.classList.remove("lunge"), 280);
        }
      }
      if (f.type === "dmg") {
        const tile = document.querySelector('.tile[data-x="' + f.x + '"][data-y="' + f.y + '"]');
        if (tile) {
          const n = document.createElement("div");
          n.className = "float-dmg" + (f.label === "Super" ? " super" : "");
          n.textContent = "-" + f.amount;
          n.style.left = "30%";
          n.style.top = "20%";
          tile.appendChild(n);
          setTimeout(() => n.remove(), 800);
        }
      }
      if (f.type === "swap") Sfx.swap();
      if (f.type === "capture") {
        Sfx.captureShake();
      }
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
      ? (
        run.squad.map((s, i) =>
          '<button data-replace="' + i + '" data-testid="replace-' + i + '">Swap into slot ' + (i + 1) + ": " +
          D.MONSTERS[s.monsterId].name + "</button>"
        ).join("") +
        '<button data-harvest="1" data-testid="harvest-card">Harvest a signature card</button>'
      )
      : '<button data-join="1" data-testid="join-squad">Add to squad</button>' +
        '<button data-harvest="1" data-testid="harvest-card">Harvest a signature card</button>';
  }

  function renderReward() {
    show("reward");
    const r = run.reward;
    $("reward-title").textContent = r.bossClear ? "The caldera falls silent" : "Hunt rewards";
    $("reward-cards").innerHTML = r.cards.map((id) => {
      const c = D.CARDS[id];
      return (
        '<button class="pick" data-reward-card="' + id + '" data-testid="reward-card-' + id + '">' +
        "<b>" + c.name + "</b><p>" + c.text + "</p></button>"
      );
    }).join("");
    $("reward-recruit").innerHTML = (r.recruitIds || []).map((id) => {
      const m = D.MONSTERS[id];
      return (
        '<button class="pick" data-recruit="' + id + '" data-testid="recruit-' + id + '">' +
        '<div class="portrait">' + Art.creature(id) + "</div><b>Recruit " + m.name + "</b> " +
        elemBadge(m.element) + "<p class='meta'>" + m.trait.text + "</p></button>"
      );
    }).join("") || '<p class="meta">No recruit available.</p>';
    $("reward-special").style.display = r.special ? "block" : "none";
  }

  function renderCamp() {
    show("camp");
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

  function renderEnd(kind) {
    show(kind);
  }

  function render() {
    if (!run) run = E.newRun();
    $("mute-btn").textContent = Sfx.isMuted() ? "Unmute" : "Mute";
    const s = run.screen;
    if (s === "title") renderTitle();
    else if (s === "starters") renderStarters();
    else if (s === "map") renderMap();
    else if (s === "battle") renderBattle();
    else if (s === "capture") renderCapture();
    else if (s === "reward") renderReward();
    else if (s === "camp") renderCamp();
    else if (s === "shrine") renderShrine();
    else if (s === "victory") renderEnd("victory");
    else if (s === "defeat") renderEnd("defeat");
    else renderTitle();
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
    if (!t) return;
    Sfx.unlock();

    if (t.id === "mute-btn") {
      const m = Sfx.toggle();
      if (run) run.muted = m;
      render();
      return;
    }
    if (t.id === "btn-start") {
      run = E.newRun();
      run.screen = "starters";
      render();
      return;
    }
    if (t.id === "btn-continue") {
      const loaded = E.load();
      if (loaded && loaded.starter) { run = loaded; Sfx.setMuted(!!run.muted); render(); }
      return;
    }
    if (t.dataset.starter) {
      Sfx.map();
      E.startRun(run, t.dataset.starter);
      hint = "Choose a path on the wild road.";
      render();
      return;
    }
    if (t.dataset.node) {
      Sfx.map();
      const res = E.enterNode(run, t.dataset.node);
      if (!res.ok) setHint(res.reason);
      hint = "Tap a card, then a highlighted tile.";
      render();
      return;
    }
    if (t.dataset.card && run.screen === "battle") {
      Sfx.card();
      E.selectCard(run, t.dataset.card);
      const inst = E.instByUid(run, t.dataset.card);
      const def = E.cardDef(inst);
      if (run.battle && run.battle.selected) {
        if (def.kind === "tag") setHint("Choose a benched squadmate to tag in.");
        else if (def.kind === "capture") setHint("Tap a wild monster in range. Odds are shown on the tile.");
        else setHint("Tap a highlighted tile to play " + def.name + ".");
      }
      render();
      return;
    }
    if (t.dataset.swap != null && run.screen === "battle") {
      const ix = Number(t.dataset.swap);
      if (run.battle.pendingTag && run.battle.selected) {
        const inst = E.instByUid(run, run.battle.selected);
        const res = E.playCard(run, inst.uid, run.battle.player.x, run.battle.player.y, { squadIndex: ix });
        if (!res.ok) setHint(res.reason);
        else setHint("Tagged in " + D.MONSTERS[run.squad[run.active].monsterId].name + ".");
      } else {
        const res = E.swapActive(run, ix);
        if (!res.ok) setHint(res.reason);
        else setHint("Swapped to " + D.MONSTERS[run.squad[run.active].monsterId].name + ".");
      }
      render();
      return;
    }
    if (t.dataset.x != null && run.screen === "battle") {
      const x = Number(t.dataset.x);
      const y = Number(t.dataset.y);
      if (!run.battle.selected) {
        const enemy = run.battle.enemies.find((e) => e.hp > 0 && e.x === x && e.y === y);
        if (enemy) {
          setHint(enemy.name + " · " + intentText(enemy) + " · HP " + enemy.hp + "/" + enemy.maxHp +
            " · Capture " + Math.round(E.captureOdds(run, enemy, null) * 100) + "%", enemy.monsterId);
        } else if (run.battle.player.x === x && run.battle.player.y === y) {
          setHint(run.battle.player.name + " · HP " + run.battle.player.hp + "/" + run.battle.player.maxHp, run.battle.player.monsterId);
        } else {
          const tile = run.battle.tiles[y][x];
          const names = { plain: "Open ground.", grass: "Tall grass: capture odds rise, Thorn allies heal.", vent: "Ember vent: burns whoever ends the turn here.", pillar: "Stone pillar: blocks movement and line attacks." };
          setHint(names[tile.terrain] || "Open ground.");
        }
        renderBattle();
        return;
      }
      const res = E.playCard(run, run.battle.selected, x, y);
      if (!res.ok) setHint(res.reason);
      else if (res.captured) { Sfx.captureClick(); setHint("The seal holds."); }
      else if (res.captured === false) { Sfx.captureFail(); setHint("The seal failed."); }
      else setHint("Card played.");
      render();
      return;
    }
    if (t.id === "btn-end") {
      E.endTurn(run);
      setHint("The wild monsters act. Your turn again.");
      render();
      return;
    }
    if (t.dataset.join) {
      E.resolveCaptureChoice(run, "join");
      render();
      return;
    }
    if (t.dataset.harvest) {
      E.resolveCaptureChoice(run, "harvest");
      render();
      return;
    }
    if (t.dataset.replace != null) {
      E.resolveCaptureChoice(run, { replace: Number(t.dataset.replace) });
      render();
      return;
    }
    if (t.dataset.rewardCard) {
      E.claimReward(run, { type: "card", cardId: t.dataset.rewardCard });
      render();
      return;
    }
    if (t.dataset.recruit) {
      E.claimReward(run, { type: "recruit", monsterId: t.dataset.recruit });
      render();
      return;
    }
    if (t.id === "reward-heal") {
      E.claimReward(run, { type: "heal" });
      render();
      return;
    }
    if (t.id === "reward-essence") {
      E.claimReward(run, { type: "essence" });
      render();
      return;
    }
    if (t.id === "reward-skip") {
      E.claimReward(run, { type: "skip" });
      render();
      return;
    }
    if (t.id === "camp-heal") {
      E.campHeal(run);
      Sfx.heal();
      render();
      return;
    }
    if (t.dataset.upgrade) {
      E.campUpgrade(run, t.dataset.upgrade);
      render();
      return;
    }
    if (t.dataset.relic) {
      E.chooseRelic(run, t.dataset.relic);
      render();
      return;
    }
    if (t.id === "btn-again" || t.id === "btn-again-2") {
      E.clearSave();
      run = E.newRun();
      run.screen = "starters";
      render();
    }
  }

  function boot() {
    document.body.addEventListener("click", onClick);
    const loaded = E.load();
    run = E.newRun();
    if (loaded && loaded.starter && loaded.screen !== "title") {
      $("btn-continue").style.display = "inline-block";
    }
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
      run.screen = "starters";
      render();
      return run;
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(window);
