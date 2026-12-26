# Implementation Plan: BengKod Games

Status: rencana, belum ada kode yang diubah.

## 1. Tujuan

- Halaman awal baru bernama **BengKod Games**, isinya hanya untuk memilih game.
- Memilih Monopoli membuka halaman awal Monopoli yang sekarang (lobby di TV).
- Game baru bisa ditambahkan di branch sendiri, lalu di-merge ke `main` tanpa mengubah kode game lain.

Di luar cakupan: mengubah aturan atau tampilan Monopoli, akun pemain, database, hosting online permanen.

## 2. Alur

```
TV/Laptop:  /  (BengKod Games)  ->  /monopoli/  (lobby Monopoli)  ->  permainan
HP:         scan QR di lobby    ->  /monopoli/play  (controller)
```

HP tidak perlu lewat halaman pilih game, karena QR langsung menuju game yang dibuka di TV.

## 3. Struktur folder

```
server.js                  inti: menjalankan server dan memuat semua game
core/
  games.js                 membaca folder games/ secara otomatis
  network.js               IP LAN, tunnel, QR (dipakai semua game)
hub/
  index.html               halaman BengKod Games
  hub.css
  hub.js
games/
  monopoli/
    game.json              id, nama, deskripsi, jumlah pemain, gambar, status
    index.js               mendaftarkan route dan event Socket.IO game ini
    logic/                 isi folder game/ sekarang
    public/                isi folder public/ sekarang
saves/
  monopoli/                file save Monopoli
```

Daftar game di halaman awal dibaca dari `games/*/game.json`. Menambah game berarti menambah satu folder. `server.js` dan `hub/` tidak perlu diubah, sehingga merge antar branch tidak bentrok.

## 4. Kontrak modul game

`games/<id>/game.json`:

```json
{
  "id": "monopoli",
  "name": "Monopoli Bengkod",
  "description": "Monopoli bertema IT dan Token",
  "players": "2-6",
  "cover": "cover.svg",
  "status": "ready"
}
```

`games/<id>/index.js` mengekspor satu fungsi:

```js
module.exports = ({ router, io, network, savesDir }) => { /* ... */ };
```

- `router`: Express Router yang dipasang di `/<id>`.
- `io`: namespace Socket.IO `/<id>`, sehingga event antar game tidak bercampur.
- `network`: fungsi IP LAN, tunnel, dan QR dari `core/`.
- `savesDir`: `saves/<id>/`.

Aturan untuk setiap game: folder harus bernama sama dengan `id`, semua URL di dalamnya diawali `/<id>/`, dan kunci `localStorage` diawali id game.

## 5. Peta URL

| Sekarang | Sesudah |
|---|---|
| `/` (lobby Monopoli) | `/` halaman BengKod Games |
| (belum ada) | `/monopoli/` lobby Monopoli |
| `/play`, `/join` | `/monopoli/play` (URL lama dialihkan ke sini) |
| `/api/network-info` | `/monopoli/api/network-info` |
| `/api/saves` | `/monopoli/api/saves` |
| `/css/*`, `/js/*`, `/img/*` | `/monopoli/css/*`, `/monopoli/js/*`, `/monopoli/img/*` |
| Socket.IO `/` | Socket.IO namespace `/monopoli` |

## 6. Tahapan

Setiap tahap diakhiri satu commit dan harus lolos pengecekannya sebelum lanjut.

### Tahap 0: Persiapan
- Buat branch cadangan `backup/monopoli` dan push.
- Kerjakan di branch `platform/bengkod-games`.
- Cek: `npm start` jalan dan satu game bot bisa dimulai.

### Tahap 1: Pindahkan Monopoli ke `games/monopoli/`
- Pindahkan `game/` ke `games/monopoli/logic/` dan `public/` ke `games/monopoli/public/` dengan `git mv` agar riwayat file tetap ada.
- Pindahkan route dan event Socket.IO dari `server.js` ke `games/monopoli/index.js`.
- Ganti `io` menjadi namespace: client `io('/monopoli')`, server memakai `nsp.emit` dan `nsp.sockets`.
- Perbarui path di `board.html`, `controller.html`, `board.js` (logo petak, `fetch`, teks alamat join), dan tautan "Buka Controller HP".
- Pindahkan folder save ke `saves/monopoli/`, salin save lama, dan ubah `.gitignore` menjadi `saves/**/*.json`.
- Cek: lobby, join HP, roll, kartu Deploy, Mode, save, dan load berjalan di `/monopoli/`.

### Tahap 2: Inti bersama
- Pindahkan deteksi IP, tunnel, dan QR ke `core/network.js`.
- URL tunnel disimpan sekali untuk semua game. Tiap game membuat QR dengan alamatnya sendiri.
- Pembersih URL tunnel harus mengenali akhiran `/monopoli/play`, bukan hanya `/play`.
- `core/games.js` memuat semua game dari `games/`. Game yang gagal dimuat dicatat di log dan tidak mematikan server.
- Cek: QR LAN dan QR tunnel bisa dipindai dan masuk ke controller Monopoli.

### Tahap 3: Halaman BengKod Games
- `hub/index.html` menampilkan kartu game dari `GET /api/games`.
- Status `ready` bisa diklik. Status `soon` tampil terkunci.
- Gaya mengikuti Monopoli sekarang (font Inter, warna, sudut, logo BengKod).
- Bisa dipakai dengan keyboard dan tetap rapi di layar 1280x650 dan 390px.
- Tambahkan tombol "BengKod Games" di header lobby Monopoli. Tombol tidak tampil saat permainan berjalan.
- Cek: pilih Monopoli, masuk lobby, kembali ke halaman awal, masuk lagi, dan pemain di lobby masih ada.

### Tahap 4: Rapikan dan rilis
- Perbarui `README.md` (struktur baru dan cara menambah game) serta judul di log server.
- Ganti `name` di `package.json` menjadi `bengkod-games`.
- Tes dengan HP asli lewat Wi-Fi dan lewat tunnel.
- Merge ke `main`.

## 7. Menambah game baru (setelah Tahap 4)

1. `git switch main`, lalu `git pull`.
2. `git switch -c game/<id>`.
3. Buat folder `games/<id>/` sesuai kontrak di bagian 4. Selama belum jadi, isi `status` dengan `soon`.
4. Ubah file hanya di dalam `games/<id>/`.
5. Kalau sudah jadi, ubah `status` menjadi `ready`, lalu merge ke `main`.

Perubahan pada `core/`, `hub/`, atau `server.js` dikerjakan di branch terpisah dan di-merge ke `main` lebih dulu. Satu-satunya file yang mungkin bentrok adalah `package.json` dan `package-lock.json`, saat dua game menambah dependency berbeda.

## 8. Risiko

| Risiko | Penanganan |
|---|---|
| Ada path lama yang terlewat sehingga gambar atau socket gagal | Cari semua `'/` di HTML dan JS, lalu cek tab Network di browser |
| Save lama tidak muncul | Salin `saves/*.json` ke `saves/monopoli/` di Tahap 1 |
| QR atau bookmark lama `/play` | Dialihkan ke `/monopoli/play` |
| Satu game error menjatuhkan server, karena semua game berbagi satu proses | Tes tiap game sebelum merge |

## 9. Keputusan yang masih terbuka

- Gambar sampul tiap game di halaman awal.
- Game kedua apa. Ini tidak menghambat Tahap 0 sampai 4.
