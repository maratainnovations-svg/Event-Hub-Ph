import type { Booking, ReportReason, Review, Supplier, SupplierApplication, SupplierReport } from '../types';
import { toTimestampMillis } from '../utils/formatTime';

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

const PENINSULA_COORDINATES: readonly [string, number, number][] = [
  // Independent & regional cities
  ['zamboanga city', 6.9214, 122.079],
  ['isabela', 6.7041, 121.9712],
  ['basilan', 6.7041, 121.9712],

  // Zamboanga del Norte
  ['dipolog', 8.5872, 123.3408],
  ['dapitan', 8.6544, 123.4244],
  ['polanco', 8.5333, 123.3667],
  ['katipunan', 8.5131, 123.2856],
  ['pinan', 8.45, 123.4333],
  ['la libertad', 8.4728, 123.5161],
  ['mutia', 8.4267, 123.4658],
  ['rizal', 8.6131, 123.5419],
  ['sibutad', 8.6178, 123.495],
  ['sergio osmena', 8.2731, 123.4578],
  ['manuel a. roxas', 8.515, 123.2314],
  ['roxas', 8.515, 123.2314],
  ['manukan', 8.5236, 123.1061],
  ['jose dalman', 8.4236, 123.0294],
  ['ponot', 8.4236, 123.0294],
  ['sindangan', 8.2347, 122.9994],
  ['siayan', 8.1511, 123.1119],
  ['leon b. postigo', 8.1656, 122.8783],
  ['bacungan', 8.1656, 122.8783],
  ['salug', 8.1142, 122.7839],
  ['godod', 8.0347, 122.8389],
  ['liloy', 8.1211, 122.6719],
  ['tampilisan', 7.9736, 122.6589],
  ['kalawit', 8.0272, 122.5811],
  ['labason', 8.0653, 122.5214],
  ['gutalac', 7.9344, 122.3936],
  ['baliguian', 7.775, 122.2564],
  ['siocon', 7.7061, 122.1353],
  ['sirawai', 7.59, 122.1372],
  ['sibuco', 7.2917, 122.075],
  ['zamboanga del norte', 8.5872, 123.3408],

  // Zamboanga del Sur
  ['pagadian', 7.8257, 123.437],
  ['labangan', 7.8758, 123.505],
  ['tukuran', 7.8556, 123.5758],
  ['aurora', 7.9497, 123.5836],
  ['molave', 8.0933, 123.4894],
  ['tambulig', 8.0594, 123.5419],
  ['ramon magsaysay', 8.0197, 123.4658],
  ['mahayag', 8.1333, 123.4281],
  ['dumingag', 8.1636, 123.3469],
  ['josefina', 8.2139, 123.5392],
  ['midsalip', 8.0275, 123.2975],
  ['sominot', 7.9775, 123.3375],
  ['tigbao', 7.8322, 123.2719],
  ['lakewood', 7.8483, 123.1536],
  ['kumalarang', 7.7525, 123.1494],
  ['bayog', 7.8781, 123.0631],
  ['lapuyan', 7.6486, 123.1958],
  ['margosatubig', 7.5792, 123.1683],
  ['vincenzo a. sagun', 7.5239, 123.1989],
  ['dumalinao', 7.7789, 123.3853],
  ['guipos', 7.7219, 123.3189],
  ['san miguel', 7.6808, 123.2953],
  ['san pablo', 7.6561, 123.4525],
  ['dinas', 7.6003, 123.3683],
  ['dimataling', 7.5306, 123.3694],
  ['pitogo', 7.4981, 123.3078],
  ['tabina', 7.4578, 123.4247],
  ['zamboanga del sur', 7.8257, 123.437],

  // Zamboanga Sibugay
  ['ipil', 7.7844, 122.5872],
  ['titay', 7.8825, 122.5231],
  ['roseller lim', 7.7375, 122.4358],
  ['r.t. lim', 7.7375, 122.4358],
  ['tungawan', 7.5081, 122.3814],
  ['naga', 7.7753, 122.7106],
  ['kabasalan', 7.7986, 122.7625],
  ['siay', 7.7117, 122.8511],
  ['payao', 7.6147, 122.8478],
  ['imelda', 7.6386, 122.9278],
  ['diplahan', 7.7422, 122.9675],
  ['buug', 7.7261, 123.0592],
  ['malangas', 7.6303, 123.0258],
  ['alicia', 7.5156, 122.9261],
  ['olutanga', 7.3672, 122.8856],
  ['mabuhay', 7.4342, 122.8286],
  ['talusan', 7.4281, 122.8908],
  ['zamboanga sibugay', 7.7844, 122.5872],
];

function resolveTownCoordinates(locationText: string): [number, number] {
  const norm = normalizeLocationText(locationText);
  for (const [keyword, lat, lng] of PENINSULA_COORDINATES) {
    if (norm.includes(keyword)) {
      return [lat, lng];
    }
  }
  return [6.9214, 122.079];
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function stableHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export interface VenueDistanceInfo {
  km: number;
  label: string;
  isNearby: boolean;
}

export function getMockVenueDistance(
  supplier: Pick<Supplier, 'id' | 'city'>,
  selectedTown: string
): VenueDistanceInfo {
  const effectiveTown = !selectedTown || selectedTown === 'All' ? 'Zamboanga City' : selectedTown;
  const [supplierLat, supplierLng] = resolveTownCoordinates(supplier.city);
  const [venueLat, venueLng] = resolveTownCoordinates(effectiveTown);

  const straightLineKm = haversineKm(supplierLat, supplierLng, venueLat, venueLng);
  // Deterministic intra-town / street-routing variance so suppliers in the same town stay distinct
  const hash = stableHash(`${supplier.id}:${effectiveTown}`);
  const localSpreadKm = 0.8 + ((hash % 46) / 10); // 0.8 km – 5.3 km
  const km =
    straightLineKm < 1.5
      ? Number(localSpreadKm.toFixed(1))
      : Math.round(straightLineKm * 1.18 + (hash % 5));

  const formattedKm = km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
  const targetLabel = getLocationLabel(effectiveTown)
    .replace(/^All of\s+/i, '')
    .replace(/\s*\(Capital\)$/i, '')
    .replace(/\s*\(Basilan\)$/i, '');

  return {
    km,
    label: `~${formattedKm} from ${targetLabel}`,
    isNearby: km <= 15,
  };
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
    joinedLabel: 'January 2024',
    completedBookings: 118,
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
    joinedLabel: 'March 2024',
    completedBookings: 74,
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
    joinedLabel: 'May 2024',
    completedBookings: 62,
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
    joinedLabel: 'February 2024',
    completedBookings: 146,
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
    joinedLabel: 'June 2024',
    completedBookings: 89,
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
    joinedLabel: 'August 2024',
    completedBookings: 43,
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
    joinedLabel: 'October 2024',
    completedBookings: 81,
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
    joinedLabel: 'November 2024',
    completedBookings: 97,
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
    joinedLabel: 'January 2025',
    completedBookings: 65,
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
    joinedLabel: 'February 2025',
    completedBookings: 112,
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
    joinedLabel: 'March 2025',
    completedBookings: 78,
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
    joinedLabel: 'April 2025',
    completedBookings: 59,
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

export function getSupplierJoinedLabel(supplier: Pick<Supplier, 'joinedLabel' | 'createdAt'>): string {
  if (supplier.joinedLabel) return supplier.joinedLabel;
  const ms = toTimestampMillis(supplier.createdAt);
  if (ms > 0) {
    return new Date(ms).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }
  return 'November 2026';
}

export function getSupplierCompletedBookings(
  supplier: Pick<Supplier, 'id' | 'completedBookings' | 'reviewCount'>,
  existingBookings: readonly Booking[] = []
): number {
  const baseCount = supplier.completedBookings ?? Math.max(supplier.reviewCount, 0);
  const liveCompleted = existingBookings.filter(
    (b) => b.supplierId === supplier.id && b.status === 'Completed'
  ).length;
  return baseCount + liveCompleted;
}

export const SAMPLE_SUPPLIER_REVIEWS: Record<string, Review[]> = {
  '1': [
    {
      id: 'sample-rev-1a',
      supplierId: '1',
      bookingId: 'sample-bk-1a',
      clientUid: 'sample-u1',
      clientName: 'Bianca & Paolo Reyes',
      eventDate: 'Oct 18, 2026',
      rating: 5,
      comment:
        'Salamat Lens captured every candid moment at our Pasonanca garden wedding. Same-day edit had the whole reception in tears!',
    },
    {
      id: 'sample-rev-1b',
      supplierId: '1',
      bookingId: 'sample-bk-1b',
      clientUid: 'sample-u2',
      clientName: 'Marisol Enriquez',
      eventDate: 'Sep 12, 2026',
      rating: 5,
      comment:
        'Crew arrived 45 minutes early, super calm under pressure, and delivered our full gallery ahead of schedule.',
    },
  ],
  '2': [
    {
      id: 'sample-rev-2a',
      supplierId: '2',
      bookingId: 'sample-bk-2a',
      clientUid: 'sample-u3',
      clientName: 'Clarisse & Miguel Tan',
      eventDate: 'Oct 4, 2026',
      rating: 5,
      comment:
        'Vinta Events Co. handled all supplier call sheets seamlessly so our families actually relaxed and enjoyed the wedding.',
    },
    {
      id: 'sample-rev-2b',
      supplierId: '2',
      bookingId: 'sample-bk-2b',
      clientUid: 'sample-u4',
      clientName: 'Andre Dela Cruz',
      eventDate: 'Aug 23, 2026',
      rating: 5,
      comment:
        'Worth every peso. Our timeline ran right on the minute from church recessional to grand entrance.',
    },
  ],
  '3': [
    {
      id: 'sample-rev-3a',
      supplierId: '3',
      bookingId: 'sample-bk-3a',
      clientUid: 'sample-u5',
      clientName: 'Katrina & Leo Uy',
      eventDate: 'Oct 11, 2026',
      rating: 5,
      comment:
        'Lush garden ceremony space and cool air-conditioned reception hall. Having 12 rooms on-site for relatives made everything effortless.',
    },
    {
      id: 'sample-rev-3b',
      supplierId: '3',
      bookingId: 'sample-bk-3b',
      clientUid: 'sample-u6',
      clientName: 'Jessa Villanueva',
      eventDate: 'Sep 2, 2026',
      rating: 4,
      comment:
        'Very accommodating resort staff and plenty of parking for guests coming from Dapitan and Dipolog.',
    },
  ],
  '4': [
    {
      id: 'sample-rev-4a',
      supplierId: '4',
      bookingId: 'sample-bk-4a',
      clientUid: 'sample-u7',
      clientName: 'Ramon & Sofia Lim',
      eventDate: 'Oct 25, 2026',
      rating: 5,
      comment:
        'Guests are still talking about the curacha and chicken pastel! Generous portions and very attentive banquet waiters.',
    },
    {
      id: 'sample-rev-4b',
      supplierId: '4',
      bookingId: 'sample-bk-4b',
      clientUid: 'sample-u8',
      clientName: 'Tricia Mendoza',
      eventDate: 'Sep 19, 2026',
      rating: 5,
      comment:
        'Food stayed piping hot all evening and the buffet table setup matched our motif cleanly.',
    },
  ],
  '5': [
    {
      id: 'sample-rev-5a',
      supplierId: '5',
      bookingId: 'sample-bk-5a',
      clientUid: 'sample-u9',
      clientName: 'Denise Alvarez',
      eventDate: 'Oct 10, 2026',
      rating: 5,
      comment:
        'Makeup lasted from 6 AM prep through midnight dancing in Zamboanga humidity without creasing.',
    },
    {
      id: 'sample-rev-5b',
      supplierId: '5',
      bookingId: 'sample-bk-5b',
      clientUid: 'sample-u10',
      clientName: 'Hannah Bautista',
      eventDate: 'Aug 30, 2026',
      rating: 5,
      comment:
        'Mara and her second artist finished all 6 entourage looks early and kept the prep room upbeat.',
    },
  ],
  '6': [
    {
      id: 'sample-rev-6a',
      supplierId: '6',
      bookingId: 'sample-bk-6a',
      clientUid: 'sample-u11',
      clientName: 'Nadia & Omar Hasan',
      eventDate: 'Oct 16, 2026',
      rating: 5,
      comment:
        'Fresh tropical blooms and palm arch looked straight out of a magazine. Smelled amazing inside the hall.',
    },
    {
      id: 'sample-rev-6b',
      supplierId: '6',
      bookingId: 'sample-bk-6b',
      clientUid: 'sample-u12',
      clientName: 'Grace Tolentino',
      eventDate: 'Sep 5, 2026',
      rating: 4,
      comment:
        'Thoughtful bouquet styling and fast teardown right after the reception program.',
    },
  ],
  '7': [
    {
      id: 'sample-rev-7a',
      supplierId: '7',
      bookingId: 'sample-bk-7a',
      clientUid: 'sample-u13',
      clientName: 'Kevin & Bea Ramos',
      eventDate: 'Oct 19, 2026',
      rating: 5,
      comment:
        'Zero feedback or mic dropouts all night, and the warm uplights transformed our Pagadian reception hall.',
    },
    {
      id: 'sample-rev-7b',
      supplierId: '7',
      bookingId: 'sample-bk-7b',
      clientUid: 'sample-u14',
      clientName: 'Carlo Navarro',
      eventDate: 'Sep 14, 2026',
      rating: 5,
      comment:
        'LED wall clarity was super crisp for our SDE video and photo slideshow.',
    },
  ],
  '8': [
    {
      id: 'sample-rev-8a',
      supplierId: '8',
      bookingId: 'sample-bk-8a',
      clientUid: 'sample-u15',
      clientName: 'Lorraine & Nico Yu',
      eventDate: 'Oct 24, 2026',
      rating: 5,
      comment:
        'Our 3-tier floral buttercream cake looked gorgeous and tasted even better—not overly sweet and moist inside.',
    },
    {
      id: 'sample-rev-8b',
      supplierId: '8',
      bookingId: 'sample-bk-8b',
      clientUid: 'sample-u16',
      clientName: 'Angela Perez',
      eventDate: 'Sep 21, 2026',
      rating: 5,
      comment:
        'Delivered right on time and styled the entire dessert table effortlessly.',
    },
  ],
  '9': [
    {
      id: 'sample-rev-9a',
      supplierId: '9',
      bookingId: 'sample-bk-9a',
      clientUid: 'sample-u17',
      clientName: 'Patricia & Ian Go',
      eventDate: 'Oct 12, 2026',
      rating: 5,
      comment:
        'Final fitting alterations were spot on. My bridal gown and the groom barong looked timeless in photos.',
    },
    {
      id: 'sample-rev-9b',
      supplierId: '9',
      bookingId: 'sample-bk-9b',
      clientUid: 'sample-u18',
      clientName: 'Samantha Ong',
      eventDate: 'Aug 29, 2026',
      rating: 5,
      comment:
        'All 12 entourage outfits arrived steamed, labeled, and ready for pickup in Dipolog.',
    },
  ],
  '10': [
    {
      id: 'sample-rev-10a',
      supplierId: '10',
      bookingId: 'sample-bk-10a',
      clientUid: 'sample-u19',
      clientName: 'Mikaela & Drew Wee',
      eventDate: 'Oct 17, 2026',
      rating: 5,
      comment:
        'Guests lined up all evening for the mirror booth and roaming photoman magnetic prints. Fast queue and fun props!',
    },
    {
      id: 'sample-rev-10b',
      supplierId: '10',
      bookingId: 'sample-bk-10b',
      clientUid: 'sample-u20',
      clientName: 'Joanne Macrohon',
      eventDate: 'Sep 8, 2026',
      rating: 4,
      comment:
        'Custom print layout matched our invitation suite and digital copies were uploaded the very next morning.',
    },
  ],
  '11': [
    {
      id: 'sample-rev-11a',
      supplierId: '11',
      bookingId: 'sample-bk-11a',
      clientUid: 'sample-u21',
      clientName: 'Danica & Vince Rivera',
      eventDate: 'Oct 20, 2026',
      rating: 5,
      comment:
        'Marco kept energy lively without cheesy games and switched effortlessly between English, Tagalog, and Bisaya for our guests.',
    },
    {
      id: 'sample-rev-11b',
      supplierId: '11',
      bookingId: 'sample-bk-11b',
      clientUid: 'sample-u22',
      clientName: 'Felicity Chua',
      eventDate: 'Sep 6, 2026',
      rating: 5,
      comment:
        'His script consultation beforehand saved us hours of planning stress.',
    },
  ],
  '12': [
    {
      id: 'sample-rev-12a',
      supplierId: '12',
      bookingId: 'sample-bk-12a',
      clientUid: 'sample-u23',
      clientName: 'Elaine & Mark Castillo',
      eventDate: 'Oct 15, 2026',
      rating: 5,
      comment:
        'Spotless gold Tiffany chairs and sweetheart sofa delivered early in the morning with zero scuffs.',
    },
    {
      id: 'sample-rev-12b',
      supplierId: '12',
      bookingId: 'sample-bk-12b',
      clientUid: 'sample-u24',
      clientName: 'Jerome Climaco',
      eventDate: 'Sep 1, 2026',
      rating: 5,
      comment:
        'Smooth setup and pickup coordination with our venue team.',
    },
  ],
};
