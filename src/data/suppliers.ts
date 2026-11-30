import type { Booking, EventCategory, ReportReason, Review, Supplier, SupplierApplication, SupplierMediaItem, SupplierReport } from '../types';
import { toTimestampMillis } from '../utils/formatTime';

export const EVENT_CATEGORIES: readonly EventCategory[] = [
  'Weddings',
  'Birthdays',
  'Debut',
  'Baptism',
] as const;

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
    businessCategories: ['Weddings', 'Debut', 'Birthdays'],
    bookedDays: [6, 13, 14, 20, 27],
    allowsDoubleBooking: true,
    maxBookingsPerDay: 2,
    doubleBookingNote: '2 full photo & video crews available (Crew A & Crew B)',
    packages: [
      {
        id: 'pkg-1-ceremony',
        name: 'Ceremony Only',
        price: 18000,
        eventCategory: 'Weddings',
        duration: '4 hours',
        description: '4 hours, 1 photographer, 200 edited photos',
        inclusions: ['1 lead documentary photographer', '4 hours coverage', '200+ color-graded digital photos', 'Online gallery delivery'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-1-fullday',
        name: 'Full Day',
        price: 32000,
        eventCategory: 'Weddings',
        duration: '8 hours',
        description: '8 hours, 2 photographers, highlight video',
        inclusions: ['2 photographers + 1 videographer', '8 hours full-day coverage', '3–5 min highlight film', 'USB & cloud gallery'],
        addons: [{ name: 'Same-Day Edit (SDE) Video', price: 9500 }, { name: 'Drone Aerial Coverage', price: 4500 }],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-1-debut',
        name: 'Debut & Birthday Story',
        price: 22000,
        eventCategory: 'Debut',
        duration: '6 hours',
        description: 'Pre-debut portrait session plus 6-hour evening celebration coverage',
        inclusions: ['Pre-debut studio or outdoor portrait session', '6-hour event photo + highlights reel', '150+ edited high-res photos'],
        customQuoteEnabled: true,
        isActive: true,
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
    businessCategories: ['Weddings', 'Debut', 'Baptism', 'Birthdays'],
    bookedDays: [7, 14, 15, 21, 28],
    packages: [
      {
        id: 'pkg-2-dayof',
        name: 'Day-of Coordination',
        price: 15000,
        eventCategory: 'Weddings',
        duration: '12 hours',
        description: 'Timeline, supplier call sheets, 1 coordinator',
        inclusions: ['Detailed event timeline & program flow', 'Supplier confirmation & call sheets', 'Lead coordinator + 2 assistants on-site'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-2-partial',
        name: 'Debut Full Direction',
        price: 28000,
        eventCategory: 'Debut',
        duration: '3 months prep + event day',
        description: '3 months of support, 18 roses & candles coordination, host script',
        inclusions: ['3-month supplier sourcing support', 'Debutante program & cotillion rehearsal', '3-person event day crew'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-2-full',
        name: 'Full Planning',
        price: 60000,
        eventCategory: 'Weddings',
        duration: '6–12 months',
        description: 'Start-to-finish planning and styling direction',
        inclusions: ['Unlimited planning consultations', 'Budget management & vendor negotiation', 'Full 5-person coordination team'],
        customQuoteEnabled: true,
        isActive: true,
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
    businessCategories: ['Weddings', 'Birthdays', 'Debut', 'Baptism'],
    bookedDays: [5, 12, 13, 19, 26],
    packages: [
      {
        id: 'pkg-3-garden',
        name: 'Garden Ceremony',
        price: 25000,
        eventCategory: 'Weddings',
        duration: '4 hours',
        description: 'Lawn, chairs, bridal room, 4 hours',
        inclusions: ['Manicured garden ceremony lawn', '100 white garden chairs', 'Air-conditioned bridal prep suite', 'Dedicated parking'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-3-baptism',
        name: 'Intimate Baptism Pavilion',
        price: 18000,
        eventCategory: 'Baptism',
        duration: '5 hours',
        description: 'Air-conditioned pavilion for 60 guests near cathedral route',
        inclusions: ['Air-conditioned function pavilion (5 hrs)', 'Round banquet tables & Tiffany chairs', 'Basic sound system & projector'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-3-hall',
        name: 'Hall + Garden',
        price: 70000,
        eventCategory: 'Weddings',
        duration: '8 hours',
        description: 'Ceremony and reception, up to 150 guests',
        inclusions: ['Garden lawn + grand reception hall', '2 overnight resort rooms for family', 'Generator backup & valet security'],
        customQuoteEnabled: true,
        isActive: true,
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
    businessCategories: ['Weddings', 'Birthdays', 'Debut', 'Baptism'],
    bookedDays: [6, 13, 14, 20, 27],
    allowsDoubleBooking: true,
    maxBookingsPerDay: 2,
    doubleBookingNote: '2 catering mobile kitchen teams for concurrent venues',
    packages: [
      {
        id: 'pkg-4-b50',
        name: 'Buffet 50 pax',
        price: 32500,
        eventCategory: 'Baptism',
        duration: '4 hours service',
        description: '4 mains, 2 sides, dessert, service staff',
        inclusions: ['4 signature Zamboangueño mains', '2 sides + fresh tropical dessert bar', 'Uniformed banquet servers', 'Complete chafing dishes & glassware'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-4-b100',
        name: 'Buffet 100 pax',
        price: 60000,
        eventCategory: 'Birthdays',
        duration: '5 hours service',
        description: '5 mains, 2 sides, dessert, setup',
        inclusions: ['5 main entrees including Curacha option', 'Styled buffet centerpiece', 'Free food tasting for 4 pax'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-4-plated',
        name: 'Plated 100 pax',
        price: 85000,
        eventCategory: 'Weddings',
        duration: '6 hours service',
        description: '5-course plated service, waiters, linens',
        inclusions: ['5-course plated VIP & guest service', 'Dedicated headwaiters per 2 tables', 'Fine table linens & floral napkins'],
        customQuoteEnabled: true,
        isActive: true,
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
    businessCategories: ['Weddings', 'Debut'],
    bookedDays: [7, 14, 15, 21, 28],
    packages: [
      {
        id: 'pkg-5-bride',
        name: 'Bride Only',
        price: 6500,
        eventCategory: 'Weddings',
        duration: 'Prep + 1 retouch',
        description: 'Trial, hair and makeup, touch-up kit',
        inclusions: ['Airbrush HD bridal makeup & hairstyling', 'Pre-wedding trial session', 'Bridal retouch kit'],
        customQuoteEnabled: false,
        isActive: true,
      },
      {
        id: 'pkg-5-debut',
        name: 'Debutante Glam + 2 Moms',
        price: 9500,
        eventCategory: 'Debut',
        duration: 'Full evening (2 looks)',
        description: 'Grand entrance look plus cotillion hair & makeup change',
        inclusions: ['2 full debutante hair & makeup looks', 'Hair & makeup for 2 guests/moms', 'Lashes & hair accessories styling'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-5-party',
        name: 'Whole Party',
        price: 24000,
        eventCategory: 'Weddings',
        duration: 'Full day',
        description: 'Up to 8 people, two artists',
        inclusions: ['Bride + 7 entourage or mothers', '2 senior artists + 2 hairstylists', 'Groom grooming included'],
        customQuoteEnabled: true,
        isActive: true,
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
    businessCategories: ['Weddings', 'Baptism', 'Birthdays'],
    bookedDays: [5, 12, 13, 19, 26],
    packages: [
      {
        id: 'pkg-6-bouquet',
        name: 'Bouquet Set',
        price: 5500,
        eventCategory: 'Weddings',
        duration: 'Delivery on event morning',
        description: 'Bridal bouquet, 4 entourage, boutonnieres',
        inclusions: ['Fresh tropical bridal bouquet', '4 bridesmaid mini bouquets', '6 boutonnieres + corsages'],
        customQuoteEnabled: false,
        isActive: true,
      },
      {
        id: 'pkg-6-ceremony',
        name: 'Ceremony Styling',
        price: 22000,
        eventCategory: 'Weddings',
        duration: 'Full ceremony setup & teardown',
        description: 'Aisle, arch, altar florals',
        inclusions: ['Statement floral arch', '12 aisle floral markers', 'Altar & welcome easel arrangements'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-6-baptism',
        name: 'Baptism Pastel Table Styling',
        price: 12500,
        eventCategory: 'Baptism',
        duration: '4 hours setup',
        description: 'Fresh floral welcome backdrop & 6 table centerpieces',
        inclusions: ['Custom name backdrop with fresh florals', '6 guest table centerpieces', 'Cake table styling'],
        customQuoteEnabled: true,
        isActive: true,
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
    businessCategories: ['Weddings', 'Debut', 'Birthdays'],
    bookedDays: [6, 13, 20],
    allowsDoubleBooking: true,
    maxBookingsPerDay: 2,
    doubleBookingNote: 'Up to 2 sound and lighting setups for simultaneous events per day',
    packages: [
      {
        id: 'pkg-7-intimate',
        name: 'Intimate Audio + Lights',
        price: 12000,
        eventCategory: 'Birthdays',
        duration: '6 hours',
        description: 'Up to 100 guests, dual speakers, wireless mics, warm uplights',
        inclusions: ['2 powered full-range speakers', '4 wireless microphones', '12 RGBW mood uplights', 'On-site audio technician'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-7-pro',
        name: 'Reception Pro Rig',
        price: 24000,
        eventCategory: 'Weddings',
        duration: '8 hours',
        description: 'Up to 250 guests, subwoofers, moving heads, smoke machine',
        inclusions: ['Line array PA + dual subwoofers', '8 beam moving heads + follow spot', 'Low-lying fog for first dance'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-7-led',
        name: 'LED Wall + Full Concert',
        price: 45000,
        eventCategory: 'Debut',
        duration: '10 hours',
        description: '9x12ft LED wall, full truss lighting, live audio tech',
        inclusions: ['9x12ft P3 indoor/outdoor LED wall', 'Full aluminum truss lighting rig', 'DJ & live band mixer support'],
        customQuoteEnabled: true,
        isActive: true,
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
    businessCategories: ['Weddings', 'Birthdays', 'Debut', 'Baptism'],
    bookedDays: [12, 19, 27],
    packages: [
      {
        id: 'pkg-8-2tier',
        name: '2-Tier Classic',
        price: 6500,
        eventCategory: 'Baptism',
        duration: 'Delivered & styled on-site',
        description: 'All-edible 6" + 9" custom cake with delivery inside city',
        inclusions: ['All-edible 2-tier custom cake', 'Choice of moist chocolate, red velvet, or ube', 'Free delivery within Zamboanga City'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-8-3tier',
        name: '3-Tier Signature',
        price: 12500,
        eventCategory: 'Weddings',
        duration: 'Delivered & styled on-site',
        description: '3-tier floral centerpiece cake plus 30 matching cupcakes',
        inclusions: ['3-tier wedding/debut centerpiece cake', '30 customized theme cupcakes', 'Gold or crystal cake stand rental'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-8-dessert',
        name: 'Grand Dessert Table',
        price: 22000,
        eventCategory: 'Birthdays',
        duration: 'Full table styling',
        description: '3-tier cake + 80 pastries, cake pops, and grazing styling',
        inclusions: ['3-tier themed centerpiece cake', '80 assorted French macarons, cake pops & tartlets', 'Complete table styling & labels'],
        customQuoteEnabled: true,
        isActive: true,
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
    businessCategories: ['Weddings', 'Debut'],
    bookedDays: [7, 14, 21],
    packages: [
      {
        id: 'pkg-9-bridal',
        name: 'Bridal Rental',
        price: 14000,
        eventCategory: 'Weddings',
        duration: '5-day rental window',
        description: 'First-wear or premium couture gown with veil and alterations',
        inclusions: ['Couture bridal gown rental', 'Cathedral or fingertip veil', '2 custom fitting alterations + steaming'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-9-debut',
        name: 'Debutante Ballgown Set',
        price: 11500,
        eventCategory: 'Debut',
        duration: '4-day rental window',
        description: 'Grand ballgown + cocktail change dress with tiara & fitting',
        inclusions: ['Grand ballgown for 18 roses', 'Cocktail party dress for after-party', 'Steaming & garment bag'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-9-entourage',
        name: 'Full Entourage Set',
        price: 42000,
        eventCategory: 'Weddings',
        duration: '5-day rental window',
        description: 'Bride, groom, 6 bridesmaids, 6 groomsmen, and parents',
        inclusions: ['Bride + groom couture attire', '6 bridesmaid gowns + 6 barong/suits', 'Mother of bride & groom dresses'],
        customQuoteEnabled: true,
        isActive: true,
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
    businessCategories: ['Weddings', 'Birthdays', 'Debut', 'Baptism'],
    bookedDays: [5, 13, 26],
    allowsDoubleBooking: true,
    maxBookingsPerDay: 2,
    doubleBookingNote: 'Up to 2 photo & 360 booth setups per day',
    packages: [
      {
        id: 'pkg-10-classic',
        name: 'Classic Unlimited 2hrs',
        price: 5500,
        eventCategory: 'Birthdays',
        duration: '2 hours unlimited',
        description: '2 hours unlimited prints, custom frame overlay, props',
        inclusions: ['Unlimited high-gloss 4R prints', 'Custom event frame template', 'Fun props & 2 booth attendants'],
        customQuoteEnabled: false,
        isActive: true,
      },
      {
        id: 'pkg-10-mirror',
        name: 'Mirror Booth + Photoman',
        price: 11000,
        eventCategory: 'Weddings',
        duration: '3 hours',
        description: '3 hours mirror booth plus roaming DSLR print station',
        inclusions: ['Interactive touch mirror booth', 'Roaming DSLR photoman', 'Magnetic strip upgrades + online album'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-10-360',
        name: '360 Video Booth VIP',
        price: 15500,
        eventCategory: 'Debut',
        duration: '3 hours',
        description: '3 hours 360 platform, stanchions, instant AirDrop/QR sharing',
        inclusions: ['LED 360 spin platform + red carpet', 'Instant slow-mo music video QR sharing', '2 operators + studio ring lights'],
        customQuoteEnabled: true,
        isActive: true,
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
    businessCategories: ['Weddings', 'Debut', 'Birthdays', 'Baptism'],
    bookedDays: [6, 14, 28],
    packages: [
      {
        id: 'pkg-11-hosting',
        name: 'Reception Hosting',
        price: 8000,
        eventCategory: 'Weddings',
        duration: '4 hours reception',
        description: 'Program script consultation, 4-hour reception hosting',
        inclusions: ['1-on-1 program consultation', '4-hour reception hosting (English/Tagalog/Bisaya/Chavacano)', 'Coordination with DJ & lights crew'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-11-acoustic',
        name: 'Host + Acoustic Duo',
        price: 16500,
        eventCategory: 'Debut',
        duration: '5 hours',
        description: 'Full hosting plus live ceremony & dinner acoustic set',
        inclusions: ['Full debut or wedding hosting', 'Live acoustic guitar & vocals for dinner', 'Custom song requests'],
        customQuoteEnabled: true,
        isActive: true,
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
    businessCategories: ['Weddings', 'Birthdays', 'Debut', 'Baptism'],
    bookedDays: [12, 19, 26],
    allowsDoubleBooking: true,
    maxBookingsPerDay: 2,
    doubleBookingNote: 'Up to 2 event rental dispatches per day',
    packages: [
      {
        id: 'pkg-12-chairs',
        name: '100 Tiffany Chairs',
        price: 9500,
        eventCategory: 'Baptism',
        duration: '24-hour event rental',
        description: 'Gold or white Tiffany chairs with cushions and delivery',
        inclusions: ['100 gold or white resin Tiffany chairs', 'Padded white cushions', 'Delivery, arrangement & pickup'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-12-lounge',
        name: 'Lounge & Sweetheart Set',
        price: 15000,
        eventCategory: 'Debut',
        duration: '24-hour event rental',
        description: 'Tufted bridal sofa, cocktail tables, arch frame, backdrop',
        inclusions: ['Tufted velvet sweetheart sofa', '4 cocktail tables with spandex covers', 'Gold geometric backdrop frame'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-12-banquet',
        name: 'Full 200-Pax Banquet Gear',
        price: 34000,
        eventCategory: 'Weddings',
        duration: '24-hour event rental',
        description: 'Tables, Tiffany chairs, linens, centerpiece stands, truss',
        inclusions: ['20 round banquet tables + 200 Tiffany chairs', 'Floor-length premium linens', '20 centerpiece stands + setup team'],
        customQuoteEnabled: true,
        isActive: true,
      },
    ],
  },
  {
    id: '13',
    name: 'Kislap Studio Dapitan',
    categories: 'Photographer',
    city: 'Dapitan, Zamboanga del Norte',
    rating: 5.0,
    reviewCount: 3,
    hue: 290,
    bio: 'Fresh boutique editorial portrait studio specializing in intimate coastal weddings, baptisms, and birthdays in Dapitan & Dipolog.',
    ownerUid: 'system',
    isActive: true,
    joinedLabel: 'November 2026',
    completedBookings: 4,
    businessCategories: ['Weddings', 'Baptism', 'Birthdays'],
    bookedDays: [],
    packages: [
      {
        id: 'pkg-13-baptism',
        name: 'Christening & Family Story',
        price: 8500,
        eventCategory: 'Baptism',
        duration: '3 hours',
        description: 'Church ceremony + family lunch portrait coverage',
        inclusions: ['1 lead photographer', '3 hours coverage (church + reception)', '150+ edited high-res photos'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-13-elopement',
        name: 'Sunset Beach Elopement',
        price: 16500,
        eventCategory: 'Weddings',
        duration: '5 hours',
        description: 'Intimate Dakak & Dapitan shoreline wedding photography',
        inclusions: ['5 hours documentary photography', '250+ edited photos within 7 days', 'Complimentary 20-page layflat mini album'],
        customQuoteEnabled: true,
        isActive: true,
      },
    ],
  },
  {
    id: '14',
    name: 'Bistro Pilar Catering & Grazing',
    categories: 'Caterers',
    city: 'Zamboanga City',
    rating: 4.8,
    reviewCount: 2,
    hue: 12,
    bio: 'Artisanal charcuterie grazing tables and curated fiesta buffets for intimate birthdays, debuts, and baptisms.',
    ownerUid: 'system',
    isActive: true,
    joinedLabel: 'November 2026',
    completedBookings: 2,
    businessCategories: ['Birthdays', 'Baptism', 'Debut'],
    bookedDays: [],
    packages: [
      {
        id: 'pkg-14-graze',
        name: 'Grazing Table 40 pax',
        price: 11500,
        eventCategory: 'Birthdays',
        duration: '3 hours display',
        description: 'Artisan cheeses, cold cuts, tropical fruits & pastries styled on-site',
        inclusions: ['1.8-meter styled grazing spread', 'Eco-wooden plates & bamboo tongs', 'Full setup & styling'],
        customQuoteEnabled: true,
        isActive: true,
      },
      {
        id: 'pkg-14-fiesta',
        name: 'Intimate Fiesta 60 pax',
        price: 29500,
        eventCategory: 'Baptism',
        duration: '4 hours service',
        description: '4 hot mains, pasta, grazing appetizer corner & servers',
        inclusions: ['4 mains + pasta + starter grazing board', 'Uniformed servers & tableware', 'Chilled calamansi & cucumber coolers'],
        customQuoteEnabled: true,
        isActive: true,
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

export interface SatisfactionResult {
  isNewSupplier: boolean;
  percentage: number | null;
  label: string;
  shortLabel: string;
  verifiedCount: number;
  fourFiveStarCount: number;
}

export function getSatisfactionStats(
  rating: number,
  reviewCount: number,
  verifiedReviews: readonly Review[] = [],
  isSeededSystemSupplier = false
): SatisfactionResult {
  // Prefer actual verified Firestore reviews whenever present; for seeded demo suppliers,
  // combine sample historical counts accurately. Never show satisfaction % below 5 reviews.
  if (verifiedReviews.length >= 5) {
    const fourFive = verifiedReviews.filter((r) => r.rating >= 4).length;
    const pct = Math.round((fourFive / verifiedReviews.length) * 100);
    return {
      isNewSupplier: false,
      percentage: pct,
      label: `${pct}% satisfaction`,
      shortLabel: `${pct}%`,
      verifiedCount: verifiedReviews.length,
      fourFiveStarCount: fourFive,
    };
  }

  if (reviewCount < 5) {
    return {
      isNewSupplier: true,
      percentage: null,
      label: 'New Supplier',
      shortLabel: 'New Supplier',
      verifiedCount: Math.max(reviewCount, verifiedReviews.length),
      fourFiveStarCount: verifiedReviews.filter((r) => r.rating >= 4).length,
    };
  }

  // Fallback for seeded demo catalog suppliers with historical baseline counts >= 5
  const sampleFactor = isSeededSystemSupplier
    ? rating >= 4.9
      ? 0.98
      : rating >= 4.8
      ? 0.96
      : rating >= 4.7
      ? 0.94
      : 0.92
    : Math.max(0, Math.min(1, rating / 5));

  const basePositive = Math.round(reviewCount * sampleFactor);
  const pct = Math.min(100, Math.max(0, Math.round((basePositive / reviewCount) * 100)));
  return {
    isNewSupplier: false,
    percentage: pct,
    label: `${pct}% satisfaction`,
    shortLabel: `${pct}%`,
    verifiedCount: reviewCount,
    fourFiveStarCount: basePositive,
  };
}

export function calculateClientSatisfaction(
  rating: number,
  reviewCount: number,
  reviews: readonly Review[] = []
): string {
  return getSatisfactionStats(rating, reviewCount, reviews, true).label;
}

export function getSupplierEventCategories(supplier: Pick<Supplier, 'businessCategories' | 'packages'>): EventCategory[] {
  const set = new Set<EventCategory>();
  for (const cat of supplier.businessCategories || []) {
    set.add(cat);
  }
  for (const pkg of supplier.packages || []) {
    if (pkg.eventCategory && pkg.isActive !== false) {
      set.add(pkg.eventCategory);
    }
  }
  if (set.size === 0) {
    return ['Weddings'];
  }
  return EVENT_CATEGORIES.filter((c) => set.has(c));
}

export function computeRecommendedScore(
  supplier: Supplier,
  stats: { rating: number; reviewCount: number },
  context: {
    selectedCategory: string;
    selectedEventCategory: EventCategory | 'All';
    selectedTown: string;
    mediaCount: number;
    completedBookings: number;
    responseRate: number;
  }
): number {
  let score = 0;

  // 1. Customer ratings & verified review volume
  const reviewConfidence = Math.min(1, stats.reviewCount / 25);
  score += stats.rating * 14 * (0.4 + 0.6 * reviewConfidence);
  score += Math.min(20, Math.log1p(stats.reviewCount) * 5.2);

  // 2. Portfolio completeness (logo, cover, portfolio photos, active packages)
  if (supplier.businessLogo) score += 8;
  if (supplier.coverPhoto || supplier.imageUrl) score += 8;
  score += Math.min(12, context.mediaCount * 2.5);
  const activePackagesCount = (supplier.packages || []).filter((p) => p.isActive !== false).length;
  score += Math.min(10, activePackagesCount * 2.5);

  // 3. Category & Event Category relevance
  if (context.selectedCategory !== 'All' && matchesCategory(supplier.categories, context.selectedCategory)) {
    score += 18;
  }
  if (context.selectedEventCategory !== 'All') {
    const supEvents = getSupplierEventCategories(supplier);
    if (supEvents.includes(context.selectedEventCategory)) {
      score += 18;
    }
  }

  // 4. Completed bookings volume
  score += Math.min(16, Math.log1p(context.completedBookings) * 3.5);

  // 5. Responsiveness
  score += (context.responseRate / 100) * 10;

  // 6. Location proximity
  if (context.selectedTown && context.selectedTown !== 'All') {
    if (matchesLocation(supplier.city, context.selectedTown)) {
      score += 16;
    }
  }

  // 7. Fair new-supplier exposure boost (< 5 verified reviews)
  if (stats.reviewCount < 5) {
    score += 14;
  }

  return score;
}


