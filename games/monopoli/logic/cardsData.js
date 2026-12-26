// Kartu Runtime Event (Chance), Bengkod Event (Community Chest), & Bank Soal Debug Quiz

const RUNTIME_CARDS = [
  {
    id: 'rt_1',
    title: 'Zero Bug Deploy!',
    text: 'Kode kamu langsung jalan di percobaan pertama tanpa error! Bonus +150 Token.',
    action: 'gain',
    amount: 150
  },
  {
    id: 'rt_2',
    title: 'Lupa .gitignore!',
    text: 'API Key ter-push ke repo publik! Bayar 150 Token untuk rotasi credential.',
    action: 'pay_pot',
    amount: 150
  },
  {
    id: 'rt_3',
    title: 'Merge Conflict Parah!',
    text: 'Branch main berantakan! Langsung masuk Debug Room tanpa melewati DEPLOY.',
    action: 'jail'
  },
  {
    id: 'rt_4',
    title: 'Kartu AI Debugger',
    text: 'Simpan kartu ini! Bisa dipakai sekali untuk keluar gratis dari Debug Room.',
    action: 'jail_free'
  },
  {
    id: 'rt_5',
    title: 'CI/CD Pipeline Ngebut',
    text: 'Langsung maju ke DEPLOY / START dan klaim +200 Token!',
    action: 'move_to',
    target: 0,
    collectGo: true
  },
  {
    id: 'rt_6',
    title: 'Rollback Versi!',
    text: 'Fitur baru bikin memory leak. Mundur 3 langkah untuk rollback commit.',
    action: 'move_rel',
    steps: -3
  },
  {
    id: 'rt_7',
    title: 'Demo ke Bengkod AI Lab',
    text: 'Undangan presentasi proyek! Langsung pindah ke Bengkod AI Lab.',
    action: 'move_to',
    target: 39,
    collectGo: true
  },
  {
    id: 'rt_8',
    title: 'Server Maintenance',
    text: 'Upgrade keamanan cluster: bayar 25 Token per Container & 100 Token per Data Center.',
    action: 'repairs',
    perContainer: 25,
    perDataCenter: 100
  },
  {
    id: 'rt_9',
    title: 'Bug Bounty Reward',
    text: 'Kamu menemukan celah XSS kritis! Terima hadiah +100 Token.',
    action: 'gain',
    amount: 100
  },
  {
    id: 'rt_10',
    title: 'Refactoring Docker',
    text: 'Pindah ke Docker Harbor. Jika melewati DEPLOY, klaim +200 Token.',
    action: 'move_to',
    target: 27,
    collectGo: true
  },
  {
    id: 'rt_11',
    title: 'DDoS Attack Ringan',
    text: 'Traffic melonjak mendadak! Bayar 75 Token untuk mitigasi firewall.',
    action: 'pay_pot',
    amount: 75
  },
  {
    id: 'rt_12',
    title: 'Traktir Tim Sprint',
    text: 'Kamu jadi Tech Lead bulan ini! Bayar 25 Token ke setiap pemain lain.',
    action: 'pay_each',
    amount: 25
  }
];

const BENGKOD_CARDS = [
  {
    id: 'bk_1',
    title: 'Juara Hackathon Bengkod!',
    text: 'Aplikasi kamu menang juara 1 Hackathon! Hadiah +200 Token.',
    action: 'gain',
    amount: 200
  },
  {
    id: 'bk_2',
    title: 'Pull Request Di-merge!',
    text: 'Kontribusi Open Source kamu dipakai semua orang! Terima 30 Token dari tiap pemain.',
    action: 'collect_each',
    amount: 30
  },
  {
    id: 'bk_3',
    title: 'Kartu AI Debugger',
    text: 'Asisten lab memberimu akses AI Debugger! Simpan untuk keluar gratis dari Debug Room.',
    action: 'jail_free'
  },
  {
    id: 'bk_4',
    title: 'Beasiswa Cloud Credit',
    text: 'Klaim student developer pack sukses! Dapat +100 Token.',
    action: 'gain',
    amount: 100
  },
  {
    id: 'bk_5',
    title: 'Laptop Overheat',
    text: 'Ganti thermal paste & bersihkan fan laptop. Bayar 50 Token.',
    action: 'pay_pot',
    amount: 50
  },
  {
    id: 'bk_6',
    title: 'Perpanjang Domain & SSL',
    text: 'Tagihan tahunan infrastruktur: bayar 40 Token per Container & 115 Token per Data Center.',
    action: 'repairs',
    perContainer: 40,
    perDataCenter: 115
  },
  {
    id: 'bk_7',
    title: 'Freelance Landing Page',
    text: 'Klien puas dengan website yang kamu buat! Terima bayaran +120 Token.',
    action: 'gain',
    amount: 120
  },
  {
    id: 'bk_8',
    title: 'Salah Jalankan DROP TABLE',
    text: 'Lupa pakai WHERE di query database! Masuk Debug Room sekarang juga.',
    action: 'jail'
  },
  {
    id: 'bk_9',
    title: 'Workshop Mentor Bonus',
    text: 'Kamu jadi pemateri di Bengkel Koding! Dapat honor +100 Token.',
    action: 'gain',
    amount: 100
  },
  {
    id: 'bk_10',
    title: 'Kopi Sachet Begadang',
    text: 'Beli logistik lembur nugas bareng tim. Bayar 40 Token.',
    action: 'pay_pot',
    amount: 40
  },
  {
    id: 'bk_11',
    title: 'Akses Localhost:3000',
    text: 'Cek server lokalmu! Pindah ke Localhost:3000 (klaim +200 Token jika lewat DEPLOY).',
    action: 'move_to',
    target: 5,
    collectGo: true
  },
  {
    id: 'bk_12',
    title: 'Token Cashback',
    text: 'Ada kelebihan tagihan API bulan lalu. Kamu dapat refund +75 Token.',
    action: 'gain',
    amount: 75
  }
];

const DEBUG_QUIZZES = [
  {
    id: 'q1',
    question: 'Kode status HTTP 404 memiliki arti apa?',
    options: ['Server Error', 'Not Found', 'Unauthorized', 'Too Many Requests'],
    answer: 1
  },
  {
    id: 'q2',
    question: 'Perintah Git untuk mengambil perubahan terbaru sekaligus menggabungkannya ke branch aktif adalah?',
    options: ['git push', 'git pull', 'git init', 'git commit'],
    answer: 1
  },
  {
    id: 'q3',
    question: 'Di JavaScript, hasil dari ekspresi: typeof null adalah?',
    options: ['"null"', '"undefined"', '"object"', '"boolean"'],
    answer: 2
  },
  {
    id: 'q4',
    question: 'Port default untuk protokol HTTPS adalah?',
    options: ['80', '22', '443', '3000'],
    answer: 2
  },
  {
    id: 'q5',
    question: 'Perintah SQL untuk mengambil data dari tabel tanpa duplikat adalah?',
    options: ['SELECT UNIQUE', 'SELECT DISTINCT', 'SELECT FILTER', 'SELECT ONLY'],
    answer: 1
  },
  {
    id: 'q6',
    question: 'Di CSS Flexbox, properti untuk meratakan item secara horizontal (pada flex-direction: row) adalah?',
    options: ['align-items', 'justify-content', 'text-align', 'float'],
    answer: 1
  },
  {
    id: 'q7',
    question: 'Struktur data yang bekerja dengan prinsip LIFO (Last In, First Out) adalah?',
    options: ['Queue', 'Stack', 'Linked List', 'Hash Map'],
    answer: 1
  },
  {
    id: 'q8',
    question: 'Apa kepanjangan dari API dalam dunia pemrograman?',
    options: [
      'Application Programming Interface',
      'Automated Protocol Integration',
      'Advanced Program Index',
      'Application Process Input'
    ],
    answer: 0
  },
  {
    id: 'q9',
    question: 'Kode status HTTP 500 menandakan apa?',
    options: ['Bad Request', 'Forbidden', 'Internal Server Error', 'Service Moved'],
    answer: 2
  },
  {
    id: 'q10',
    question: 'File apa yang digunakan di Git untuk mengabaikan file/folder agar tidak ikut ter-commit?',
    options: ['.gitconfig', '.gitkeep', '.gitignore', '.gitexclude'],
    answer: 2
  },
  {
    id: 'q11',
    question: 'Di JavaScript, hasil dari "2" + 2 adalah?',
    options: ['4', '"22"', 'NaN', 'Error'],
    answer: 1
  },
  {
    id: 'q12',
    question: 'Perintah Docker untuk melihat container yang sedang berjalan adalah?',
    options: ['docker list', 'docker ps', 'docker show', 'docker status'],
    answer: 1
  },
  {
    id: 'q13',
    question: 'Alamat IP loopback untuk localhost (IPv4) adalah?',
    options: ['192.168.1.1', '0.0.0.0', '127.0.0.1', '255.255.255.0'],
    answer: 2
  },
  {
    id: 'q14',
    question: 'Kompleksitas waktu dari Binary Search pada array terurut berukuran n adalah?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    answer: 1
  },
  {
    id: 'q15',
    question: 'Tag HTML semantik yang tepat untuk bagian navigasi utama halaman web adalah?',
    options: ['<navigate>', '<nav>', '<menu-bar>', '<links>'],
    answer: 1
  },
  {
    id: 'q16',
    question: 'Dalam REST API, metode HTTP yang umum digunakan untuk membuat resource baru adalah?',
    options: ['GET', 'POST', 'DELETE', 'HEAD'],
    answer: 1
  },
  {
    id: 'q17',
    question: 'Apa fungsi utama DNS (Domain Name System)?',
    options: [
      'Mengenkripsi password user',
      'Menerjemahkan nama domain menjadi alamat IP',
      'Menyimpan database SQL',
      'Mengompresi file gambar'
    ],
    answer: 1
  },
  {
    id: 'q18',
    question: 'Di Python, tipe data yang bersifat immutable (tidak bisa diubah isinya setelah dibuat) adalah?',
    options: ['list', 'dict', 'set', 'tuple'],
    answer: 3
  }
];

module.exports = { RUNTIME_CARDS, BENGKOD_CARDS, DEBUG_QUIZZES };
