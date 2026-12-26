// Wheel of Fate: satu efek diroll saat game mulai dan berlaku untuk semua pemain.

const BASE_RULES = {
  goBonusMultiplier: 1,
  startingTokensMultiplier: 1,
  priceMultiplier: 1,
  buildCostMultiplier: 1,
  rentMultiplier: 1,
  taxMultiplier: 1,
  upgradesPerTurn: 1,
  jailFine: 300,
  quizTimeMs: 10000,
  startingJailCards: 0,
  noMortgage: false,
  goldOnly: false
};

const FATE_EFFECTS = [
  {
    id: 'bull_market',
    name: 'Bull Market',
    desc: 'Bonus lewat DEPLOY jadi 2x lipat.',
    accent: '#15803D',
    rules: { goBonusMultiplier: 2 }
  },
  {
    id: 'gold_rush',
    name: 'Gold Rush',
    desc: 'Semua kartu Deploy di game ini tingkat Emas.',
    accent: '#854D0E',
    rules: { goldOnly: true }
  },
  {
    id: 'flash_sale',
    name: 'Flash Sale',
    desc: 'Harga semua properti diskon 25%.',
    accent: '#B45309',
    rules: { priceMultiplier: 0.75 }
  },
  {
    id: 'docker_cache',
    name: 'Docker Cache',
    desc: 'Biaya Container dan Data Center diskon 50%.',
    accent: '#1D4ED8',
    rules: { buildCostMultiplier: 0.5 }
  },
  {
    id: 'traffic_spike',
    name: 'Traffic Spike',
    desc: 'Semua sewa naik 1,5x.',
    accent: '#B91C1C',
    rules: { rentMultiplier: 1.5 }
  },
  {
    id: 'open_source',
    name: 'Open Source',
    desc: 'Sewa diskon 50%, tetapi pajak 2x lipat.',
    accent: '#047857',
    rules: { rentMultiplier: 0.5, taxMultiplier: 2 }
  },
  {
    id: 'hot_reload',
    name: 'Hot Reload',
    desc: 'Boleh upgrade 2 tingkat dalam satu giliran.',
    accent: '#C2410C',
    rules: { upgradesPerTurn: 2 }
  },
  {
    id: 'legacy_code',
    name: 'Legacy Code',
    desc: 'Properti tidak bisa digadaikan.',
    accent: '#57534E',
    rules: { noMortgage: true }
  }
];

function getFate(id) {
  return FATE_EFFECTS.find(f => f.id === id) || null;
}

function getRules(fateId) {
  return { ...BASE_RULES, ...(getFate(fateId)?.rules || {}) };
}

// Terapkan pengali efek ke salinan data petak, sehingga engine dan tampilan memakai angka yang sama.
function applyFateToTiles(tiles, fateId) {
  const rules = getRules(fateId);
  const scale = (value, multiplier) => Math.round(value * multiplier);

  return tiles.map(tile => {
    const next = { ...tile };
    if (tile.price) next.price = scale(tile.price, rules.priceMultiplier);
    if (tile.buildCost) next.buildCost = scale(tile.buildCost, rules.buildCostMultiplier);
    if (tile.rent) next.rent = tile.rent.map(r => scale(r, rules.rentMultiplier));
    if (tile.amount) {
      next.amount = scale(tile.amount, rules.taxMultiplier);
      next.description = tile.description.replace(`Bayar ${tile.amount}`, `Bayar ${next.amount}`);
    }
    if (tile.type === 'go') {
      next.description = tile.description.replace('+200', `+${200 * rules.goBonusMultiplier}`);
    }
    return next;
  });
}

module.exports = { FATE_EFFECTS, getFate, getRules, applyFateToTiles };
