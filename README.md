# BengKod Games

Kumpulan game untuk dimainkan bersama lewat LAN: layar laptop/TV sebagai papan, HP sebagai controller.
Buka `http://localhost:3000` lalu pilih game.

## Struktur

```
server.js          menjalankan server dan memuat semua game
core/              pemuat game, alamat LAN, tunnel, QR
hub/               halaman pilih game
games/<id>/        satu folder per game
saves/<id>/        file save tiap game
```

## Menambah game

1. `git switch main && git pull && git switch -c game/<id>`
2. Buat `games/<id>/game.json` berisi `id` (sama dengan nama folder), `name`, `description`, `players`, `cover`, dan `status` (`soon` atau `ready`).
3. Buat `games/<id>/index.js` yang mengekspor `({ router, io, network, savesDir }) => {}`, dan taruh file halaman di `games/<id>/public/`.
4. Semua URL game diawali `/<id>/`, client Socket.IO memakai `io('/<id>')`, dan kunci `localStorage` diawali id game.
5. Ubah file hanya di dalam `games/<id>/`. Setelah jadi, ubah `status` menjadi `ready` lalu merge ke `main`.

---

# Monopoli Bengkod

Game papan **Monopoli bertema IT & Token Economy** yang dimainkan bersama lewat **Local Area Network (LAN / WiFi / Hotspot)** tanpa perlu deploy ke internet!

- **📺 Laptop / TV (`http://localhost:3000/monopoli/`)**: Papan 40 petak full-screen, animasi dadu & bidak, QR Code join otomatis, Leaderboard Token, Terminal Log, dan efek suara.
- **📱 HP Pemain (`http://<IP-LAPTOP>:3000/monopoli/play`)**: Controller Roll Dadu, beli/upgrade aset (Container & Data Center), jawab **Debug Quiz**, **Token Bank** (mutasi saldo & transfer Token P2P), serta **Trade Properti**.

---

## Cara Menjalankan (1 Jaringan / LAN Offline)

1. Pastikan **Node.js** sudah terinstall.
2. Di folder proyek ini, jalankan:
   ```bash
   npm install
   npm start
   ```
3. Buka **`http://localhost:3000`** di browser Laptop, pilih Monopoli (sambungkan ke TV / Proyektor, tekan `F11` untuk full-screen).
4. Pastikan semua HP terhubung ke **WiFi yang sama** (atau nyalakan **Mobile Hotspot** dari 1 HP/laptop — tidak butuh kuota internet).
5. Scan **QR Code** yang tampil di layar Laptop/TV menggunakan HP masing-masing untuk langsung masuk room!

---

## Main Beda Jaringan (Tanpa Deploy — Online Tunnel)

Jika teman berada di jaringan / lokasi berbeda:
1. Install Cloudflare Tunnel **sekali saja** di Windows:
   ```powershell
   winget install Cloudflare.cloudflared
   ```
2. Jalankan `npm start` di terminal pertama.
3. Buka terminal kedua di folder ini, lalu jalankan:
   ```bash
   npm run tunnel
   ```
4. Salin link `https://xxx.trycloudflare.com` yang muncul, buka tab **Online Tunnel** di Lobby → tempel link → klik **Pakai**.
5. QR Code otomatis berubah jadi QR Online, lalu klik tombol **Salin** untuk kirim link `/monopoli/play` ke **WA / Discord** dan **Share Screen** layar papan ini ke temanmu!

---

## Tips Jaringan LAN (Windows)
- Jika muncul pop-up **Windows Defender Firewall** saat pertama kali menjalankan `npm start`, centang **Private networks** lalu klik **Allow access**.
- Jika di layar Lobby muncul beberapa pilihan jaringan (*Wi-Fi*, *vEthernet*, dll.), pilih adapter **Wi-Fi / Hotspot** pada dropdown di bawah QR Code.
- Jika WiFi kampus memblokir koneksi antar-perangkat (*AP/Client Isolation*), gunakan **Hotspot HP** sebagai router lokal.
