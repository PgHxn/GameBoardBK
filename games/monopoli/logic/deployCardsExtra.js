// 30 Kartu Deploy tambahan (10 per tingkat). Digabung ke daftar utama oleh deployCards.js.
module.exports = ({ ANY, PRE, FREE, MAX_HAND, COLOR_GROUPS, drain, resolveOpponent, opponentsOf, getCardDef }) => {
  const d = (id, tier, name, desc, target, phases, when, extra = {}) => ({ id, tier, name, desc, target, phases, when, ...extra });
  const NOJAIL = { noJail: true };
  const KAPAN = 'Kapan saja';
  const BEBAS = 'Sebelum / sesudah roll';

  const defs = [
    d('spam_mail', 'blue', 'Spam Mail', '1 lawan bayar 50 TKN ke kamu.', 'opponent', ANY, KAPAN),
    d('bandwidth_fee', 'blue', 'Bandwidth Fee', 'Semua lawan bayar 30 TKN ke Coffee Pot.', 'none', ANY, KAPAN),
    d('coffee_sip', 'blue', 'Coffee Sip', 'Ambil setengah isi Coffee Pot.', 'none', ANY, KAPAN),
    d('debug_log', 'blue', 'Debug Log', 'Dapat 20 TKN per properti milikmu.', 'none', ANY, KAPAN),
    d('ping_balik', 'blue', 'Ping Balik', 'Mundur 1 petak dan kena efek petak itu.', 'none', FREE, BEBAS, NOJAIL),
    d('fast_forward', 'blue', 'Fast Forward', 'Maju 2 petak tanpa dadu, lalu tetap boleh roll.', 'none', PRE, 'Sebelum roll', NOJAIL),
    d('overclock', 'blue', 'Overclock', 'Sewa 1 propertimu +50% sampai giliranmu berikutnya.', 'own_property', ANY, KAPAN),
    d('lag_spike', 'blue', 'Lag Spike', 'Total dadu 1 lawan -2 di giliran berikutnya.', 'opponent', ANY, KAPAN),
    d('bug_report', 'blue', 'Bug Report', '1 lawan bayar 25 TKN per Container miliknya (maks 100).', 'opponent', ANY, KAPAN),
    d('gacha_token', 'blue', 'Gacha Token', 'Dapat acak 0 sampai 200 TKN.', 'none', ANY, KAPAN),

    d('phishing', 'purple', 'Phishing', 'Curi 100 TKN dari 1 lawan.', 'opponent', ANY, KAPAN),
    d('data_leak', 'purple', 'Data Leak', 'Buang kartu terbaik 1 lawan, dan kamu dapat 100 TKN.', 'opponent', ANY, KAPAN),
    d('downgrade_paksa', 'purple', 'Downgrade Paksa', 'Turunkan 1 Container milik lawan. Dia dapat refund setengah.', 'opp_built', ANY, KAPAN),
    d('ping_of_death', 'purple', 'Ping of Death', '1 lawan masuk Debug Room.', 'opponent', ANY, KAPAN),
    d('admin_override', 'purple', 'Admin Override', 'Pindah ke petak mana pun. Lewat DEPLOY tetap dapat bonus.', 'any_tile', FREE, BEBAS, NOJAIL),
    d('audit_pajak', 'purple', 'Audit Pajak', '1 lawan bayar 15 TKN per properti miliknya.', 'opponent', ANY, KAPAN),
    d('deadline', 'purple', 'Deadline', '1 lawan tidak bisa beli atau bangun di giliran berikutnya.', 'opponent', ANY, KAPAN),
    d('double_commit', 'purple', 'Double Commit', 'Sewa berikutnya yang kamu terima x2 (sekali pakai).', 'none', ANY, KAPAN),
    d('card_sniffer', 'purple', 'Card Sniffer', 'Curi 1 kartu acak dari tangan lawan.', 'opponent', ANY, KAPAN),
    d('flash_loan', 'purple', 'Flash Loan', 'Dapat +300 TKN, bayar 360 TKN setelah 3 giliranmu.', 'none', ANY, KAPAN),

    d('sql_injection', 'gold', 'SQL Injection', 'Curi 20% saldo 1 lawan (maks 400 TKN).', 'opponent', ANY, KAPAN),
    d('ddos_massal', 'gold', 'DDoS Massal', 'Semua lawan bayar 150 TKN ke Coffee Pot.', 'none', ANY, KAPAN),
    d('wipe_server', 'gold', 'Wipe Server', 'Hapus semua Container di 1 properti lawan.', 'opp_built', ANY, KAPAN),
    d('swap_repo', 'gold', 'Swap Repo', 'Tukar 1 propertimu dengan 1 properti lawan (tanpa Container, tidak digadai).', 'swap_repo', ANY, KAPAN),
    d('swap_port', 'gold', 'Swap Port', 'Tukar posisi dengan 1 lawan. Kamu kena efek petaknya sekarang, dia kena efek petak barunya sebelum roll (jebakan).', 'opponent', FREE, BEBAS, NOJAIL),
    d('vendor_lock', 'gold', 'Vendor Lock', '1 lawan bayar sewa x1,5 sampai giliranmu berikutnya.', 'opponent', ANY, KAPAN),
    d('free_tier', 'gold', 'Free Tier', 'Beli 1 properti kosong mana pun dengan harga 50%.', 'free_property', ANY, KAPAN),
    d('auto_scaling', 'gold', 'Auto Scaling', '+1 Container gratis di 2 propertimu.', 'auto_scaling', ANY, KAPAN),
    d('kill_process', 'gold', 'Kill Process', 'Buang semua kartu 1 lawan.', 'opponent', ANY, KAPAN),
    d('all_in', 'gold', 'All In', 'Peluang 50%: saldo jadi x2. Peluang 50%: saldo jadi setengah.', 'none', ANY, KAPAN)
  ];

  const done = detail => ({ ok: true, detail });
  const fail = error => ({ ok: false, error });
  const TIER_RANK = { blue: 1, purple: 2, gold: 3 };

  // Bungkus efek yang butuh target lawan.
  const vs = fn => (e, p, c, pl) => {
    const r = resolveOpponent(e, p, pl);
    return r.error ? fail(r.error) : fn(e, p, c, pl, r.target);
  };
  const steal = (e, p, c, target, amount) => {
    const paid = drain(e, target, amount, `Kartu ${c.name} dari ${p.name}`, false);
    if (paid > 0) e.changeTokens(p, paid, `Kartu ${c.name}: dari ${target.name}`);
    return paid;
  };
  const propsOf = (e, player) => e.tiles.filter(t => e.state.properties[t.id]?.ownerId === player.id);
  const tileAndProp = (e, id) => ({ tile: e.tiles[Number(id)], prop: e.state.properties[Number(id)] });
  const oppBuilt = (e, p, id) => {
    const { tile, prop } = tileAndProp(e, id);
    if (!tile || !prop || !prop.ownerId || prop.ownerId === p.id || prop.level <= 0) return null;
    return { tile, prop, owner: e.getPlayer(prop.ownerId) };
  };
  const addContainer = (e, p, id) => {
    const { tile, prop } = tileAndProp(e, id);
    return Boolean(tile && prop && tile.type === 'property' && prop.ownerId === p.id && !prop.mortgaged && prop.level < 5);
  };

  const effects = {
    spam_mail: vs((e, p, c, pl, t) => done(`${t.name} membayar ${steal(e, p, c, t, 50)} TKN ke ${p.name}.`)),
    phishing: vs((e, p, c, pl, t) => done(`${steal(e, p, c, t, 100)} TKN dicuri dari ${t.name}.`)),
    sql_injection: vs((e, p, c, pl, t) => done(`${steal(e, p, c, t, Math.min(400, Math.floor(Math.max(0, t.tokens) * 0.2)))} TKN dicuri dari ${t.name}.`)),

    bandwidth_fee: (e, p, c) => done(`Lawan membayar total ${opponentsOf(e, p).reduce((s, o) => s + drain(e, o, 30, `Kartu ${c.name}`), 0)} TKN.`),
    ddos_massal: (e, p, c) => done(`Lawan membayar total ${opponentsOf(e, p).reduce((s, o) => s + drain(e, o, 150, `Kartu ${c.name}`), 0)} TKN.`),
    bug_report: vs((e, p, c, pl, t) => {
      const count = propsOf(e, t).reduce((s, tile) => s + e.state.properties[tile.id].level, 0);
      if (!count) return fail(`${t.name} belum punya Container.`);
      return done(`${t.name} membayar ${drain(e, t, Math.min(100, count * 25), `Kartu ${c.name}`)} TKN.`);
    }),
    audit_pajak: vs((e, p, c, pl, t) => {
      const count = propsOf(e, t).length;
      if (!count) return fail(`${t.name} belum punya properti.`);
      return done(`${t.name} membayar ${drain(e, t, count * 15, `Kartu ${c.name}`)} TKN.`);
    }),
    coffee_sip: (e, p, c) => {
      const amount = Math.floor(e.state.coffeePot / 2);
      if (amount <= 0) return fail('Coffee Pot kosong.');
      e.state.coffeePot -= amount;
      e.changeTokens(p, amount, `Kartu ${c.name}`);
      return done(`+${amount} TKN dari Coffee Pot.`);
    },
    debug_log: (e, p, c) => {
      const amount = propsOf(e, p).length * 20;
      if (!amount) return fail('Kamu belum punya properti.');
      e.changeTokens(p, amount, `Kartu ${c.name}`);
      return done(`+${amount} TKN.`);
    },
    gacha_token: (e, p, c) => {
      const amount = Math.floor(Math.random() * 201);
      e.changeTokens(p, amount, `Kartu ${c.name}`);
      return done(`Gacha keluar ${amount} TKN.`);
    },
    all_in: (e, p, c) => {
      if (p.tokens <= 0) return fail('Saldo harus lebih dari 0.');
      const win = Math.random() < 0.5;
      const delta = win ? p.tokens : -Math.ceil(p.tokens / 2);
      e.changeTokens(p, delta, `Kartu ${c.name}`);
      return done(win ? `MENANG! Saldo jadi x2 (+${delta} TKN).` : `KALAH! Saldo jadi setengah (${delta} TKN).`);
    },
    flash_loan: (e, p, c) => {
      e.changeTokens(p, 300, `Kartu ${c.name}: pinjaman`);
      p.loans.push({ turnsLeft: 3, amount: 360 });
      return done('+300 TKN. Tagihan 360 TKN jatuh tempo setelah 3 giliran.');
    },

    ping_balik: (e, p) => { e.moveSelf(p, () => e.movePlayerSteps(p, -1, true, true)); return done(`Mundur ke ${e.tiles[p.position].name}.`); },
    fast_forward: (e, p) => { e.moveSelf(p, () => e.movePlayerSteps(p, 2, true, true)); return done(`Maju ke ${e.tiles[p.position].name}. Masih boleh roll.`); },
    admin_override: (e, p, c, pl) => {
      const id = Number(pl.tileId);
      if (!e.tiles[id] || id === p.position) return fail('Pilih petak tujuan lain.');
      e.moveSelf(p, () => e.movePlayerTo(p, id, true, true));
      return done(`Pindah ke ${e.tiles[id].name}.`);
    },
    swap_port: vs((e, p, c, pl, t) => {
      if (t.inJail) return fail(`${t.name} sedang di Debug Room.`);
      const mine = p.position;
      const theirs = t.position;
      if (mine === theirs) return fail('Posisi kalian sama, tidak ada yang ditukar.');
      e.teleport(t, mine);
      t.pendingLanding = true;
      e.moveSelf(p, () => { e.teleport(p, theirs); e.resolveLanding(p); });
      return done(`Posisi ditukar dengan ${t.name}. ${t.name} kena efek ${e.tiles[mine].name} sebelum roll.`);
    }),

    overclock: (e, p, c, pl) => {
      const { tile, prop } = tileAndProp(e, pl.tileId);
      if (!tile || !prop || prop.ownerId !== p.id || prop.mortgaged) return fail('Pilih propertimu yang tidak digadai.');
      if (prop.overclocked) return fail('Properti itu sudah di-overclock.');
      prop.overclocked = true;
      return done(`Sewa ${tile.name} +50% sampai giliranmu berikutnya.`);
    },
    lag_spike: vs((e, p, c, pl, t) => { t.diceDebuff = -2; return done(`Total dadu ${t.name} -2 di giliran berikutnya.`); }),
    deadline: vs((e, p, c, pl, t) => { t.deadline = true; return done(`${t.name} tidak bisa beli atau bangun di giliran berikutnya.`); }),
    double_commit: (e, p) => {
      if (p.doubleRent) return fail('Double Commit masih aktif.');
      p.doubleRent = true;
      return done('Sewa berikutnya yang kamu terima x2.');
    },
    vendor_lock: vs((e, p, c, pl, t) => { t.vendorLockBy = p.id; return done(`${t.name} bayar sewa x1,5 sampai giliran ${p.name} berikutnya.`); }),
    ping_of_death: vs((e, p, c, pl, t) => {
      if (t.inJail) return fail(`${t.name} sudah di Debug Room.`);
      const shielded = t.jailFreeCards > 0;
      e.jailOpponent(t, `${c.name} dari ${p.name}`);
      return done(shielded ? `${t.name} menangkis dengan Shield.` : `${t.name} masuk Debug Room.`);
    }),

    data_leak: vs((e, p, c, pl, t) => {
      if (!t.cards.length) return fail(`${t.name} tidak punya kartu.`);
      const best = [...t.cards].sort((a, b) => TIER_RANK[b.tier] - TIER_RANK[a.tier])[0];
      t.cards = t.cards.filter(x => x.uid !== best.uid);
      e.changeTokens(p, 100, `Kartu ${c.name}`);
      return done(`${getCardDef(best.id).name} milik ${t.name} dibuang, +100 TKN.`);
    }),
    card_sniffer: vs((e, p, c, pl, t) => {
      if (!t.cards.length) return fail(`${t.name} tidak punya kartu.`);
      const [card] = t.cards.splice(Math.floor(Math.random() * t.cards.length), 1);
      p.cards.push(card);
      return done(`1 kartu dicuri dari ${t.name}.`);
    }),
    kill_process: vs((e, p, c, pl, t) => {
      if (!t.cards.length) return fail(`${t.name} tidak punya kartu.`);
      const n = t.cards.length;
      t.cards = [];
      return done(`${n} kartu milik ${t.name} dibuang.`);
    }),

    downgrade_paksa: (e, p, c, pl) => {
      const x = oppBuilt(e, p, pl.tileId);
      if (!x) return fail('Pilih properti lawan yang punya Container.');
      x.prop.level -= 1;
      e.changeTokens(x.owner, Math.floor(x.tile.buildCost / 2), `Kartu ${c.name}: refund ${x.tile.name}`);
      return done(`1 Container di ${x.tile.name} milik ${x.owner.name} diturunkan.`);
    },
    wipe_server: (e, p, c, pl) => {
      const x = oppBuilt(e, p, pl.tileId);
      if (!x) return fail('Pilih properti lawan yang punya Container.');
      x.prop.level = 0;
      return done(`Semua Container di ${x.tile.name} milik ${x.owner.name} dihapus.`);
    },
    swap_repo: (e, p, c, pl) => {
      const mine = tileAndProp(e, pl.tileId);
      const theirs = tileAndProp(e, pl.tileId2);
      const plain = x => x.prop && x.prop.level === 0 && !x.prop.mortgaged;
      if (!plain(mine) || !plain(theirs) || mine.prop.ownerId !== p.id || !theirs.prop.ownerId || theirs.prop.ownerId === p.id) {
        return fail('Pilih 1 propertimu dan 1 properti lawan yang tanpa Container dan tidak digadai.');
      }
      const owner = e.getPlayer(theirs.prop.ownerId);
      mine.prop.ownerId = owner.id;
      theirs.prop.ownerId = p.id;
      mine.prop.overclocked = theirs.prop.overclocked = false;
      return done(`${mine.tile.name} ditukar dengan ${theirs.tile.name} milik ${owner.name}.`);
    },
    free_tier: (e, p, c, pl) => {
      const { tile, prop } = tileAndProp(e, pl.tileId);
      if (!tile || !prop || prop.ownerId) return fail('Pilih properti yang belum dimiliki.');
      if (p.deadline) return fail('Kamu kena Deadline: tidak bisa membeli.');
      const price = Math.ceil(tile.price / 2);
      if (p.tokens < price) return fail(`Token tidak cukup (butuh ${price} TKN).`);
      e.changeTokens(p, -price, `Kartu ${c.name}: beli ${tile.name}`);
      prop.ownerId = p.id;
      prop.level = 0;
      prop.mortgaged = false;
      // Kalau yang dibeli adalah petak yang sedang ditawarkan, tutup penawarannya.
      if (e.state.phase === 'buy_decision' && p.position === tile.id) e.endBuyPhase();
      return done(`${tile.name} dibeli seharga ${price} TKN.`);
    },
    auto_scaling: (e, p, c, pl) => {
      if (p.deadline) return fail('Kamu kena Deadline: tidak bisa membangun.');
      const ids = [...new Set([pl.tileId, pl.tileId2].filter(v => v !== undefined && v !== null).map(Number))];
      const possible = e.tiles.filter(t => addContainer(e, p, t.id)).length;
      if (!possible) return fail('Tidak ada propertimu yang bisa ditambah Container.');
      if (ids.length !== Math.min(2, possible) || !ids.every(id => addContainer(e, p, id))) return fail('Pilih 2 propertimu yang bisa ditambah Container.');
      ids.forEach(id => { e.state.properties[id].level += 1; });
      return done(`+1 Container gratis di ${ids.map(id => e.tiles[id].name).join(' dan ')}.`);
    }
  };

  // Payload untuk bot; null = jangan dipakai sekarang.
  function botPayload(e, bot, def, handFull) {
    const opps = opponentsOf(e, bot);
    const rich = [...opps].sort((a, b) => b.tokens - a.tokens)[0];
    const holder = [...opps].filter(o => o.cards.length).sort((a, b) => b.cards.length - a.cards.length)[0];
    const landlord = [...opps].sort((a, b) => propsOf(e, b).length - propsOf(e, a).length)[0];
    const mine = propsOf(e, bot);
    const built = e.tiles.filter(t => oppBuilt(e, bot, t.id)).sort((a, b) => e.state.properties[b.id].level - e.state.properties[a.id].level)[0];
    const free = e.tiles.filter(t => e.state.properties[t.id] && !e.state.properties[t.id].ownerId && bot.tokens >= t.price / 2 + 200).sort((a, b) => b.price - a.price)[0];
    const vsRich = rich && rich.tokens > 0 ? { targetId: rich.id } : null;

    switch (def.id) {
      case 'spam_mail': case 'phishing': case 'sql_injection': case 'lag_spike': case 'deadline': case 'vendor_lock':
        return vsRich;
      case 'bandwidth_fee': case 'ddos_massal': case 'gacha_token':
        return {};
      case 'coffee_sip': return e.state.coffeePot >= 100 || (handFull && e.state.coffeePot > 1) ? {} : null;
      case 'debug_log': return mine.length >= 3 || (handFull && mine.length) ? {} : null;
      case 'all_in': return bot.tokens > 0 && (bot.tokens < 400 || handFull) ? {} : null;
      case 'flash_loan': return bot.tokens < 300 || handFull ? {} : null;
      case 'double_commit': return mine.length && !bot.doubleRent ? {} : null;
      case 'ping_balik': case 'fast_forward': return handFull ? {} : null;
      case 'admin_override': {
        if (!free && !handFull) return null;
        return { tileId: free ? free.id : (bot.position + 1) % 40 };
      }
      case 'swap_port': {
        const t = opps.find(o => !o.inJail && o.position !== bot.position && !propsOf(e, o).some(x => x.id === o.position));
        return t && handFull ? { targetId: t.id } : null;
      }
      case 'overclock': {
        const t = mine.find(x => !e.state.properties[x.id].mortgaged && !e.state.properties[x.id].overclocked);
        return t ? { tileId: t.id } : null;
      }
      case 'bug_report': return landlord && propsOf(e, landlord).some(t => e.state.properties[t.id].level) ? { targetId: landlord.id } : null;
      case 'audit_pajak': return landlord && propsOf(e, landlord).length ? { targetId: landlord.id } : null;
      case 'ping_of_death': {
        const t = opps.find(o => !o.inJail);
        return t ? { targetId: t.id } : null;
      }
      case 'data_leak': case 'kill_process': return holder ? { targetId: holder.id } : null;
      case 'card_sniffer': return holder ? { targetId: holder.id } : null;
      case 'downgrade_paksa': case 'wipe_server': return built ? { tileId: built.id } : null;
      case 'swap_repo': {
        // Hanya tukar bila hasilnya melengkapi 1 grup warna.
        for (const group of Object.values(COLOR_GROUPS)) {
          const need = group.members.filter(id => e.state.properties[id]?.ownerId !== bot.id);
          if (need.length !== 1) continue;
          const target = e.state.properties[need[0]];
          const give = mine.find(t => !group.members.includes(t.id) && e.state.properties[t.id].level === 0 && !e.state.properties[t.id].mortgaged);
          if (give && target?.ownerId && target.level === 0 && !target.mortgaged) return { tileId: give.id, tileId2: need[0] };
        }
        return null;
      }
      case 'free_tier': return free && !bot.deadline ? { tileId: free.id } : null;
      case 'auto_scaling': {
        const list = mine.filter(t => addContainer(e, bot, t.id)).slice(0, 2);
        return list.length && !bot.deadline ? { tileId: list[0].id, tileId2: list[1]?.id } : null;
      }
      default: return null;
    }
  }

  return { defs, effects, botPayload };
};
