/* Original illustrated SVG creature art for every Wildbound monster. */
(function (global) {
  function wrap(inner, extra) {
    return (
      '<svg class="creature-svg" viewBox="0 0 80 80" aria-hidden="true">' +
      (extra || "") +
      inner +
      "</svg>"
    );
  }

  const ART = {
    cinderkit: wrap(
      '<ellipse cx="40" cy="70" rx="18" ry="4" fill="#0006"/>' +
      '<path d="M54 48c10-2 16-12 14-22-6 6-10 8-16 8 4-8 2-16-4-20 2 8-2 14-8 16" fill="#ff8a3a"/>' +
      '<path d="M56 46c8-4 12-12 10-18-4 4-8 6-12 6" fill="#ffd27a"/>' +
      '<ellipse cx="36" cy="46" rx="18" ry="14" fill="#d45a28"/>' +
      '<ellipse cx="36" cy="48" rx="14" ry="10" fill="#f08a48"/>' +
      '<circle cx="28" cy="32" r="11" fill="#e06830"/>' +
      '<path d="M18 28l-6-12 12 6z" fill="#c44820"/>' +
      '<path d="M34 24l4-12 6 12z" fill="#c44820"/>' +
      '<path d="M19 26l-3-7 7 3z" fill="#ffb070"/>' +
      '<circle cx="24" cy="32" r="2.2" fill="#1a100c"/>' +
      '<circle cx="32" cy="32" r="2.2" fill="#1a100c"/>' +
      '<circle cx="24.6" cy="31.4" r="0.7" fill="#fff"/>' +
      '<path d="M26 37c2 2 6 2 8 0" stroke="#6a2810" fill="none" stroke-width="1.4"/>' +
      '<ellipse cx="22" cy="56" rx="4" ry="3" fill="#c44820"/>' +
      '<ellipse cx="40" cy="57" rx="4" ry="3" fill="#c44820"/>'
    ),
    ripplet: wrap(
      '<ellipse cx="40" cy="70" rx="18" ry="4" fill="#0006"/>' +
      '<path d="M18 50c0-16 10-26 24-26s22 10 22 24c0 10-8 16-22 16S18 60 18 50z" fill="#2a88b0"/>' +
      '<ellipse cx="40" cy="50" rx="16" ry="12" fill="#4eb4d4"/>' +
      '<ellipse cx="40" cy="54" rx="10" ry="7" fill="#d8f4ff"/>' +
      '<path d="M28 28c4-10 16-12 22-4-6 2-10 6-12 12-4-4-8-6-10-8z" fill="#7ad0ea"/>' +
      '<circle cx="32" cy="42" r="2.4" fill="#102028"/>' +
      '<circle cx="46" cy="42" r="2.4" fill="#102028"/>' +
      '<circle cx="32.7" cy="41.3" r="0.7" fill="#fff"/>' +
      '<path d="M36 48c2 2 6 2 8 0" stroke="#1a5068" fill="none" stroke-width="1.4"/>' +
      '<ellipse cx="22" cy="52" rx="5" ry="3" fill="#3aa0c8"/>' +
      '<ellipse cx="58" cy="52" rx="5" ry="3" fill="#3aa0c8"/>'
    ),
    brambling: wrap(
      '<ellipse cx="40" cy="70" rx="18" ry="4" fill="#0006"/>' +
      '<path d="M22 50c0-4 4-8 8-8l4-10 4 8 6-12 4 12 6-8 4 10c6 0 10 4 10 10 0 10-10 16-23 16S22 60 22 50z" fill="#3d7a38"/>' +
      '<path d="M30 34l3-12 3 10 5-14 4 14 5-10 3 12" fill="#6cbc58"/>' +
      '<ellipse cx="40" cy="50" rx="16" ry="12" fill="#5a9a48"/>' +
      '<ellipse cx="40" cy="54" rx="10" ry="7" fill="#d8e8b0"/>' +
      '<circle cx="33" cy="46" r="2.3" fill="#1a2010"/>' +
      '<circle cx="46" cy="46" r="2.3" fill="#1a2010"/>' +
      '<path d="M36 52c2 2 6 2 8 0" stroke="#2a4a20" fill="none" stroke-width="1.4"/>' +
      '<circle cx="24" cy="40" r="3" fill="#c44848"/>' +
      '<circle cx="56" cy="38" r="2.4" fill="#e0c040"/>'
    ),
    sparkmite: wrap(
      '<ellipse cx="40" cy="70" rx="16" ry="4" fill="#0006"/>' +
      '<ellipse cx="40" cy="48" rx="16" ry="12" fill="#c8a020"/>' +
      '<ellipse cx="40" cy="48" rx="10" ry="8" fill="#f0d050"/>' +
      '<circle cx="40" cy="32" r="9" fill="#e0b830"/>' +
      '<path d="M32 26l-8-12M48 26l8-12" stroke="#f8e878" stroke-width="2"/>' +
      '<circle cx="24" cy="14" r="2.4" fill="#fff4a0"/>' +
      '<circle cx="56" cy="14" r="2.4" fill="#fff4a0"/>' +
      '<circle cx="36" cy="32" r="2" fill="#1a1408"/>' +
      '<circle cx="44" cy="32" r="2" fill="#1a1408"/>' +
      '<path d="M24 48h-10M56 48h10M26 56l-8 8M54 56l8 8" stroke="#8a7010" stroke-width="2"/>' +
      '<path d="M36 40l4 4 4-4" stroke="#6a5010" fill="none"/>'
    ),
    pebblit: wrap(
      '<ellipse cx="40" cy="70" rx="18" ry="4" fill="#0006"/>' +
      '<ellipse cx="40" cy="48" rx="20" ry="14" fill="#8a7a68"/>' +
      '<ellipse cx="40" cy="46" rx="16" ry="11" fill="#b0a090"/>' +
      '<path d="M28 42h8v6h-8zM40 40h10v8H40zM32 50h12v5H32z" fill="#9a8a78"/>' +
      '<circle cx="28" cy="50" r="7" fill="#c8b8a4"/>' +
      '<circle cx="26" cy="49" r="1.8" fill="#1a1410"/>' +
      '<circle cx="31" cy="49" r="1.8" fill="#1a1410"/>' +
      '<ellipse cx="22" cy="58" rx="4" ry="3" fill="#8a7a68"/>' +
      '<ellipse cx="50" cy="60" rx="5" ry="3" fill="#8a7a68"/>'
    ),
    gloomcap: wrap(
      '<ellipse cx="40" cy="70" rx="16" ry="4" fill="#0006"/>' +
      '<rect x="34" y="42" width="12" height="20" rx="4" fill="#d8c8b0"/>' +
      '<ellipse cx="40" cy="38" rx="22" ry="14" fill="#6a3888"/>' +
      '<ellipse cx="40" cy="36" rx="18" ry="10" fill="#9a58b8"/>' +
      '<circle cx="30" cy="34" r="3" fill="#d8a0e8"/>' +
      '<circle cx="46" cy="32" r="2.4" fill="#d8a0e8"/>' +
      '<circle cx="40" cy="40" r="2" fill="#d8a0e8"/>' +
      '<circle cx="36" cy="50" r="2" fill="#2a1830"/>' +
      '<circle cx="44" cy="50" r="2" fill="#2a1830"/>' +
      '<path d="M37 55c2 1.5 5 1.5 7 0" stroke="#5a4060" fill="none"/>'
    ),
    frostling: wrap(
      '<ellipse cx="40" cy="70" rx="14" ry="4" fill="#0006"/>' +
      '<path d="M40 12l14 18-6 8 10 8-18 22-18-22 10-8-6-8z" fill="#8ad0ea"/>' +
      '<path d="M40 18l8 12-4 6 6 6-10 14-10-14 6-6-4-6z" fill="#d8f4ff"/>' +
      '<circle cx="35" cy="40" r="2" fill="#183848"/>' +
      '<circle cx="45" cy="40" r="2" fill="#183848"/>' +
      '<path d="M36 46c2 2 6 2 8 0" stroke="#2a6880" fill="none"/>' +
      '<circle cx="40" cy="28" r="2" fill="#fff"/>'
    ),
    ashwing: wrap(
      '<ellipse cx="40" cy="70" rx="16" ry="4" fill="#0006"/>' +
      '<path d="M38 42c-16-4-26-16-22-24 10 4 16 10 22 18z" fill="#c45a30"/>' +
      '<path d="M42 42c16-4 26-16 22-24-10 4-16 10-22 18z" fill="#c45a30"/>' +
      '<path d="M38 42c-12-2-20-10-18-16 8 3 13 8 18 14z" fill="#f0a060"/>' +
      '<path d="M42 42c12-2 20-10 18-16-8 3-13 8-18 14z" fill="#f0a060"/>' +
      '<ellipse cx="40" cy="46" rx="8" ry="12" fill="#8a3a20"/>' +
      '<circle cx="40" cy="34" r="7" fill="#d46838"/>' +
      '<circle cx="37" cy="33" r="1.7" fill="#1a100c"/>' +
      '<circle cx="43" cy="33" r="1.7" fill="#1a100c"/>' +
      '<path d="M36 24l-4-8M44 24l4-8" stroke="#f0c080" stroke-width="1.6"/>'
    ),
    mossback: wrap(
      '<ellipse cx="40" cy="70" rx="20" ry="4" fill="#0006"/>' +
      '<ellipse cx="42" cy="50" rx="20" ry="13" fill="#4a6a38"/>' +
      '<ellipse cx="42" cy="46" rx="16" ry="10" fill="#6a8a48"/>' +
      '<circle cx="34" cy="42" r="4" fill="#88aa58"/>' +
      '<circle cx="46" cy="40" r="5" fill="#7a9a50"/>' +
      '<circle cx="40" cy="48" r="3.5" fill="#98b868"/>' +
      '<circle cx="24" cy="52" r="8" fill="#c8b888"/>' +
      '<circle cx="21" cy="51" r="1.8" fill="#1a1810"/>' +
      '<circle cx="27" cy="51" r="1.8" fill="#1a1810"/>' +
      '<ellipse cx="28" cy="62" rx="4" ry="3" fill="#4a6a38"/>' +
      '<ellipse cx="52" cy="62" rx="5" ry="3" fill="#4a6a38"/>'
    ),
    voltkite: wrap(
      '<ellipse cx="40" cy="70" rx="16" ry="4" fill="#0006"/>' +
      '<path d="M40 36c-18 2-28 12-26 20 10-4 18-8 26-10z" fill="#3a78b0"/>' +
      '<path d="M40 36c18 2 28 12 26 20-10-4-18-8-26-10z" fill="#3a78b0"/>' +
      '<path d="M40 38c-12 2-20 8-18 14 8-3 13-6 18-8z" fill="#e0c040"/>' +
      '<path d="M40 38c12 2 20 8 18 14-8-3-13-6-18-8z" fill="#e0c040"/>' +
      '<ellipse cx="40" cy="40" rx="8" ry="10" fill="#d8b030"/>' +
      '<circle cx="40" cy="28" r="7" fill="#f0d050"/>' +
      '<path d="M46 28l8 2-8 3z" fill="#e07040"/>' +
      '<circle cx="38" cy="27" r="1.8" fill="#1a1408"/>' +
      '<path d="M40 50l-4 12h8z" fill="#3a78b0"/>'
    ),
    dewling: wrap(
      '<ellipse cx="40" cy="70" rx="18" ry="4" fill="#0006"/>' +
      '<ellipse cx="40" cy="50" rx="18" ry="13" fill="#3a98a8"/>' +
      '<ellipse cx="40" cy="54" rx="12" ry="8" fill="#c8f0e8"/>' +
      '<circle cx="28" cy="36" r="8" fill="#4eb0c0"/>' +
      '<circle cx="52" cy="36" r="8" fill="#4eb0c0"/>' +
      '<circle cx="28" cy="36" r="4.5" fill="#e8fff8"/>' +
      '<circle cx="52" cy="36" r="4.5" fill="#e8fff8"/>' +
      '<circle cx="28" cy="36" r="2.2" fill="#102028"/>' +
      '<circle cx="52" cy="36" r="2.2" fill="#102028"/>' +
      '<path d="M34 50c3 3 9 3 12 0" stroke="#1a5860" fill="none" stroke-width="1.5"/>' +
      '<ellipse cx="22" cy="58" rx="5" ry="3" fill="#3a98a8"/>' +
      '<ellipse cx="58" cy="58" rx="5" ry="3" fill="#3a98a8"/>' +
      '<circle cx="40" cy="24" r="3" fill="#a8e8f0"/>'
    ),
    boulderkin: wrap(
      '<ellipse cx="40" cy="72" rx="20" ry="4" fill="#0006"/>' +
      '<path d="M22 58l4-22 10-10 16 2 10 12-2 20-16 8z" fill="#7a7064"/>' +
      '<path d="M28 40l8-8 12 2 6 8-4 10-16 2z" fill="#9a9084"/>' +
      '<rect x="30" y="44" width="8" height="5" rx="1" fill="#2a241c"/>' +
      '<rect x="44" y="44" width="8" height="5" rx="1" fill="#2a241c"/>' +
      '<rect x="32" y="45" width="4" height="3" fill="#e0c040"/>' +
      '<rect x="46" y="45" width="4" height="3" fill="#e0c040"/>' +
      '<path d="M18 50l-6 10 10-2zM62 48l8 10-10-2z" fill="#6a6058"/>' +
      '<path d="M34 56h14" stroke="#4a443c" stroke-width="2"/>'
    ),
    nightshade: wrap(
      '<ellipse cx="40" cy="70" rx="16" ry="4" fill="#0006"/>' +
      '<path d="M40 18c12 8 18 16 16 28-8-4-12-4-16-4s-8 0-16 4c-2-12 4-20 16-28z" fill="#4a2860"/>' +
      '<path d="M24 44c4 10 10 18 16 20 6-2 12-10 16-20-6 4-10 4-16 4s-10 0-16-4z" fill="#6a3880"/>' +
      '<circle cx="40" cy="40" r="10" fill="#2a1838"/>' +
      '<circle cx="36" cy="40" r="2.2" fill="#e0a0ff"/>' +
      '<circle cx="44" cy="40" r="2.2" fill="#e0a0ff"/>' +
      '<path d="M28 28c-8-2-12 4-10 10 6-4 10-6 14-6z" fill="#8a48a0"/>' +
      '<path d="M52 28c8-2 12 4 10 10-6-4-10-6-14-6z" fill="#8a48a0"/>' +
      '<circle cx="22" cy="22" r="3" fill="#c070d8"/>' +
      '<circle cx="58" cy="22" r="3" fill="#c070d8"/>'
    ),
    cinderwyrm: wrap(
      '<ellipse cx="40" cy="72" rx="22" ry="4" fill="#0006"/>' +
      '<path d="M18 52c4-18 16-28 28-24 8 2 12 10 10 18 8 2 12 8 8 14-10-4-16-2-22 2-10-6-18-6-24-10z" fill="#b83820"/>' +
      '<path d="M28 48c6-10 16-14 24-10 2 6-2 12-8 14-8 0-14-2-16-4z" fill="#e06030"/>' +
      '<path d="M50 28c8-10 16-12 20-6-6 2-10 6-12 12z" fill="#ff8a3a"/>' +
      '<circle cx="54" cy="34" r="8" fill="#d44828"/>' +
      '<path d="M60 32l10-2-8 6z" fill="#f0a050"/>' +
      '<circle cx="56" cy="33" r="2" fill="#1a0804"/>' +
      '<circle cx="56.6" cy="32.4" r="0.6" fill="#fff"/>' +
      '<path d="M22 56c8 6 20 8 30 2" stroke="#7a2010" fill="none" stroke-width="3"/>' +
      '<path d="M34 22l-2-10 8 6 6-10 2 12" fill="#ffb050"/>'
    )
  };

  function creature(id) {
    return ART[id] || wrap('<circle cx="40" cy="40" r="16" fill="#666"/>');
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

  global.WBArt = { creature, nodeIcon, ART };
})(window);
