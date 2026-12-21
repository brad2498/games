/* Pixel-art monster sprites and map node icons for Wildbound. */
(function (global) {
  const SPRITE_IDS = [
    "cinderkit", "ripplet", "brambling", "sparkmite", "pebblit", "gloomcap",
    "frostling", "ashwing", "mossback", "voltkite", "dewling", "boulderkin",
    "nightshade", "cinderwyrm",
    "flarelynx", "crestfin", "briarbuck",
    "zapnewt", "shellcub", "fogkit", "cindercrab", "breezekit",
    "reefstalker", "stormram", "tidaltalon",
    "pyrofang", "tidereign", "thornwarden",
    "sparkeel", "coralguard", "mistwisp", "scorchbeetle", "galefinch",
    "abyssalmaw", "voltcolossus", "tempestus"
  ];

  function spriteSrc(id) {
    return "assets/sprites/" + id + ".png";
  }

  function creature(id, opts) {
    opts = opts || {};
    const face = opts.face === "left" ? "left" : "right";
    const scale = opts.scale || "";
    const name = (global.WBData && global.WBData.MONSTERS[id] && global.WBData.MONSTERS[id].name) || id;
    const cls = ["creature-sprite"];
    if (face === "left") cls.push("face-left");
    if (scale === "elite") cls.push("scale-elite");
    if (scale === "boss") cls.push("scale-boss");
    if (scale === "evolved" || id === "pyrofang") cls.push("scale-evolved");
    if (id === "pyrofang") cls.push("scale-pyrofang");
    return (
      '<img class="' + cls.join(" ") + '" src="' + spriteSrc(id) + '" alt="' + name +
      '" width="256" height="256" decoding="async" data-sprite="' + id +
      '" onerror="this.classList.add(\'missing\')">'
    );
  }

  function pickupIcon(kind) {
    const icons = {
      potion: '<svg class="board-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="3" fill="#d8efe0"/><path d="M8 7h8l2 12H6z" fill="#d45454"/><rect x="10" y="11" width="4" height="5" fill="#f0c0c0"/></svg>',
      crystal: '<svg class="board-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l7 8-7 12L5 10z" fill="#7ad0ea"/><path d="M12 6l3 4-3 7-3-7z" fill="#e8fbff"/></svg>',
      berry: '<svg class="board-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="7" fill="#c44878"/><circle cx="10" cy="11" r="2" fill="#f0a0c0"/><path d="M12 6c2-3 5-3 6-1" stroke="#5aaa58" fill="none" stroke-width="2"/></svg>'
    };
    return icons[kind] || icons.potion;
  }

  function cacheIcon(kind) {
    const icons = {
      vines: '<svg class="board-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20c2-8 4-4 6-12 2 6 4 2 8 10" stroke="#5aaa58" fill="none" stroke-width="2.4"/><path d="M4 16c4-2 6 2 10-2 3 3 5 1 6 3" stroke="#3d7a38" fill="none" stroke-width="2"/></svg>',
      crystal: '<svg class="board-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l6 7-6 11-6-11z" fill="#9ab0c8"/><path d="M12 7l2 3-2 6-2-6z" fill="#d8e4f0"/></svg>',
      cage: '<svg class="board-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="6" width="14" height="14" rx="1" fill="none" stroke="#d4b06a" stroke-width="2"/><path d="M8 6v14M12 6v14M16 6v14M5 11h14M5 16h14" stroke="#d4b06a" stroke-width="1.4"/></svg>',
      barnacle: '<svg class="board-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18c3-8 6-4 8-12 2 7 5 3 8 12" stroke="#3aa0c8" fill="none" stroke-width="2.4"/><circle cx="8" cy="16" r="2" fill="#7ad0ea"/><circle cx="15" cy="15" r="2.2" fill="#4a88a8"/></svg>',
      rune: '<svg class="board-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l6 7-6 11-6-11z" fill="#5a78b0"/><path d="M12 7l2 3-2 6-2-6z" fill="#d8e8ff"/></svg>',
      vault: '<svg class="board-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="6" width="14" height="14" rx="1" fill="none" stroke="#7ad0ea" stroke-width="2"/><path d="M8 6v14M12 6v14M16 6v14M5 11h14M5 16h14" stroke="#7ad0ea" stroke-width="1.4"/></svg>',
      driftwood: '<svg class="board-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16c4-2 6 2 10-1 3 3 5 1 6 2" stroke="#8aa0a8" fill="none" stroke-width="2.4"/><path d="M6 12c3 1 5-2 8 0" stroke="#5a7880" fill="none" stroke-width="2"/></svg>',
      shellcache: '<svg class="board-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4c6 2 8 8 6 14H6C4 12 6 6 12 4z" fill="#7ab8c8"/><path d="M12 7v11M8 10c2 1 6 1 8 0" stroke="#e8fbff" fill="none" stroke-width="1.4"/></svg>',
      tidecrate: '<svg class="board-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="7" width="14" height="12" rx="1" fill="none" stroke="#7ab8c8" stroke-width="2"/><path d="M5 12h14M12 7v12" stroke="#7ab8c8" stroke-width="1.4"/></svg>'
    };
    return icons[kind] || icons.vines;
  }

  function nodeIcon(type) {
    const icons = {
      battle: '<svg viewBox="0 0 24 24" class="node-svg"><path d="M4 20l8-16 8 16H4z" fill="#d4b06a"/><circle cx="12" cy="13" r="2" fill="#1a120c"/></svg>',
      elite: '<svg viewBox="0 0 24 24" class="node-svg"><path d="M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z" fill="#e07040"/></svg>',
      camp: '<svg viewBox="0 0 24 24" class="node-svg"><path d="M12 3c2 4 6 6 6 11a6 6 0 11-12 0c0-5 4-7 6-11z" fill="#e09040"/></svg>',
      shrine: '<svg viewBox="0 0 24 24" class="node-svg"><rect x="6" y="10" width="12" height="10" rx="1" fill="#b070c8"/><path d="M12 3l6 7H6z" fill="#d4b06a"/></svg>',
      boss: '<svg viewBox="0 0 24 24" class="node-svg"><path d="M4 18c2-8 6-12 8-14 2 2 6 6 8 14H4z" fill="#e05040"/><circle cx="9" cy="13" r="1.4" fill="#1a0804"/><circle cx="15" cy="13" r="1.4" fill="#1a0804"/></svg>'
    };
    return icons[type] || icons.battle;
  }

  function preload() {
    SPRITE_IDS.forEach((id) => {
      const img = new Image();
      img.src = spriteSrc(id);
    });
  }

  preload();

  global.WBArt = { creature, nodeIcon, pickupIcon, cacheIcon, spriteSrc, SPRITE_IDS };
})(window);
