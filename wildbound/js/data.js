/* Wildbound content: monsters, cards, relics, type chart. UK spelling in all player-facing text. */
(function (global) {
  const ELEMENTS = {
    ember: { id: "ember", name: "Ember", colour: "#e07040" },
    tide: { id: "tide", name: "Tide", colour: "#3aa0c8" },
    thorn: { id: "thorn", name: "Thorn", colour: "#5aaa58" },
    storm: { id: "storm", name: "Storm", colour: "#e0c040" },
    stone: { id: "stone", name: "Stone", colour: "#b0a090" },
    blight: { id: "blight", name: "Blight", colour: "#b070c8" },
    shadow: { id: "shadow", name: "Shadow", colour: "#7a90b8" }
  };

  /* Attacker element -> defender element. 1.5 strong, 0.67 weak. */
  const CHART = {
    ember: { thorn: 1.5, blight: 1.5, shadow: 1.5, tide: 0.67, stone: 0.67 },
    tide: { ember: 1.5, stone: 1.5, thorn: 0.67, storm: 0.67, shadow: 0.67 },
    thorn: { tide: 1.5, stone: 1.5, ember: 0.67, blight: 0.67, shadow: 0.67 },
    storm: { tide: 1.5, blight: 1.5, shadow: 1.5, stone: 0.67, thorn: 0.67 },
    stone: { storm: 1.5, ember: 1.5, tide: 0.67, thorn: 0.67 },
    blight: { thorn: 1.5, storm: 1.5, ember: 0.67, tide: 0.67 },
    shadow: { thorn: 1.5, storm: 1.5, ember: 0.67, tide: 0.67 }
  };

  function matchup(atk, def) {
    if (!atk || !def) return 1;
    return (CHART[atk] && CHART[atk][def]) || 1;
  }

  const CARDS = {
    step: {
      id: "step", name: "Step", cost: 0, kind: "move", range: "move1",
      owner: "shared", text: "Move 1 tile."
    },
    dash: {
      id: "dash", name: "Dash", cost: 1, kind: "move", range: "move2",
      owner: "shared", text: "Move up to 2 tiles."
    },
    guard: {
      id: "guard", name: "Guard", cost: 1, kind: "skill", range: "self",
      armour: 5, owner: "shared", text: "Gain 5 armour."
    },
    capture_seal: {
      id: "capture_seal", name: "Capture Seal", cost: 1, kind: "capture", range: "capture",
      owner: "shared", bonus: 0, text: "Attempt to bind a wild monster in range. Odds rise as its HP falls."
    },
    tag_strike: {
      id: "tag_strike", name: "Tag Strike", cost: 1, kind: "attack", range: "melee",
      dmg: 5, owner: "shared", text: "The selected monster strikes an adjacent foe for 5."
    },
    rally: {
      id: "rally", name: "Rally", cost: 1, kind: "skill", range: "self",
      heal: 3, owner: "shared", text: "The selected monster heals 3."
    },
    greater_seal: {
      id: "greater_seal", name: "Greater Seal", cost: 1, kind: "capture", range: "capture",
      owner: "shared", bonus: 0.18, text: "A stronger bind. Capture odds +18%."
    },
    bind_pulse: {
      id: "bind_pulse", name: "Bind Pulse", cost: 1, kind: "capture", range: "capture3",
      owner: "shared", bonus: 0.08, text: "Bind a wild monster up to 3 tiles away. Odds +8%."
    },

    ember_claw: {
      id: "ember_claw", name: "Ember Claw", cost: 1, kind: "attack", range: "melee",
      dmg: 7, element: "ember", owner: "cinderkit", text: "Melee. Deal 7 Ember damage."
    },
    cinder_dash: {
      id: "cinder_dash", name: "Cinder Dash", cost: 1, kind: "attack", range: "move2",
      dmg: 3, element: "ember", status: "burn", owner: "cinderkit",
      text: "Move up to 2 tiles, then Burn an adjacent foe and deal 3."
    },
    flare_burst: {
      id: "flare_burst", name: "Flare Burst", cost: 2, kind: "attack", range: "aoe",
      dmg: 5, element: "ember", owner: "cinderkit", text: "AoE around you. Deal 5 Ember damage."
    },

    tide_slap: {
      id: "tide_slap", name: "Tide Slap", cost: 1, kind: "attack", range: "melee",
      dmg: 6, element: "tide", owner: "ripplet", text: "Melee. Deal 6 Tide damage."
    },
    current_step: {
      id: "current_step", name: "Current Step", cost: 0, kind: "move", range: "move1",
      armour: 3, owner: "ripplet", text: "Move 1 tile and gain 3 armour."
    },
    riptide: {
      id: "riptide", name: "Riptide", cost: 2, kind: "attack", range: "line",
      dmg: 8, element: "tide", status: "chill", owner: "ripplet",
      text: "Line attack. Deal 8 Tide damage and Chill."
    },

    vine_lash: {
      id: "vine_lash", name: "Vine Lash", cost: 1, kind: "attack", range: "line",
      dmg: 6, element: "thorn", owner: "brambling", text: "Line attack. Deal 6 Thorn damage."
    },
    root_guard: {
      id: "root_guard", name: "Root Guard", cost: 1, kind: "skill", range: "self",
      armour: 7, owner: "brambling", text: "Gain 7 armour."
    },
    thorn_burst: {
      id: "thorn_burst", name: "Thorn Burst", cost: 2, kind: "attack", range: "aoe",
      dmg: 4, element: "thorn", status: "blight", owner: "brambling",
      text: "AoE around you. Deal 4 Thorn damage and Blight."
    },

    zap_bite: {
      id: "zap_bite", name: "Zap Bite", cost: 1, kind: "attack", range: "melee",
      dmg: 6, element: "storm", status: "shock", owner: "sparkmite",
      text: "Melee. Deal 6 Storm damage and Shock."
    },
    static_hop: {
      id: "static_hop", name: "Static Hop", cost: 0, kind: "move", range: "move1",
      owner: "sparkmite", text: "Move 1 tile."
    },
    arc_line: {
      id: "arc_line", name: "Arc Line", cost: 2, kind: "attack", range: "line",
      dmg: 7, element: "storm", owner: "sparkmite", text: "Line attack. Deal 7 Storm damage."
    },

    stone_bash: {
      id: "stone_bash", name: "Stone Bash", cost: 1, kind: "attack", range: "melee",
      dmg: 8, element: "stone", owner: "pebblit", text: "Melee. Deal 8 Stone damage."
    },
    shell_up: {
      id: "shell_up", name: "Shell Up", cost: 1, kind: "skill", range: "self",
      armour: 8, owner: "pebblit", text: "Gain 8 armour."
    },
    pebble_roll: {
      id: "pebble_roll", name: "Pebble Roll", cost: 1, kind: "attack", range: "move2",
      dmg: 4, element: "stone", owner: "pebblit", text: "Move up to 2 tiles and deal 4 to an adjacent foe."
    },

    spore_puff: {
      id: "spore_puff", name: "Spore Puff", cost: 1, kind: "attack", range: "ranged",
      dmg: 5, element: "blight", status: "blight", owner: "gloomcap",
      text: "Ranged. Deal 5 Blight damage and Blight."
    },
    cap_guard: {
      id: "cap_guard", name: "Cap Guard", cost: 1, kind: "skill", range: "self",
      armour: 5, heal: 2, owner: "gloomcap", text: "Gain 5 armour and heal 2."
    },
    toxic_cloud: {
      id: "toxic_cloud", name: "Toxic Cloud", cost: 2, kind: "attack", range: "aoe",
      dmg: 4, element: "blight", owner: "gloomcap", text: "AoE around you. Deal 4 Blight damage."
    },

    ice_needle: {
      id: "ice_needle", name: "Ice Needle", cost: 1, kind: "attack", range: "ranged",
      dmg: 6, element: "tide", status: "chill", owner: "frostling",
      text: "Ranged. Deal 6 Tide damage and Chill."
    },
    frost_step: {
      id: "frost_step", name: "Frost Step", cost: 0, kind: "move", range: "move1",
      owner: "frostling", text: "Move 1 tile."
    },
    hail: {
      id: "hail", name: "Hail", cost: 2, kind: "attack", range: "aoe",
      dmg: 5, element: "tide", owner: "frostling", text: "AoE around you. Deal 5 Tide damage."
    },

    ember_wing: {
      id: "ember_wing", name: "Ember Wing", cost: 1, kind: "attack", range: "melee",
      dmg: 6, element: "ember", owner: "ashwing", text: "Melee. Deal 6 Ember damage."
    },
    ash_cloud: {
      id: "ash_cloud", name: "Ash Cloud", cost: 1, kind: "skill", range: "melee",
      status: "burn", owner: "ashwing", text: "Burn an adjacent foe."
    },
    ash_dive: {
      id: "ash_dive", name: "Ash Dive", cost: 2, kind: "attack", range: "move2",
      dmg: 8, element: "ember", owner: "ashwing", text: "Move up to 2 tiles, then deal 8 Ember to an adjacent foe."
    },

    moss_slam: {
      id: "moss_slam", name: "Moss Slam", cost: 1, kind: "attack", range: "melee",
      dmg: 7, element: "thorn", owner: "mossback", text: "Melee. Deal 7 Thorn damage."
    },
    photosynth: {
      id: "photosynth", name: "Photosynth", cost: 1, kind: "skill", range: "self",
      heal: 5, owner: "mossback", text: "Heal 5 HP."
    },
    vine_wall: {
      id: "vine_wall", name: "Vine Wall", cost: 1, kind: "skill", range: "self",
      armour: 6, owner: "mossback", text: "Gain 6 armour."
    },

    spark_dive: {
      id: "spark_dive", name: "Spark Dive", cost: 1, kind: "attack", range: "melee",
      dmg: 7, element: "storm", owner: "voltkite", text: "Melee. Deal 7 Storm damage."
    },
    gust: {
      id: "gust", name: "Gust", cost: 0, kind: "move", range: "move2",
      owner: "voltkite", text: "Move up to 2 tiles."
    },
    thunder: {
      id: "thunder", name: "Thunder", cost: 2, kind: "attack", range: "ranged",
      dmg: 9, element: "storm", status: "shock", owner: "voltkite",
      text: "Ranged. Deal 9 Storm damage and Shock."
    },

    dew_bounce: {
      id: "dew_bounce", name: "Dew Bounce", cost: 1, kind: "attack", range: "melee",
      dmg: 6, element: "tide", owner: "dewling", text: "Melee. Deal 6 Tide damage."
    },
    puddle_skip: {
      id: "puddle_skip", name: "Puddle Skip", cost: 0, kind: "move", range: "move1",
      heal: 1, owner: "dewling", text: "Move 1 tile and heal 1."
    },
    splash_ring: {
      id: "splash_ring", name: "Splash Ring", cost: 2, kind: "attack", range: "aoe",
      dmg: 4, element: "tide", status: "chill", owner: "dewling",
      text: "AoE around you. Deal 4 Tide damage and Chill."
    },

    boulder_fist: {
      id: "boulder_fist", name: "Boulder Fist", cost: 1, kind: "attack", range: "melee",
      dmg: 10, element: "stone", owner: "boulderkin", text: "Melee. Deal 10 Stone damage."
    },
    fortify: {
      id: "fortify", name: "Fortify", cost: 1, kind: "skill", range: "self",
      armour: 10, owner: "boulderkin", text: "Gain 10 armour."
    },
    quake: {
      id: "quake", name: "Quake", cost: 2, kind: "attack", range: "aoe",
      dmg: 6, element: "stone", owner: "boulderkin", text: "AoE around you. Deal 6 Stone damage."
    },

    shade_bite: {
      id: "shade_bite", name: "Shade Bite", cost: 1, kind: "attack", range: "melee",
      dmg: 7, element: "blight", status: "blight", owner: "nightshade",
      text: "Melee. Deal 7 Blight damage and Blight."
    },
    night_veil: {
      id: "night_veil", name: "Night Veil", cost: 1, kind: "skill", range: "self",
      armour: 6, owner: "nightshade", text: "Gain 6 armour."
    },
    petal_storm: {
      id: "petal_storm", name: "Petal Storm", cost: 2, kind: "attack", range: "aoe",
      dmg: 5, element: "blight", owner: "nightshade", text: "AoE around you. Deal 5 Blight damage."
    },

    wyrm_fang: {
      id: "wyrm_fang", name: "Wyrm Fang", cost: 1, kind: "attack", range: "melee",
      dmg: 9, element: "ember", owner: "cinderwyrm", text: "Melee. Deal 9 Ember damage."
    },
    inferno_line: {
      id: "inferno_line", name: "Inferno Line", cost: 2, kind: "attack", range: "line",
      dmg: 10, element: "ember", status: "burn", owner: "cinderwyrm",
      text: "Line attack. Deal 10 Ember damage and Burn."
    },
    magma_guard: {
      id: "magma_guard", name: "Magma Guard", cost: 1, kind: "skill", range: "self",
      armour: 8, owner: "cinderwyrm", text: "Gain 8 armour."
    },

    newt_zap: {
      id: "newt_zap", name: "Newt Zap", cost: 1, kind: "attack", range: "melee",
      dmg: 6, element: "storm", status: "shock", owner: "zapnewt",
      text: "Melee. Deal 6 Storm damage and Shock."
    },
    tide_skitter: {
      id: "tide_skitter", name: "Tide Skitter", cost: 0, kind: "move", range: "move1",
      owner: "zapnewt", text: "Move 1 tile."
    },
    spark_ripple: {
      id: "spark_ripple", name: "Spark Ripple", cost: 2, kind: "attack", range: "aoe",
      dmg: 4, element: "storm", owner: "zapnewt", text: "AoE around you. Deal 4 Storm damage."
    },
    shell_bump: {
      id: "shell_bump", name: "Shell Bump", cost: 1, kind: "attack", range: "melee",
      dmg: 7, element: "tide", owner: "shellcub", text: "Melee. Deal 7 Tide damage."
    },
    cub_guard: {
      id: "cub_guard", name: "Cub Guard", cost: 1, kind: "skill", range: "self",
      armour: 7, owner: "shellcub", text: "Gain 7 armour."
    },
    brine_wall: {
      id: "brine_wall", name: "Brine Wall", cost: 2, kind: "skill", range: "self",
      armour: 5, heal: 2, owner: "shellcub", text: "Gain 5 armour and heal 2."
    },
    fog_nip: {
      id: "fog_nip", name: "Fog Nip", cost: 1, kind: "attack", range: "ranged",
      dmg: 5, element: "shadow", status: "blight", owner: "fogkit",
      text: "Ranged. Deal 5 Shadow damage and Blight."
    },
    mist_step: {
      id: "mist_step", name: "Mist Step", cost: 0, kind: "move", range: "move1",
      owner: "fogkit", text: "Move 1 tile."
    },
    haze_burst: {
      id: "haze_burst", name: "Haze Burst", cost: 2, kind: "attack", range: "aoe",
      dmg: 4, element: "shadow", owner: "fogkit", text: "AoE around you. Deal 4 Shadow damage."
    },
    crab_pinch: {
      id: "crab_pinch", name: "Crab Pinch", cost: 1, kind: "attack", range: "melee",
      dmg: 7, element: "ember", owner: "cindercrab", text: "Melee. Deal 7 Ember damage."
    },
    hot_shell: {
      id: "hot_shell", name: "Hot Shell", cost: 1, kind: "skill", range: "self",
      armour: 6, owner: "cindercrab", text: "Gain 6 armour."
    },
    ember_scuttle: {
      id: "ember_scuttle", name: "Ember Scuttle", cost: 1, kind: "attack", range: "move2",
      dmg: 4, element: "ember", status: "burn", owner: "cindercrab",
      text: "Move up to 2 tiles, then Burn an adjacent foe and deal 4."
    },
    breeze_peck: {
      id: "breeze_peck", name: "Breeze Peck", cost: 1, kind: "attack", range: "melee",
      dmg: 6, element: "storm", owner: "breezekit", text: "Melee. Deal 6 Storm damage."
    },
    kit_gust: {
      id: "kit_gust", name: "Kit Gust", cost: 0, kind: "move", range: "move2",
      owner: "breezekit", text: "Move up to 2 tiles."
    },
    squall_dive: {
      id: "squall_dive", name: "Squall Dive", cost: 2, kind: "attack", range: "ranged",
      dmg: 8, element: "storm", status: "shock", owner: "breezekit",
      text: "Ranged. Deal 8 Storm damage and Shock."
    },
    reef_rend: {
      id: "reef_rend", name: "Reef Rend", cost: 1, kind: "attack", range: "melee",
      dmg: 9, element: "tide", status: "chill", owner: "reefstalker",
      text: "Melee. Deal 9 Tide damage and Chill."
    },
    stalk_veil: {
      id: "stalk_veil", name: "Stalk Veil", cost: 1, kind: "skill", range: "self",
      armour: 6, owner: "reefstalker", text: "Gain 6 armour."
    },
    undertow_fan: {
      id: "undertow_fan", name: "Undertow Fan", cost: 2, kind: "attack", range: "aoe",
      dmg: 5, element: "tide", owner: "reefstalker", text: "AoE around you. Deal 5 Tide damage."
    },
    ram_charge: {
      id: "ram_charge", name: "Ram Charge", cost: 1, kind: "attack", range: "melee",
      dmg: 9, element: "storm", owner: "stormram", text: "Melee. Deal 9 Storm damage."
    },
    storm_fleece: {
      id: "storm_fleece", name: "Storm Fleece", cost: 1, kind: "skill", range: "self",
      armour: 8, owner: "stormram", text: "Gain 8 armour."
    },
    thunder_butt: {
      id: "thunder_butt", name: "Thunder Butt", cost: 2, kind: "attack", range: "aoe",
      dmg: 5, element: "storm", status: "shock", owner: "stormram",
      text: "AoE around you. Deal 5 Storm damage and Shock."
    },
    talon_rake: {
      id: "talon_rake", name: "Talon Rake", cost: 1, kind: "attack", range: "melee",
      dmg: 8, element: "tide", status: "chill", owner: "tidaltalon",
      text: "Melee. Deal 8 Tide damage and Chill."
    },
    gale_tide: {
      id: "gale_tide", name: "Gale Tide", cost: 2, kind: "attack", range: "line",
      dmg: 8, element: "storm", owner: "tidaltalon", text: "Line attack. Deal 8 Storm damage."
    },
    cliff_guard: {
      id: "cliff_guard", name: "Cliff Guard", cost: 1, kind: "skill", range: "self",
      armour: 6, owner: "tidaltalon", text: "Gain 6 armour."
    },

    ember_pounce: {
      id: "ember_pounce", name: "Ember Pounce", cost: 1, kind: "attack", range: "move2",
      dmg: 6, element: "ember", status: "burn", owner: "flarelynx",
      text: "Move up to 2 tiles, then deal 6 Ember damage and Burn an adjacent foe."
    },
    riptide_surge: {
      id: "riptide_surge", name: "Riptide Surge", cost: 1, kind: "attack", range: "melee",
      dmg: 6, armour: 3, element: "tide", owner: "crestfin",
      text: "Melee. Deal 6 Tide damage and gain 3 armour."
    },
    thorn_charge: {
      id: "thorn_charge", name: "Thorn Charge", cost: 1, kind: "attack", range: "melee",
      dmg: 6, armour: 4, thorns: 2, element: "thorn", owner: "briarbuck",
      text: "Melee. Deal 6 Thorn damage, gain 4 armour, and raise Thorns."
    },

    magma_nova: {
      id: "magma_nova", name: "Magma Nova", cost: 2, kind: "attack", range: "melee",
      dmg: 12, splash: 5, element: "ember", status: "burn", owner: "pyrofang",
      text: "Melee. Deal 12 Ember damage, then splash 5 and Burn to adjacent foes."
    },
    abyssal_deluge: {
      id: "abyssal_deluge", name: "Abyssal Deluge", cost: 2, kind: "attack", range: "ranged",
      dmg: 11, element: "tide", allyArmour: 4, allyHeal: 3, owner: "tidereign",
      text: "Ranged. Deal 11 Tide damage. Allies gain 4 armour and heal 3."
    },
    briar_bastion: {
      id: "briar_bastion", name: "Briar Bastion", cost: 2, kind: "attack", range: "melee",
      dmg: 10, armour: 10, thorns: 3, element: "thorn", owner: "thornwarden",
      text: "Gain 10 armour and Thorns, then deal 10 Thorn damage to an adjacent foe."
    },

    spark_lash: {
      id: "spark_lash", name: "Spark Lash", cost: 1, kind: "attack", range: "melee",
      dmg: 7, element: "storm", status: "shock", owner: "sparkeel",
      text: "Melee. Deal 7 Storm damage and Shock."
    },
    eel_slip: {
      id: "eel_slip", name: "Eel Slip", cost: 0, kind: "move", range: "move2",
      owner: "sparkeel", text: "Move up to 2 tiles."
    },
    surge_arc: {
      id: "surge_arc", name: "Surge Arc", cost: 2, kind: "attack", range: "line",
      dmg: 8, element: "storm", owner: "sparkeel", text: "Line attack. Deal 8 Storm damage."
    },

    coral_bash: {
      id: "coral_bash", name: "Coral Bash", cost: 1, kind: "attack", range: "melee",
      dmg: 8, element: "tide", owner: "coralguard", text: "Melee. Deal 8 Tide damage."
    },
    reef_wall: {
      id: "reef_wall", name: "Reef Wall", cost: 1, kind: "skill", range: "self",
      armour: 8, owner: "coralguard", text: "Gain 8 armour."
    },
    tide_bulwark: {
      id: "tide_bulwark", name: "Tide Bulwark", cost: 2, kind: "skill", range: "self",
      armour: 6, heal: 3, owner: "coralguard", text: "Gain 6 armour and heal 3."
    },

    mist_touch: {
      id: "mist_touch", name: "Mist Touch", cost: 1, kind: "attack", range: "ranged",
      dmg: 6, element: "shadow", status: "blight", owner: "mistwisp",
      text: "Ranged. Deal 6 Shadow damage and Blight."
    },
    fade_step: {
      id: "fade_step", name: "Fade Step", cost: 0, kind: "move", range: "move1",
      owner: "mistwisp", text: "Move 1 tile."
    },
    gloom_veil: {
      id: "gloom_veil", name: "Gloom Veil", cost: 2, kind: "attack", range: "aoe",
      dmg: 5, element: "shadow", owner: "mistwisp", text: "AoE around you. Deal 5 Shadow damage."
    },

    beetle_ram: {
      id: "beetle_ram", name: "Beetle Ram", cost: 1, kind: "attack", range: "melee",
      dmg: 8, element: "ember", owner: "scorchbeetle", text: "Melee. Deal 8 Ember damage."
    },
    shell_heat: {
      id: "shell_heat", name: "Shell Heat", cost: 1, kind: "skill", range: "self",
      armour: 7, owner: "scorchbeetle", text: "Gain 7 armour."
    },
    cinder_roll: {
      id: "cinder_roll", name: "Cinder Roll", cost: 1, kind: "attack", range: "move2",
      dmg: 5, element: "ember", status: "burn", owner: "scorchbeetle",
      text: "Move up to 2 tiles, then Burn an adjacent foe and deal 5."
    },

    gale_peck: {
      id: "gale_peck", name: "Gale Peck", cost: 1, kind: "attack", range: "melee",
      dmg: 7, element: "storm", owner: "galefinch", text: "Melee. Deal 7 Storm damage."
    },
    crosswind: {
      id: "crosswind", name: "Crosswind", cost: 0, kind: "move", range: "move2",
      owner: "galefinch", text: "Move up to 2 tiles."
    },
    thunder_dive: {
      id: "thunder_dive", name: "Thunder Dive", cost: 2, kind: "attack", range: "ranged",
      dmg: 9, element: "storm", status: "shock", owner: "galefinch",
      text: "Ranged. Deal 9 Storm damage and Shock."
    },

    maw_bite: {
      id: "maw_bite", name: "Maw Bite", cost: 1, kind: "attack", range: "melee",
      dmg: 10, element: "shadow", status: "blight", owner: "abyssalmaw",
      text: "Melee. Deal 10 Shadow damage and Blight."
    },
    lantern_hex: {
      id: "lantern_hex", name: "Lantern Hex", cost: 1, kind: "skill", range: "ranged",
      status: "blight", owner: "abyssalmaw", text: "Blight a foe in range."
    },
    abyss_surge: {
      id: "abyss_surge", name: "Abyss Surge", cost: 2, kind: "attack", range: "aoe",
      dmg: 6, element: "shadow", owner: "abyssalmaw", text: "AoE around you. Deal 6 Shadow damage."
    },

    volt_fist: {
      id: "volt_fist", name: "Volt Fist", cost: 1, kind: "attack", range: "melee",
      dmg: 10, element: "storm", owner: "voltcolossus", text: "Melee. Deal 10 Storm damage."
    },
    storm_plate: {
      id: "storm_plate", name: "Storm Plate", cost: 1, kind: "skill", range: "self",
      armour: 8, owner: "voltcolossus", text: "Gain 8 armour."
    },
    thunder_quake: {
      id: "thunder_quake", name: "Thunder Quake", cost: 2, kind: "attack", range: "aoe",
      dmg: 6, element: "storm", status: "shock", owner: "voltcolossus",
      text: "AoE around you. Deal 6 Storm damage and Shock."
    },

    tempest_lash: {
      id: "tempest_lash", name: "Tempest Lash", cost: 1, kind: "attack", range: "ranged",
      dmg: 9, element: "storm", status: "shock", owner: "tempestus",
      text: "Ranged. Deal 9 Storm damage and Shock."
    },
    sky_surge: {
      id: "sky_surge", name: "Sky Surge", cost: 2, kind: "attack", range: "aoe",
      dmg: 7, element: "storm", owner: "tempestus", text: "AoE around you. Deal 7 Storm damage."
    },
    storm_aegis: {
      id: "storm_aegis", name: "Storm Aegis", cost: 1, kind: "skill", range: "self",
      armour: 7, owner: "tempestus", text: "Gain 7 armour."
    }
  };

  const MONSTERS = {
    cinderkit: {
      id: "cinderkit", name: "Cinderkit", element: "ember", role: "starter", archetype: "agile",
      hp: 42, atk: 7, move: 1,
      trait: { id: "kindling", name: "Kindling", text: "The first hit each fight applies Burn." },
      cards: ["ember_claw", "cinder_dash", "flare_burst"],
      blurb: "A fox kit whose tail never quite goes out."
    },
    ripplet: {
      id: "ripplet", name: "Ripplet", element: "tide", role: "starter", archetype: "agile",
      hp: 44, atk: 6, move: 1,
      trait: { id: "undertow", name: "Undertow", text: "The first hit each fight applies Chill." },
      cards: ["tide_slap", "current_step", "riptide"],
      blurb: "An otter sprite that rides every current."
    },
    brambling: {
      id: "brambling", name: "Brambling", element: "thorn", role: "starter", archetype: "tank",
      hp: 46, atk: 6, move: 1,
      trait: { id: "leaflitter", name: "Leaf Litter", text: "Heal 2 at the end of your turn while standing in tall grass." },
      cards: ["vine_lash", "root_guard", "thorn_burst"],
      blurb: "A hedgehog of living bramble and bright leaves."
    },
    sparkmite: {
      id: "sparkmite", name: "Sparkmite", element: "storm", role: "wild", archetype: "agile",
      hp: 30, atk: 6, move: 1,
      trait: { id: "staticcoat", name: "Static Coat", text: "Attackers who hit it in melee gain Shock." },
      cards: ["zap_bite", "static_hop", "arc_line"],
      blurb: "A beetle crackling with stored lightning."
    },
    pebblit: {
      id: "pebblit", name: "Pebblit", element: "stone", role: "wild", archetype: "tank",
      hp: 34, atk: 7, move: 1,
      trait: { id: "pebblehide", name: "Pebble Hide", text: "Starts each fight with 4 armour." },
      cards: ["stone_bash", "shell_up", "pebble_roll"],
      blurb: "A turtle whose shell is a river stone."
    },
    gloomcap: {
      id: "gloomcap", name: "Gloomcap", element: "blight", role: "wild", archetype: "striker",
      hp: 28, atk: 6, move: 1,
      trait: { id: "sporeveil", name: "Spore Veil", text: "When hit, Blight the attacker." },
      cards: ["spore_puff", "cap_guard", "toxic_cloud"],
      blurb: "A shy mushroom that leaks violet spores."
    },
    frostling: {
      id: "frostling", name: "Frostling", element: "tide", role: "wild", archetype: "striker",
      hp: 29, atk: 6, move: 1,
      trait: { id: "rime", name: "Rime", text: "Its attacks Chill on hit." },
      cards: ["ice_needle", "frost_step", "hail"],
      blurb: "A crystal sprite born of winter dew."
    },
    ashwing: {
      id: "ashwing", name: "Ashwing", element: "ember", role: "wild", archetype: "agile",
      hp: 28, atk: 7, move: 2,
      trait: { id: "cinderdust", name: "Cinder Dust", text: "Leaves Burn on the tile it last left." },
      cards: ["ember_wing", "ash_cloud", "ash_dive"],
      blurb: "A moth whose wings shed warm ash."
    },
    mossback: {
      id: "mossback", name: "Mossback", element: "thorn", role: "wild", archetype: "tank",
      hp: 36, atk: 7, move: 1,
      trait: { id: "sunbask", name: "Sun Bask", text: "Heal 2 whenever it gains armour." },
      cards: ["moss_slam", "photosynth", "vine_wall"],
      blurb: "A tortoise garden that walks."
    },
    voltkite: {
      id: "voltkite", name: "Voltkite", element: "storm", role: "wild", archetype: "agile",
      hp: 27, atk: 7, move: 2,
      trait: { id: "slipstream", name: "Slipstream", text: "The first Step or Dash each turn costs 0." },
      cards: ["spark_dive", "gust", "thunder"],
      blurb: "A kite bird that rides storm fronts."
    },
    dewling: {
      id: "dewling", name: "Dewling", element: "tide", role: "wild", archetype: "agile",
      hp: 31, atk: 6, move: 1,
      trait: { id: "dewdrops", name: "Dew Drops", text: "Heal 1 at the start of each of your turns." },
      cards: ["dew_bounce", "puddle_skip", "splash_ring"],
      blurb: "A frog of morning dew and pond light."
    },
    boulderkin: {
      id: "boulderkin", name: "Boulderkin", element: "stone", role: "elite", archetype: "tank",
      hp: 56, atk: 10, move: 1,
      trait: { id: "bedrock", name: "Bedrock", text: "Takes 2 less damage from each hit." },
      cards: ["boulder_fist", "fortify", "quake"],
      blurb: "An elite golem of stacked ridge stone."
    },
    nightshade: {
      id: "nightshade", name: "Nightshade", element: "blight", role: "elite", archetype: "striker",
      hp: 50, atk: 9, move: 1,
      trait: { id: "nightbloom", name: "Night Bloom", text: "Applies Blight whenever it deals damage." },
      cards: ["shade_bite", "night_veil", "petal_storm"],
      blurb: "An elite bloom that hunts after dusk."
    },
    cinderwyrm: {
      id: "cinderwyrm", name: "Cinderwyrm", element: "ember", role: "boss", archetype: "striker",
      hp: 78, atk: 8, move: 1,
      trait: { id: "furnaceheart", name: "Furnace Heart", text: "Ember vents heal it for 3 instead of burning it." },
      cards: ["wyrm_fang", "inferno_line", "magma_guard"],
      blurb: "Act boss. A wyrm coiled around the caldera shrine."
    },
    flarelynx: {
      id: "flarelynx", name: "Flarelynx", element: "ember", role: "evolved", archetype: "agile",
      hp: 52, atk: 10, move: 2,
      trait: { id: "kindling", name: "Kindled Coat", text: "The first hit each fight applies Burn." },
      cards: ["ember_claw", "cinder_dash", "flare_burst", "ember_pounce"],
      blurb: "Cinderkit's mid-stage form. A lean lynx of coastal flame."
    },
    crestfin: {
      id: "crestfin", name: "Crestfin", element: "tide", role: "evolved", archetype: "agile",
      hp: 56, atk: 8, move: 1,
      trait: { id: "crestguard", name: "Crest Guard", text: "The first hit each fight applies Chill, and the first Tide hit grants 2 armour." },
      cards: ["tide_slap", "current_step", "riptide", "riptide_surge"],
      blurb: "Ripplet's mid-stage form. An otter with a tide-crest fin."
    },
    briarbuck: {
      id: "briarbuck", name: "Briarbuck", element: "thorn", role: "evolved", archetype: "tank",
      hp: 60, atk: 8, move: 1,
      trait: { id: "briarhide", name: "Briar Hide", text: "Starts each fight with 2 armour and heals 2 in tall grass." },
      cards: ["vine_lash", "root_guard", "thorn_burst", "thorn_charge"],
      blurb: "Brambling's mid-stage form. A young buck crowned with briars."
    },
    pyrofang: {
      id: "pyrofang", name: "Pyrofang", element: "ember", role: "evolved", archetype: "agile",
      hp: 60, atk: 12, move: 2,
      trait: { id: "pyreheart", name: "Pyre Heart", text: "The first two hits each fight apply Burn." },
      cards: ["ember_claw", "cinder_dash", "flare_burst", "ember_pounce", "magma_nova"],
      blurb: "Flarelynx's final form. A low, wide fox of living flame."
    },
    tidereign: {
      id: "tidereign", name: "Tidereign", element: "tide", role: "evolved", archetype: "agile",
      hp: 64, atk: 10, move: 1,
      trait: { id: "deepcurrent", name: "Deep Current", text: "The first hit each fight applies Chill, and Tide hits heal 1." },
      cards: ["tide_slap", "current_step", "riptide", "riptide_surge", "abyssal_deluge"],
      blurb: "Crestfin's final form. An otter sovereign of the drowned halls."
    },
    thornwarden: {
      id: "thornwarden", name: "Thornwarden", element: "thorn", role: "evolved", archetype: "tank",
      hp: 70, atk: 10, move: 1,
      trait: { id: "ironbriar", name: "Iron Briar", text: "Heal 3 at the end of your turn in tall grass, and start fights with 3 armour." },
      cards: ["vine_lash", "root_guard", "thorn_burst", "thorn_charge", "briar_bastion"],
      blurb: "Briarbuck's final form. A walking hedge of iron thorns."
    },
    zapnewt: {
      id: "zapnewt", name: "Zapnewt", element: "storm", role: "wild", archetype: "agile",
      hp: 32, atk: 7, move: 1,
      trait: { id: "staticcoat", name: "Static Coat", text: "Attackers who hit it in melee gain Shock." },
      cards: ["newt_zap", "tide_skitter", "spark_ripple"],
      blurb: "A coastal newt crackling in the sea mist."
    },
    shellcub: {
      id: "shellcub", name: "Shellcub", element: "tide", role: "wild", archetype: "tank",
      hp: 40, atk: 7, move: 1,
      trait: { id: "pebblehide", name: "Shell Hide", text: "Starts each fight with 4 armour." },
      cards: ["shell_bump", "cub_guard", "brine_wall"],
      blurb: "A tide cub that carries a weathered shell."
    },
    fogkit: {
      id: "fogkit", name: "Fogkit", element: "shadow", role: "wild", archetype: "agile",
      hp: 31, atk: 7, move: 1,
      trait: { id: "lanternfade", name: "Fog Fade", text: "When hit, Blight the attacker." },
      cards: ["fog_nip", "mist_step", "haze_burst"],
      blurb: "A mist fox that slips between the coves."
    },
    cindercrab: {
      id: "cindercrab", name: "Cindercrab", element: "ember", role: "wild", archetype: "tank",
      hp: 38, atk: 7, move: 1,
      trait: { id: "cinderdust", name: "Cinder Dust", text: "Leaves Burn on the tile it last left." },
      cards: ["crab_pinch", "hot_shell", "ember_scuttle"],
      blurb: "A shore crab with a furnace-warm shell."
    },
    breezekit: {
      id: "breezekit", name: "Breezekit", element: "storm", role: "wild", archetype: "agile",
      hp: 30, atk: 8, move: 2,
      trait: { id: "slipstream", name: "Slipstream", text: "The first Step or Dash each turn costs 0." },
      cards: ["breeze_peck", "kit_gust", "squall_dive"],
      blurb: "A cliff kit that rides the coastal squalls."
    },
    reefstalker: {
      id: "reefstalker", name: "Reefstalker", element: "tide", role: "elite", archetype: "striker",
      hp: 58, atk: 10, move: 1,
      trait: { id: "rime", name: "Reef Chill", text: "Its attacks Chill on hit." },
      cards: ["reef_rend", "stalk_veil", "undertow_fan"],
      blurb: "An elite hunter of the mistbound reefs."
    },
    stormram: {
      id: "stormram", name: "Stormram", element: "storm", role: "elite", archetype: "tank",
      hp: 62, atk: 10, move: 1,
      trait: { id: "bedrock", name: "Storm Fleece", text: "Takes 2 less damage from each hit." },
      cards: ["ram_charge", "storm_fleece", "thunder_butt"],
      blurb: "An elite ram that holds the cliff paths."
    },
    tidaltalon: {
      id: "tidaltalon", name: "Tidaltalon", element: "tide", role: "boss", archetype: "striker",
      hp: 84, atk: 8, move: 1,
      trait: { id: "tidecore", name: "Tide Core", text: "Tide pools heal it for 2 at the end of its turn." },
      cards: ["talon_rake", "gale_tide", "cliff_guard"],
      blurb: "Act 2 boss. A tide raptor that rules the mistbound coast."
    },
    sparkeel: {
      id: "sparkeel", name: "Sparkeel", element: "storm", role: "wild", archetype: "agile",
      hp: 40, atk: 9, move: 2,
      trait: { id: "slipstream", name: "Slipstream", text: "The first Step or Dash each turn costs 0." },
      cards: ["spark_lash", "eel_slip", "surge_arc"],
      blurb: "A storm eel that threads the flooded halls."
    },
    coralguard: {
      id: "coralguard", name: "Coralguard", element: "tide", role: "wild", archetype: "tank",
      hp: 48, atk: 9, move: 1,
      trait: { id: "pebblehide", name: "Reef Hide", text: "Starts each fight with 4 armour." },
      cards: ["coral_bash", "reef_wall", "tide_bulwark"],
      blurb: "A living reef that holds the causeway."
    },
    mistwisp: {
      id: "mistwisp", name: "Mistwisp", element: "shadow", role: "wild", archetype: "agile",
      hp: 38, atk: 9, move: 1,
      trait: { id: "lanternfade", name: "Lantern Fade", text: "When hit, Blight the attacker." },
      cards: ["mist_touch", "fade_step", "gloom_veil"],
      blurb: "A hooded wisp that carries a drowned lantern."
    },
    scorchbeetle: {
      id: "scorchbeetle", name: "Scorchbeetle", element: "ember", role: "wild", archetype: "tank",
      hp: 46, atk: 9, move: 1,
      trait: { id: "cinderdust", name: "Cinder Dust", text: "Leaves Burn on the tile it last left." },
      cards: ["beetle_ram", "shell_heat", "cinder_roll"],
      blurb: "A furnace beetle from the citadel forges."
    },
    galefinch: {
      id: "galefinch", name: "Galefinch", element: "storm", role: "wild", archetype: "agile",
      hp: 36, atk: 10, move: 2,
      trait: { id: "slipstream", name: "Slipstream", text: "The first Step or Dash each turn costs 0." },
      cards: ["gale_peck", "crosswind", "thunder_dive"],
      blurb: "A storm finch that rides the citadel gales."
    },
    abyssalmaw: {
      id: "abyssalmaw", name: "Abyssalmaw", element: "shadow", role: "elite", archetype: "striker",
      hp: 68, atk: 12, move: 1,
      trait: { id: "nightbloom", name: "Abyss Bloom", text: "Applies Blight whenever it deals damage." },
      cards: ["maw_bite", "lantern_hex", "abyss_surge"],
      blurb: "An elite guardian of the drowned vaults."
    },
    voltcolossus: {
      id: "voltcolossus", name: "Voltcolossus", element: "storm", role: "elite", archetype: "tank",
      hp: 74, atk: 12, move: 1,
      trait: { id: "bedrock", name: "Storm Plate", text: "Takes 2 less damage from each hit." },
      cards: ["volt_fist", "storm_plate", "thunder_quake"],
      blurb: "An elite storm golem that guards the spire."
    },
    tempestus: {
      id: "tempestus", name: "Tempestus", element: "storm", role: "boss", archetype: "striker",
      hp: 108, atk: 10, move: 1,
      trait: { id: "stormcore", name: "Storm Core", text: "Storm tiles Shock whoever ends the turn there, except Tempestus." },
      cards: ["tempest_lash", "sky_surge", "storm_aegis"],
      blurb: "Act 3 boss. The storm wyrm coiled around the Tempest Core."
    }
  };

  const RELICS = {
    binding_charm: {
      id: "binding_charm", name: "Binding Charm",
      text: "Capture odds +12%."
    },
    tag_bell: {
      id: "tag_bell", name: "Tag Bell",
      text: "Start each fight with 1 extra energy."
    },
    ember_heart: {
      id: "ember_heart", name: "Ember Heart",
      text: "Ember attacks deal +2 damage."
    },
    tide_pearl: {
      id: "tide_pearl", name: "Tide Pearl",
      text: "Tide hits apply Chill."
    },
    thorn_crown: {
      id: "thorn_crown", name: "Thorn Crown",
      text: "Every deployed monster starts each fight with 4 armour."
    },
    storm_coil: {
      id: "storm_coil", name: "Storm Coil",
      text: "Draw 1 extra card each turn."
    },
    stone_idol: {
      id: "stone_idol", name: "Stone Idol",
      text: "Every owned monster gains +6 max HP."
    },
    blight_vial: {
      id: "blight_vial", name: "Blight Vial",
      text: "Blighted foes have +18% capture odds."
    },
    lucky_seal: {
      id: "lucky_seal", name: "Lucky Seal",
      text: "The first Capture card each fight costs 0."
    },
    hunters_pack: {
      id: "hunters_pack", name: "Hunter's Pack",
      text: "Card rewards offer 4 choices instead of 3."
    },
    storm_lantern: {
      id: "storm_lantern", name: "Storm Lantern",
      text: "Storm attacks deal +2 damage."
    },
    coral_charm: {
      id: "coral_charm", name: "Coral Charm",
      text: "Tide hits heal the attacker for 2."
    },
    citadel_key: {
      id: "citadel_key", name: "Citadel Key",
      text: "Every deployed monster starts each fight with 2 extra armour."
    },
    shadow_veil: {
      id: "shadow_veil", name: "Shadow Veil",
      text: "The first hit each fight applies Blight."
    }
  };

  const STARTERS = ["cinderkit", "ripplet", "brambling"];
  const WILD_POOL = ["sparkmite", "pebblit", "gloomcap", "frostling", "ashwing", "mossback", "voltkite", "dewling"];
  const ELITE_POOL = ["boulderkin", "nightshade"];
  const ACT2_WILD_POOL = ["zapnewt", "shellcub", "fogkit", "cindercrab", "breezekit"];
  const ACT2_ELITE_POOL = ["reefstalker", "stormram"];
  const ACT3_WILD_POOL = ["sparkeel", "coralguard", "mistwisp", "scorchbeetle", "galefinch"];
  const ACT3_ELITE_POOL = ["abyssalmaw", "voltcolossus"];
  const EVOLUTIONS = {
    cinderkit: { into: "flarelynx", hp: 10, atk: 3, card: "ember_pounce", nextAct: 2, tier: 2 },
    ripplet: { into: "crestfin", hp: 12, atk: 2, card: "riptide_surge", nextAct: 2, tier: 2 },
    brambling: { into: "briarbuck", hp: 14, atk: 2, card: "thorn_charge", nextAct: 2, tier: 2 },
    flarelynx: { into: "pyrofang", hp: 16, atk: 4, card: "magma_nova", nextAct: 3, tier: 3 },
    crestfin: { into: "tidereign", hp: 18, atk: 3, card: "abyssal_deluge", nextAct: 3, tier: 3 },
    briarbuck: { into: "thornwarden", hp: 20, atk: 3, card: "briar_bastion", nextAct: 3, tier: 3 }
  };
  const ACTS = {
    1: {
      id: 1,
      name: "The Scorched Woods",
      quest: "Seal the Ember Rift",
      blurb: "Cinderwyrm's wild flame is driving the borderland beasts mad. Build your squad, push through the burning pines, and defeat Cinderwyrm to seal the Ember Rift.",
      side: { id: "capture2", name: "Capture 2 wild monsters", need: 2, reward: "heal" },
      boss: "cinderwyrm"
    },
    2: {
      id: 2,
      name: "The Mistbound Coast",
      quest: "Cross the Rising Tide",
      blurb: "Sea mist and charged squalls have flooded the coastal cliffs, driving the shoreline creatures into a frenzy. Rally your evolved squad, cross the mistbound coves, and defeat Tidaltalon to reach the Sunken Citadel.",
      side: { id: "capture2", name: "Capture 2 coastal monsters", need: 2, reward: "heal" },
      boss: "tidaltalon"
    },
    3: {
      id: 3,
      name: "The Sunken Citadel",
      quest: "Silence the Tempest Core",
      blurb: "Beyond the coast lies a drowned storm-citadel where an ancient core is overloading the sea and sky beasts. Ascend the flooded causeway and defeat Tempestus to silence the core.",
      side: { id: "elite1", name: "Defeat an Elite Guardian", need: 1, reward: "relic" },
      boss: "tempestus"
    }
  };
  const SHARED_STARTER_DECK = [
    "step", "step", "dash", "guard", "guard", "capture_seal", "capture_seal", "capture_seal", "tag_strike", "rally"
  ];

  const PICKUPS = {
    potion: { id: "potion", name: "Health Potion", text: "Heals the monster that steps onto it for 8 HP." },
    crystal: { id: "crystal", name: "Energy Crystal", text: "Grants +1 Energy this turn." },
    berry: { id: "berry", name: "Capture Berry", text: "Capture Seal odds +20% for the rest of the turn." }
  };

  const CACHES = {
    vines: { id: "vines", name: "Tangled Vines", hp: 12, weak: "ember", text: "A breakable vine wall. Ember hits deal bonus damage." },
    crystal: { id: "crystal", name: "Cracked Crystal", hp: 14, text: "A brittle crystal cache." },
    cage: { id: "cage", name: "Sealed Cage", hp: 16, text: "A sealed cage. Smash it to free what is inside." },
    barnacle: { id: "barnacle", name: "Barnacle Wall", hp: 14, weak: "ember", text: "A breakable barnacle wall. Ember hits deal bonus damage." },
    rune: { id: "rune", name: "Storm Rune", hp: 15, text: "A cracked storm rune cache." },
    vault: { id: "vault", name: "Drowned Vault", hp: 17, text: "A sealed vault. Smash it to free what is inside." },
    driftwood: { id: "driftwood", name: "Driftwood Snag", hp: 13, weak: "ember", text: "A breakable driftwood snag. Ember hits deal bonus damage." },
    shellcache: { id: "shellcache", name: "Tide Shell", hp: 14, text: "A brittle tide-shell cache." },
    tidecrate: { id: "tidecrate", name: "Coastal Crate", hp: 16, text: "A sealed coastal crate. Smash it to free what is inside." }
  };

  function cardElement(card) {
    if (!card || card.owner === "shared" || !card.element) return null;
    return card.element;
  }

  function roleName(archetype) {
    if (archetype === "tank") return "Tank";
    if (archetype === "agile") return "Agile";
    return "Striker";
  }

  const STATUS_INFO = {
    burn: { name: "Burn", text: "Takes 2 damage at end of turn." },
    chill: { name: "Chill", text: "Moves 1 fewer tile." },
    shock: { name: "Shock", text: "Next hit against it deals +3." },
    blight: { name: "Blight", text: "Deals 2 less damage." },
    wet: { name: "Wet", text: "Soaked by Tide. Shock can Conduct." },
    vulnerable: { name: "Vulnerable", text: "Takes 4 extra damage from the next hit." },
    thorns: { name: "Thorns", text: "Melee attackers take 3 damage." },
    stun: { name: "Stun", text: "Skips the next action." }
  };

  const COMBOS = [
    { id: "electroshock", name: "Electroshock", text: "Wet plus a Storm attack deals +6 and stuns the target." },
    { id: "wildfire", name: "Wildfire", text: "Burn plus a Thorn attack deals +5 and splashes 4 Ember damage to adjacent foes." },
    { id: "eclipse", name: "Eclipse Drain", text: "A Shadow attack on a Burning or Wet foe deals +4 and heals the attacker for 4." },
    { id: "shatter", name: "Shatter", text: "Chill plus Shock deals bonus damage and applies Vulnerable." },
    { id: "conduct", name: "Conduct", text: "Wet or Tide plus Shock chains damage to a nearby foe." },
    { id: "flank", name: "Flank", text: "Hitting a foe beside another squad monster deals +30% damage, at least +2." }
  ];

  const TERRAIN = {
    plain: { name: "Open ground", text: "No special effect." },
    high: { name: "High Ground", text: "+20% attack damage while standing here." },
    water: { name: "Tidal Pool", text: "+20% Tide and Storm damage. Standing here applies Wet." },
    vent: { name: "Ember Vent", text: "+20% Ember damage. Non-Ember units ending a turn here take Burn damage." },
    thicket: { name: "Thorn Thicket", text: "+20% Thorn damage. Gain 3 armour at the end of the turn." },
    grass: { name: "Tall grass", text: "Capture odds rise. Thorn allies heal." },
    pillar: { name: "Stone pillar", text: "Blocks movement and line attacks." }
  };

  const EVOLINES = {
    sparkmite: { next: "zapnewt", level: 3, hp: 10, atk: 2 },
    zapnewt: { next: "sparkeel", level: 5, hp: 12, atk: 3 },
    pebblit: { next: "shellcub", level: 3, hp: 10, atk: 2 },
    shellcub: { next: "coralguard", level: 5, hp: 12, atk: 3 },
    gloomcap: { next: "fogkit", level: 3, hp: 8, atk: 2 },
    fogkit: { next: "mistwisp", level: 5, hp: 10, atk: 3 },
    ashwing: { next: "cindercrab", level: 3, hp: 10, atk: 2 },
    cindercrab: { next: "scorchbeetle", level: 5, hp: 12, atk: 3 },
    voltkite: { next: "breezekit", level: 3, hp: 8, atk: 2 },
    breezekit: { next: "galefinch", level: 5, hp: 10, atk: 3 },
    dewling: { next: "reefstalker", level: 3, hp: 12, atk: 3 },
    reefstalker: { next: "abyssalmaw", level: 5, hp: 12, atk: 3 },
    mossback: { next: "stormram", level: 3, hp: 12, atk: 2 },
    stormram: { next: "voltcolossus", level: 5, hp: 12, atk: 3 }
  };

  const PERKS = {
    ember_crest: { id: "ember_crest", name: "Ember Crest", act: 1, text: "Ember attacks deal +1 damage." },
    tide_compass: { id: "tide_compass", name: "Tide Compass", act: 2, text: "Capture odds +8%." },
    tempest_crown: { id: "tempest_crown", name: "Tempest Crown", act: 3, text: "Start each fight with 1 extra energy." }
  };

  const PEDIA_GROUPS = [
    { title: "Act 1 · Tier 1", ids: ["cinderkit", "ripplet", "brambling", "sparkmite", "pebblit", "gloomcap", "frostling", "ashwing", "mossback", "voltkite", "dewling"] },
    { title: "Act 2 · Tier 2", ids: ["flarelynx", "crestfin", "briarbuck", "zapnewt", "shellcub", "fogkit", "cindercrab", "breezekit"] },
    { title: "Act 3 · Tier 3", ids: ["pyrofang", "tidereign", "thornwarden", "sparkeel", "coralguard", "mistwisp", "scorchbeetle", "galefinch"] },
    { title: "Elites and Bosses", ids: ["boulderkin", "nightshade", "reefstalker", "stormram", "abyssalmaw", "voltcolossus", "cinderwyrm", "tidaltalon", "tempestus"] }
  ];

  global.WBData = {
    ELEMENTS, CHART, CARDS, MONSTERS, RELICS, STARTERS, WILD_POOL, ELITE_POOL,
    ACT2_WILD_POOL, ACT2_ELITE_POOL, ACT3_WILD_POOL, ACT3_ELITE_POOL, EVOLUTIONS, ACTS,
    SHARED_STARTER_DECK, STATUS_INFO, COMBOS, PICKUPS, CACHES, TERRAIN, EVOLINES, PERKS, PEDIA_GROUPS, matchup, cardElement, roleName
  };
})(window);
