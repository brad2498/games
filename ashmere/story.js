/* Ashmere, Episode 1: The Stuck Bell.
   Original story, rules, and puzzle logic. No third-party text. */
(function (root) {
  "use strict";
  var ASH = root.ASH = {};

  ASH.NAMES = {
    maeve: "Maeve",
    jonah: "Jonah",
    ivy: "Ivy",
    noah: "Noah",
    dana: "Dana",
    callum: "Callum",
    tess: "Tess"
  };

  ASH.fresh = function (diff) {
    return {
      v: 1,
      diff: diff === "hard" ? "hard" : "std",
      scene: "intro",
      trust: { maeve: 1, jonah: 1, ivy: 0, noah: 0, dana: 1, callum: 0, tess: 0 },
      flag: {},
      major: [],
      memories: [],
      seen: {},
      solved: {},
      pz: {},
      play: 0
    };
  };

  ASH.bump = function (S, who, n) {
    S.trust[who] = (S.trust[who] || 0) + n;
  };

  ASH.major = function (S, id, text) {
    for (var i = 0; i < S.major.length; i++) {
      if (S.major[i].id === id) {
        S.major[i].text = text;
        return;
      }
    }
    S.major.push({ id: id, text: text });
  };

  ASH.memory = function (S, who, text) {
    for (var i = 0; i < S.memories.length; i++) {
      if (S.memories[i].who === who && S.memories[i].text === text) return;
    }
    S.memories.push({ who: who, text: text });
  };

  ASH.trustWord = function (n) {
    if (n >= 3) return "Trusts you";
    if (n === 2) return "Starting to trust you";
    if (n === 1) return "Will hear you out";
    if (n === 0) return "Has not decided";
    if (n === -1) return "Uneasy with you";
    return "Does not trust you";
  };

  ASH.bothAvailable = function (S) {
    return (S.trust.maeve || 0) >= 3 && !S.flag.maeveHand && S.flag.deal !== "morphine";
  };

  ASH.ivyComes = function (S) {
    if (S.flag.bell === "ring") return true;
    return (S.trust.ivy || 0) >= 0;
  };

  ASH.climaxSeconds = function (S) {
    var t = 8;
    var f = S.flag;
    if (f.bell === "ring") t -= 2;
    else if (f.bell === "slip") t -= 1;
    if (!f.hasGlucose) t -= 1;
    if (f.earlyHorde) t -= 1;
    if (f.naveLoud) t -= 1;
    if (f.radioNoise) t -= 1;
    if (f.jonahSick) t -= 1;
    if (t < 4) t = 4;
    return t;
  };

  /* ---------- Generator ---------- */
  ASH.copy = {
    plate: "Works plate, August: CHOKE FULL. PRIME THE RADIATOR. GLOW. START.",
    marginStd: "Pencil in the margin, your own hand: In a frost, half choke. Fuel open. Glow, then start. The glass is already bled. Do not prime the radiator. The August plate runs rich.",
    marginHard: "Pencil in the margin, mostly rubbed out: Plate was written in August. In a frost, the next word is gone. Fuel, the next word is gone. Glow, then start.",
    logStd: "Boiler log, last January. E.W.: I flooded her twice by following the August plate. Frost wants half choke, fuel open, glow before the starter. Prime the radiator and you fill the cylinder. The sight glass was bled this evening and can stay.",
    logHard: "Boiler log, last January. E.W.: August plate runs rich in a frost. Half is enough choke, or she floods. Handle in line with the pipe lets the fuel through. Across the pipe is shut. Sight glass wants a thread, not a dry glass and not a spurt. Prime the radiator and you will be draining her until dawn. Believe the log. You wrote it."
  };

  ASH.genInit = function (diff) {
    return {
      fuel: diff === "hard" ? "none" : "shut",
      choke: "off",
      glow: false,
      bled: 0,
      flooded: false,
      fails: 0,
      burned: false,
      log: false,
      msg: diff === "hard"
        ? "The plate is from August. Your pencil note has lost two words. The log is on the bench."
        : "Your pencil note is still readable. The August plate disagrees with it."
    };
  };

  ASH.genAct = function (diff, pz, act) {
    pz = JSON.parse(JSON.stringify(pz));
    var hard = diff === "hard";
    function fail(msg) {
      pz.fails += 1;
      pz.msg = msg;
      if (hard && pz.fails >= 4 && !pz.burned) {
        pz.burned = true;
        pz.msg += " Maeve takes the glow plug to hold it on. The hot plate scorches her hand. She does not cry out.";
      }
      return pz;
    }
    if (pz.flooded && act !== "drain" && act !== "log" && act !== "glow") {
      pz.msg = "It is flooded. Drain the cylinder before you try again.";
      return pz;
    }
    if (act === "log") {
      pz.log = true;
      pz.msg = "You open the boiler log at the last January page.";
      return pz;
    }
    if (act === "fuel") {
      pz.fuel = pz.fuel === "open" ? "shut" : "open";
      pz.msg = pz.fuel === "open" ? "The fuel cock is open." : "The fuel cock is shut.";
      return pz;
    }
    if (act === "fuel-along") {
      pz.fuel = "along";
      pz.msg = "The handle lies along the pipe.";
      return pz;
    }
    if (act === "fuel-across") {
      pz.fuel = "across";
      pz.msg = "The handle lies across the pipe.";
      return pz;
    }
    if (act === "choke") {
      pz.choke = pz.choke === "off" ? "half" : pz.choke === "half" ? "full" : "off";
      pz.msg = "Choke is at " + pz.choke + ".";
      return pz;
    }
    if (act === "bleed") {
      if (!hard) {
        pz.msg = "The sight glass is already bled. Leave it.";
        return pz;
      }
      pz.bled += 1;
      if (pz.bled === 1) {
        pz.msg = "Beads in the glass. Not yet a thread.";
        return pz;
      }
      if (pz.bled === 2) {
        pz.msg = "A steady thread. The log would call that enough.";
        return pz;
      }
      pz.flooded = true;
      pz.bled = 0;
      pz.fails += 1;
      pz.msg = "A spurt. The line floods.";
      if (hard && pz.fails >= 4 && !pz.burned) {
        pz.burned = true;
        pz.msg += " Maeve reaches past you to shut it off, and the hot plate takes her hand.";
      }
      return pz;
    }
    if (act === "prime") {
      pz.flooded = true;
      return fail("You prime the radiator into a hot engine. Water finds the cylinder. It floods.");
    }
    if (act === "glow") {
      pz.glow = true;
      pz.msg = pz.burned
        ? "Maeve is already holding the glow on. Her hand is blistering."
        : "The glow plug warms. You have a few seconds.";
      return pz;
    }
    if (act === "drain") {
      pz.flooded = false;
      pz.choke = "off";
      pz.bled = 0;
      pz.glow = false;
      pz.msg = "You drain the cylinder. The choke falls off. The glass is empty again.";
      return pz;
    }
    if (act === "start") {
      var fuelOk = hard ? pz.fuel === "along" : pz.fuel === "open";
      if (!fuelOk) {
        return fail(hard
          ? "It clicks, and there is no fuel. A handle across the pipe is a shut handle."
          : "It clicks. The fuel cock is shut.");
      }
      if (pz.choke === "full") {
        pz.flooded = true;
        return fail("Full choke. The engine floods. The August plate is a liar in a frost.");
      }
      if (pz.choke !== "half") {
        return fail("No choke. In this frost it will not catch.");
      }
      if (!pz.glow && !(pz.burned && hard)) {
        return fail("It turns over and dies. The glow was cold.");
      }
      if (hard && pz.bled !== 2) {
        return fail(pz.bled < 2 ? "Air in the line. The glass is not at a thread." : "The glass is past a thread.");
      }
      pz.win = true;
      pz.msg = "The generator catches. The lights in the corridor come up thin and yellow, and they hold.";
      return pz;
    }
    pz.msg = "Nothing moves.";
    return pz;
  };

  /* ---------- Pharmacy ---------- */
  ASH.pharmacy = {
    std: {
      code: "5823",
      hints: [
        "The card on the till gives the order: shelf, then the degree, then the March day.",
        "Mrs Pell's insulin is shelf 5. The fridge card says 8 degrees. The March delivery is the 23rd.",
        "The code is 5823."
      ]
    },
    hard: {
      code: "1146",
      hints: [
        "Match the handwriting to the cheque on the spike. Then believe the log, not the wall glass."
      ],
      hintLate: "The glass reads seven degrees high. True temperature, then the verger's day, then the crates."
    }
  };

  ASH.pharmacyExamines = function (diff) {
    if (diff === "hard") {
      return [
        { id: "cheque", title: "Cheque on the spike", text: "A. Fenwick, paid in black ink. The F has a long loop, and the date is in the same hand. A blue biro on the pad beside it is not his." },
        { id: "book", title: "Delivery book", text: "Three lines. 23 March, sun cream and calamine, signed M. Lowe in blue biro. 14 June, 6 crates for the fete, left with the verger, signed A. Fenwick in black with that long F. 2 September, flu jabs, a wholesaler's stamp and no signature." },
        { id: "glass", title: "Wall thermometer", text: "The glass sits on 8. The insulin card beside it says keep the fridge below 8. The card is sun-faded. It was written before the frost." },
        { id: "log", title: "Dispensary log", text: "Last page, Arthur's black ink: Wall glass reads seven degrees high since the frost. True temperature is the glass minus seven. Do not store the insulin by the glass." },
        { id: "scrap", title: "Scrap in the keypad", text: "A curl of paper in the housing: true temp, verger's day, crates. Not the lying glass. Not Lowe's line." },
        { id: "ash", title: "Ash in the till tray", text: "Someone burned a card here. The helpful version is gone. The ash smells of the same black ink." }
      ];
    }
    return [
      { id: "fridge", title: "Fridge card", text: "Insulin must be kept below 8 degrees. Mrs Pell's box is shelf 5. Arthur has initialled it." },
      { id: "book", title: "Delivery book", text: "Top line, in Arthur's hand: 23 March. Do not leave in the sun. The rest of the page is wholesaler stamps." },
      { id: "till", title: "Card on the till", text: "If I am not here, the door is the shelf, then the degree, then the March day. Four figures. Do not use the alarm sticker." },
      { id: "sticker", title: "Alarm sticker", text: "A printed default, 1234. Arthur has written NO across it in black ink, hard enough to dent the paper." }
    ];
  };

  /* ---------- Pack ---------- */
  ASH.ITEMS = [
    { id: "water", name: "Water can", cost: 2, max: 2, blurb: "Five litres from the pub kitchen. Each can is two units.", examine: "Two cans. You can take one or both. A night on the road wants at least one." },
    { id: "beans", name: "Beans", cost: 1, max: 3, blurb: "Ordinary tins. The dates are this year and the lids are flat.", examine: "The lids are flat. The dates are honest. Food, and not much weight." },
    { id: "swollen", name: "Beans", cost: 1, max: 1, blurb: "A tin of beans.", blurbStd: "The lid bows outward. The seam is wet. Leave it.", examine: "The lid bows outward. The date on the base is next week. A bead of liquid sits in the seam. This one is not food." },
    { id: "glucose", name: "Glucose tablets", cost: 1, max: 1, blurb: "From Fenwick's. The repeat book had Tess Briggs on the glucose line.", examine: "Tess's name is on the box, in Arthur's hand. She will need these before dawn." },
    { id: "bandages", name: "Bandage roll", cost: 1, max: 1, blurb: "Still sealed. Maeve asked for a clean roll before you left the ward.", examine: "A clean roll. It would cover a bite, a burned hand, or a child's knee." },
    { id: "torch", name: "Torch", cost: 1, max: 1, blurb: "Noah's, from behind the bar. The beam is steady.", examine: "A rubber torch. One unit. It will show you the nave." },
    { id: "battery", name: "Radio battery", cost: 2, max: 1, blurb: "Heavy. It will run a torch or the hall set.", examine: "Two units. A light, if you take no torch, and a burden if you take both." },
    { id: "whisky", name: "Whisky", cost: 2, max: 1, blurb: "Noah will miss it. It is heavy, and it burns.", examine: "Nobody needs this tonight. It takes the same space as a can of water." }
  ];

  ASH.packCap = function (diff) { return diff === "hard" ? 6 : 8; };

  ASH.packCost = function (counts) {
    var cost = 0;
    for (var i = 0; i < ASH.ITEMS.length; i++) {
      var n = (counts && counts[ASH.ITEMS[i].id]) || 0;
      cost += n * ASH.ITEMS[i].cost;
    }
    return cost;
  };

  ASH.packJudge = function (counts) {
    counts = counts || {};
    var j = {
      glucose: (counts.glucose || 0) > 0,
      water: (counts.water || 0) > 0,
      light: (counts.torch || 0) > 0 || (counts.battery || 0) > 0,
      tin: (counts.swollen || 0) > 0,
      bandage: (counts.bandages || 0) > 0
    };
    j.ok = j.glucose && j.water && j.light && !j.tin;
    return j;
  };

  ASH.packHint = function (j) {
    var m = [];
    if (!j.glucose) m.push("Tess will need the glucose before dawn. It is still on the table.");
    if (!j.water) m.push("There is no water in the bag.");
    if (!j.light) m.push("You have no light for the church.");
    if (j.tin) m.push("That tin's lid bows outward. Leave it.");
    return m.join(" ");
  };

  ASH.applyPack = function (S, counts) {
    var cap = ASH.packCap(S.diff);
    var cost = ASH.packCost(counts);
    if (cost > cap) {
      return { stay: true, msg: "The haversack will not shut. That is " + cost + " units, and it holds " + cap + "." };
    }
    var j = ASH.packJudge(counts);
    if (S.diff !== "hard" && !j.ok) return { stay: true, msg: ASH.packHint(j) };
    S.flag.packed = true;
    S.flag.hasGlucose = j.glucose;
    S.flag.hasWater = j.water;
    S.flag.hasLight = j.light;
    S.flag.badTin = j.tin;
    S.flag.hasBandage = j.bandage;
    S.solved.cellar = true;
    if (j.bandage) ASH.bump(S, "maeve", 1);
    if (j.glucose) {
      ASH.bump(S, "tess", 1);
      ASH.bump(S, "noah", 1);
      ASH.memory(S, "tess", "You put her glucose in the bag.");
      S.toast = "Tess will remember that.";
    } else {
      ASH.bump(S, "noah", -1);
      ASH.memory(S, "noah", "You left Tess's glucose in the cellar.");
      S.toast = "Noah will remember that.";
    }
    if (j.tin) {
      S.flag.jonahSick = true;
      ASH.memory(S, "jonah", "You packed the tin with the bowed lid.");
      if (!j.glucose) S.toast = "Jonah will remember that.";
    }
    var text;
    if (j.ok && j.bandage) text = "You packed glucose, water, a light, and a clean bandage.";
    else if (j.ok) text = "You packed glucose, water, and a light.";
    else text = "You left the cellar with a short bag.";
    if (!j.glucose) text += " The glucose was not in it.";
    if (!j.water) text += " There was no water.";
    if (!j.light) text += " There was no light.";
    if (j.tin) text += " The bowed tin was in it.";
    ASH.major(S, "pack", text);
    S.scene = "cellar_done";
    ASH.resolveRoute(S);
    return { stay: false, msg: "" };
  };

  /* ---------- Nave ---------- */
  ASH.NAVE_STD = {
    grid: ["#.G.#", "#..RI", ".#.#R", ".#...", "S...."],
    foe: [4, 1]
  };
  ASH.NAVE_HARD = {
    grid: ["#..G.#", "#.#...", "......", "##.#..", "S....."],
    patrolMin: 1,
    patrolMax: 5,
    patrolRow: 2
  };
  ASH.SOLVE = {
    naveStd: ["E", "E", "N", "N", "N", "N"],
    naveHard: ["E", "E", "E", "E", "W", "W", "N", "N", "W", "N", "N", "E", "E"],
    pharmacy: { std: "5823", hard: "1146" },
    signalStd: ["2", "4"],
    signalHard: ["2", "1", "5", "4"]
  };

  ASH.naveFind = function (grid, ch) {
    for (var y = 0; y < grid.length; y++) {
      for (var x = 0; x < grid[y].length; x++) if (grid[y][x] === ch) return { x: x, y: y };
    }
    return { x: 0, y: 0 };
  };

  ASH.naveInit = function (diff) {
    var grid = diff === "hard" ? ASH.NAVE_HARD.grid : ASH.NAVE_STD.grid;
    var s = ASH.naveFind(grid, "S");
    var g = ASH.naveFind(grid, "G");
    return {
      x: s.x, y: s.y, sx: s.x, sy: s.y, gx: g.x, gy: g.y,
      steps: 0, moves: 0, attempts: 0, solved: false, loud: false,
      plaque: false, msg: diff === "hard"
        ? "The candle in the porch is out. Something is walking the aisle."
        : "A stub of candle shows the aisle. The red tiles are within reach of the dead."
    };
  };

  ASH.naveCol = function (steps) {
    var c = ASH.NAVE_HARD.patrolMax;
    var dir = -1;
    var min = ASH.NAVE_HARD.patrolMin;
    var max = ASH.NAVE_HARD.patrolMax;
    for (var i = 0; i < steps; i++) {
      c += dir;
      if (c === min || c === max) dir = -dir;
    }
    return c;
  };

  ASH.cellBlocked = function (grid, x, y) {
    if (y < 0 || x < 0 || y >= grid.length || x >= grid[0].length) return true;
    var ch = grid[y][x];
    return ch === "#" || ch === "I";
  };

  ASH.hardUnsafe = function (x, y, steps) {
    var grid = ASH.NAVE_HARD.grid;
    var ic = ASH.naveCol(steps);
    var iy = ASH.NAVE_HARD.patrolRow;
    if (x === ic && y === iy) return true;
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var i = 0; i < dirs.length; i++) {
      var nx = ic + dirs[i][0];
      var ny = iy + dirs[i][1];
      if (nx === x && ny === y && !ASH.cellBlocked(grid, nx, ny)) return true;
    }
    return false;
  };

  ASH.stdUnsafe = function (x, y) {
    var grid = ASH.NAVE_STD.grid;
    if (y < 0 || x < 0 || y >= grid.length || x >= grid[0].length) return true;
    var ch = grid[y][x];
    if (ch === "R" || ch === "I") return true;
    var fx = ASH.NAVE_STD.foe[0];
    var fy = ASH.NAVE_STD.foe[1];
    if (Math.abs(fx - x) + Math.abs(fy - y) === 1 && !ASH.cellBlocked(grid, x, y)) return true;
    return false;
  };

  ASH.naveReset = function (diff, pz, msg) {
    pz.attempts += 1;
    pz.x = pz.sx;
    pz.y = pz.sy;
    pz.steps = 0;
    pz.moves = 0;
    pz.msg = msg + " (" + pz.attempts + ")";
    var limit = diff === "hard" ? 3 : 5;
    if (pz.attempts >= limit) {
      pz.loud = true;
      pz.msg += " Ivy opens the ringers' gallery. It is a straight climb, and every one of them will hear it.";
    }
    return pz;
  };

  ASH.naveMove = function (diff, pz, dir) {
    pz = JSON.parse(JSON.stringify(pz));
    if (pz.solved) return pz;
    var hard = diff === "hard";
    var grid = hard ? ASH.NAVE_HARD.grid : ASH.NAVE_STD.grid;
    if (pz.loud && pz.lampDead) {
      pz.msg = "The lamp is done. Take the gallery.";
      return pz;
    }
    var dx = 0;
    var dy = 0;
    if (dir === "N") dy = -1;
    else if (dir === "S") dy = 1;
    else if (dir === "E") dx = 1;
    else if (dir === "W") dx = -1;
    else if (dir === ".") {
      if (!hard) {
        pz.msg = "Waiting changes nothing. The dead in these pews are still.";
        return pz;
      }
      var waitSteps = pz.steps + 1;
      if (ASH.hardUnsafe(pz.x, pz.y, waitSteps)) {
        return ASH.naveReset(diff, pz, "You hold still, and it walks into reach. You fall back to the porch.");
      }
      pz.steps = waitSteps;
      pz.moves += 1;
      pz.msg = "You hold still. It takes one pace.";
      if (pz.moves >= 18) {
        pz.lampDead = true;
        return ASH.naveReset(diff, pz, "The lamp dies. You feel your way back.");
      }
      return pz;
    } else {
      pz.msg = "You can only step to a neighbouring tile.";
      return pz;
    }
    var nx = pz.x + dx;
    var ny = pz.y + dy;
    if (ASH.cellBlocked(grid, nx, ny)) {
      pz.msg = "A pew is in the way.";
      return pz;
    }
    if (!hard && ASH.stdUnsafe(nx, ny)) {
      return ASH.naveReset(diff, pz, "A hand comes out of the pew. You fall back to the porch.");
    }
    if (hard && ASH.hardUnsafe(nx, ny, pz.steps)) {
      return ASH.naveReset(diff, pz, "It is too close. You fall back to the porch.");
    }
    var nsteps = pz.steps + 1;
    if (hard && ASH.hardUnsafe(nx, ny, nsteps)) {
      return ASH.naveReset(diff, pz, "You step, and it steps. Its hand finds the tile. You fall back to the porch.");
    }
    pz.x = nx;
    pz.y = ny;
    pz.steps = nsteps;
    pz.moves += 1;
    if (grid[ny][nx] === "G") {
      pz.solved = true;
      pz.msg = "The vestry door. You are through.";
      return pz;
    }
    if (pz.moves >= 18) {
      pz.lampDead = true;
      return ASH.naveReset(diff, pz, "The lamp dies. You feel your way back.");
    }
    pz.msg = hard ? "You move. In the aisle, it moves." : "You step between the pews.";
    return pz;
  };

  ASH.naveGallery = function (pz) {
    pz = JSON.parse(JSON.stringify(pz));
    pz.solved = true;
    pz.loud = true;
    pz.msg = "You take the gallery stair. It creaks the whole way. They know a living person is in the church, and you are through.";
    return pz;
  };

  ASH.plaqueText = "Cut into the porch stone: the walker keeps to the aisle. It begins at the font, to the east, and goes towards the tower, then back. It takes one pace when you do. It reaches one pace ahead, behind, or to the side. Not on a diagonal. Pews stop its hands.";

  /* ---------- Radio ---------- */
  ASH.PRESETS = [
    { id: "severn", name: "Severn", n: 1 },
    { id: "trent", name: "Trent", n: 2 },
    { id: "avon", name: "Avon", n: 3 },
    { id: "olave", name: "Olave", n: 4 },
    { id: "ouse", name: "Ouse", n: 5 }
  ];

  ASH.radioInit = function () {
    return { tries: 0, win: false, noise: false, msg: "The set is on. The card is tucked in the dial." };
  };

  ASH.radioPick = function (diff, pz, id) {
    pz = JSON.parse(JSON.stringify(pz));
    if (pz.win) return pz;
    if (id === "olave") {
      pz.win = true;
      pz.msg = "A click, then Dana Holt, thin and close. \"Ward? I'm on the spare. Talk.\"";
      return pz;
    }
    pz.tries += 1;
    pz.msg = "Static. A man says he is still at the fete. The fete was in June.";
    var limit = diff === "hard" ? 3 : 6;
    if (pz.tries >= limit && !pz.noise) {
      pz.noise = true;
      pz.msg += " The set squeals. Somewhere on the street, something answers it.";
    }
    return pz;
  };

  /* ---------- Signal box ---------- */
  ASH.signalInit = function (diff) {
    if (diff === "hard") {
      return { 1: "normal", 2: "normal", 3: "normal", 4: "normal", 5: "normal", horns: 0, win: false, msg: "All five levers are normal. The board is readable if you take it slowly. Normal is resting. Reverse is pulled." };
    }
    return { 1: "reversed", 2: "normal", 3: "normal", 4: "normal", 5: "reversed", horns: 0, win: false, lock: { 1: true, 5: true }, msg: "The signalman has already reversed the lock and the wickets. His card tells you the rest. Normal is resting. Reverse is pulled." };
  };

  ASH.signalNames = {
    1: "1 Point lock",
    2: "2 Points",
    3: "3 Down home signal",
    4: "4 Ground frame release",
    5: "5 Wicket locks"
  };

  ASH.signalPull = function (diff, pz, id) {
    pz = JSON.parse(JSON.stringify(pz));
    if (pz.win) return pz;
    id = String(id);
    var hard = diff === "hard";
    if (pz.lock && pz.lock[id]) {
      pz.msg = "That lever is pinned. The signalman left it reversed.";
      return pz;
    }
    var goingReverse = pz[id] === "normal";
    if (!goingReverse) {
      if (hard) {
        if (id === "2" && pz[1] === "reversed") {
          pz.msg = "The points will not go back. The lock is still reversed.";
          return pz;
        }
        if (id === "1" && pz[5] === "reversed") {
          pz.msg = "The lock will not go back. The wickets are still reversed.";
          return pz;
        }
        if (id === "5" && pz[4] === "reversed") {
          pz.msg = "The wickets will not go back. The release is still reversed.";
          return pz;
        }
      } else if (id === "2" && pz[4] === "reversed") {
        pz.msg = "The points will not go back while the release is reversed.";
        return pz;
      }
      pz[id] = "normal";
      pz.msg = id === "3"
        ? "The home signal is normal again. The horn stops."
        : "You put lever " + id + " back to normal.";
      return pz;
    }
    if (hard) {
      if (id === "1" && pz[2] !== "reversed") {
        pz.msg = "The lock will not reverse until the points are reversed.";
        return pz;
      }
      if (id === "5" && pz[1] !== "reversed") {
        pz.msg = "The wickets will not reverse until the lock is reversed.";
        return pz;
      }
      if (id === "4" && !(pz[5] === "reversed" && pz[3] === "normal")) {
        pz.msg = "The release will not come. It wants the wickets reversed and the home signal normal.";
        return pz;
      }
      if (id === "3") {
        pz[3] = "reversed";
        pz.horns += 1;
        pz.msg = "The road horn sounds over the marsh. The home signal is off, and the release will stay locked until you put this lever back.";
        return pz;
      }
    } else {
      if (id === "4" && !(pz[2] === "reversed" && pz[3] === "normal")) {
        pz.msg = pz[3] !== "normal"
          ? "The release is locked while the home signal is reversed."
          : "The release is locked. The points are still normal.";
        return pz;
      }
      if (id === "3") {
        pz[3] = "reversed";
        pz.horns += 1;
        pz.msg = "The road horn sounds across the marsh. The card told you to leave this lever. Put it back to normal.";
        return pz;
      }
    }
    pz[id] = "reversed";
    pz.msg = "Lever " + id + " is reversed.";
    var win = hard
      ? pz[1] === "reversed" && pz[2] === "reversed" && pz[3] === "normal" && pz[4] === "reversed" && pz[5] === "reversed"
      : pz[2] === "reversed" && pz[4] === "reversed" && pz[3] === "normal";
    if (win) {
      pz.win = true;
      pz.msg = "The ground frame releases. Below the box, the winch is free.";
    }
    return pz;
  };

  ASH.signalRules = function (diff) {
    if (diff === "hard") {
      return [
        "Release (4) comes off only when the wickets (5) are reversed and the home signal (3) is normal.",
        "The lock (1) will not reverse until the points (2) are reversed.",
        "The wickets (5) will not reverse until the lock (1) is reversed.",
        "If the home signal (3) is reversed, the road horn sounds and the release stays locked."
      ];
    }
    return [
      "Signalman's card: Reverse the points (2), then the release (4).",
      "Leave the home signal (3) alone. The lock and the wickets are already reversed and pinned.",
      "A reversed home signal locks the release and sounds the road horn."
    ];
  };

  /* ---------- People ---------- */
  ASH.resolved = function (S) {
    return !!(S.seen && (S.seen.route_end || S.seen.cliff || S.seen.summary));
  };

  ASH.people = function (S) {
    var f = S.flag;
    var late = ASH.resolved(S);
    function callumStatus() {
      if (!S.seen || !S.seen.sluice_door) return "On the ward";
      if (!f.callum) return "Calling from the sluice";
      if (f.callum === "dead") return "Died in the sluice";
      if (f.callum === "clean") return "With you";
      if (f.toldCallum) return (f.callumBox || (S.seen && S.seen.callum_shuts)) ? "Alive, shut in the signal box" : "Bitten. He knows.";
      if (f.hidBite) return (late && f.callumTurned) ? "Turned on the steps" : "Bitten. He does not know what you know.";
      return "With you";
    }
    function ivyStatus() {
      if (late || f.ivyWith === true || f.ivyWith === false) {
        if (f.ivyWith) return "With you";
        if (f.ivyWith === false) return "Alive in the tower. She did not come down.";
      }
      if (S.seen && S.seen.porch) return "In St Olave's";
      return "At the church, as far as you know";
    }
    var rows = [
      { id: "maeve", name: "Dr Maeve Quinn", role: "GP, cottage hospital", status: late && f.maeveBitten ? "Alive. Bitten, and hiding it." : (f.maeveHand ? "With you. Her hand is burned." : "With you") },
      { id: "jonah", name: "Jonah Hart", role: "Seventeen, home from college", status: late && f.jonahAlive === false ? "Died on the marsh path" : (f.jonahSick ? "With you, and sick from a bad tin" : "With you") },
      { id: "ivy", name: "Ivy Hart", role: "Churchwarden, Jonah's grandmother", status: ivyStatus() },
      { id: "noah", name: "Noah Briggs", role: "Landlord, Crown and Anchor", status: late ? (f.noahAlive ? "Alive" : "Died under the wagon") : ((S.seen && S.seen.crown) ? "With the group" : "At the pub") },
      { id: "tess", name: "Tess Briggs", role: "Nine. Noah's daughter", status: !(S.seen && S.seen.crown) ? "At the Crown and Anchor" : (f.tessHurt ? "With you. Short of sugar." : "With you") },
      { id: "dana", name: "PC Dana Holt", role: "The officer still answering", status: (S.seen && S.seen.dana_talk) ? "On her way to the crossing" : "On the spare channel, if you can find it" },
      { id: "callum", name: "Callum Reed", role: "Staff nurse", status: callumStatus() }
    ];
    for (var i = 0; i < rows.length; i++) {
      rows[i].word = ASH.trustWord(S.trust[rows[i].id] || 0);
      rows[i].memories = [];
      for (var m = 0; m < S.memories.length; m++) {
        if (S.memories[m].who === rows[i].id) rows[i].memories.push(S.memories[m].text);
      }
    }
    return rows;
  };

  ASH.summaryPeople = function (S) {
    var f = S.flag;
    var lines = [];
    if (f.callum === "clean") lines.push("Callum Reed is with you. The sluice did not take him.");
    else if (f.toldCallum) lines.push("Callum Reed is alive in the signal box. He told you not to open the door.");
    else if (f.hidBite) lines.push("Callum Reed turned on the steps. You had told him the bite was nothing.");
    else lines.push("Callum Reed died in the sluice.");
    lines.push(f.noahAlive ? "Noah Briggs is alive." : "Noah Briggs died under the wagon.");
    lines.push(f.jonahAlive ? "Jonah Hart is alive." : "Jonah Hart died on the path.");
    lines.push("Tess Briggs is with you." + (f.tessHurt ? " She is short of sugar, and it shows." : ""));
    lines.push(f.maeveBitten ? "Maeve Quinn was bitten. She has not said so." : "Maeve Quinn is alive, and her arm is clean.");
    if (f.maeveHand) lines.push("Maeve's hand is burned from the generator plate.");
    lines.push(f.ivyWith ? "Ivy Hart came to the crossing with you." : "Ivy Hart is alive in the tower of St Olave's. She did not come down.");
    lines.push("PC Dana Holt reached the crossing.");
    if (f.bell === "ring") lines.push("You rang the bell. The Harlows at Wick Farm had a chance to hear it.");
    else if (f.bell === "slip") lines.push("The bell struck once. You do not know if Wick Farm heard it.");
    else lines.push("Wick Farm had no warning.");
    if (f.deal === "name" && !f.confessName && !f.noahAlive) {
      lines.push("Dana does not know you used her name. Noah cannot tell her now.");
    }
    if (f.naveLoud) lines.push("You crossed the church by the loud stair.");
    if (f.jonahScratch) lines.push("Jonah's arm was opened by the chemist alarm.");
    return lines;
  };

  /* ---------- Scenes ---------- */
  var SC = {};

  function add(id, o) {
    o.id = id;
    SC[id] = o;
  }

  add("intro", {
    place: "Ashmere",
    clock: "02:14",
    bg: "town",
    body: [
      "Ashmere sits on a low rise between the fen and the Lincoln road: brick terraces, one chemist, one pub, and a cottage hospital that was never meant for a night like this.",
      "Ellis Ward keeps the building standing. Boilers, doors, the generator the board keeps promising to replace. Tonight the frost is on the inside of the glass. The wireless in the staff room has used the same careful voice since yesterday. A violent fever. Avoid crowded rooms. Further advice in the morning.",
      "Your mobile shows a bar of nothing. The landline died at one. The morning is a long way off. The emergency bell gives one flat clack and sticks, the clapper jammed in the cold. Down the corridor, in bay two, someone sits up."
    ],
    choices: [{ id: "next", label: "Into the ward", next: "ch_ward" }]
  });

  add("ch_ward", {
    kind: "chapter",
    kicker: "Chapter One",
    title: "The Ward",
    place: "Cottage Hospital",
    clock: "02:14",
    bg: "ward",
    body: ["Thursday night. A single storey of brick, six beds, and a bell that will not ring."],
    choices: [{ id: "next", label: "Go to bay two", next: "bay" }]
  });

  add("bay", {
    place: "Bay Two",
    clock: "02:16",
    bg: "ward",
    who: "callum",
    say: "Bay two",
    body: [
      "Priya Shah is in the bed by the window. An hour ago she had a fever and a bite on her wrist from the driver they pulled out of the ditch on the bypass. Maeve called it a contaminated wound and wrote him up for antibiotics the town does not have.",
      "Priya is sitting up. The sheet is on the floor. Her eyes are open and they are not looking at anything you can name. The driver is not in this bay. Callum took him down to the sluice for clean linen, and Callum has not come back.",
      "The stuck bell is useless. She is getting her feet onto the lino."
    ],
    choices: [{ id: "next", label: "Continue", next: "bay_go" }]
  });

  add("bay_go", {
    place: "Bay Two",
    clock: "02:16",
    bg: "ward",
    who: "callum",
    say: "Bay two",
    time: 10,
    body: ["Priya is up. The door, the alarm, or the drip stand."],
    choices: [
      { id: "alarm", label: "Hit the alarm anyway", next: "corridor", flag: { opener: "alarm" }, major: "When Priya sat up, you hit the stuck alarm." },
      { id: "door", label: "Shut the bay door", next: "corridor", flag: { opener: "door" }, major: "When Priya sat up, you shut the bay door." },
      { id: "stand", label: "Grab the drip stand", next: "corridor", flag: { opener: "stand" }, major: "When Priya sat up, you took the drip stand to the gap." },
      { id: "silence", label: "Do nothing", silence: true, next: "corridor", flag: { opener: "froze" }, trust: { jonah: -1 }, remember: "jonah", memory: "You froze when Priya sat up, and Jonah had to pull you clear.", major: "When Priya sat up, you did nothing." }
    ]
  });

  add("corridor", {
    place: "The corridor",
    clock: "02:18",
    bg: "ward",
    who: "jonah",
    say: "Jonah",
    body: function (S) {
      var op = S.flag.opener;
      var first = "The corridor smells of floor polish and the sweet edge of a fever. The lights dip, as they have all week, and come back weaker.";
      if (op === "alarm") first = "You hit the alarm with your palm. It manages a second ugly clack and dies. Down the ward, past Priya's door, something else answers it. The lights dip and come back weaker.";
      if (op === "door") first = "You pull bay two shut. The latch is a small sound. Priya meets the door with both hands, not fast, not slow. The latch holds. The lights dip and come back weaker.";
      if (op === "stand") first = "The drip stand is heavier than it looks. You put it across the gap and Priya walks into it. She does not seem to mind. You get the door shut on the second try. You do not feel proud of the sound it made. The lights dip and come back weaker.";
      if (op === "froze") first = "You do not move. Jonah Hart, seventeen and in a borrowed tunic, grabs your sleeve and hauls you back into the corridor. His voice breaks on your name. He gets the door shut because you do not. The lights dip and come back weaker.";
      return [
        first,
        "Jonah is shaking and pretending not to. He was fetching blankets. He still has one, folded, as if that were a job he might finish. \"That's Priya,\" he says. \"She brought me a tea at ten. She took two sugars. She told me the driver was quiet.\"",
        "From the sluice, at the dark end of the passage, Callum Reed shouts your name. Once. Then he shouts Jonah's."
      ];
    },
    choices: [{ id: "next", label: "Answer Callum", next: "jonah_line" }]
  });

  add("jonah_line", {
    place: "The corridor",
    clock: "02:19",
    bg: "ward",
    who: "jonah",
    say: "Jonah",
    body: [
      "\"We have to open it,\" Jonah says. \"He's on his own in there. The driver died, Ellis. Callum said so at midnight. People don't shout like that if they're all right.\"",
      "He is looking at the sluice door as if it might do him a favour. He is also looking at you, because you are the adult in the corridor and the adult has a spanner.",
      "A coat comes out of the office. Dr Maeve Quinn has one sleeve on and a set of keys in her teeth. She takes them out. \"Ward,\" she says. \"If you are going to be useful, be useful now.\""
    ],
    choices: [{ id: "next", label: "Talk to Maeve", next: "maeve_ask" }]
  });

  add("maeve_ask", {
    place: "The office door",
    clock: "02:21",
    bg: "ward",
    who: "maeve",
    say: "Maeve",
    body: [
      "Maeve is fifty-two and has been on since yesterday morning. The kindness is still there. It is under several hours of not sitting down. She looks at the bay door, then at your hands, then at Jonah, and she does the sums without announcing them.",
      "\"Priya Shah was febrile, not dead,\" she says. \"The driver was dead. I listened for a breath myself. So. What did you see in bay two, and do not waste the lights on a soft version. They are going anyway.\""
    ],
    choices: [
      { id: "truth", label: "Tell her the truth. Priya was gone, and then she got up.", next: "plan", trust: { maeve: 1 }, flag: { told: "truth" }, remember: "maeve", memory: "You told her Priya was already dead when she sat up.", major: "You told Maeve the truth about bay two." },
      { id: "soft", label: "Call it a fit. A bad one.", next: "plan", flag: { told: "soft" }, major: "You softened bay two for Maeve, and called it a fit." },
      { id: "lie", label: "Say you did not really see it.", next: "plan", trust: { maeve: -1 }, flag: { told: "lie" }, remember: "maeve", memory: "You told her you had not really seen Priya get up.", major: "You lied to Maeve about bay two." }
    ]
  });

  add("plan", {
    place: "The office",
    clock: "02:24",
    bg: "ward",
    who: "maeve",
    say: "Maeve",
    body: function (S) {
      var told = S.flag.told;
      var hear = "She nods once, the way she nods at a clean blood pressure. \"All right. Then we stop calling it a fever in this building.\"";
      if (told === "soft") hear = "\"A fit,\" she says. \"I will pretend I believe you until the lights are back. Do not ask me to pretend after that.\"";
      if (told === "lie") hear = "She looks at you a moment too long. \"You didn't see it. Fine. Jonah saw enough for both of you. We will use his version.\"";
      return [
        hear,
        "Callum shouts again. Maeve does not go to the sluice yet. \"If we open that door in the dark we will lose the corridor. The generator has been sulking since the frost. You wrote the note on it, Ward. Make it hold. Then we deal with the door like people who can see.\"",
        "Jonah says he will stay by the sluice and talk to Callum through the wood. Maeve allows it. She comes with you as far as the boiler room, because the drug cupboard is on the way and she does not intend to leave it unlocked.",
        "The boiler room door sticks, as it always has. On the far side of the wall, Callum is still calling."
      ];
    },
    choices: [{ id: "next", label: "Into the boiler room", next: "generator" }]
  });

  add("generator", {
    puzzle: "generator",
    place: "Boiler room",
    clock: "02:31",
    bg: "boiler",
    who: "maeve",
    say: "Maeve",
    body: [
      "The generator is a sulky green box with an August plate screwed to the side and your pencil in the margin. Maeve holds the torch and does not pretend to be an engineer.",
      "\"You have the whole night to be right,\" she says. \"You do not have the whole night to be loud. He is still shouting. I would like him to be shouting when we are ready.\""
    ]
  });

  add("route_after_gen", {
    route: function (S) {
      if (S.flag.told === "lie" && !S.flag.lieSettled) return "maeve_notes";
      return "gen_done";
    }
  });

  add("maeve_notes", {
    place: "Boiler room",
    clock: "02:48",
    bg: "boiler",
    who: "maeve",
    say: "Maeve",
    body: [
      "The lights hold. Maeve does not smile. She takes a chart off the hook by the door, the one Callum started for Priya, and she reads the last line aloud, because she wants you to hear your own building tell on you.",
      "\"Unresponsive. No breath sounds. Time of death, 01:40.\" She taps the page. \"Callum signed it. You told me you did not see her get up. Dead women do not have fits, Ward. Try again, and this time do it in the light.\""
    ],
    choices: [
      { id: "confess", label: "Tell her the truth now.", next: "gen_done", trust: { maeve: 1 }, flag: { lieSettled: "confess", told: "truth" }, remember: "maeve", memory: "You admitted the lie about Priya once the chart was in her hand.", major: "Faced with Priya's chart, you told Maeve the truth." },
      { id: "double", label: "Say the chart is Callum's panic, not a death.", next: "gen_done", trust: { maeve: -1 }, flag: { lieSettled: "double" }, remember: "maeve", memory: "You doubled down, and called Callum's chart panic.", major: "You doubled down. You told Maeve the chart was panic." }
    ]
  });

  add("gen_done", {
    place: "Boiler room",
    clock: "02:50",
    bg: "boiler",
    who: "maeve",
    say: "Maeve",
    body: function (S) {
      var lines = [
        "The corridor lights stay up. They are the colour of a cheap bulb, and they are beautiful.",
        "Maeve locks the drug cupboard and pockets the key. Through the wall, Callum's voice has gone hoarse and has not stopped. Jonah answers him, too loud, the way you speak to someone you are afraid of losing."
      ];
      if (S.flag.maeveHand) {
        lines.push("Maeve's right hand is already blistering across the palm. She wraps it in a tea towel from the hook and will not discuss it. \"I can still turn a key,\" she says. \"I cannot hold a bar. Remember that, if you were going to ask me to.\"");
      } else if (S.flag.lieSettled === "confess") {
        lines.push("\"Don't lie to me again tonight,\" she says. It is not a speech. It is a rule, and she has gone back to work.");
      } else if (S.flag.told === "truth") {
        lines.push("\"You didn't dress it up,\" she says. \"Good. I can work with ugly if it's accurate.\"");
      }
      lines.push("She nods at the sluice end of the passage. \"Now. The door.\"");
      return lines;
    },
    choices: [{ id: "next", label: "Go to the sluice", next: "sluice_door" }]
  });

  add("sluice_door", {
    place: "The sluice",
    clock: "02:56",
    bg: "ward",
    who: "jonah",
    say: "Jonah",
    body: [
      "The sluice door is a fire door with a bolt at the top and a small square of wired glass. Through the glass you can see Callum. He has a linen trolley between himself and the driver. The driver is standing. He was dead at midnight. He is not acting like it.",
      "Callum sees the light and his face does something you will remember whether or not you deserve it. He mouths: two of them. Priya must have got out the other way, or he is counting wrong. There is blood on his cuff. You cannot tell if it is his.",
      "Jonah has both hands on the bolt. \"We open it on three,\" he says, and he is not asking. Maeve looks at you. This one is yours. The corridor behind you is the only clean room you have left."
    ],
    choices: [
      { id: "open", label: "Open the door and get him out.", next: "sluice_timed", flag: { sluice: "open" }, major: "You chose to open the sluice door." },
      { id: "seal", label: "Seal the door. Keep the ward.", next: "sluice_sealed", trust: { maeve: -1, jonah: -2 }, flag: { sluice: "seal", callum: "dead" }, remember: ["jonah", "maeve"], memory: { jonah: "You sealed the sluice while Callum was still calling.", maeve: "You shut a living nurse in with the dead." }, major: "You sealed the sluice door. Callum Reed died behind it." }
    ]
  });

  add("sluice_timed", {
    place: "The sluice",
    clock: "02:57",
    bg: "ward",
    who: "callum",
    say: "Callum",
    body: [
      "The bolt is loud. The driver turns at the sound, and a second shape, the one Callum counted, rises from behind the sink. Callum shoves the linen trolley and it is not enough. His hand is on the door frame.",
      "Jonah is in the way, brave and narrow. Maeve says your name once, not loudly. Your hands can go to the trolley, or to Callum, or nowhere."
    ],
    choices: [{ id: "next", label: "Continue", next: "sluice_go" }]
  });

  add("sluice_go", {
    place: "The sluice",
    clock: "02:57",
    bg: "ward",
    who: "callum",
    say: "Callum",
    time: 10,
    body: ["His hand is on the frame. The trolley, or him, or nothing."],
    choices: [
      { id: "shove", label: "Shove the trolley into them, then drag him.", next: "sluice_clean", trust: { maeve: 1, jonah: 1 }, flag: { sluiceHow: "clean", callum: "clean" }, remember: "jonah", memory: "You went into the sluice and brought Callum out.", major: "You brought Callum out of the sluice clean." },
      { id: "drag", label: "Drag him now. Don't wait for the trolley.", next: "sluice_bitten", trust: { maeve: 1 }, flag: { sluiceHow: "bitten", callum: "bitten" }, major: "You dragged Callum out. He was bitten on the way." },
      { id: "silence", label: "Freeze", silence: true, next: "sluice_froze", trust: { maeve: -1, jonah: -1 }, flag: { sluiceHow: "froze", callum: "dead" }, remember: ["jonah", "maeve"], memory: { jonah: "You froze in the sluice doorway, and Callum didn't make it.", maeve: "You froze, and she had to shut the door on a living man." }, major: "You froze in the sluice doorway. Callum died." }
    ]
  });

  add("sluice_clean", {
    place: "The corridor",
    clock: "03:01",
    bg: "ward",
    who: "callum",
    say: "Callum",
    body: [
      "The trolley takes the driver in the knees. He folds, which is worse than falling, because he starts to get up at once. You have Callum by the tunic. Jonah has his other arm. Maeve shuts the door on the second shape's fingers and does not apologise to it.",
      "Callum sits on the lino and laughs once, badly. His cuff is torn. The skin under it is whole. \"Priya's gone,\" he says. \"I signed the chart and then she was in the doorway. I didn't tell him.\" He means Jonah. Jonah is crying and furious about it.",
      "Maeve checks the arm, the neck, the hands. \"You're intact,\" she says. \"Do not waste it. Ward. Pharmacy on the high street will have what I haven't. Then we get out of this building before the bolt gets ideas.\""
    ],
    choices: [{ id: "next", label: "Get him on his feet", next: "jonah_after" }]
  });

  add("sluice_bitten", {
    place: "The corridor",
    clock: "03:01",
    bg: "ward",
    who: "callum",
    say: "Callum",
    body: [
      "You grab Callum and you do not wait. It is the right speed and the wrong gap. Something catches his cuff on the way through. Maeve shuts the door. The sound the fingers make is small.",
      "He sits down hard. He is laughing, badly, because he is alive. His cuff is torn and the skin under it is not a scratch. It is a dark oval, deeper than a bruise, and it is already proud of the flesh.",
      "Jonah is at the blankets, not looking. Maeve is at the drug cupboard, back turned, counting vials by touch. For a few seconds only you and Callum can see the mark. He sees you see it."
    ],
    choices: [{ id: "next", label: "Look at his arm", next: "callum_arm" }]
  });

  add("sluice_sealed", {
    place: "The corridor",
    clock: "03:02",
    bg: "ward",
    who: "jonah",
    say: "Jonah",
    body: [
      "You put the bolt across. Callum's hand hits the wired glass once, open, a person's hand. Then the driver reaches him and the glass is only a square of movement. Jonah makes a sound you have no use for. He does not swear. He says Callum's name, and then he says yours, and they are not the same kind of word.",
      "\"He knew my mum's number,\" Jonah says. \"You shut the door.\"",
      "Maeve does not comfort either of you. She listens at the wood until the corridor is quieter than it should be. \"It's done,\" she says. \"Hate me for agreeing, if you need someone. We still need the chemist, and we still need to be out of here before that bolt is a suggestion.\"",
      "Jonah will not walk next to you. He walks. That is all he is offering."
    ],
    choices: [{ id: "next", label: "Leave the door", next: "jonah_after" }]
  });

  add("sluice_froze", {
    place: "The corridor",
    clock: "03:02",
    bg: "ward",
    who: "maeve",
    say: "Maeve",
    body: [
      "Your hands stay at your sides. It is only a second. A second is the whole doorway. Callum's fingers slip off the frame. Jonah lunges and Maeve catches him by the tunic like a mother who has done this in other wars. She shuts the door herself. The bolt is hers.",
      "\"Don't,\" she says, to Jonah, and then, to you, nothing at all. The nothing is the sentence.",
      "Through the glass the sluice becomes a room you do not describe to each other. Jonah sits down on the lino and puts his face in the folded blanket. When he gets up, he will not walk next to you. He will walk. The chemist is still on the high street. The night is not interested in whether you are ready."
    ],
    choices: [{ id: "next", label: "Leave the door", next: "jonah_after" }]
  });

  add("callum_arm", {
    place: "The corridor",
    clock: "03:04",
    bg: "ward",
    who: "callum",
    say: "Callum",
    body: [
      "Callum keeps his arm low, against his ribs, so Jonah will not see it from the blankets. His voice is steady because he is a nurse and this is a trick he knows. \"Is it the same as Priya's?\" he asks. \"Don't do a speech. Yes or no, and what you're going to do about it.\"",
      "Maeve is still at the cupboard. She will see the arm in the next minute unless someone puts a story in the way. The towel on the trolley is clean enough to hide a mark and not clean enough to heal one."
    ],
    choices: [
      { id: "tell", label: "Tell him the truth, in front of Maeve.", next: "jonah_after", trust: { maeve: 1, callum: 2 }, flag: { toldCallum: true, hidBite: false }, remember: ["callum", "maeve"], memory: { callum: "You told him the bite was the same as Priya's.", maeve: "You made him hear it, and you made her hear it too." }, major: "Callum was bitten. You told him, and you told Maeve." },
      { id: "hide", label: "Tell him it's a scrape. You'll dress it later.", next: "jonah_after", trust: { callum: 1 }, flag: { toldCallum: false, hidBite: true }, remember: "callum", memory: "You told him the bite was a scrape.", major: "Callum was bitten. You hid it, and you told him it was a scrape." }
    ]
  });

  add("jonah_after", {
    place: "The staff room",
    clock: "03:08",
    bg: "ward",
    who: "jonah",
    say: "Jonah",
    body: function (S) {
      var line = "Jonah drinks a glass of water as if it is a task he has been marked on. The staff room clock is wrong by ten minutes. Nobody fixes it.";
      if (S.flag.callum === "clean") line = "Jonah keeps looking at Callum as if he might vanish between blinks. \"You went in,\" he says to you, quietly, so it will not turn into a speech. \"I won't forget that.\"";
      if (S.flag.callum === "dead" && S.flag.sluice === "seal") line = "Jonah will not sit. He stands by the noticeboard and reads the same fire drill three times. \"Callum knew my mum's number,\" he says again, smaller. He is not asking you to answer. He is putting the sentence somewhere.";
      if (S.flag.sluiceHow === "froze") line = "Jonah will not look at your hands. He looks at the blanket he never delivered. \"I pulled you away from Priya,\" he says. \"I couldn't pull him. You were in the door.\"";
      if (S.flag.callum === "bitten" && S.flag.hidBite) line = "Jonah is relieved, and relief has made him young again. \"He's all right,\" he tells the room. Callum, sleeve down, lets him say it. You let him say it too.";
      if (S.flag.callum === "bitten" && S.flag.toldCallum) line = "Jonah has gone the colour of the wall. He heard you. He heard Maeve say the word bite without dressing it up. He is still here. That is not nothing.";
      return [
        line,
        "Maeve spreads the town on the back of a drugs chart. \"Fenwick's, on the high street, for antibiotics, dressings, and anything sweet that will keep a diabetic child level if we find one. Then the Crown. Noah Briggs has the only van I trust to start. Ivy Hart has the church, and the church has the only door in Ashmere I would sleep behind.\"",
        "She looks up. \"County may still have a person on a radio. We will try from the pub, not from here. This building is finished.\""
      ];
    },
    choices: [
      { id: "comfort", label: "Tell Jonah he does not have to be brave yet.", next: "ch_street", trust: { jonah: 1 }, flag: { jonahTalk: "comfort" }, remember: "jonah", memory: "You told him he did not have to be brave yet.", major: "You told Jonah he did not have to be brave yet." },
      { id: "harsh", label: "Tell him to grow up. The street will not wait.", next: "ch_street", trust: { jonah: -1 }, flag: { jonahTalk: "harsh" }, remember: "jonah", memory: "You told him to grow up.", major: "You told Jonah to grow up." },
      { id: "quiet", label: "Let him be quiet.", next: "ch_street", flag: { jonahTalk: "quiet" }, major: "You let Jonah be quiet." }
    ]
  });

  add("ch_street", {
    kind: "chapter",
    kicker: "Chapter Two",
    title: "The High Street",
    place: "Ashmere",
    clock: "03:20",
    bg: "street",
    body: ["The frost has settled on the cars. The newsagent's light is on. Nobody is minding the till."],
    choices: [{ id: "next", label: "Out onto the pavement", next: "shelter" }]
  });

  add("shelter", {
    place: "The bus shelter",
    clock: "03:26",
    bg: "street",
    who: "jonah",
    say: "Jonah",
    body: function (S) {
      var extra = "You go out the side door in a line: Maeve, then Jonah, then you.";
      if (S.flag.callum === "clean" || S.flag.callum === "bitten") extra = "Callum comes too, sleeve down, walking as if walking is a professional duty. Maeve has the drug key. You have the spanner.";
      var talk = "";
      if (S.flag.jonahTalk === "comfort") talk = " Jonah stays close. He has not forgiven the night. He has forgiven you a little.";
      if (S.flag.jonahTalk === "harsh") talk = " Jonah stays a step ahead, where your advice cannot reach him.";
      return [
        extra + talk,
        "The high street is a photograph of itself. A bus was due at 21:40 and is still a rumour. At the shelter, a man in a hi-vis jacket stands with his face to the timetable. He turns at the sound of your shoes. He should not be able to turn like that. His feet are wrong, and then they are not, and he is coming off the kerb.",
        "The bakery alley is on your left. The scaffold over Fenwick's is on your right. The shelter itself is a glass box with one way in."
      ];
    },
    choices: [{ id: "next", label: "Continue", next: "shelter_go" }]
  });

  add("shelter_go", {
    place: "The bus shelter",
    clock: "03:26",
    bg: "street",
    who: "jonah",
    say: "Jonah",
    time: 10,
    body: ["He is off the kerb. The alley, the scaffold, or the wait."],
    choices: [
      { id: "bakery", label: "Through the bakery alley", next: "pharmacy", flag: { shelter: "bakery" }, major: "At the shelter, you cut through the bakery alley." },
      { id: "scaffold", label: "Under the chemist's scaffold", next: "pharmacy", flag: { shelter: "scaffold" }, major: "At the shelter, you went under the scaffold." },
      { id: "wait", label: "Wait. Let him pass.", next: "pharmacy", flag: { shelter: "wait" }, major: "At the shelter, you waited and let him pass." },
      { id: "silence", label: "Stay where you are", silence: true, next: "pharmacy", trust: { jonah: -1 }, flag: { shelter: "froze" }, remember: "jonah", memory: "You froze at the bus shelter, and he had to pull you again.", major: "At the shelter, you froze, and it saw you." }
    ]
  });

  add("pharmacy", {
    puzzle: "pharmacy",
    place: "Fenwick's",
    clock: "03:34",
    bg: "pharmacy",
    who: "jonah",
    say: "Jonah",
    body: function (S) {
      var how = "You reach Fenwick's with the street still behind you.";
      if (S.flag.shelter === "bakery") how = "The bakery alley smells of yesterday's bread. On the back door of the chemist, a note in Arthur's hand says he has gone to the vestry with the fete money. The way in is the keypad at the front, not this door. You learn it without being bitten.";
      if (S.flag.shelter === "scaffold") how = "The scaffold is a rattle of poles and frost. You drop onto Fenwick's step in a shower of grit. Jonah coughs into his sleeve and hates that he coughed. Nothing useful was up there except the long way round.";
      if (S.flag.shelter === "wait") how = "You wait in a shop door. The man from the shelter goes into the newsagent as if he still wants a paper. It costs you ten minutes. It does not cost you a person. You take the ten minutes and say nothing clever about them.";
      if (S.flag.shelter === "froze") how = "You stay on the pavement. He sees the shape of you and he is quicker than Priya was. Jonah yanks you into the bakery alley. A pocket torch cracks on the kerb and dies. Jonah's face says he is keeping a list.";
      return [
        how,
        "Arthur Fenwick's keypad is a small stubborn square. The shop behind the glass is intact, which is either a kindness or a warning. Maeve wants dressings, a broad antibiotic, and glucose. The town runs out of all three in a normal January.",
        "\"He used to tell me the code was never the sticker,\" Maeve says. \"Arthur liked a puzzle more than he liked a holiday. Look properly. Then we go, whether or not we are proud of how we looked.\""
      ];
    }
  });

  add("arthur", {
    place: "Fenwick's",
    clock: "03:51",
    bg: "pharmacy",
    who: "maeve",
    say: "Maeve",
    body: [
      "The lock gives. The shop smells of menthol and the heater Arthur refused to replace. He is behind the counter on his side, one arm out, as if he had been reaching for the phone. There is no wound you have to describe. He looks like a man who lay down and did not get a vote.",
      "The glucose is on the shelf he labelled BRIGGS, T. The bandage rolls are where Maeve said they would be. She takes what the night will actually use, and she leaves the rest, because looting a whole chemist is how a town finishes itself.",
      "Jonah will not come past the sunscreen stand. \"Someone should cover him,\" he says. \"Or someone should say we're not that sort. I don't know which one we are.\""
    ],
    choices: [
      { id: "cover", label: "Cover Arthur with his coat.", next: "crown", flag: { arthur: "cover" }, major: "You covered Arthur Fenwick with his coat." },
      { id: "leave", label: "Leave him as he is. Don't pretend.", next: "crown", flag: { arthur: "leave" }, major: "You left Arthur Fenwick as he was." },
      { id: "loot", label: "Take the notes from the till as well.", next: "crown", trust: { maeve: -1 }, flag: { arthur: "loot" }, remember: "maeve", memory: "You took the notes from Arthur Fenwick's till.", major: "You took the cash from Arthur's till." }
    ]
  });

  add("crown", {
    place: "The Crown and Anchor",
    clock: "04:05",
    bg: "pub",
    who: "noah",
    say: "Noah",
    body: [
      "The Crown and Anchor is the only window on the street with a living light. Noah Briggs opens the door on a chain and keeps it there until he sees Maeve. Then he opens it properly, because he trusts a doctor more than he trusts a night.",
      "Tess is nine. She is in a school jumper and a coat she has not taken off. She looks at your hands before she looks at your face, checking them for news. Behind the bar, a photo shows a man in a coach driver's jacket, squinting, proud of a clean vehicle.",
      "\"Uncle Martin,\" Tess says. \"He drives the county coach. He said if it got bad he would come and get us. He said don't go with anyone else.\" Noah puts a hand on her hair and takes it off again, as if the comfort had embarrassed him. \"Martin is on the Skegness run, or he was. County's been promising a coach on the wireless since midnight. Promises are cheap. Petrol isn't.\"",
      "The cellar hatch is padlocked. He has not offered you the key."
    ],
    choices: [
      { id: "ask", label: "Ask Tess what she needs.", next: "deal", flag: { askedTess: true }, major: "You asked Tess what she needed." },
      { id: "pass", label: "Talk to Noah. Leave Tess out of it.", next: "deal", flag: { askedTess: false }, major: "You talked to Noah and left Tess out of the bargaining." }
    ]
  });

  add("deal", {
    place: "The Crown and Anchor",
    clock: "04:12",
    bg: "pub",
    who: "noah",
    say: "Noah",
    body: function (S) {
      var tess = "Noah folds his arms. The padlock is a small piece of brass and a large piece of fear. \"Cellar's mine. Van's mine. You want either, you put something on the bar that keeps my daughter alive past breakfast.\"";
      if (S.flag.askedTess) tess = "Tess answers before Noah can stop her. \"The sweet tin from the chemist. The glucose. Dad forgets the box when he's scared, and he's scared.\" She is not rude about it. She is precise. Noah looks at the floor, ashamed, and then he looks at you, because shame has not made him generous. \"Cellar's still mine. So is the van.\"";
      var mae = "Maeve sets the pharmacy bag on a table and does not push it towards him. The morphine is in her coat, not in the bag. She has already decided it is not a bargaining chip. She is waiting to see if you agree.";
      return [tess, mae, "Upstairs, a radio murmurs county advice and then loses itself in static. The coach is a rumour with headlights on it, somewhere on the marsh road. Between you and that road is St Olave's, and Ivy Hart, and a bell that used to warn the farms."];
    },
    choices: [
      { id: "morphine", label: "Put two vials of morphine on the bar.", next: "cellar", trust: { maeve: -2, noah: 2 }, flag: { deal: "morphine" }, remember: ["maeve", "noah"], memory: { maeve: "You traded hospital morphine for a publican's cellar.", noah: "You paid him in morphine, and he took it." }, major: "You traded Maeve's morphine for Noah's van and cellar." },
      { id: "honest", label: "Offer the glucose. The morphine stays with Maeve.", next: "cellar", trust: { maeve: 1, noah: 1 }, flag: { deal: "honest" }, remember: "noah", memory: "You would not sell him the morphine. You shared the glucose instead.", major: "You kept the morphine with Maeve and shared Tess's glucose." },
      { id: "refuse", label: "Refuse the trade. Tell him to open the cellar.", next: "cellar", trust: { noah: -1 }, flag: { deal: "refuse" }, remember: "noah", memory: "You refused him, and you tried to order his cellar open.", major: "You refused Noah's trade." },
      { id: "name", label: "Tell him PC Holt is on her way, and she will want the door open.", next: "cellar", trust: { noah: -1 }, flag: { deal: "name" }, remember: "noah", memory: "You used Dana Holt's name to make him open the cellar.", major: "You used Dana's name to make Noah open the cellar." }
    ]
  });

  add("cellar", {
    puzzle: "cellar",
    place: "The cellar",
    clock: "04:20",
    bg: "cellar",
    who: "noah",
    say: "Noah",
    body: function (S) {
      var deal = "He opens the padlock. He does not do it graciously.";
      if (S.flag.deal === "morphine") deal = "Noah takes the vials as if they might bite, and then as if they might save him. The padlock comes off. Maeve watches the vials leave her coat and says nothing in front of Tess. The nothing has a temperature.";
      if (S.flag.deal === "honest") deal = "Noah looks at the glucose box, then at Tess, then at the padlock. \"All right,\" he says. It costs him. He pays it. Maeve's morphine stays where it was.";
      if (S.flag.deal === "refuse") deal = "Noah laughs once, without joy. Tess pulls his sleeve. He opens the padlock because his daughter is looking at him, not because you told him to. \"You get a bag,\" he says. \"You don't get my blessing.\"";
      if (S.flag.deal === "name") deal = "The name Holt lands like a fine. Noah hates you for it and opens the padlock anyway. \"If she's really coming, she can tell me herself,\" he says. \"Until then, take what you can carry and get off my step.\"";
      return [
        deal,
        "The cellar is dry, which is the nicest thing you can say about it. Tins, two water cans, a torch, a battery, a bottle Noah will pretend not to miss. The glucose and the bandage roll from Fenwick's are on the table with the rest, because Maeve wants one bag, not two.",
        "The haversack is older than Tess. It will not take the room's optimism. It will take a number of units, and then it will refuse."
      ];
    }
  });

  add("cellar_done", {
    place: "The bar",
    clock: "04:34",
    bg: "pub",
    who: "maeve",
    say: "Maeve",
    body: function (S) {
      var lines = ["You come up the steps with the haversack. The bar feels smaller with a plan in it."];
      if (S.flag.hasGlucose) lines.push("Tess sees the box through the open top of the bag and her shoulders drop by an inch. She does not thank you in a speech. She says, \"Good,\" which is better.");
      else lines.push("Tess watches the bag and does not find what she asked for. She looks at Noah. Noah looks at you. Nobody spends a word they would have to pick up later.");
      if (S.flag.badTin) lines.push("Jonah, hungry and seventeen, has already eaten from the tin with the bowed lid. He says it tasted like tin. He is wrong about the problem, and his colour is going.");
      if (!S.flag.hasLight) lines.push("Maeve clicks the torch switch and nothing happens, because the torch is downstairs. \"The church will be a guess,\" she says.");
      if (S.flag.arthur === "loot") lines.push("Maeve sees the till notes in your coat when you shift the strap. \"Put them in the bag if you must,\" she says. \"Don't put them in your pocket and call it wages.\"");
      if (S.flag.deal === "morphine") lines.push("\"Those vials were not yours,\" Maeve says, now that Tess has gone to the toilets. \"If I need them at the crossing, I will remember who spent them on a padlock.\"");
      lines.push("Noah nods at the back room. \"Radio's in there. County spare was the fete channel. Don't ask me which button. I paid for the tombola, I didn't run it.\"");
      return lines;
    },
    choices: [{ id: "next", label: "Try the radio", next: "radio" }]
  });

  add("radio", {
    puzzle: "radio",
    place: "Back room",
    clock: "04:40",
    bg: "pub",
    body: [
      "The parish-hall set is on a beer crate, with a spare card tucked into the dial and a fete poster peeling off the wall above it. St Olave's Summer Fete. Cake stall under the saint. The angling club hired four stalls: Severn, Trent, Avon, Ouse.",
      "If Dana Holt is still a police officer and not a rumour, she is on that spare. The rivers are a good way to waste a night."
    ]
  });

  add("dana_talk", {
    place: "Back room",
    clock: "04:48",
    bg: "pub",
    who: "dana",
    say: "Dana",
    body: [
      "Dana Holt sounds like a person in a cold car, not like a force. \"Mill Lane is gone,\" she says. \"I'm in the patrol car behind the school. I have half a tank and a door that still locks. Tell me what the hospital actually is, Ward. I am not driving into a riot I don't understand, and I am not sitting here until the marsh road fills up.\"",
      "Behind her, the engine ticks. She can be at Wick Lane crossing before dawn if she leaves now. She will not leave on a shrug."
    ],
    choices: function (S) {
      var next = S.flag.deal === "name" ? "dana_name" : "ch_church";
      return [
        { id: "report", label: "Tell her the truth. People are getting up after they die.", next: next, trust: { dana: 1 }, flag: { danaReport: "truth" }, remember: "dana", memory: "You told her the dead were getting up.", major: "You told Dana the truth: the dead are getting up." },
        { id: "riot", label: "Tell her it's violence. Send anyone. Don't complicate it.", next: next, trust: { dana: -1 }, flag: { danaReport: "riot" }, remember: "dana", memory: "You told her it was only violence.", major: "You told Dana it was violence, and you left the rest out." }
      ];
    }
  });

  add("dana_name", {
    place: "Back room",
    clock: "04:52",
    bg: "pub",
    who: "dana",
    say: "Dana",
    body: [
      "She is already moving. You can hear the indicator. This is the moment to tell her that you spent her name at the Crown, or to let the name stay spent.",
      "Noah is in the doorway with a crate, not close enough to hear if you speak low. He will not always be in a doorway."
    ],
    choices: [
      { id: "confess", label: "Tell her you used her name to open Noah's cellar.", next: "ch_church", trust: { dana: 1 }, flag: { confessName: true }, remember: "dana", memory: "You confessed that you used her name.", major: "You told Dana you had used her name." },
      { id: "leave", label: "Leave it. Get her to the crossing.", next: "ch_church", flag: { confessName: false }, major: "You did not tell Dana that you used her name." }
    ]
  });

  add("ch_church", {
    kind: "chapter",
    kicker: "Chapter Three",
    title: "St Olave's",
    place: "Church Lane",
    clock: "05:02",
    bg: "church",
    body: ["Dana is bringing the car to the crossing. The church is on the way, and the church has Ivy, and Ivy has the bell that the farms still believe."],
    choices: [{ id: "next", label: "Up Church Lane", next: "road" }]
  });

  add("road", {
    place: "Church Lane",
    clock: "05:08",
    bg: "church",
    who: "jonah",
    say: "Jonah",
    body: function (S) {
      var j = "Jonah walks with the torch beam on the verge, when there is a torch.";
      if (S.flag.jonahTalk === "comfort") j = "Jonah keeps half a step inside your reach. \"You said I didn't have to be brave yet,\" he says. \"I think yet is running out.\"";
      if (S.flag.jonahTalk === "harsh") j = "Jonah has been ahead of you since the staff room. He says, to the road, \"I grew up. Happy?\" He is not.";
      if (S.flag.jonahScratch) j = "Jonah's sleeve is torn from the chemist alarm. He will not let Maeve look at it while Tess can see. \"It's a cut,\" he says. He has learned that sentence from somewhere.";
      if (S.flag.jonahSick) j = "Jonah is sweating in the frost. The bad tin is doing what bad tins do. He keeps walking because stopping would make it true.";
      var ivy = "St Olave's is a dark tower and a darker yew. The Rev Paul Adeyemi is in Lincoln at a conference, which is why the keys are Ivy's and the noticeboard still says he will be back on Friday. Friday has started without him.";
      return [
        j,
        "Tess holds Noah's coat, not his hand. She has rules about hands. Maeve walks as if the lane is a ward she intends to finish. " + (S.flag.callum === "dead" ? "There is a gap in the line where a nurse should be, and everyone feels it and nobody names it." : "Callum walks at the back, counting the group the way he used to count beds."),
        ivy,
        "The nave doors are shut. A voice comes through the wood, dry and furious and alive. \"If that is a living person, say so. If it isn't, have the decency to moan.\""
      ];
    },
    choices: [{ id: "next", label: "Answer Ivy Hart", next: "porch" }]
  });

  add("porch", {
    place: "The porch",
    clock: "05:14",
    bg: "church",
    who: "ivy",
    say: "Ivy",
    enter: function (S) {
      if (S.flag.arthur === "cover" && !S.flag.ivyCoverApplied) {
        S.flag.ivyCoverApplied = true;
        ASH.bump(S, "ivy", 1);
        ASH.memory(S, "ivy", "You covered Arthur Fenwick.");
        S.toast = "Ivy will remember that.";
      }
    },
    body: function (S) {
      var heard = "Ivy Hart is on the far side of the door, and she is not opening it. \"The nave is occupied,\" she says. \"They came in out of the rain yesterday and they have got up in the pews. I am in the vestry. You are in the porch. We are having a very Anglican crisis.\"";
      if (S.flag.arthur === "cover") heard = "\"Jonah says you covered Arthur,\" Ivy says, through the wood. She does not make a meal of it. The approval is in the fact that she mentioned it. \"The nave is occupied. They came in out of the rain and they have got up in the pews. I am in the vestry. You will have to cross.\"";
      var ask = "She draws breath. \"When you reach me, you will ring the bell. Three strokes. Wick Farm will hear it. Ned Harlow will not leave the stock unless he hears St Olave's, and Ruth will not leave Ned. Promise me, Ward. I don't have time for a committee.\"";
      return [heard, "Jonah says, \"Gran,\" and his voice goes young. She says, \"I know who you are. Don't waste it.\" Then she is a churchwarden again.", ask];
    },
    choices: [
      { id: "promise", label: "Promise. You'll ring the bell.", next: "nave", trust: { ivy: 1 }, flag: { promise: "yes" }, remember: "ivy", memory: "You promised her the bell.", major: "You promised Ivy you would ring the bell." },
      { id: "refuse", label: "Refuse. You will not draw them to the church.", next: "nave", trust: { ivy: -1 }, flag: { promise: "no" }, remember: "ivy", memory: "You refused to promise the bell.", major: "You refused Ivy. You would not promise the bell." },
      { id: "dodge", label: "Say you'll see when you get there.", next: "nave", flag: { promise: "dodge" }, remember: "ivy", memory: "You would not give her a straight answer about the bell.", major: "You dodged Ivy's question about the bell." }
    ]
  });

  add("nave", {
    puzzle: "nave",
    place: "The nave",
    clock: "05:18",
    bg: "church",
    who: "ivy",
    say: "Ivy",
    body: [
      "The porch door gives. Cold air and a smell of damp hymn books. Ivy's voice is a thread from the vestry, past the aisle. \"Towards the altar. Don't be clever on a diagonal. They don't grab on a diagonal. Pews stop their hands. I would like my grandson's grandmother to remain me.\"",
      "Jonah stays in the porch with Tess. This crossing is yours."
    ]
  });

  add("vestry", {
    place: "The vestry",
    clock: "05:31",
    bg: "church",
    who: "ivy",
    say: "Ivy",
    body: function (S) {
      var loud = S.flag.naveLoud
        ? "You arrive by the gallery stair, and the nave knows it. Ivy shuts the vestry door and gives you the look she used on infants who ran in corridors. \"We will live with the noise. We will not discuss it until we are alive.\""
        : "You come through the vestry door on your own feet, quietly enough. Ivy bolts it. For a moment she is only a grandmother. Then she is a churchwarden again, which is safer for everyone.";
      return [
        loud,
        "The parish register is on the table, wrapped in a carrier bag against the damp. Births, deaths, the Harlows' marriage, Tess's baptism in a hand that pressed too hard. \"If this building burns, the town's memory burns,\" Ivy says. \"Someone is carrying that bag out. I am not leaving it as a gift for the aisle.\"",
        "Above you, the bell rope comes down through a hole in the ceiling. It should have been tied off. It isn't. Something on the nave side hits the door, patient as weather."
      ];
    },
    choices: [
      { id: "carry", label: "You'll carry the register.", next: "bell", trust: { ivy: 1 }, flag: { register: "you" }, major: "You carried the parish register." },
      { id: "jonah", label: "Jonah can carry it. He's family.", next: "bell", flag: { register: "jonah" }, major: "You gave the parish register to Jonah." },
      { id: "leavebook", label: "Leave the book. People are heavier.", next: "bell", trust: { ivy: -1 }, flag: { register: "leave" }, remember: "ivy", memory: "You told her to leave the register.", major: "You told Ivy to leave the register." }
    ]
  });

  add("bell", {
    place: "The bell rope",
    clock: "05:36",
    bg: "church",
    who: "ivy",
    say: "Ivy",
    body: function (S) {
      var p = "Ivy puts the rope in reach and does not put it in your hand. That part is yours.";
      if (S.flag.promise === "yes") p = "\"You promised,\" Ivy says. \"Three strokes. Ned and Ruth. Then we go to the crossing and we are not heroes about it.\"";
      if (S.flag.promise === "no") p = "\"You already refused me,\" she says. \"Refuse me again with your hand, if you must. Don't hover. Hovering is how ropes get ideas.\"";
      if (S.flag.promise === "dodge") p = "\"You were going to see when you got here,\" she says. \"You're here. The farms are where they were. The door is not going to become quieter.\"";
      return [
        p,
        "The nave door jumps. Dust comes off the bolt. Jonah is on the gallery side with Tess, ready to run for the lane. Maeve has the bag. The rope is hemp and cold and heavier than it looks.",
        "Three strokes will cross the fen. No strokes will keep this church a secret. The rope does not care which of you is right."
      ];
    },
    choices: [{ id: "next", label: "Continue", next: "bell_go" }]
  });

  add("bell_go", {
    place: "The bell rope",
    clock: "05:36",
    bg: "church",
    who: "ivy",
    say: "Ivy",
    time: 10,
    body: ["The rope is in reach. Three strokes, or none."],
    choices: function (S) {
      var broken = S.flag.promise === "yes" ? -1 : 0;
      return [
        { id: "ring", label: "Ring the bell. Three strokes.", next: "route_ivy", trust: { ivy: 2 }, flag: { bell: "ring", harlows: "warned" }, remember: "ivy", memory: "You rang St Olave's for the farms.", sound: "bell", major: "You rang the bell. Wick Farm had a chance to hear it." },
        { id: "cut", label: "Keep it silent. Hold the rope still.", next: "route_ivy", trust: { ivy: -2 + broken }, flag: { bell: "silent", harlows: "unwarned", brokePromise: S.flag.promise === "yes" }, remember: "ivy", memory: S.flag.promise === "yes" ? "You promised the bell, and then you kept it silent." : "You kept the bell silent.", major: S.flag.promise === "yes" ? "You broke your promise. The bell stayed silent. Wick Farm had no warning." : "You kept the bell silent. Wick Farm had no warning." },
        { id: "silence", label: "Do nothing", silence: true, next: "route_ivy", trust: { ivy: -1 }, flag: { bell: "slip", harlows: "maybe" }, remember: "ivy", memory: "The rope slipped in your hands. The bell struck once.", sound: "bell", major: "The rope slipped. The bell struck once. You do not know if Wick Farm heard it." }
      ];
    }
  });

  add("route_ivy", {
    route: function (S) {
      return ASH.ivyComes(S) ? "ivy_comes" : "ivy_stays";
    }
  });

  add("ivy_comes", {
    place: "The tower stair",
    clock: "05:44",
    bg: "church",
    who: "ivy",
    say: "Ivy",
    enter: function (S) {
      S.flag.ivyWith = true;
      S.flag.ivyAlive = true;
      var text = S.flag.bell === "ring"
        ? "Ivy came down from the tower with you."
        : "Ivy did not want to leave the church, and she came down anyway.";
      ASH.major(S, "ivy_out", text);
    },
    body: function (S) {
      if (S.flag.bell === "ring" && S.flag.promise === "yes") {
        return [
          "The bell goes out over the fen, three strokes, uneven and true. Ivy closes her eyes for the length of them and then wastes no more time on God. \"Ned will have heard that if he is alive enough to hear anything. Come on.\"",
          "She comes down the stair in her coat and the vestry key, the register bag against her hip if you did not take it, or watching you if you did. She locks the tower behind her as if she means to come back on Sunday."
        ];
      }
      if (S.flag.bell === "ring") {
        return [
          "You ring it. The tower kicks. Three strokes, and the fen takes them. Ivy looks at you as if you have finally spoken a language she respects. \"All right,\" she says. \"Don't expect a hymn.\"",
          "She comes down the stair. She locks the tower. She does not thank you, which is her way of meaning it."
        ];
      }
      if (S.flag.promise === "yes" && S.flag.bell === "silent") {
        return [
          "You hold the rope until the swing dies in your wrists. The fen gets nothing. Ivy's mouth goes thin. \"You gave me a promise in the porch,\" she says. \"I am coming anyway, because Arthur was covered and the register is not a brick. Do not confuse that with forgiveness.\"",
          "She comes down the stair. She does not lock the tower so much as abandon it."
        ];
      }
      if (S.flag.bell === "slip") {
        return [
          "The rope slips. One stroke gets out, shocked and short, and then you have it. Ivy stares at the ceiling as if the bell has personally gossiped. \"It rang in your hand,\" she says. \"Half a warning is a cruel thing. Still.\"",
          "She comes down the stair. One stroke is not a reason to die in a vestry, and she has done the maths."
        ];
      }
      return [
        "The rope stays still. Ivy is angry, and she is also a practical woman who has decided you are not a villain, only a disappointment. \"Wick Farm will have to be braver than I asked them to be,\" she says. \"I am not dying up here to make a point.\"",
        "She comes down the stair with you. The point comes with her."
      ];
    },
    choices: [{ id: "next", label: "Out to the lane", next: "ch_gate" }]
  });

  add("ivy_stays", {
    place: "The vestry",
    clock: "05:44",
    bg: "church",
    who: "ivy",
    say: "Ivy",
    enter: function (S) {
      S.flag.ivyWith = false;
      S.flag.ivyAlive = true;
      ASH.major(S, "ivy_out", "Ivy stayed in the tower. The door bolts from her side.");
    },
    body: function (S) {
      var why = "Ivy steps back from the rope.";
      if (S.flag.bell === "silent" && S.flag.brokePromise) why = "Ivy steps back as if the rope has offended her. \"A promise, and then an empty fen,\" she says.";
      if (S.flag.bell === "slip") why = "One stroke, and then your hands. Ivy hears the difference between a decision and an accident, and tonight she does not have spare mercy for either.";
      return [
        why + " \"I am not coming down those stairs. Not with you, not into that lane, not on the strength of this evening's character.\"",
        "Jonah says her name. She answers through the slit of the tower door, and her voice is not unkind, which is worse. \"Take the child off the marsh, Jonah. I have water, a bolt, and the register if they left it. The door bolts from this side. Go.\"",
        "The bolt goes home. The tower is a dark thumb against the sky, with a living woman in it. You do not have a second try."
      ];
    },
    choices: [{ id: "next", label: "Leave her the tower", next: "ch_gate" }]
  });

  add("ch_gate", {
    kind: "chapter",
    kicker: "Chapter Four",
    title: "The Gate",
    place: "Wick Lane",
    clock: "05:55",
    bg: "crossing",
    body: ["The goods train is still across the level crossing. The gate is chained to the last wagon. Dana's headlights are not here yet. The coach, if it is a coach, is a rumour with a timetable."],
    choices: [{ id: "next", label: "Down to the crossing", next: "crossing" }]
  });

  add("crossing", {
    place: "Wick Lane crossing",
    clock: "06:02",
    bg: "crossing",
    who: "noah",
    say: "Noah",
    body: function (S) {
      var ivy = S.flag.ivyWith
        ? "Ivy counts the group once, the way she counts hymn books, and finds it short of a town."
        : "The tower is behind you. Jonah looks back twice and then stops, because Tess is watching him do it.";
      var horde = S.flag.bell === "ring"
        ? "The bell did its work in both directions. Shapes are on the marsh road, distant, walking with that terrible patience. You have bought the Harlows a chance and spent a quiet crossing to do it."
        : S.flag.bell === "slip"
          ? "One stroke was enough to stir the nearer field. Not a crowd. A few, and they are interested."
          : "The lane is quieter than it deserves to be. Whatever is at Wick Farm has not been given a bell, and neither has the field.";
      return [
        "The train is a stopped sentence: three wagons and a locomotive with the cab door open and nobody in it. The crossing gate is jammed against the last wagon. A chain runs from the gate to the coupling, some signalman's bright idea of a brake. Noah understands it at once.",
        "\"Winch pulls the gate clear,\" he says. \"Winch is locked from the box. I can get the chain off the coupling, but not while the frame's seized, and not if that wagon rolls. Tess stays off the tracks.\" Tess, who has opinions, is already being walked to the marsh path by Jonah.",
        ivy + " " + horde,
        "The signal box is a wooden room on stilts, with a pinch bar on the wall and a board of levers. Maeve looks at the bar and says nothing yet. Below, Noah waits under the wagon like a man who has decided to be brave in a very small space."
      ];
    },
    choices: [{ id: "next", label: "Up into the signal box", next: "route_box" }]
  });

  add("route_box", {
    route: function (S) {
      if (S.flag.toldCallum && !S.flag.boxSeen) return "callum_shuts";
      return "signal";
    }
  });

  add("callum_shuts", {
    place: "Signal box",
    clock: "06:08",
    bg: "crossing",
    who: "callum",
    say: "Callum",
    enter: function (S) {
      S.flag.boxSeen = true;
      S.flag.callumBox = true;
    },
    body: [
      "Callum stops at the top of the steps and does not come in. The mark on his arm has darkened. He has been a nurse long enough to read his own chart.",
      "\"I'm not going down there with the child,\" he says. \"And I'm not asking Maeve to spend the last of the morphine on a maybe. I'll bolt this box from the inside when you've finished with the levers. If I start to be wrong, I would rather be wrong behind a door.\"",
      "He looks at you, not for permission. \"You told me the truth. That's why I'm choosing this while it's still my choice. Don't open the door after. Not for kindness.\""
    ],
    choices: [{ id: "next", label: "Let him have the box", next: "signal" }]
  });

  add("signal", {
    puzzle: "signal",
    place: "Signal box",
    clock: "06:12",
    bg: "crossing",
    who: "maeve",
    say: "Maeve",
    body: [
      "The levers are black handles with white numbers, the old grammar of a railway. A pinch bar hangs under the window. Through the glass you can see Noah's shoulders under the wagon, and the path where Jonah has Tess.",
      "Maeve sets the lamp on the block. \"Free the winch,\" she says. \"Don't give the marsh a horn if you can help it. He is under a great deal of iron.\""
    ]
  });

  add("climax_setup", {
    place: "Signal box",
    clock: "06:18",
    bg: "crossing",
    who: "noah",
    say: "Below",
    enter: function (S) {
      if ((S.pz.signal && S.pz.signal.horns >= 3) || S.flag.earlyHorde) S.flag.earlyHorde = true;
    },
    body: function (S) {
      var lines = [];
      lines.push("The winch clunks free. Noah shouts that the chain is moving. Then the wagon answers, a deep shift, and his shout changes shape. The coupling has taken the weight the wrong way. He is under it, not crushed yet, pinned by the chain and by the fact that the wagon wants to roll.");
      lines.push("On the marsh path, Tess slips. It is an ankle, not a story, and it is enough. Jonah gets an arm around her and cannot get them both up the verge before the wagon finishes its idea. You are in the doorway. You can run to one of them.");
      if (S.flag.maeveHand) lines.push("Maeve's right hand is blistered shut. The pinch bar is on the wall. She looks at it and shakes her head once. \"I can't hold that. Don't ask.\"");
      else if (S.flag.deal === "morphine") lines.push("The pinch bar is on the wall. Maeve looks at it, then at you. \"You spent what I would have used to keep my hands steady,\" she says. \"Ask someone else to wedge a wheel.\"");
      else if (ASH.bothAvailable(S)) lines.push("The pinch bar is on the wall. Maeve looks at it, then at you, and she is waiting to be asked. She will spend the seconds if you spend the trust. She will not volunteer a miracle you have not earned in words.");
      else lines.push("The pinch bar is on the wall. Maeve is bracing the door against the wind and the nearer field. She is not offering a miracle. Tonight has not been that kind of partnership.");
      if (S.flag.hidBite) lines.push("Callum is on the steps below you, sleeve down, too quiet. He said he was catching his breath. His breath is wrong.");
      if (S.flag.callumBox) lines.push("The inner door of the box is already half shut. Callum is on the living side of it, for as long as that word holds.");
      if (S.flag.bell === "ring") lines.push("The field is closer than it was. The bell bought this hurry.");
      if (S.flag.naveLoud) lines.push("The gallery stair was loud. The field has had time to hear a living person in the church.");
      if (S.flag.earlyHorde) lines.push("The road horn has already stirred the nearer field.");
      if (!S.flag.hasGlucose) lines.push("Tess, on the path, is grey around the mouth. The glucose is in a cellar you have already left.");
      lines.push("When you step out, the lane will give you ten seconds. Then the wagon, or Jonah, will choose without you.");
      return lines;
    },
    choices: [{ id: "next", label: "Continue", next: "climax" }]
  });

  add("climax", {
    place: "The crossing",
    clock: "06:20",
    bg: "crossing",
    who: "tess",
    say: "The lane",
    time: 10,
    body: ["The chain is singing. Noah is under the wagon. Tess and Jonah are on the path."],
    choices: function (S) {
      var list = [
        { id: "noah", label: "Run to Noah, under the wagon.", next: "route_end", flag: { climax: "noah" }, major: "At the wagon, you ran to Noah." },
        { id: "path", label: "Run to the path, to Tess and Jonah.", next: "route_end", flag: { climax: "path" }, major: "At the wagon, you ran to Tess and Jonah." },
        { id: "silence", label: "Do nothing", silence: true, next: "route_end", trust: { jonah: -2 }, flag: { climax: "froze" }, remember: "jonah", memory: "You stood still at the wagon, and he had to choose.", major: "At the wagon, you did nothing. Jonah had to choose." }
      ];
      if (ASH.bothAvailable(S)) {
        list.unshift({
          id: "both",
          label: "Ask Maeve to wedge the wheel. Keep them all.",
          next: "route_end",
          trust: { maeve: 1 },
          flag: { climax: "both" },
          remember: "maeve",
          memory: "You trusted her with the wheel, and she was there.",
          major: "You asked Maeve to wedge the wheel. You tried to keep them all."
        });
      }
      return list;
    }
  });

  add("route_end", {
    route: function (S) {
      var c = S.flag.climax || "froze";
      var turned = !!S.flag.hidBite;
      S.flag.callumTurned = turned;
      S.flag.noahAlive = c === "noah" || c === "both";
      S.flag.jonahAlive = !(c === "noah" && turned);
      S.flag.tessAlive = true;
      S.flag.tessHurt = !S.flag.hasGlucose;
      S.flag.maeveAlive = true;
      S.flag.maeveBitten = turned && c !== "noah";
      S.flag.callumAlive = S.flag.callum === "clean" || !!S.flag.toldCallum;
      S.flag.danaAlive = true;
      if (!S.flag.bell) S.flag.bell = "silent";
      if (c === "both" && turned) return "res_both_bitten";
      if (c === "both") return "res_both";
      if (c === "noah" && turned) return "res_noah_jonah";
      if (c === "noah") return "res_noah";
      if (c === "path" && turned) return "res_path_bitten";
      if (c === "path") return "res_path";
      if (turned) return "res_froze_bitten";
      return "res_froze";
    }
  });

  add("res_both", {
    place: "The crossing",
    clock: "06:22",
    bg: "crossing",
    who: "maeve",
    say: "Maeve",
    body: [
      "You say her name and the word bar. Maeve gets the pinch bar into the wheel on the second shove, shoulder against iron, teeth showing, a doctor's strength and a dockworker's angle. The wagon complains and stops being a decision.",
      "You haul Noah clear by his belt. He is bleeding from the scalp and swearing in a whisper, which means he is alive. Jonah gets Tess up the verge, her arms around his neck, her rules about hands suspended. The chain drops and hits the rail like a bell you did not order.",
      "For a moment everyone you meant to keep is breathing in the same frost. It will not last. It is still true."
    ],
    choices: [{ id: "next", label: "Off the tracks", next: "cliff" }]
  });

  add("res_both_bitten", {
    place: "The crossing",
    clock: "06:22",
    bg: "crossing",
    who: "maeve",
    say: "Maeve",
    body: [
      "Maeve gets the bar into the wheel. The wagon stops. You get Noah out, and Jonah gets Tess up the verge, and for two seconds the night has done what you asked.",
      "Callum comes off the steps the wrong way. Quiet, then not. Maeve is still on the bar. She does not get her arm back in time. The sound she makes is small, professional, almost embarrassed. She puts her sleeve down before Tess turns round.",
      "\"Don't,\" she says, when you reach for the cuff. \"Not in front of the child. The wheel held. Leave the rest until the car.\""
    ],
    choices: [{ id: "next", label: "Off the tracks", next: "cliff" }]
  });

  add("res_noah", {
    place: "The crossing",
    clock: "06:22",
    bg: "crossing",
    who: "noah",
    say: "Noah",
    body: [
      "You go under the wagon because he is the one in the iron. The chain burns your palm. Noah comes out on his knees, coughing, alive, furious with relief. \"Tess,\" he says, and then he sees the verge.",
      "Jonah has already chosen. He gets Tess up the bank with her school bag still on one shoulder, absurd and wonderful. The wagon rolls a foot and stops in the place where a slower child would have been. They are not that child. They are on the grass.",
      "Noah grips your coat and does not thank you in a way you can frame. He looks at his daughter until he believes her. The crossing has kept its publican."
    ],
    choices: [{ id: "next", label: "Off the tracks", next: "cliff" }]
  });

  add("res_noah_jonah", {
    place: "The crossing",
    clock: "06:22",
    bg: "crossing",
    who: "jonah",
    say: "Jonah",
    body: [
      "You pull Noah clear. He is alive. He says his daughter's name. On the path, Jonah is doing the brave thing you told him, or did not tell him, to grow up into: he has Tess on the safe side of the rail, and he is still on the wrong one, reaching.",
      "Callum comes down the steps the wrong way. There is no scrape on his arm anymore. There is a mouth. Jonah gets Tess's coat clear of the rail and does not get himself clear of the step. He makes a sound like a question.",
      "He does not get up. Tess is on the verge, screaming his name, not yours. Noah holds her and looks at the steps, and then at you, because someone told that boy the bite was nothing."
    ],
    choices: [{ id: "next", label: "Off the tracks", next: "cliff" }]
  });

  add("res_path", {
    place: "The marsh path",
    clock: "06:22",
    bg: "crossing",
    who: "tess",
    say: "Tess",
    body: [
      "You run for the path. Tess's hands find your coat. Jonah is under her other arm, seventeen and stronger than he thinks, and between you the verge happens. She is up. He is up. The ankle will be a bruise and a story, if there is room for stories.",
      "The wagon takes the chain, and the chain takes Noah. It is not a long noise. Tess hears it and understands it with a child's horrible accuracy. \"Dad,\" she says, flat. Jonah turns her face into his shoulder. You do not correct her.",
      "The publican of the Crown and Anchor stays under the wagon. The lane keeps his daughter."
    ],
    choices: [{ id: "next", label: "Off the tracks", next: "cliff" }]
  });

  add("res_path_bitten", {
    place: "The marsh path",
    clock: "06:22",
    bg: "crossing",
    who: "maeve",
    say: "Maeve",
    body: [
      "You get an arm under Tess and Jonah gets the other, and the verge takes all three of you. The wagon rolls. Noah does not come out of the sound it makes. Tess goes very still, which is worse than crying.",
      "Maeve is still at the wheel, because somebody had to be. Callum reaches her there. You see her sleeve jerk. You see her face do the sum. She puts the arm behind her back before she comes up the bank, and she looks at you as if you have handed her a chart she did not ask to sign.",
      "\"Later,\" she says. Her voice is almost ordinary. \"Get the child away from the iron.\""
    ],
    choices: [{ id: "next", label: "Off the tracks", next: "cliff" }]
  });

  add("res_froze", {
    place: "The signal box steps",
    clock: "06:22",
    bg: "crossing",
    who: "jonah",
    say: "Jonah",
    body: [
      "You do not move. The seconds spend themselves. Jonah sees you not move, and something in his face closes a till. He chooses. He takes Tess up the verge, swearing in a whisper so he will not scare her, and he does not look at you again until she is on the grass.",
      "The wagon takes Noah. Tess knows. She is nine, not sheltered from nouns. Jonah keeps his body between her and the rail.",
      "He will remember that you stood there. He is already remembering it. The lane is a place where a boy did your job, and a publican did not get a second chance at the chain."
    ],
    choices: [{ id: "next", label: "Off the tracks", next: "cliff" }]
  });

  add("res_froze_bitten", {
    place: "The signal box steps",
    clock: "06:22",
    bg: "crossing",
    who: "jonah",
    say: "Jonah",
    body: [
      "You do not move. Jonah sees it, files it, and moves anyway. He takes Tess up the verge. He does not wait to find out whether you will become useful.",
      "The wagon takes Noah. On the steps, Callum becomes the thing you told him he was not. He goes to the nearest living sound, and the nearest living sound is Maeve, still at the door with the lamp. Her sleeve jerks. She looks at you across the rail, and the look is not even angry. It is accurate.",
      "Jonah has Tess. He does not have a father for her, and he does not have a doctor with a clean arm. He has you, a step too late, coming down at last."
    ],
    choices: [{ id: "next", label: "Off the tracks", next: "cliff" }]
  });

  add("cliff", {
    place: "Wick Lane",
    clock: "06:36",
    bg: "dawn",
    who: "dana",
    say: "Dawn",
    enter: function (S) {
      if (S.flag.deal === "name" && !S.flag.confessName && S.flag.noahAlive && !S.flag.danaFoundOut) {
        S.flag.danaFoundOut = true;
        ASH.bump(S, "dana", -2);
        ASH.memory(S, "dana", "Noah told her you used her name.");
        S.toast = "Dana will remember that.";
      }
    },
    body: function (S) {
      var f = S.flag;
      var lines = [];
      lines.push("Dawn is a grey idea, not a kindness. Dana's patrol car is across the lane, engine running, door open. She looks at the group and does the arithmetic without gasping.");
      if (f.danaReport === "riot") lines.push("\"This is not a fight in a pub,\" she says. She does not shout it. She has seen the crossing.");
      if (f.danaFoundOut) lines.push("Noah has already talked. Dana looks at you once. \"We will discuss my name later,\" she says. Then she looks at the road, because later is a luxury she is not sure of.");
      if (f.noahAlive) lines.push("Noah is on his feet, blood in his eyebrow, walking towards the light because hope is a habit. \"Martin?\" he calls. \"Martin, I've got her.\"");
      else lines.push("Nobody left on the lane can call Martin the way a brother would. Tess still can.");
      if (f.jonahAlive && (S.trust.jonah || 0) >= 2) lines.push("Jonah catches the hood of Tess's coat. \"No,\" he says. Not to you. To the road.");
      else if (f.jonahAlive) lines.push("Jonah looks at you, and he does not move. Tess is faster than his doubt.");
      else lines.push("Jonah is not on the verge. Tess is holding the hem of Maeve's coat. When the lights brighten, she lets go.");
      if (f.maeveBitten) lines.push("Maeve stays by the car. Her sleeve is down. She watches the road the way she watches a monitor, and she will not offer you the arm.");
      if (f.callumBox) lines.push("A knock, once, from the signal box. Callum heard the radio. He does not come out. You told him you would not open the door for kindness. The kindness would like a meeting.");
      if (f.ivyWith) lines.push("\"That is not a rescue,\" Ivy says. \"That is a door.\"");
      else lines.push("The tower of St Olave's is a dark thumb on the dawn. Ivy is still in it. You can see the slit of window, and you cannot see her.");
      if (f.bell === "ring") lines.push("Far off, if you are not inventing it, something answers. A door. A voice. A second bell. The fen does not explain itself.");
      lines.push("Tess says, \"That's Uncle Martin's coach.\" She says it like a fact. The headlights are the wrong colour for dawn. They sit on the lane, two of them, and the coach behind them is pale.");
      lines.push("Dana's radio, on the dash, speaks once. \"This is county. Do not approach the coach. The coach is not\" and then the voice is gone, as if a hand has covered the set.");
      lines.push("The coach door opens. The man in the hi-vis jacket has his head at the wrong angle. He steps down, carefully, the way a person steps down. Tess's hand finds your sleeve.");
      return lines;
    },
    choices: [{ id: "next", label: "See your choices", next: "summary" }]
  });

  add("summary", {
    kind: "summary",
    place: "Ashmere",
    clock: "Dawn",
    bg: "dawn",
    body: ["Episode One ends here."]
  });

  ASH.scenes = SC;

  ASH.getBody = function (S) {
    var sc = ASH.scenes[S.scene];
    if (!sc) return [];
    var b = typeof sc.body === "function" ? sc.body(S) : sc.body;
    if (!b) return [];
    if (typeof b === "string") return [b];
    return b;
  };

  ASH.getChoices = function (S) {
    var sc = ASH.scenes[S.scene];
    if (!sc || !sc.choices) return [];
    var c = typeof sc.choices === "function" ? sc.choices(S) : sc.choices;
    return c || [];
  };

  ASH.resolveRoute = function (S) {
    var g = 0;
    while (g++ < 16) {
      var sc = ASH.scenes[S.scene];
      if (!sc) throw new Error("Missing scene " + S.scene);
      if (!S.seen[S.scene]) {
        S.seen[S.scene] = true;
        if (sc.enter) {
          var r = sc.enter(S);
          if (typeof r === "string") {
            S.scene = r;
            continue;
          }
        }
      }
      if (sc.route) {
        var n = sc.route(S);
        if (!n || n === S.scene) throw new Error("Bad route at " + S.scene);
        S.scene = n;
        continue;
      }
      return S.scene;
    }
    throw new Error("Route too deep at " + S.scene);
  };

  ASH.rememberApply = function (S, c) {
    if (!c.remember) return;
    var rs = Array.isArray(c.remember) ? c.remember : [c.remember];
    for (var i = 0; i < rs.length; i++) {
      var who = rs[i];
      var text = c.memory && typeof c.memory === "object" ? c.memory[who] : (c.memory || c.label);
      ASH.memory(S, who, text);
    }
    var label = rs.map(function (w) { return ASH.NAMES[w] || w; }).join(" and ");
    S.toast = label + " will remember that.";
  };

  ASH.choose = function (S, choiceId) {
    var list = ASH.getChoices(S);
    var c = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === choiceId) c = list[i];
    if (!c) {
      var ids = list.map(function (x) { return x.id; }).join(", ");
      throw new Error("No choice '" + choiceId + "' at " + S.scene + " [" + ids + "]");
    }
    if (c.trust) {
      for (var k in c.trust) ASH.bump(S, k, c.trust[k]);
    }
    if (c.flag) {
      for (var k2 in c.flag) S.flag[k2] = c.flag[k2];
    }
    if (c.major) ASH.major(S, c.majorId || (S.scene + ":" + c.id), c.major);
    ASH.rememberApply(S, c);
    if (c.sound) S.sound = c.sound;
    var next = typeof c.next === "function" ? c.next(S) : c.next;
    S.scene = next;
    ASH.resolveRoute(S);
    return S;
  };

  ASH.autosolve = function (S) {
    var id = S.scene;
    if (id === "generator") {
      S.solved.generator = true;
      S.flag.maeveHand = !!S.flag.maeveHand;
      S.scene = "route_after_gen";
    } else if (id === "pharmacy") {
      S.solved.pharmacy = true;
      S.scene = "arthur";
    } else if (id === "cellar") {
      var counts = { glucose: 1, water: 1, torch: 1, bandages: 1, beans: 1 };
      var r = ASH.applyPack(S, counts);
      if (r.stay) throw new Error("autosolve pack failed: " + r.msg);
      return S;
    } else if (id === "radio") {
      S.solved.radio = true;
      S.scene = "dana_talk";
    } else if (id === "nave") {
      S.solved.nave = true;
      S.flag.naveLoud = false;
      S.scene = "vestry";
    } else if (id === "signal") {
      S.solved.signal = true;
      S.scene = "climax_setup";
    } else {
      throw new Error("Not a puzzle: " + id);
    }
    ASH.resolveRoute(S);
    return S;
  };

  ASH.play = function (diff, steps) {
    var S = ASH.fresh(diff);
    ASH.resolveRoute(S);
    for (var i = 0; i < steps.length; i++) {
      if (steps[i] === "puzzle") ASH.autosolve(S);
      else ASH.choose(S, steps[i]);
    }
    return S;
  };

  ASH.LOOKS = {
    intro: "Ashmere at night from the rise: brick terraces, the church tower, a moon, frost on the glass.",
    ch_ward: "Chapter card. The cottage hospital, one storey, a bell that will not ring.",
    bay: "Bay two. Priya Shah sitting up in the bed by the window, the sheet on the floor.",
    bay_go: "Close on Priya on her feet. A bay door, a stuck alarm, a drip stand. A choice, almost no text.",
    corridor: "Hospital corridor, lights dipping. Jonah Hart with a folded blanket.",
    jonah_line: "Jonah at the dark end of the corridor. Maeve Quinn arriving, coat half on.",
    maeve_ask: "Maeve in the office doorway, keys in hand, asking what you saw.",
    plan: "The office. A drugs chart used as a map. Callum's voice through the wall.",
    generator: "Boiler room. A green generator, an August plate, Maeve holding the torch.",
    route_after_gen: "No picture. The night passes straight through.",
    maeve_notes: "Boiler room in the new light. Maeve reading Priya's chart aloud.",
    gen_done: "Boiler room. Thin yellow light holding in the corridor beyond.",
    sluice_door: "Sluice fire door, wired glass. Callum and the standing driver beyond it.",
    sluice_timed: "The sluice opening. The driver turning, a second shape by the sink, Callum's hand on the frame.",
    sluice_go: "Tight on the doorway: the linen trolley, Callum's hand, the gap. A choice, almost no text.",
    sluice_clean: "Corridor lino. Callum sitting, cuff torn but the skin whole. The door shut.",
    sluice_bitten: "Callum on the lino. Torn cuff, a dark oval on the arm. Jonah turned away.",
    sluice_sealed: "The bolted sluice door. A hand on the wired glass. Jonah beside it.",
    sluice_froze: "Maeve shutting the sluice herself. Jonah on the lino with the blanket.",
    callum_arm: "Close on Callum's arm and a clean towel. Maeve's back at the drug cupboard.",
    jonah_after: "Staff room. A clock ten minutes wrong. Jonah with a glass of water.",
    ch_street: "Chapter card. Frost on the parked cars. The newsagent's light left on.",
    shelter: "High street at night. A man in a hi-vis jacket at the bus shelter timetable.",
    shelter_go: "The man coming off the kerb. Bakery alley one side, chemist's scaffold the other. A choice.",
    pharmacy: "Fenwick's chemist. The keypad, the intact window, bottles in the dark.",
    arthur: "Arthur Fenwick on the floor behind his counter, one arm towards the phone, his coat nearby.",
    crown: "The Crown and Anchor, the only lit window. Noah on the door chain. Tess in a school jumper. A photo of a coach driver.",
    deal: "The bar. A padlocked cellar hatch. The pharmacy bag. Tess and Noah.",
    cellar: "A dry pub cellar. Tins, water cans, a torch, an old haversack.",
    cellar_done: "Back in the bar. The packed bag. Tess looking to see if the glucose is in it.",
    radio: "Back room. The parish radio on a beer crate. A fete poster peeling off the wall.",
    dana_talk: "The same back room, the set live. Dana is a voice in a cold car, not a face in the room.",
    dana_name: "Back room. Noah in the doorway with a crate, not close enough to hear.",
    ch_church: "Chapter card. Church Lane, and the tower of St Olave's ahead.",
    road: "Church Lane at night. The group on the verge. A yew and the dark tower.",
    porch: "The shut porch door. Ivy's voice through the wood. Cold hymn-book dark.",
    nave: "The nave aisle. Pews, damp, and the dead who got up in them. The vestry door far off.",
    vestry: "The vestry. A parish register in a carrier bag. The bell rope through the ceiling. The nave door thumping.",
    bell: "Ivy and the hemp bell rope. Dust coming off the bolt. Jonah and Tess ready to run.",
    bell_go: "The rope in reach, nothing else. A choice, almost no text.",
    route_ivy: "No picture. The night passes straight through.",
    ivy_comes: "The tower stair. Ivy in her coat, coming down, the vestry key in her hand.",
    ivy_stays: "The tower door from the slit. The bolt going home. A dark tower against the sky.",
    ch_gate: "Chapter card. A stopped goods train across Wick Lane level crossing.",
    crossing: "The crossing at night. Three wagons, an open cab, the gate chained to the last wagon. The signal box on stilts.",
    route_box: "No picture. The night passes straight through.",
    callum_shuts: "The signal box steps. Callum stopped outside, sleeve down, not coming in.",
    signal: "Inside the signal box. Black levers, a pinch bar under the window, Noah's shoulders under the wagon.",
    climax_setup: "From the box window: the wagon shifting, Noah pinned by the chain, Tess slipped on the marsh path.",
    climax: "The crossing at the moment of the choice. Wagon, path, singing chain. Almost no text.",
    route_end: "No picture. The night passes straight through.",
    res_both: "The wagon stopped by a pinch bar. Noah clear, Tess on the verge in Jonah's arms.",
    res_both_bitten: "The same stopped wagon. Maeve still on the bar, sleeve jerked, Callum coming off the steps wrong.",
    res_noah: "Noah on his knees by the rail. Tess and Jonah already up the bank.",
    res_noah_jonah: "Noah clear. Jonah still on the wrong side of the rail as Callum comes down the steps.",
    res_path: "The marsh verge. Tess and Jonah up. The wagon and the chain where Noah was.",
    res_path_bitten: "The verge, Tess very still. Maeve coming up the bank with one arm behind her back.",
    res_froze: "The signal box steps, you unmoving. Jonah between Tess and the rail. The wagon taking the chain.",
    res_froze_bitten: "Jonah with Tess on the grass. Maeve at the box door as Callum reaches her.",
    cliff: "Grey dawn. Dana's patrol car. A pale coach, two headlights, a man in a hi-vis jacket whose head is at the wrong angle. Tess at your sleeve.",
    summary: "Dawn over the lane. The night's choices, and who is left. No new action."
  };
  var ART = {
    intro: "art/town.jpg",
    ch_ward: "art/hospital_exterior.jpg",
    bay: "art/bay_two.jpg",
    bay_go: "art/bay_two.jpg",
    corridor: "art/corridor.jpg",
    jonah_line: "art/corridor.jpg",
    maeve_ask: "art/corridor.jpg",
    plan: "art/office.jpg",
    generator: "art/boiler.jpg",
    maeve_notes: "art/boiler.jpg",
    gen_done: "art/boiler.jpg",
    sluice_door: "art/sluice.jpg",
    sluice_timed: "art/sluice.jpg",
    sluice_go: "art/sluice.jpg",
    sluice_clean: "art/corridor.jpg",
    sluice_bitten: "art/corridor.jpg",
    sluice_sealed: "art/corridor.jpg",
    sluice_froze: "art/corridor.jpg",
    callum_arm: "art/corridor.jpg",
    jonah_after: "art/office.jpg",
    ch_street: "art/street.jpg",
    shelter: "art/bus_shelter.jpg",
    shelter_go: "art/bus_shelter.jpg",
    pharmacy: "art/pharmacy.jpg",
    arthur: "art/pharmacy.jpg",
    crown: "art/pub.jpg",
    deal: "art/pub.jpg",
    cellar: "art/cellar.jpg",
    radio: "art/pub_back.jpg",
    dana_talk: "art/pub_back.jpg",
    dana_name: "art/pub_back.jpg",
    ch_church: "art/church_lane.jpg",
    road: "art/church_lane.jpg",
    porch: "art/church_porch.jpg",
    nave: "art/nave_dead.jpg",
    vestry: "art/vestry.jpg",
    bell: "art/bell_tower.jpg",
    bell_go: "art/bell_tower.jpg",
    ivy_comes: "art/bell_tower.jpg",
    ivy_stays: "art/vestry.jpg",
    ch_gate: "art/crossing.jpg",
    crossing: "art/crossing.jpg",
    callum_shuts: "art/signal_box_ext.jpg",
    signal: "art/signal_box.jpg",
    climax_setup: "art/signal_box.jpg",
    climax: "art/crossing.jpg",
    res_both: "art/crossing.jpg",
    res_both_bitten: "art/crossing.jpg",
    res_noah: "art/crossing.jpg",
    res_noah_jonah: "art/crossing.jpg",
    res_path: "art/marsh_path.jpg",
    res_path_bitten: "art/marsh_path.jpg",
    res_froze: "art/signal_box_ext.jpg",
    res_froze_bitten: "art/signal_box_ext.jpg",
    cliff: "art/cliff.jpg",
    summary: "art/dawn_lane.jpg"
  };
  var sluiceFigures = [
    { src: "art/zombie_patient.webp", motion: "sway", place: "left", scale: "small", delay: -2.1 },
    { src: "art/zombie_coach_driver.webp", motion: "sway", place: "centre", delay: 0 }
  ];
  var LAYERS = {
    bay_go: [{ src: "art/zombie_patient.webp", motion: "breathe", place: "centre", delay: 0 }],
    sluice_timed: sluiceFigures,
    sluice_go: sluiceFigures,
    shelter_go: [{ src: "art/zombie_hivis_man.webp", motion: "sway", place: "centre", delay: -1.4 }],
    nave: [
      { src: "art/zombie_townsperson.webp", motion: "sway", place: "left", scale: "small", delay: -2.6 },
      { src: "art/zombie_churchgoer.webp", motion: "breathe", place: "right", delay: -0.8 }
    ],
    cliff: [
      { src: "art/zombie_coach_driver.webp", motion: "sway", place: "centre", delay: 0 },
      { src: "art/zombie_coach_passenger.webp", motion: "drift", place: "right", scale: "small", delay: -1.7 }
    ]
  };
  var LAMPS = { crown: 1, deal: 1, vestry: 1, ivy_stays: 1, signal: 1, climax_setup: 1, radio: 1, dana_talk: 1, dana_name: 1 };
  Object.keys(ASH.scenes).forEach(function (id) {
    if (ASH.LOOKS[id]) ASH.scenes[id].look = ASH.LOOKS[id];
    if (ART[id]) ASH.scenes[id].image = ART[id];
    if (LAYERS[id]) ASH.scenes[id].layers = LAYERS[id];
    if (LAMPS[id]) ASH.scenes[id].lamp = true;
  });

  ASH.selfCheck = function () {
    function assert(cond, msg) {
      if (!cond) throw new Error(msg || "assert");
    }
    ["std", "hard"].forEach(function (diff) {
      var pz = ASH.genInit(diff);
      if (diff === "hard") pz = ASH.genAct(diff, pz, "fuel-along");
      else pz = ASH.genAct(diff, pz, "fuel");
      pz = ASH.genAct(diff, pz, "choke");
      if (diff === "hard") {
        pz = ASH.genAct(diff, pz, "bleed");
        pz = ASH.genAct(diff, pz, "bleed");
        assert(pz.bled === 2, "thread");
      }
      pz = ASH.genAct(diff, pz, "glow");
      pz = ASH.genAct(diff, pz, "start");
      assert(pz.win, "gen " + diff + " " + pz.msg);
    });
    var flood = ASH.genInit("std");
    flood = ASH.genAct("std", flood, "fuel");
    flood = ASH.genAct("std", flood, "choke");
    flood = ASH.genAct("std", flood, "choke");
    flood = ASH.genAct("std", flood, "glow");
    flood = ASH.genAct("std", flood, "start");
    assert(flood.flooded && !flood.win, "full choke floods");
    flood = ASH.genAct("std", flood, "drain");
    flood = ASH.genAct("std", flood, "choke");
    flood = ASH.genAct("std", flood, "glow");
    flood = ASH.genAct("std", flood, "start");
    assert(flood.win, "after drain");
    var burn = ASH.genInit("hard");
    for (var i = 0; i < 4; i++) burn = ASH.genAct("hard", burn, "start");
    assert(burn.burned && burn.fails >= 4, "burn");
    assert(ASH.pharmacy.std.code === "5823" && ASH.pharmacy.hard.code === "1146", "codes");
    assert(ASH.pharmacy.std.code !== ASH.pharmacy.hard.code, "codes differ");
    function pullSeq(diff, seq) {
      var pz = ASH.signalInit(diff);
      for (var s = 0; s < seq.length; s++) pz = ASH.signalPull(diff, pz, seq[s]);
      assert(pz.win, diff + " signal " + pz.msg);
    }
    pullSeq("std", ASH.SOLVE.signalStd);
    pullSeq("hard", ASH.SOLVE.signalHard);
    var bad = ASH.signalPull("std", ASH.signalInit("std"), "4");
    assert(!bad.win && bad[4] === "normal", "4 locked");
    var horn = ASH.signalInit("hard");
    horn = ASH.signalPull("hard", horn, "3");
    horn = ASH.signalPull("hard", horn, "2");
    horn = ASH.signalPull("hard", horn, "1");
    horn = ASH.signalPull("hard", horn, "5");
    horn = ASH.signalPull("hard", horn, "4");
    assert(!horn.win, "signal blocks release");
    horn = ASH.signalPull("hard", horn, "3");
    horn = ASH.signalPull("hard", horn, "4");
    assert(horn.win && horn.horns === 1, "signal after restore");
    function runNave(diff, dirs) {
      var pz = ASH.naveInit(diff);
      for (var n = 0; n < dirs.length; n++) {
        pz = ASH.naveMove(diff, pz, dirs[n]);
        assert(pz.attempts === 0, diff + " reset at " + n + " " + dirs[n] + " " + pz.msg);
      }
      assert(pz.solved && !pz.loud, diff + " nave " + pz.x + "," + pz.y + " " + pz.msg);
    }
    runNave("std", ASH.SOLVE.naveStd);
    runNave("hard", ASH.SOLVE.naveHard);
    var pack = ASH.packJudge({ glucose: 1, water: 1, torch: 1, bandages: 1, beans: 1 });
    assert(pack.ok && pack.bandage, "pack ok");
    assert(ASH.packCost({ glucose: 1, water: 1, torch: 1, bandages: 1, beans: 1 }) === 6, "cost 6");
    assert(!ASH.packJudge({ glucose: 1, water: 1, torch: 1, swollen: 1 }).ok, "tin");
    var radio = ASH.radioPick("hard", ASH.radioInit(), "olave");
    assert(radio.win, "radio");
    var noise = ASH.radioInit();
    noise = ASH.radioPick("hard", noise, "ouse");
    noise = ASH.radioPick("hard", noise, "severn");
    noise = ASH.radioPick("hard", noise, "trent");
    assert(noise.noise && !noise.win, "noise");

    var happy = ["next", "next", "next", "door", "next", "next", "truth", "next", "puzzle", "next", "open", "next", "shove", "next", "comfort", "next", "next", "bakery", "puzzle", "cover", "ask", "honest", "puzzle", "next", "puzzle", "report", "next", "next", "promise", "puzzle", "carry", "next", "ring", "next", "next", "next", "puzzle", "next"];
    var S = ASH.play("std", happy);
    assert(S.scene === "climax", "happy reaches climax " + S.scene);
    assert(ASH.bothAvailable(S), "both available trust " + S.trust.maeve);
    assert(S.flag.ivyWith === true, "ivy comes");
    var ends = {};
    ["both", "noah", "path", "silence"].forEach(function (id) {
      var c = JSON.parse(JSON.stringify(S));
      ASH.choose(c, id);
      ASH.choose(c, "next");
      ASH.choose(c, "next");
      ends[c.scene] = true;
      assert(c.scene === "summary", id + " ends " + c.scene);
    });

    var hide = ["next", "next", "next", "stand", "next", "next", "truth", "next", "puzzle", "next", "open", "next", "drag", "next", "hide", "quiet", "next", "next", "wait", "puzzle", "leave", "pass", "honest", "puzzle", "next", "puzzle", "report", "next", "next", "dodge", "puzzle", "carry", "next", "ring", "next", "next", "next", "puzzle", "next"];
    var H = ASH.play("std", hide);
    assert(H.scene === "climax" && H.flag.hidBite && ASH.bothAvailable(H), "hide climax");
    var hideEnds = { both: "res_both_bitten", noah: "res_noah_jonah", path: "res_path_bitten", silence: "res_froze_bitten" };
    Object.keys(hideEnds).forEach(function (id) {
      var c = JSON.parse(JSON.stringify(H));
      ASH.choose(c, id);
      assert(c.scene === hideEnds[id], id + " -> " + c.scene + " wanted " + hideEnds[id]);
    });

    var grim = ["next", "next", "next", "alarm", "next", "next", "lie", "next", "puzzle", "double", "next", "seal", "next", "harsh", "next", "next", "scaffold", "puzzle", "loot", "pass", "name", "puzzle", "next", "puzzle", "riot", "confess", "next", "next", "refuse", "puzzle", "leavebook", "next", "cut", "next", "next", "next", "puzzle", "next", "noah", "next", "next"];
    var G = ASH.play("hard", grim);
    assert(G.scene === "summary", "grim summary " + G.scene);
    assert(G.seen.maeve_notes && G.seen.sluice_sealed && G.seen.dana_name && G.seen.ivy_stays, "grim scenes");
    assert(G.seen.res_noah && G.flag.noahAlive && !G.flag.ivyWith, "grim flags");
    assert(!ASH.bothAvailable(G) || G.flag.climax === "noah", "grim choice");

    var froze = ["next", "next", "next", "door", "next", "next", "soft", "next", "puzzle", "next", "open", "next", "silence"];
    var F = ASH.play("std", froze);
    assert(F.seen.sluice_froze && F.flag.callum === "dead", "froze sluice");

    var tell = ["next", "next", "next", "door", "next", "next", "truth", "next", "puzzle", "next", "open", "next", "drag", "next", "tell", "comfort", "next", "next", "bakery", "puzzle", "cover", "ask", "refuse", "puzzle", "next", "puzzle", "report", "next", "next", "promise", "puzzle", "jonah", "next", "silence", "next", "next", "next", "next"];
    var T = ASH.play("std", tell);
    assert(T.seen.callum_shuts, "box scene " + T.scene);
    assert(T.scene === "signal" || T.seen.signal, "reached signal");

    var seen = {};
    [S, H, G, F, T].forEach(function (st) {
      Object.keys(st.seen).forEach(function (k) { seen[k] = true; });
    });
    ["both", "noah", "path", "silence"].forEach(function (id) {
      var c = JSON.parse(JSON.stringify(S));
      ASH.choose(c, id);
      Object.keys(c.seen).forEach(function (k) { seen[k] = true; });
    });
    Object.keys(hideEnds).forEach(function (id) {
      var c = JSON.parse(JSON.stringify(H));
      ASH.choose(c, id);
      Object.keys(c.seen).forEach(function (k) { seen[k] = true; });
    });
    var missing = [];
    Object.keys(ASH.scenes).forEach(function (id) {
      if (!seen[id]) missing.push(id);
    });
    assert(missing.length === 0, "unseen scenes: " + missing.join(", "));

    var bodies = [];
    ["alarm", "door", "stand", "froze"].forEach(function (op) {
      var st = ASH.fresh("std");
      st.scene = "corridor";
      st.flag.opener = op;
      bodies.push(ASH.getBody(st).join(" "));
    });
    assert(bodies[0] !== bodies[1] && bodies[2] !== bodies[3], "opener text");
    assert(!/[\u2014\u2013]/.test(JSON.stringify(ASH.copy)), "dash in copy");
    Object.keys(ASH.scenes).forEach(function (id) {
      var sc = ASH.scenes[id];
      assert(sc.look && sc.look.length > 12, "look missing for " + id);
      if (!sc.time) return;
      assert(sc.time === 10, id + " timer is " + sc.time);
      var st = ASH.fresh("std");
      st.scene = id;
      st.flag.promise = "yes";
      st.flag.hasGlucose = true;
      var w = ASH.getBody(st).join(" ").split(/\s+/).filter(Boolean).length;
      assert(w <= 24, id + " still has " + w + " words under the timer");
    });
    return true;
  };
})(typeof window !== "undefined" ? window : globalThis);
