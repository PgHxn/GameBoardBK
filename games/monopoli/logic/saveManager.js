const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function createSaveManager(SAVES_DIR) {
  function ensureSavesDir() {
    if (!fs.existsSync(SAVES_DIR)) {
      fs.mkdirSync(SAVES_DIR, { recursive: true });
    }
  }

  function sanitizeId(id) {
    return String(id || '').replace(/[^a-zA-Z0-9_-]/g, '');
  }

  function getSaveFilePath(id) {
    const clean = sanitizeId(id);
    if (!clean) return null;
    return path.join(SAVES_DIR, `${clean}.json`);
  }

  function listSaves() {
    ensureSavesDir();
    const files = fs.readdirSync(SAVES_DIR).filter(f => f.endsWith('.json'));
    const items = [];

    for (const file of files) {
      try {
        const raw = fs.readFileSync(path.join(SAVES_DIR, file), 'utf8');
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.id || !parsed.snapshot) continue;
        items.push({
          id: parsed.id,
          name: parsed.name || 'Game Tersimpan',
          savedAt: parsed.savedAt || new Date().toISOString(),
          turnNumber: parsed.turnNumber || 1,
          playerCount: parsed.playerCount || 0,
          playersSummary: parsed.playersSummary || []
        });
      } catch (_) {
        // Abaikan file JSON rusak jika ada
      }
    }

    items.sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());
    return items;
  }

  function saveGame({ overwriteId = null, name = '', snapshot }) {
    ensureSavesDir();
    if (!snapshot || !snapshot.state) {
      return { ok: false, error: 'Data game tidak valid untuk disimpan.' };
    }

    const cleanName = String(name || '').trim().slice(0, 40) || `Sesi ${new Date().toLocaleDateString('id-ID')}`;
    const id = overwriteId && sanitizeId(overwriteId)
      ? sanitizeId(overwriteId)
      : `save_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

    const filePath = getSaveFilePath(id);
    if (!filePath) return { ok: false, error: 'ID simpanan tidak valid.' };

    const players = snapshot.state.players || [];
    const payload = {
      version: 1,
      id,
      name: cleanName,
      savedAt: new Date().toISOString(),
      turnNumber: snapshot.state.turnNumber || 1,
      playerCount: players.length,
      playersSummary: players.map(p => ({
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        tokens: p.tokens,
        bankrupt: Boolean(p.bankrupt),
        isBot: Boolean(p.isBot)
      })),
      snapshot
    };

    fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8');

    return {
      ok: true,
      save: {
        id: payload.id,
        name: payload.name,
        savedAt: payload.savedAt,
        turnNumber: payload.turnNumber,
        playerCount: payload.playerCount,
        playersSummary: payload.playersSummary
      }
    };
  }

  function loadSave(id) {
    ensureSavesDir();
    const filePath = getSaveFilePath(id);
    if (!filePath || !fs.existsSync(filePath)) {
      return { ok: false, error: 'File simpanan tidak ditemukan.' };
    }
    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.snapshot || !parsed.snapshot.state) {
        return { ok: false, error: 'Format file simpanan tidak valid.' };
      }
      return { ok: true, data: parsed };
    } catch (err) {
      return { ok: false, error: `Gagal membaca file simpanan: ${err.message}` };
    }
  }

  function deleteSave(id) {
    ensureSavesDir();
    const filePath = getSaveFilePath(id);
    if (!filePath || !fs.existsSync(filePath)) {
      return { ok: false, error: 'File simpanan tidak ditemukan.' };
    }
    fs.unlinkSync(filePath);
    return { ok: true };
  }

  return { SAVES_DIR, listSaves, saveGame, loadSave, deleteSave };
}

module.exports = createSaveManager;
