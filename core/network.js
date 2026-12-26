// Alamat LAN, link tunnel, dan QR. Dipakai bersama oleh semua game.
const os = require('os');
const QRCode = require('qrcode');

// Helper deteksi IP LAN laptop (prioritas Wi-Fi / Ethernet / Hotspot)
function getLanAddresses() {
  const ifaces = os.networkInterfaces();
  const list = [];

  for (const [name, entries] of Object.entries(ifaces)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal) {
        const lower = name.toLowerCase();
        let priority = 50;
        if (lower.includes('wi-fi') || lower.includes('wifi') || lower.includes('wlan')) {
          priority = 10;
        } else if (lower.includes('local area connection*') || lower.includes('hotspot')) {
          priority = 15;
        } else if (lower.includes('ethernet') || lower.includes('eth')) {
          priority = 20;
        } else if (
          lower.includes('vethernet') ||
          lower.includes('virtual') ||
          lower.includes('vmware') ||
          lower.includes('vbox') ||
          lower.includes('wsl') ||
          lower.includes('docker') ||
          lower.includes('tailscale')
        ) {
          priority = 90;
        }

        // Prioritaskan subnet LAN umum (192.168.x.x / 10.x.x.x)
        if (info.address.startsWith('192.168.')) priority -= 5;
        else if (info.address.startsWith('10.')) priority -= 2;

        list.push({ name, ip: info.address, priority });
      }
    }
  }

  list.sort((a, b) => a.priority - b.priority);
  if (list.length === 0) {
    list.push({ name: 'Localhost', ip: '127.0.0.1', priority: 100 });
  }
  return list;
}

function isPrivateOrLocalHost(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!h || h === 'localhost' || h === '127.0.0.1' || h === '::1') return true;
  if (h.startsWith('10.') || h.startsWith('192.168.')) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return true;
  if (h.endsWith('.local')) return true;
  return false;
}

// SVG (bukan PNG) agar kotak QR tetap tajam dan rata di ukuran tampilan berapa pun.
async function generateQrDataUrl(url) {
  const svg = await QRCode.toString(url, {
    type: 'svg',
    margin: 2,
    color: {
      dark: '#0B1120',
      light: '#FFFFFF'
    }
  });
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
}

// Jumlah kotak per sisi (termasuk margin), dipakai klien agar ukuran gambar kelipatan bulat dari kotak QR.
function qrModuleCount(url) {
  return QRCode.create(url, {}).modules.size + 4;
}

function createNetwork(port) {
  // State link tunnel online (disimpan di memori selama sesi server berjalan), satu untuk semua game.
  let customBaseUrl = null;
  const gameIds = new Set();
  const listeners = [];

  // Link yang ditempel boleh berupa alamat dasar, halaman game, atau halaman join game mana pun.
  function normalizeTunnelInput(rawInput) {
    let str = String(rawInput || '').trim();
    if (!str) return null;
    if (!/^https?:\/\//i.test(str)) {
      str = `https://${str}`;
    }
    let parsed;
    try {
      parsed = new URL(str);
    } catch (_) {
      return { error: 'Format link tidak valid. Contoh: https://nama-acak.trycloudflare.com' };
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { error: 'Link harus menggunakan http:// atau https://' };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return { error: 'Masukkan domain tunnel yang lengkap (contoh: https://xxx.trycloudflare.com)' };
    }

    let basePath = parsed.pathname.replace(/\/+$/, '');
    basePath = basePath.replace(/\/(play|join)$/i, '');
    const last = basePath.slice(basePath.lastIndexOf('/') + 1);
    if (gameIds.has(last.toLowerCase())) basePath = basePath.slice(0, -(last.length + 1));
    return { baseUrl: `${parsed.protocol}//${parsed.host}${basePath}` };
  }

  async function joinInfo(base, gameId) {
    const url = `${base}/${gameId}/play`;
    return {
      url,
      boardUrl: `${base}/${gameId}/`,
      qrDataUrl: await generateQrDataUrl(url),
      qrModules: qrModuleCount(url)
    };
  }

  async function tunnelInfo(baseUrl, gameId, source) {
    return {
      name: source === 'detected' ? 'Online Tunnel (Auto)' : 'Online Tunnel',
      baseUrl,
      ...(await joinInfo(baseUrl, gameId)),
      source
    };
  }

  function detectRequestBaseUrl(req) {
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    if (!rawHost) return null;
    const hostname = rawHost.split(':')[0];
    if (isPrivateOrLocalHost(hostname)) return null;
    const protoHeader = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
    const normalized = normalizeTunnelInput(`${protoHeader || 'https'}://${rawHost}`);
    return normalized && !normalized.error ? normalized.baseUrl : null;
  }

  async function currentTunnel(gameId, req) {
    if (customBaseUrl) return tunnelInfo(customBaseUrl, gameId, 'manual');
    const detected = req ? detectRequestBaseUrl(req) : null;
    return detected ? tunnelInfo(detected, gameId, 'detected') : null;
  }

  if (process.env.PUBLIC_URL) {
    const normalized = normalizeTunnelInput(process.env.PUBLIC_URL);
    if (normalized && !normalized.error) customBaseUrl = normalized.baseUrl;
  }

  return {
    port,
    register: gameId => gameIds.add(gameId),
    onTunnelChange: listener => listeners.push(listener),

    async getInfo(gameId, req) {
      const addresses = await Promise.all(
        getLanAddresses().map(async item => ({
          name: item.name,
          ip: item.ip,
          ...(await joinInfo(`http://${item.ip}:${port}`, gameId))
        }))
      );
      return { port, primary: addresses[0], addresses, tunnel: await currentTunnel(gameId, req) };
    },

    // Input kosong = hapus link manual. Mengembalikan info tunnel untuk game pemanggil.
    async setTunnel(rawUrl, gameId, req) {
      const raw = String(rawUrl || '').trim();
      if (!raw) {
        customBaseUrl = null;
      } else {
        const normalized = normalizeTunnelInput(raw);
        if (!normalized || normalized.error) {
          return { ok: false, error: (normalized && normalized.error) || 'URL tunnel tidak valid.' };
        }
        customBaseUrl = normalized.baseUrl;
      }
      listeners.forEach(listener => listener(req));
      return { ok: true, tunnel: await currentTunnel(gameId, req) };
    },

    currentTunnel
  };
}

module.exports = { createNetwork, getLanAddresses };
