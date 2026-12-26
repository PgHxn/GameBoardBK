// Peta skematis (bukan skala asli) agar lega di layar laptop. Koordinat dalam kanvas 1300 x 660.
const CITIES = {
  medan: ['Medan', 90, 80], padang: ['Padang', 100, 245], palembang: ['Palembang', 260, 325],
  pontianak: ['Pontianak', 430, 185], banjarmasin: ['Banjarmasin', 535, 320], samarinda: ['Samarinda', 625, 155],
  palu: ['Palu', 775, 185], manado: ['Manado', 915, 70], makassar: ['Makassar', 755, 355],
  jakarta: ['Jakarta', 290, 470], bandung: ['Bandung', 350, 590], yogyakarta: ['Yogyakarta', 505, 545],
  surabaya: ['Surabaya', 640, 475], denpasar: ['Denpasar', 790, 540], kupang: ['Kupang', 985, 595],
  ambon: ['Ambon', 990, 380], sorong: ['Sorong', 1095, 215], jayapura: ['Jayapura', 1220, 330]
};

// [kota A, kota B, panjang, warna, jalur laut]
const ROUTES = [
  ['medan', 'padang', 2, 'merah'], ['medan', 'palembang', 3, 'biru'], ['padang', 'palembang', 2, 'hijau'],
  ['medan', 'pontianak', 4, 'abu', true], ['palembang', 'pontianak', 2, 'kuning', true],
  ['palembang', 'jakarta', 2, 'ungu', true], ['padang', 'jakarta', 4, 'kuning', true],
  ['jakarta', 'bandung', 1, 'merah'], ['jakarta', 'yogyakarta', 3, 'biru'], ['bandung', 'yogyakarta', 2, 'hijau'],
  ['yogyakarta', 'surabaya', 2, 'kuning'], ['pontianak', 'jakarta', 3, 'merah', true],
  ['pontianak', 'banjarmasin', 2, 'ungu'], ['pontianak', 'samarinda', 3, 'hijau'],
  ['banjarmasin', 'samarinda', 2, 'merah'], ['banjarmasin', 'surabaya', 2, 'biru', true],
  ['banjarmasin', 'makassar', 3, 'kuning', true], ['samarinda', 'palu', 2, 'abu', true],
  ['samarinda', 'manado', 4, 'biru', true], ['palu', 'manado', 2, 'ungu'], ['palu', 'makassar', 2, 'hijau'],
  ['surabaya', 'makassar', 3, 'ungu', true], ['surabaya', 'denpasar', 1, 'abu'],
  ['denpasar', 'makassar', 2, 'merah', true], ['denpasar', 'kupang', 3, 'hijau', true],
  ['makassar', 'kupang', 3, 'biru', true], ['makassar', 'ambon', 3, 'merah', true],
  ['manado', 'ambon', 3, 'kuning', true], ['manado', 'sorong', 3, 'hijau', true],
  ['ambon', 'sorong', 2, 'biru', true], ['sorong', 'jayapura', 3, 'ungu'],
  ['ambon', 'jayapura', 4, 'abu', true], ['kupang', 'ambon', 3, 'kuning', true]
].map(([a, b, len, color, sea], id) => ({ id, a, b, len, color, sea: Boolean(sea) }));

const MISSIONS = [
  ['medan', 'surabaya'], ['padang', 'samarinda'], ['jakarta', 'makassar'], ['palembang', 'denpasar'],
  ['jakarta', 'manado'], ['pontianak', 'kupang'], ['surabaya', 'sorong'], ['makassar', 'jayapura'],
  ['yogyakarta', 'palu'], ['banjarmasin', 'ambon'], ['medan', 'jakarta'], ['pontianak', 'surabaya'],
  ['bandung', 'denpasar'], ['samarinda', 'ambon'], ['manado', 'makassar'], ['denpasar', 'ambon'],
  ['palembang', 'banjarmasin'], ['manado', 'jayapura'], ['yogyakarta', 'makassar'], ['jakarta', 'samarinda']
];

module.exports = { CITIES, ROUTES, MISSIONS };
