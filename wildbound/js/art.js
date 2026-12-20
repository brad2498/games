/* Pixel-art monster sprites and map node icons for Wildbound. */
(function (global) {
  const SPRITE_IDS = [
    "cinderkit", "ripplet", "brambling", "sparkmite", "pebblit", "gloomcap",
    "frostling", "ashwing", "mossback", "voltkite", "dewling", "boulderkin",
    "nightshade", "cinderwyrm"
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
    return (
      '<img class="' + cls.join(" ") + '" src="' + spriteSrc(id) + '" alt="' + name +
      '" width="256" height="256" decoding="async" data-sprite="' + id +
      '" onerror="this.classList.add(\'missing\')">'
    );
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

  global.WBArt = { creature, nodeIcon, spriteSrc, SPRITE_IDS };
})(window);
