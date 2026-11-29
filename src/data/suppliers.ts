import type { ReportReason, Supplier, SupplierApplication, SupplierReport } from '../types';

export const CATEGORIES = [
  'All',
  'Photo & Video',
  'Planners',
  'Venues',
  'Caterers',
  'Hair & Makeup',
  'Florists & Styling',
  'Lights and Sounds',
  'Photographer',
  'Videographer',
  'Photoman',
  'Hosts',
  'Cakes & Sweets',
  'Gowns',
  'Photobooth',
  'Rentals',
] as const;

export interface LocationGroup {
  id: 'region' | 'cities' | 'zdn' | 'zds' | 'zsib';
  label: string;
  shortLabel: string;
  options: readonly { value: string; label: string }[];
}

export const PENINSULA_LOCATION_GROUPS: readonly LocationGroup[] = [
  {
    id: 'region',
    label: 'Region-Wide',
    shortLabel: 'Region',
    options: [{ value: 'All', label: 'All of Zamboanga Peninsula' }],
  },
  {
    id: 'cities',
    label: 'Independent & Regional Cities',
    shortLabel: 'Cities',
    options: [
      { value: 'Zamboanga City', label: 'Zamboanga City' },
      { value: 'Isabela City', label: 'Isabela City (Basilan)' },
    ],
  },
  {
    id: 'zdn',
    label: 'Zamboanga del Norte (2 Cities · 25 Municipalities)',
    shortLabel: 'Del Norte',
    options: [
      { value: 'Zamboanga del Norte', label: 'All of Zamboanga del Norte' },
      { value: 'Dipolog', label: 'Dipolog City (Capital)' },
      { value: 'Dapitan', label: 'Dapitan City' },
      { value: 'Baliguian', label: 'Baliguian' },
      { value: 'Godod', label: 'Godod' },
      { value: 'Gutalac', label: 'Gutalac' },
      { value: 'Jose Dalman', label: 'Jose Dalman (Ponot)' },
      { value: 'Kalawit', label: 'Kalawit' },
      { value: 'Katipunan', label: 'Katipunan' },
      { value: 'La Libertad', label: 'La Libertad' },
      { value: 'Labason', label: 'Labason' },
      { value: 'Leon B. Postigo', label: 'Leon B. Postigo (Bacungan)' },
      { value: 'Liloy', label: 'Liloy' },
      { value: 'Manukan', label: 'Manukan' },
      { value: 'Mutia', label: 'Mutia' },
      { value: 'Piñan', label: 'Piñan' },
      { value: 'Polanco', label: 'Polanco' },
      { value: 'Manuel A. Roxas', label: 'Pres. Manuel A. Roxas' },
      { value: 'Rizal', label: 'Rizal' },
      { value: 'Salug', label: 'Salug' },
      { value: 'Sergio Osmeña', label: 'Sergio Osmeña Sr.' },
      { value: 'Siayan', label: 'Siayan' },
      { value: 'Sibuco', label: 'Sibuco' },
      { value: 'Sibutad', label: 'Sibutad' },
      { value: 'Sindangan', label: 'Sindangan' },
      { value: 'Siocon', label: 'Siocon' },
      { value: 'Sirawai', label: 'Sirawai' },
      { value: 'Tampilisan', label: 'Tampilisan' },
    ],
  },
  {
    id: 'zds',
    label: 'Zamboanga del Sur (1 City · 26 Municipalities)',
    shortLabel: 'Del Sur',
    options: [
      { value: 'Zamboanga del Sur', label: 'All of Zamboanga del Sur' },
      { value: 'Pagadian', label: 'Pagadian City (Capital)' },
      { value: 'Aurora', label: 'Aurora' },
      { value: 'Bayog', label: 'Bayog' },
      { value: 'Dimataling', label: 'Dimataling' },
      { value: 'Dinas', label: 'Dinas' },
      { value: 'Dumalinao', label: 'Dumalinao' },
      { value: 'Dumingag', label: 'Dumingag' },
      { value: 'Guipos', label: 'Guipos' },
      { value: 'Josefina', label: 'Josefina' },
      { value: 'Kumalarang', label: 'Kumalarang' },
      { value: 'Labangan', label: 'Labangan' },
      { value: 'Lakewood', label: 'Lakewood' },
      { value: 'Lapuyan', label: 'Lapuyan' },
      { value: 'Mahayag', label: 'Mahayag' },
      { value: 'Margosatubig', label: 'Margosatubig' },
      { value: 'Midsalip', label: 'Midsalip' },
      { value: 'Molave', label: 'Molave' },
      { value: 'Pitogo', label: 'Pitogo' },
      { value: 'Ramon Magsaysay', label: 'Ramon Magsaysay' },
      { value: 'San Miguel', label: 'San Miguel' },
      { value: 'San Pablo', label: 'San Pablo' },
      { value: 'Sominot', label: 'Sominot' },
      { value: 'Tabina', label: 'Tabina' },
      { value: 'Tambulig', label: 'Tambulig' },
      { value: 'Tigbao', label: 'Tigbao' },
      { value: 'Tukuran', label: 'Tukuran' },
      { value: 'Vincenzo A. Sagun', label: 'Vincenzo A. Sagun' },
    ],
  },
  {
    id: 'zsib',
    label: 'Zamboanga Sibugay (16 Municipalities)',
    shortLabel: 'Sibugay',
    options: [
      { value: 'Zamboanga Sibugay', label: 'All of Zamboanga Sibugay' },
      { value: 'Ipil', label: 'Ipil (Capital)' },
      { value: 'Alicia', label: 'Alicia' },
      { value: 'Buug', label: 'Buug' },
      { value: 'Diplahan', label: 'Diplahan' },
      { value: 'Imelda', label: 'Imelda' },
      { value: 'Kabasalan', label: 'Kabasalan' },
      { value: 'Mabuhay', label: 'Mabuhay' },
      { value: 'Malangas', label: 'Malangas' },
      { value: 'Naga', label: 'Naga' },
      { value: 'Olutanga', label: 'Olutanga' },
      { value: 'Payao', label: 'Payao' },
      { value: 'Roseller Lim', label: 'Roseller Lim (R.T. Lim)' },
      { value: 'Siay', label: 'Siay' },
      { value: 'Talusan', label: 'Talusan' },
      { value: 'Titay', label: 'Titay' },
      { value: 'Tungawan', label: 'Tungawan' },
    ],
  },
] as const;

export const PENINSULA_LOCATIONS = PENINSULA_LOCATION_GROUPS.flatMap((g) => g.options);

const PROVINCE_TOWN_KEYWORDS: Record<string, readonly string[]> = {
  'zamboanga del norte': [
    'zamboanga del norte',
    'dipolog',
    'dapitan',
    'baliguian',
    'godod',
    'gutalac',
    'jose dalman',
    'ponot',
    'kalawit',
    'katipunan',
    'la libertad',
    'labason',
    'leon b. postigo',
    'bacungan',
    'liloy',
    'manukan',
    'mutia',
    'pinan',
    'polanco',
    'manuel a. roxas',
    'roxas',
    'rizal',
    'salug',
    'sergio osmena',
    'siayan',
    'sibuco',
    'sibutad',
    'sindangan',
    'siocon',
    'sirawai',
    'tampilisan',
  ],
  'zamboanga del sur': [
    'zamboanga del sur',
    'pagadian',
    'aurora',
    'bayog',
    'dimataling',
    'dinas',
    'dumalinao',
    'dumingag',
    'guipos',
    'josefina',
    'kumalarang',
    'labangan',
    'lakewood',
    'lapuyan',
    'mahayag',
    'margosatubig',
    'midsalip',
    'molave',
    'pitogo',
    'ramon magsaysay',
    'san miguel',
    'san pablo',
    'sominot',
    'tabina',
    'tambulig',
    'tigbao',
    'tukuran',
    'vincenzo a. sagun',
  ],
  'zamboanga sibugay': [
    'zamboanga sibugay',
    'ipil',
    'alicia',
    'buug',
    'diplahan',
    'imelda',
    'kabasalan',
    'mabuhay',
    'malangas',
    'naga',
    'olutanga',
    'payao',
    'roseller lim',
    'r.t. lim',
    'siay',
    'talusan',
    'titay',
    'tungawan',
  ],
  'isabela city': ['isabela', 'basilan'],
  'jose dalman': ['jose dalman', 'ponot'],
  'leon b. postigo': ['leon b. postigo', 'bacungan'],
  'manuel a. roxas': ['manuel a. roxas', 'roxas'],
  'roseller lim': ['roseller lim', 'r.t. lim'],
};

function normalizeLocationText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function getLocationLabel(value: string): string {
  return PENINSULA_LOCATIONS.find((l) => l.value === value)?.label || value;
}

export function matchesLocation(supplierCity: string, selectedLocation: string): boolean {
  if (!selectedLocation || selectedLocation === 'All') return true;
  const hay = normalizeLocationText(supplierCity);
  const needle = normalizeLocationText(selectedLocation);
  const keywords = PROVINCE_TOWN_KEYWORDS[needle];
  if (keywords) {
    return keywords.some((kw) => hay.includes(kw));
  }
  return hay.includes(needle);
}

export const ID_TYPES = [
  'PhilSys National ID',
  'Passport',
  'Driver’s License',
  'UMID',
  'PRC ID',
  'Postal ID',
  'Voter’s ID',
  'SSS ID',
] as const;

export const DEFAULT_SUPPLIERS: Supplier[] = [
  {
    id: '1',
    name: 'Salamat Lens',
    categories: 'Photographer, Videographer',
    city: 'Zamboanga City',
    rating: 4.9,
    reviewCount: 86,
    hue: 200,
    bio: 'Candid, documentary-style wedding photo and video. Based near Pasonanca, travels across the peninsula.',
    imageUrl: '/src/assets/images/supplier_salamat_lens_1795796658051.jpg',
    ownerUid: 'system',
    isActive: true,
    bookedDays: [6, 13, 14, 20, 27],
    allowsDoubleBooking: true,
    maxBookingsPerDay: 2,
    doubleBookingNote: '2 full photo & video crews available (Crew A & Crew B)',
    packages: [
      {
        name: 'Ceremony Only',
        price: 18000,
        description: '4 hours, 1 photographer, 200 edited photos',
      },
      {
        name: 'Full Day',
        price: 32000,
        description: '8 hours, 2 photographers, highlight video',
      },
      {
        name: 'Signature',
        price: 55000,
        description: 'Full day, same-day edit, album, prenup shoot',
      },
    ],
  },
  {
    id: '2',
    name: 'Vinta Events Co.',
    categories: 'Planners',
    city: 'Zamboanga City',
    rating: 4.8,
    reviewCount: 54,
    hue: 340,
    bio: 'Full-service coordination so families can enjoy the day. Packages scale from day-of to full planning.',
    imageUrl: '/src/assets/images/supplier_vinta_events_1795796659044.jpg',
    ownerUid: 'system',
    isActive: true,
    bookedDays: [7, 14, 15, 21, 28],
    packages: [
      {
        name: 'Day-of Coordination',
        price: 15000,
        description: 'Timeline, supplier call sheets, 1 coordinator',
      },
      {
        name: 'Partial Planning',
        price: 30000,
        description: '3 months of support, supplier sourcing',
      },
      {
        name: 'Full Planning',
        price: 60000,
        description: 'Start-to-finish planning and styling direction',
      },
    ],
  },
  {
    id: '3',
    name: 'Dipolog Garden Resort',
    categories: 'Venues',
    city: 'Dipolog, Zamboanga del Norte',
    rating: 4.7,
    reviewCount: 41,
    hue: 150,
    bio: 'Garden ceremony lawn, air-conditioned hall for 250 guests, and 12 overnight rooms.',
    imageUrl: '/src/assets/images/supplier_dipolog_resort_1795796659780.jpg',
    ownerUid: 'system',
    isActive: true,
    bookedDays: [5, 12, 13, 19, 26],
    packages: [
      {
        name: 'Garden Ceremony',
        price: 25000,
        description: 'Lawn, chairs, bridal room, 4 hours',
      },
      {
        name: 'Hall + Garden',
        price: 70000,
        description: 'Ceremony and reception, up to 150 guests',
      },
      {
        name: 'Weekend Exclusive',
        price: 140000,
        description: 'Whole resort for 2 days, 12 rooms',
      },
    ],
  },
  {
    id: '4',
    name: 'Mesa Ni Lola Catering',
    categories: 'Caterers',
    city: 'Pagadian, Zamboanga del Sur',
    rating: 4.9,
    reviewCount: 112,
    hue: 20,
    bio: 'Home-style Zamboangueño menus, from curacha to chicken pastel, plated or buffet.',
    imageUrl: '/src/assets/images/supplier_mesa_lola_1795796660086.jpg',
    ownerUid: 'system',
    isActive: true,
    bookedDays: [6, 13, 14, 20, 27],
    allowsDoubleBooking: true,
    maxBookingsPerDay: 2,
    doubleBookingNote: '2 catering mobile kitchen teams for concurrent venues',
    packages: [
      {
        name: 'Buffet 50 pax',
        price: 32500,
        description: '4 mains, 2 sides, dessert, service staff',
      },
      {
        name: 'Buffet 100 pax',
        price: 60000,
        description: '5 mains, 2 sides, dessert, setup',
      },
      {
        name: 'Plated 100 pax',
        price: 85000,
        description: '5-course plated service, waiters, linens',
      },
    ],
  },
  {
    id: '5',
    name: 'Glow by Mara',
    categories: 'Hair & Makeup',
    city: 'Ipil, Zamboanga Sibugay',
    rating: 4.8,
    reviewCount: 67,
    hue: 310,
    bio: 'Soft, long-wear makeup for humid weather. Bridal, entourage and mothers.',
    imageUrl: '/src/assets/images/supplier_glow_mara_1795796660767.jpg',
    ownerUid: 'system',
    isActive: true,
    bookedDays: [7, 14, 15, 21, 28],
    packages: [
      {
        name: 'Bride Only',
        price: 6500,
        description: 'Trial, hair and makeup, touch-up kit',
      },
      {
        name: 'Bride + 3',
        price: 14000,
        description: 'Bride plus three entourage members',
      },
      {
        name: 'Whole Party',
        price: 24000,
        description: 'Up to 8 people, two artists',
      },
    ],
  },
  {
    id: '6',
    name: 'Petal & Palma',
    categories: 'Florists & Styling',
    city: 'Isabela City, Basilan',
    rating: 4.6,
    reviewCount: 29,
    hue: 120,
    bio: 'Tropical florals and ceremony styling using local blooms and palm leaves.',
    imageUrl: '/src/assets/images/supplier_petal_palma_1795796661140.jpg',
    ownerUid: 'system',
    isActive: true,
    bookedDays: [5, 12, 13, 19, 26],
    packages: [
      {
        name: 'Bouquet Set',
        price: 5500,
        description: 'Bridal bouquet, 4 entourage, boutonnieres',
      },
      {
        name: 'Ceremony Styling',
        price: 22000,
        description: 'Aisle, arch, altar florals',
      },
      {
        name: 'Full Venue',
        price: 48000,
        description: 'Ceremony, reception tables, entrance',
      },
    ],
  },
  {
    id: '7',
    name: 'Lumina Sounds & Stage',
    categories: 'Lights and Sounds',
    city: 'Pagadian, Zamboanga del Sur',
    rating: 4.8,
    reviewCount: 63,
    hue: 260,
    bio: 'Concert-grade line array audio, warm ambient uplights, LED wall, and intelligent moving heads.',
    ownerUid: 'system',
    isActive: true,
    bookedDays: [6, 13, 20],
    allowsDoubleBooking: true,
    maxBookingsPerDay: 2,
    doubleBookingNote: 'Up to 2 sound and lighting setups for simultaneous events per day',
    packages: [
      {
        name: 'Intimate Audio + Lights',
        price: 12000,
        description: 'Up to 100 guests, dual speakers, wireless mics, warm uplights',
      },
      {
        name: 'Reception Pro Rig',
        price: 24000,
        description: 'Up to 250 guests, subwoofers, moving heads, smoke machine',
      },
      {
        name: 'LED Wall + Full Concert',
        price: 45000,
        description: '9x12ft LED wall, full truss lighting, live audio tech',
      },
    ],
  },
  {
    id: '8',
    name: 'Dulce de Zamboanga Cakes',
    categories: 'Cakes & Sweets',
    city: 'Zamboanga City',
    rating: 4.9,
    reviewCount: 78,
    hue: 35,
    bio: 'Handcrafted multi-tier wedding and debut cakes with buttercream, fondant, and fresh floral accents.',
    ownerUid: 'system',
    isActive: true,
    bookedDays: [12, 19, 27],
    packages: [
      {
        name: '2-Tier Classic',
        price: 6500,
        description: 'All-edible 6" + 9" custom cake with delivery inside city',
      },
      {
        name: '3-Tier Signature',
        price: 12500,
        description: '3-tier floral centerpiece cake plus 30 matching cupcakes',
      },
      {
        name: 'Grand Dessert Table',
        price: 22000,
        description: '3-tier cake + 80 pastries, cake pops, and grazing styling',
      },
    ],
  },
  {
    id: '9',
    name: 'Atelier Mariposa Gowns',
    categories: 'Gowns',
    city: 'Dipolog, Zamboanga del Norte',
    rating: 4.8,
    reviewCount: 49,
    hue: 330,
    bio: 'Bespoke bridal gowns, barong tagalog, and full entourage suit and dress rentals.',
    ownerUid: 'system',
    isActive: true,
    bookedDays: [7, 14, 21],
    packages: [
      {
        name: 'Bridal Rental',
        price: 14000,
        description: 'First-wear or premium couture gown with veil and alterations',
      },
      {
        name: 'Bride + Groom Duo',
        price: 22000,
        description: 'Bridal gown + custom-fitted barong or suit rental',
      },
      {
        name: 'Full Entourage Set',
        price: 42000,
        description: 'Bride, groom, 6 bridesmaids, 6 groomsmen, and parents',
      },
    ],
  },
  {
    id: '10',
    name: 'SnapVinta Photobooth',
    categories: 'Photobooth, Photoman',
    city: 'Zamboanga City',
    rating: 4.7,
    reviewCount: 91,
    hue: 185,
    bio: 'Mirror booths, 360 spin cam, and roaming DSLR photoman with instant 4R magnetic prints.',
    ownerUid: 'system',
    isActive: true,
    bookedDays: [5, 13, 26],
    allowsDoubleBooking: true,
    maxBookingsPerDay: 2,
    doubleBookingNote: 'Up to 2 photo & 360 booth setups per day',
    packages: [
      {
        name: 'Classic Unlimited 2hrs',
        price: 5500,
        description: '2 hours unlimited prints, custom frame overlay, props',
      },
      {
        name: 'Mirror Booth + Photoman',
        price: 11000,
        description: '3 hours mirror booth plus roaming DSLR print station',
      },
      {
        name: '360 Video Booth VIP',
        price: 15500,
        description: '3 hours 360 platform, stanchions, instant AirDrop/QR sharing',
      },
    ],
  },
  {
    id: '11',
    name: 'MC Marco Peninsula',
    categories: 'Hosts',
    city: 'Ipil, Zamboanga Sibugay',
    rating: 4.9,
    reviewCount: 57,
    hue: 225,
    bio: 'Bilingual wedding & corporate host (English, Tagalog, Chavacano, Bisaya) with seamless program pacing.',
    ownerUid: 'system',
    isActive: true,
    bookedDays: [6, 14, 28],
    packages: [
      {
        name: 'Reception Hosting',
        price: 8000,
        description: 'Program script consultation, 4-hour reception hosting',
      },
      {
        name: 'Host + Acoustic Duo',
        price: 16500,
        description: 'Full hosting plus live ceremony & dinner acoustic set',
      },
    ],
  },
  {
    id: '12',
    name: 'Casa Silla Event Rentals',
    categories: 'Rentals',
    city: 'Zamboanga City',
    rating: 4.7,
    reviewCount: 44,
    hue: 165,
    bio: 'Tiffany chairs, sweetheart sofas, glass banquet tables, LED marquees, and crystal chandeliers.',
    ownerUid: 'system',
    isActive: true,
    bookedDays: [12, 19, 26],
    allowsDoubleBooking: true,
    maxBookingsPerDay: 2,
    doubleBookingNote: 'Up to 2 event rental dispatches per day',
    packages: [
      {
        name: '100 Tiffany Chairs',
        price: 9500,
        description: 'Gold or white Tiffany chairs with cushions and delivery',
      },
      {
        name: 'Lounge & Sweetheart Set',
        price: 15000,
        description: 'Tufted bridal sofa, cocktail tables, arch frame, backdrop',
      },
      {
        name: 'Full 200-Pax Banquet Gear',
        price: 34000,
        description: 'Tables, Tiffany chairs, linens, centerpiece stands, truss',
      },
    ],
  },
];

export const SAMPLE_ADMIN_APPLICATIONS: SupplierApplication[] = [
  {
    id: 'sample-app-1',
    applicantUid: 'sample_1',
    businessName: 'Lumina Sounds',
    category: 'Lights and Sounds',
    city: 'Pagadian City',
    email: 'lumina@example.com',
    phone: '0917 555 0101',
    submittedLabel: 'Nov 21',
    status: 'Pending',
  },
  {
    id: 'sample-app-2',
    applicantUid: 'sample_2',
    businessName: 'Kusina ni Aling Rosa',
    category: 'Caterers',
    city: 'Dipolog City',
    email: 'rosa@example.com',
    phone: '0918 555 0142',
    submittedLabel: 'Nov 22',
    status: 'Pending',
  },
  {
    id: 'sample-app-3',
    applicantUid: 'sample_3',
    businessName: 'Basilan Blooms',
    category: 'Florists & Styling',
    city: 'Isabela City',
    email: 'blooms@example.com',
    phone: '0919 555 0177',
    submittedLabel: 'Nov 18',
    status: 'Approved',
  },
];

export const REPORT_REASONS: readonly ReportReason[] = [
  'No-show or unresponsive',
  'Misleading package or pricing',
  'Requested off-platform payment',
  'Unprofessional conduct',
  'Deposit or refund issue',
  'Other',
] as const;

export const SAMPLE_ADMIN_REPORTS: SupplierReport[] = [
  {
    id: 'sample-rep-1',
    reporterUid: 'sample_client_1',
    reporterName: 'Camille Santos',
    reporterEmail: 'camille.santos@example.com',
    supplierId: '2',
    supplierName: 'Vinta Events Co.',
    bookingId: 'bk_sample_101',
    bookingDate: 'Nov 18, 2026',
    reason: 'Requested off-platform payment',
    details: 'Asked to send the remaining balance via personal GCash outside the EventHub booking flow.',
    status: 'Open',
    createdLabel: 'Nov 23',
  },
  {
    id: 'sample-rep-2',
    reporterUid: 'sample_client_2',
    reporterName: 'Rafael Cruz',
    reporterEmail: 'rafael.cruz@example.com',
    supplierId: '4',
    supplierName: 'Mesa Ni Lola Catering',
    reason: 'Misleading package or pricing',
    details: 'Quoted extra service charge per table not listed under the Buffet 100 pax description.',
    status: 'Under Review',
    adminNote: 'Contacted supplier for updated menu breakdown.',
    createdLabel: 'Nov 20',
  },
];

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildShuffledCategories(): string[] {
  const [all, ...rest] = CATEGORIES;
  return [all, ...shuffleArray(rest)];
}

export const MAX_SUPPLIER_BOOKINGS_PER_DAY = 2;

export function getMaxBookingsPerDay(
  supplier: Pick<Supplier, 'allowsDoubleBooking' | 'maxBookingsPerDay'>
): number {
  if (!supplier.allowsDoubleBooking) return 1;
  return Math.min(
    MAX_SUPPLIER_BOOKINGS_PER_DAY,
    Math.max(1, supplier.maxBookingsPerDay ?? MAX_SUPPLIER_BOOKINGS_PER_DAY)
  );
}

export function formatPhp(amount: number): string {
  return '₱' + Math.round(amount).toLocaleString('en-PH');
}

export function matchesCategory(supplierCategories: string, selectedCategory: string): boolean {
  if (selectedCategory === 'All') return true;
  if (supplierCategories.includes(selectedCategory)) return true;
  if (selectedCategory === 'Photo & Video' && /Photographer|Videographer/.test(supplierCategories)) {
    return true;
  }
  if (selectedCategory === 'Photoman' && /Photographer/.test(supplierCategories)) {
    return true;
  }
  return false;
}
