// Konfigurasi 40 Petak Monopoli Bengkod (Tema IT & Token)

const COLOR_GROUPS = {
  brown:   { name: 'Web Basics',     color: '#955436', members: [1, 3] },
  cyan:    { name: 'Dev Tools',      color: '#AAE0FA', members: [6, 8, 9] },
  pink:    { name: 'Frontend & UI',  color: '#D93A96', members: [11, 13, 14] },
  orange:  { name: 'Backend & API',  color: '#F7941D', members: [16, 18, 19] },
  red:     { name: 'Database',       color: '#ED1B24', members: [21, 23, 24] },
  yellow:  { name: 'DevOps',         color: '#FEF200', members: [26, 27, 29] },
  green:   { name: 'Cloud & Scale',  color: '#1FB25A', members: [31, 32, 34] },
  blue:    { name: 'AI & Big Tech',  color: '#0072BB', members: [37, 39] },
  server:  { name: 'Server Network', color: '#262626', members: [5, 15, 25, 35] },
  utility: { name: 'Infrastruktur',  color: '#4B5563', members: [12, 28] }
};

const TILES = [
  {
    id: 0,
    type: 'go',
    name: 'DEPLOY / START',
    shortName: 'DEPLOY',
    icon: '🚀',
    description: 'Lewati petak ini untuk klaim Sprint Bonus +200 Token.'
  },
  {
    id: 1,
    type: 'property',
    group: 'brown',
    name: 'HTML Alley',
    shortName: 'HTML',
    icon: '🌐',
    price: 60,
    rent: [2, 10, 30, 90, 160, 250],
    buildCost: 50,
    mortgage: 30
  },
  {
    id: 2,
    type: 'community',
    name: 'Bengkod Event',
    shortName: 'BENGKOD',
    icon: '📦',
    description: 'Ambil 1 kartu Bengkod / Open Source Event.'
  },
  {
    id: 3,
    type: 'property',
    group: 'brown',
    name: 'CSS Street',
    shortName: 'CSS',
    icon: '🎨',
    price: 60,
    rent: [4, 20, 60, 180, 320, 450],
    buildCost: 50,
    mortgage: 30
  },
  {
    id: 4,
    type: 'tax',
    name: 'API Rate Limit',
    shortName: 'RATE LIMIT',
    icon: '🔥',
    amount: 200,
    description: 'Quota API habis! Bayar 200 Token ke Coffee Pot.'
  },
  {
    id: 5,
    type: 'server',
    group: 'server',
    name: 'Localhost:3000',
    shortName: 'LOCALHOST',
    icon: '🖥️',
    price: 200,
    rent: [25, 50, 100, 200],
    mortgage: 100
  },
  {
    id: 6,
    type: 'property',
    group: 'cyan',
    name: 'VS Code Hub',
    shortName: 'VS CODE',
    icon: '💻',
    price: 100,
    rent: [6, 30, 90, 270, 400, 550],
    buildCost: 50,
    mortgage: 50
  },
  {
    id: 7,
    type: 'chance',
    name: 'Runtime Event',
    shortName: 'RUNTIME',
    icon: '⚡',
    description: 'Ambil 1 kartu Runtime / Git Push Event.'
  },
  {
    id: 8,
    type: 'property',
    group: 'cyan',
    name: 'GitHub Repo',
    shortName: 'GITHUB',
    icon: '🐙',
    price: 100,
    rent: [6, 30, 90, 270, 400, 550],
    buildCost: 50,
    mortgage: 50
  },
  {
    id: 9,
    type: 'property',
    group: 'cyan',
    name: 'Figma Studio',
    shortName: 'FIGMA',
    icon: '✏️',
    price: 120,
    rent: [8, 40, 100, 300, 450, 600],
    buildCost: 50,
    mortgage: 60
  },
  {
    id: 10,
    type: 'jail',
    name: 'Debug Room',
    shortName: 'DEBUG',
    icon: '🐛',
    description: 'Hanya mampir Code Review, atau terjebak Infinite Loop!'
  },
  {
    id: 11,
    type: 'property',
    group: 'pink',
    name: 'Tailwind Plaza',
    shortName: 'TAILWIND',
    icon: '💨',
    price: 140,
    rent: [10, 50, 150, 450, 625, 750],
    buildCost: 100,
    mortgage: 70
  },
  {
    id: 12,
    type: 'utility',
    group: 'utility',
    name: 'WiFi Kampus',
    shortName: 'WIFI',
    icon: '📶',
    price: 150,
    mortgage: 75,
    description: 'Sewa = 4x dadu (1 infra) atau 10x dadu (2 infra).'
  },
  {
    id: 13,
    type: 'property',
    group: 'pink',
    name: 'React Valley',
    shortName: 'REACT',
    icon: '⚛️',
    price: 140,
    rent: [10, 50, 150, 450, 625, 750],
    buildCost: 100,
    mortgage: 70
  },
  {
    id: 14,
    type: 'property',
    group: 'pink',
    name: 'Flutter Avenue',
    shortName: 'FLUTTER',
    icon: '📱',
    price: 160,
    rent: [12, 60, 180, 500, 700, 900],
    buildCost: 100,
    mortgage: 80
  },
  {
    id: 15,
    type: 'server',
    group: 'server',
    name: 'Staging Server',
    shortName: 'STAGING',
    icon: '🧪',
    price: 200,
    rent: [25, 50, 100, 200],
    mortgage: 100
  },
  {
    id: 16,
    type: 'property',
    group: 'orange',
    name: 'Node.js Lane',
    shortName: 'NODE.JS',
    icon: '🟢',
    price: 180,
    rent: [14, 70, 200, 550, 750, 950],
    buildCost: 100,
    mortgage: 90
  },
  {
    id: 17,
    type: 'community',
    name: 'Bengkod Event',
    shortName: 'BENGKOD',
    icon: '📦',
    description: 'Ambil 1 kartu Bengkod / Open Source Event.'
  },
  {
    id: 18,
    type: 'property',
    group: 'orange',
    name: 'Laravel District',
    shortName: 'LARAVEL',
    icon: '🔺',
    price: 180,
    rent: [14, 70, 200, 550, 750, 950],
    buildCost: 100,
    mortgage: 90
  },
  {
    id: 19,
    type: 'property',
    group: 'orange',
    name: 'Go Boulevard',
    shortName: 'GOLANG',
    icon: '🐹',
    price: 200,
    rent: [16, 80, 220, 600, 800, 1000],
    buildCost: 100,
    mortgage: 100
  },
  {
    id: 20,
    type: 'free_parking',
    name: 'Coffee Break',
    shortName: 'COFFEE',
    icon: '☕',
    description: 'Istirahat santai! Klaim seluruh Token yang terkumpul di Coffee Pot.'
  },
  {
    id: 21,
    type: 'property',
    group: 'red',
    name: 'MySQL Park',
    shortName: 'MYSQL',
    icon: '🐬',
    price: 220,
    rent: [18, 90, 250, 700, 875, 1050],
    buildCost: 150,
    mortgage: 110
  },
  {
    id: 22,
    type: 'chance',
    name: 'Runtime Event',
    shortName: 'RUNTIME',
    icon: '⚡',
    description: 'Ambil 1 kartu Runtime / Git Push Event.'
  },
  {
    id: 23,
    type: 'property',
    group: 'red',
    name: 'MongoDB Bay',
    shortName: 'MONGODB',
    icon: '🍃',
    price: 220,
    rent: [18, 90, 250, 700, 875, 1050],
    buildCost: 150,
    mortgage: 110
  },
  {
    id: 24,
    type: 'property',
    group: 'red',
    name: 'PostgreSQL Tower',
    shortName: 'POSTGRES',
    icon: '🐘',
    price: 240,
    rent: [20, 100, 300, 750, 925, 1100],
    buildCost: 150,
    mortgage: 120
  },
  {
    id: 25,
    type: 'server',
    group: 'server',
    name: 'Prod Server',
    shortName: 'PROD SRV',
    icon: '🚀',
    price: 200,
    rent: [25, 50, 100, 200],
    mortgage: 100
  },
  {
    id: 26,
    type: 'property',
    group: 'yellow',
    name: 'Linux Terminal',
    shortName: 'LINUX',
    icon: '🐧',
    price: 260,
    rent: [22, 110, 330, 800, 975, 1150],
    buildCost: 150,
    mortgage: 130
  },
  {
    id: 27,
    type: 'property',
    group: 'yellow',
    name: 'Docker Harbor',
    shortName: 'DOCKER',
    icon: '🐳',
    price: 260,
    rent: [22, 110, 330, 800, 975, 1150],
    buildCost: 150,
    mortgage: 130
  },
  {
    id: 28,
    type: 'utility',
    group: 'utility',
    name: 'UPS Power',
    shortName: 'UPS',
    icon: '🔋',
    price: 150,
    mortgage: 75,
    description: 'Sewa = 4x dadu (1 infra) atau 10x dadu (2 infra).'
  },
  {
    id: 29,
    type: 'property',
    group: 'yellow',
    name: 'Kubernetes Docks',
    shortName: 'K8S',
    icon: '☸️',
    price: 280,
    rent: [24, 120, 360, 850, 1025, 1200],
    buildCost: 150,
    mortgage: 140
  },
  {
    id: 30,
    type: 'go_to_jail',
    name: 'PROD DOWN 500',
    shortName: 'ERROR 500',
    icon: '💥',
    description: 'Server crash! Langsung masuk Debug Room tanpa bonus START.'
  },
  {
    id: 31,
    type: 'property',
    group: 'green',
    name: 'Vercel Edge',
    shortName: 'VERCEL',
    icon: '▲',
    price: 300,
    rent: [26, 130, 390, 900, 1100, 1275],
    buildCost: 200,
    mortgage: 150
  },
  {
    id: 32,
    type: 'property',
    group: 'green',
    name: 'Google Cloud',
    shortName: 'GCP',
    icon: '☁️',
    price: 300,
    rent: [26, 130, 390, 900, 1100, 1275],
    buildCost: 200,
    mortgage: 150
  },
  {
    id: 33,
    type: 'community',
    name: 'Bengkod Event',
    shortName: 'BENGKOD',
    icon: '📦',
    description: 'Ambil 1 kartu Bengkod / Open Source Event.'
  },
  {
    id: 34,
    type: 'property',
    group: 'green',
    name: 'AWS Region',
    shortName: 'AWS',
    icon: '🟧',
    price: 320,
    rent: [28, 150, 450, 1000, 1200, 1400],
    buildCost: 200,
    mortgage: 160
  },
  {
    id: 35,
    type: 'server',
    group: 'server',
    name: 'Cloudflare CDN',
    shortName: 'CDN EDGE',
    icon: '🛡️',
    price: 200,
    rent: [25, 50, 100, 200],
    mortgage: 100
  },
  {
    id: 36,
    type: 'chance',
    name: 'Runtime Event',
    shortName: 'RUNTIME',
    icon: '⚡',
    description: 'Ambil 1 kartu Runtime / Git Push Event.'
  },
  {
    id: 37,
    type: 'property',
    group: 'blue',
    name: 'NVIDIA GPU Hub',
    shortName: 'NVIDIA GPU',
    icon: '🟩',
    price: 350,
    rent: [35, 175, 500, 1100, 1300, 1500],
    buildCost: 200,
    mortgage: 175
  },
  {
    id: 38,
    type: 'tax',
    name: 'Cloud Billing',
    shortName: 'BILLING',
    icon: '💸',
    amount: 100,
    description: 'Lupa matikan instance GPU! Bayar 100 Token ke Coffee Pot.'
  },
  {
    id: 39,
    type: 'property',
    group: 'blue',
    name: 'Bengkod AI Lab',
    shortName: 'BENGKOD AI',
    icon: '🧠',
    price: 400,
    rent: [50, 200, 600, 1400, 1700, 2000],
    buildCost: 200,
    mortgage: 200
  }
];

module.exports = { COLOR_GROUPS, TILES };
