import type { GeoResult } from "./types";

interface Coords {
  lat: number;
  lon: number;
  label: string;
}

const KNOWN_LOCATIONS: Record<string, Coords> = {
  // North America — US
  "san francisco": { lat: 37.7749, lon: -122.4194, label: "San Francisco, US" },
  "sf": { lat: 37.7749, lon: -122.4194, label: "San Francisco, US" },
  "sf bay area": { lat: 37.6879, lon: -122.2711, label: "SF Bay Area, US" },
  "bay area": { lat: 37.6879, lon: -122.2711, label: "SF Bay Area, US" },
  "silicon valley": { lat: 37.3875, lon: -122.0575, label: "Silicon Valley, US" },
  "oakland": { lat: 37.8044, lon: -122.2712, label: "Oakland, US" },
  "san jose": { lat: 37.3382, lon: -121.8863, label: "San Jose, US" },
  "palo alto": { lat: 37.4419, lon: -122.143, label: "Palo Alto, US" },
  "mountain view": { lat: 37.3861, lon: -122.0839, label: "Mountain View, US" },
  "sunnyvale": { lat: 37.3688, lon: -122.0363, label: "Sunnyvale, US" },
  "los angeles": { lat: 34.0522, lon: -118.2437, label: "Los Angeles, US" },
  "la": { lat: 34.0522, lon: -118.2437, label: "Los Angeles, US" },
  "san diego": { lat: 32.7157, lon: -117.1611, label: "San Diego, US" },
  "seattle": { lat: 47.6062, lon: -122.3321, label: "Seattle, US" },
  "bellevue": { lat: 47.6101, lon: -122.2015, label: "Bellevue, US" },
  "portland": { lat: 45.5152, lon: -122.6784, label: "Portland, US" },
  "austin": { lat: 30.2672, lon: -97.7431, label: "Austin, US" },
  "dallas": { lat: 32.7767, lon: -96.797, label: "Dallas, US" },
  "houston": { lat: 29.7604, lon: -95.3698, label: "Houston, US" },
  "denver": { lat: 39.7392, lon: -104.9903, label: "Denver, US" },
  "boulder": { lat: 40.015, lon: -105.2705, label: "Boulder, US" },
  "salt lake city": { lat: 40.7608, lon: -111.891, label: "Salt Lake City, US" },
  "phoenix": { lat: 33.4484, lon: -112.074, label: "Phoenix, US" },
  "chicago": { lat: 41.8781, lon: -87.6298, label: "Chicago, US" },
  "minneapolis": { lat: 44.9778, lon: -93.265, label: "Minneapolis, US" },
  "detroit": { lat: 42.3314, lon: -83.0458, label: "Detroit, US" },
  "ann arbor": { lat: 42.2808, lon: -83.743, label: "Ann Arbor, US" },
  "new york": { lat: 40.7128, lon: -74.006, label: "New York, US" },
  "new york city": { lat: 40.7128, lon: -74.006, label: "New York, US" },
  "nyc": { lat: 40.7128, lon: -74.006, label: "New York, US" },
  "brooklyn": { lat: 40.6782, lon: -73.9442, label: "Brooklyn, US" },
  "boston": { lat: 42.3601, lon: -71.0589, label: "Boston, US" },
  "cambridge": { lat: 42.3736, lon: -71.1097, label: "Cambridge, US" },
  "philadelphia": { lat: 39.9526, lon: -75.1652, label: "Philadelphia, US" },
  "pittsburgh": { lat: 40.4406, lon: -79.9959, label: "Pittsburgh, US" },
  "washington": { lat: 38.9072, lon: -77.0369, label: "Washington, DC" },
  "washington dc": { lat: 38.9072, lon: -77.0369, label: "Washington, DC" },
  "dc": { lat: 38.9072, lon: -77.0369, label: "Washington, DC" },
  "atlanta": { lat: 33.749, lon: -84.388, label: "Atlanta, US" },
  "raleigh": { lat: 35.7796, lon: -78.6382, label: "Raleigh, US" },
  "durham": { lat: 35.994, lon: -78.8986, label: "Durham, US" },
  "miami": { lat: 25.7617, lon: -80.1918, label: "Miami, US" },
  "nashville": { lat: 36.1627, lon: -86.7816, label: "Nashville, US" },
  "madison": { lat: 43.0731, lon: -89.4012, label: "Madison, US" },
  "columbus": { lat: 39.9612, lon: -82.9988, label: "Columbus, US" },
  "california": { lat: 36.7783, lon: -119.4179, label: "California, US" },
  "texas": { lat: 31.9686, lon: -99.9018, label: "Texas, US" },
  "florida": { lat: 27.6648, lon: -81.5158, label: "Florida, US" },
  "colorado": { lat: 39.5501, lon: -105.7821, label: "Colorado, US" },
  "virginia": { lat: 37.4316, lon: -78.6569, label: "Virginia, US" },
  "massachusetts": { lat: 42.4072, lon: -71.3824, label: "Massachusetts, US" },
  "oregon": { lat: 43.8041, lon: -120.5542, label: "Oregon, US" },
  "utah": { lat: 39.321, lon: -111.0937, label: "Utah, US" },
  "michigan": { lat: 44.3148, lon: -85.6024, label: "Michigan, US" },
  "north carolina": { lat: 35.7596, lon: -79.0193, label: "North Carolina, US" },
  "pennsylvania": { lat: 41.2033, lon: -77.1945, label: "Pennsylvania, US" },
  "usa": { lat: 39.8283, lon: -98.5795, label: "United States" },
  "us": { lat: 39.8283, lon: -98.5795, label: "United States" },
  "united states": { lat: 39.8283, lon: -98.5795, label: "United States" },

  // North America — Canada & Mexico
  "toronto": { lat: 43.6532, lon: -79.3832, label: "Toronto, CA" },
  "vancouver": { lat: 49.2827, lon: -123.1207, label: "Vancouver, CA" },
  "montreal": { lat: 45.5017, lon: -73.5673, label: "Montreal, CA" },
  "ottawa": { lat: 45.4215, lon: -75.6972, label: "Ottawa, CA" },
  "waterloo": { lat: 43.4643, lon: -80.5204, label: "Waterloo, CA" },
  "calgary": { lat: 51.0447, lon: -114.0719, label: "Calgary, CA" },
  "canada": { lat: 56.1304, lon: -106.3468, label: "Canada" },
  "mexico city": { lat: 19.4326, lon: -99.1332, label: "Mexico City, MX" },
  "guadalajara": { lat: 20.6597, lon: -103.3496, label: "Guadalajara, MX" },
  "mexico": { lat: 23.6345, lon: -102.5528, label: "Mexico" },

  // South America
  "sao paulo": { lat: -23.5505, lon: -46.6333, label: "São Paulo, BR" },
  "rio de janeiro": { lat: -22.9068, lon: -43.1729, label: "Rio de Janeiro, BR" },
  "florianopolis": { lat: -27.5954, lon: -48.548, label: "Florianópolis, BR" },
  "brazil": { lat: -14.235, lon: -51.9253, label: "Brazil" },
  "brasil": { lat: -14.235, lon: -51.9253, label: "Brazil" },
  "buenos aires": { lat: -34.6037, lon: -58.3816, label: "Buenos Aires, AR" },
  "argentina": { lat: -38.4161, lon: -63.6167, label: "Argentina" },
  "bogota": { lat: 4.711, lon: -74.0721, label: "Bogotá, CO" },
  "medellin": { lat: 6.2442, lon: -75.5812, label: "Medellín, CO" },
  "colombia": { lat: 4.5709, lon: -74.2973, label: "Colombia" },
  "santiago": { lat: -33.4489, lon: -70.6693, label: "Santiago, CL" },
  "chile": { lat: -35.6751, lon: -71.543, label: "Chile" },
  "lima": { lat: -12.0464, lon: -77.0428, label: "Lima, PE" },
  "montevideo": { lat: -34.9011, lon: -56.1645, label: "Montevideo, UY" },

  // Europe
  "london": { lat: 51.5072, lon: -0.1276, label: "London, UK" },
  "manchester": { lat: 53.4808, lon: -2.2426, label: "Manchester, UK" },
  "edinburgh": { lat: 55.9533, lon: -3.1883, label: "Edinburgh, UK" },
  "bristol": { lat: 51.4545, lon: -2.5879, label: "Bristol, UK" },
  "oxford": { lat: 51.752, lon: -1.2577, label: "Oxford, UK" },
  "uk": { lat: 55.3781, lon: -3.436, label: "United Kingdom" },
  "united kingdom": { lat: 55.3781, lon: -3.436, label: "United Kingdom" },
  "england": { lat: 52.3555, lon: -1.1743, label: "England, UK" },
  "dublin": { lat: 53.3498, lon: -6.2603, label: "Dublin, IE" },
  "ireland": { lat: 53.4129, lon: -8.2439, label: "Ireland" },
  "paris": { lat: 48.8566, lon: 2.3522, label: "Paris, FR" },
  "lyon": { lat: 45.764, lon: 4.8357, label: "Lyon, FR" },
  "toulouse": { lat: 43.6047, lon: 1.4442, label: "Toulouse, FR" },
  "france": { lat: 46.2276, lon: 2.2137, label: "France" },
  "berlin": { lat: 52.52, lon: 13.405, label: "Berlin, DE" },
  "munich": { lat: 48.1351, lon: 11.582, label: "Munich, DE" },
  "munchen": { lat: 48.1351, lon: 11.582, label: "Munich, DE" },
  "hamburg": { lat: 53.5511, lon: 9.9937, label: "Hamburg, DE" },
  "frankfurt": { lat: 50.1109, lon: 8.6821, label: "Frankfurt, DE" },
  "cologne": { lat: 50.9375, lon: 6.9603, label: "Cologne, DE" },
  "stuttgart": { lat: 48.7758, lon: 9.1829, label: "Stuttgart, DE" },
  "germany": { lat: 51.1657, lon: 10.4515, label: "Germany" },
  "deutschland": { lat: 51.1657, lon: 10.4515, label: "Germany" },
  "amsterdam": { lat: 52.3676, lon: 4.9041, label: "Amsterdam, NL" },
  "utrecht": { lat: 52.0907, lon: 5.1214, label: "Utrecht, NL" },
  "rotterdam": { lat: 51.9244, lon: 4.4777, label: "Rotterdam, NL" },
  "netherlands": { lat: 52.1326, lon: 5.2913, label: "Netherlands" },
  "the netherlands": { lat: 52.1326, lon: 5.2913, label: "Netherlands" },
  "brussels": { lat: 50.8503, lon: 4.3517, label: "Brussels, BE" },
  "belgium": { lat: 50.5039, lon: 4.4699, label: "Belgium" },
  "zurich": { lat: 47.3769, lon: 8.5417, label: "Zurich, CH" },
  "geneva": { lat: 46.2044, lon: 6.1432, label: "Geneva, CH" },
  "switzerland": { lat: 46.8182, lon: 8.2275, label: "Switzerland" },
  "vienna": { lat: 48.2082, lon: 16.3738, label: "Vienna, AT" },
  "austria": { lat: 47.5162, lon: 14.5501, label: "Austria" },
  "madrid": { lat: 40.4168, lon: -3.7038, label: "Madrid, ES" },
  "barcelona": { lat: 41.3874, lon: 2.1686, label: "Barcelona, ES" },
  "valencia": { lat: 39.4699, lon: -0.3763, label: "Valencia, ES" },
  "spain": { lat: 40.4637, lon: -3.7492, label: "Spain" },
  "lisbon": { lat: 38.7223, lon: -9.1393, label: "Lisbon, PT" },
  "porto": { lat: 41.1579, lon: -8.6291, label: "Porto, PT" },
  "portugal": { lat: 39.3999, lon: -8.2245, label: "Portugal" },
  "milan": { lat: 45.4642, lon: 9.19, label: "Milan, IT" },
  "rome": { lat: 41.9028, lon: 12.4964, label: "Rome, IT" },
  "italy": { lat: 41.8719, lon: 12.5674, label: "Italy" },
  "stockholm": { lat: 59.3293, lon: 18.0686, label: "Stockholm, SE" },
  "gothenburg": { lat: 57.7089, lon: 11.9746, label: "Gothenburg, SE" },
  "sweden": { lat: 60.1282, lon: 18.6435, label: "Sweden" },
  "oslo": { lat: 59.9139, lon: 10.7522, label: "Oslo, NO" },
  "norway": { lat: 60.472, lon: 8.4689, label: "Norway" },
  "copenhagen": { lat: 55.6761, lon: 12.5683, label: "Copenhagen, DK" },
  "denmark": { lat: 56.2639, lon: 9.5018, label: "Denmark" },
  "helsinki": { lat: 60.1699, lon: 24.9384, label: "Helsinki, FI" },
  "finland": { lat: 61.9241, lon: 25.7482, label: "Finland" },
  "warsaw": { lat: 52.2297, lon: 21.0122, label: "Warsaw, PL" },
  "krakow": { lat: 50.0647, lon: 19.945, label: "Kraków, PL" },
  "wroclaw": { lat: 51.1079, lon: 17.0385, label: "Wrocław, PL" },
  "poland": { lat: 51.9194, lon: 19.1451, label: "Poland" },
  "prague": { lat: 50.0755, lon: 14.4378, label: "Prague, CZ" },
  "czech republic": { lat: 49.8175, lon: 15.473, label: "Czechia" },
  "czechia": { lat: 49.8175, lon: 15.473, label: "Czechia" },
  "budapest": { lat: 47.4979, lon: 19.0402, label: "Budapest, HU" },
  "hungary": { lat: 47.1625, lon: 19.5033, label: "Hungary" },
  "bucharest": { lat: 44.4268, lon: 26.1025, label: "Bucharest, RO" },
  "romania": { lat: 45.9432, lon: 24.9668, label: "Romania" },
  "athens": { lat: 37.9838, lon: 23.7275, label: "Athens, GR" },
  "greece": { lat: 39.0742, lon: 21.8243, label: "Greece" },
  "kyiv": { lat: 50.4501, lon: 30.5234, label: "Kyiv, UA" },
  "kiev": { lat: 50.4501, lon: 30.5234, label: "Kyiv, UA" },
  "ukraine": { lat: 48.3794, lon: 31.1656, label: "Ukraine" },
  "istanbul": { lat: 41.0082, lon: 28.9784, label: "Istanbul, TR" },
  "turkey": { lat: 38.9637, lon: 35.2433, label: "Turkey" },
  "turkiye": { lat: 38.9637, lon: 35.2433, label: "Turkey" },
  "tallinn": { lat: 59.437, lon: 24.7536, label: "Tallinn, EE" },
  "vilnius": { lat: 54.6872, lon: 25.2797, label: "Vilnius, LT" },
  "belgrade": { lat: 44.7866, lon: 20.4489, label: "Belgrade, RS" },
  "sofia": { lat: 42.6977, lon: 23.3219, label: "Sofia, BG" },
  "zagreb": { lat: 45.815, lon: 15.9819, label: "Zagreb, HR" },

  // Middle East & Africa
  "tel aviv": { lat: 32.0853, lon: 34.7818, label: "Tel Aviv, IL" },
  "israel": { lat: 31.0461, lon: 34.8516, label: "Israel" },
  "dubai": { lat: 25.2048, lon: 55.2708, label: "Dubai, AE" },
  "cairo": { lat: 30.0444, lon: 31.2357, label: "Cairo, EG" },
  "lagos": { lat: 6.5244, lon: 3.3792, label: "Lagos, NG" },
  "nigeria": { lat: 9.082, lon: 8.6753, label: "Nigeria" },
  "nairobi": { lat: -1.2921, lon: 36.8219, label: "Nairobi, KE" },
  "kenya": { lat: -0.0236, lon: 37.9062, label: "Kenya" },
  "cape town": { lat: -33.9249, lon: 18.4241, label: "Cape Town, ZA" },
  "johannesburg": { lat: -26.2041, lon: 28.0473, label: "Johannesburg, ZA" },
  "south africa": { lat: -30.5595, lon: 22.9375, label: "South Africa" },

  // Asia
  "bengaluru": { lat: 12.9716, lon: 77.5946, label: "Bengaluru, IN" },
  "bangalore": { lat: 12.9716, lon: 77.5946, label: "Bengaluru, IN" },
  "hyderabad": { lat: 17.385, lon: 78.4867, label: "Hyderabad, IN" },
  "mumbai": { lat: 19.076, lon: 72.8777, label: "Mumbai, IN" },
  "pune": { lat: 18.5204, lon: 73.8567, label: "Pune, IN" },
  "delhi": { lat: 28.7041, lon: 77.1025, label: "Delhi, IN" },
  "new delhi": { lat: 28.6139, lon: 77.209, label: "New Delhi, IN" },
  "chennai": { lat: 13.0827, lon: 80.2707, label: "Chennai, IN" },
  "gurgaon": { lat: 28.4595, lon: 77.0266, label: "Gurugram, IN" },
  "noida": { lat: 28.5355, lon: 77.391, label: "Noida, IN" },
  "kolkata": { lat: 22.5726, lon: 88.3639, label: "Kolkata, IN" },
  "india": { lat: 20.5937, lon: 78.9629, label: "India" },
  "beijing": { lat: 39.9042, lon: 116.4074, label: "Beijing, CN" },
  "shanghai": { lat: 31.2304, lon: 121.4737, label: "Shanghai, CN" },
  "shenzhen": { lat: 22.5431, lon: 114.0579, label: "Shenzhen, CN" },
  "hangzhou": { lat: 30.2741, lon: 120.1551, label: "Hangzhou, CN" },
  "guangzhou": { lat: 23.1291, lon: 113.2644, label: "Guangzhou, CN" },
  "chengdu": { lat: 30.5728, lon: 104.0668, label: "Chengdu, CN" },
  "nanjing": { lat: 32.0603, lon: 118.7969, label: "Nanjing, CN" },
  "wuhan": { lat: 30.5928, lon: 114.3055, label: "Wuhan, CN" },
  "xi'an": { lat: 34.3416, lon: 108.9398, label: "Xi'an, CN" },
  "xian": { lat: 34.3416, lon: 108.9398, label: "Xi'an, CN" },
  "suzhou": { lat: 31.2989, lon: 120.5853, label: "Suzhou, CN" },
  "china": { lat: 35.8617, lon: 104.1954, label: "China" },
  "hong kong": { lat: 22.3193, lon: 114.1694, label: "Hong Kong" },
  "taipei": { lat: 25.033, lon: 121.5654, label: "Taipei, TW" },
  "taiwan": { lat: 23.6978, lon: 120.9605, label: "Taiwan" },
  "tokyo": { lat: 35.6762, lon: 139.6503, label: "Tokyo, JP" },
  "osaka": { lat: 34.6937, lon: 135.5023, label: "Osaka, JP" },
  "kyoto": { lat: 35.0116, lon: 135.7681, label: "Kyoto, JP" },
  "japan": { lat: 36.2048, lon: 138.2529, label: "Japan" },
  "seoul": { lat: 37.5665, lon: 126.978, label: "Seoul, KR" },
  "south korea": { lat: 35.9078, lon: 127.7669, label: "South Korea" },
  "korea": { lat: 35.9078, lon: 127.7669, label: "South Korea" },
  "singapore": { lat: 1.3521, lon: 103.8198, label: "Singapore" },
  "bangkok": { lat: 13.7563, lon: 100.5018, label: "Bangkok, TH" },
  "thailand": { lat: 15.87, lon: 100.9925, label: "Thailand" },
  "ho chi minh city": { lat: 10.8231, lon: 106.6297, label: "Ho Chi Minh City, VN" },
  "hanoi": { lat: 21.0278, lon: 105.8342, label: "Hanoi, VN" },
  "vietnam": { lat: 14.0583, lon: 108.2772, label: "Vietnam" },
  "jakarta": { lat: -6.2088, lon: 106.8456, label: "Jakarta, ID" },
  "indonesia": { lat: -0.7893, lon: 113.9213, label: "Indonesia" },
  "kuala lumpur": { lat: 3.139, lon: 101.6869, label: "Kuala Lumpur, MY" },
  "manila": { lat: 14.5995, lon: 120.9842, label: "Manila, PH" },
  "karachi": { lat: 24.8607, lon: 67.0011, label: "Karachi, PK" },
  "lahore": { lat: 31.5204, lon: 74.3587, label: "Lahore, PK" },
  "dhaka": { lat: 23.8103, lon: 90.4125, label: "Dhaka, BD" },

  // Oceania
  "sydney": { lat: -33.8688, lon: 151.2093, label: "Sydney, AU" },
  "melbourne": { lat: -37.8136, lon: 144.9631, label: "Melbourne, AU" },
  "brisbane": { lat: -27.4705, lon: 153.026, label: "Brisbane, AU" },
  "perth": { lat: -31.9505, lon: 115.8605, label: "Perth, AU" },
  "australia": { lat: -25.2744, lon: 133.7751, label: "Australia" },
  "auckland": { lat: -36.8509, lon: 174.7645, label: "Auckland, NZ" },
  "wellington": { lat: -41.2865, lon: 174.7762, label: "Wellington, NZ" },
  "new zealand": { lat: -40.9006, lon: 174.886, label: "New Zealand" },
};

const NON_GEO_STRINGS = new Set([
  "",
  "earth",
  "planet earth",
  "world",
  "worldwide",
  "global",
  "remote",
  "anywhere",
  "everywhere",
  "internet",
  "the internet",
  "cloud",
  "the cloud",
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "home",
  "mars",
  "moon",
  "the moon",
  "space",
  "nowhere",
  "n/a",
  "none",
  "null",
  "undefined",
  "eu",
  "europe",
  "asia",
]);

const US_STATE_ABBR: Record<string, Coords> = {
  ca: { lat: 36.7783, lon: -119.4179, label: "California, US" },
  ny: { lat: 42.1657, lon: -74.9481, label: "New York, US" },
  wa: { lat: 47.7511, lon: -120.7401, label: "Washington, US" },
  tx: { lat: 31.9686, lon: -99.9018, label: "Texas, US" },
  ma: { lat: 42.4072, lon: -71.3824, label: "Massachusetts, US" },
  co: { lat: 39.5501, lon: -105.7821, label: "Colorado, US" },
  il: { lat: 40.6331, lon: -89.3985, label: "Illinois, US" },
  fl: { lat: 27.6648, lon: -81.5158, label: "Florida, US" },
  ga: { lat: 32.1656, lon: -82.9001, label: "Georgia, US" },
  nc: { lat: 35.7596, lon: -79.0193, label: "North Carolina, US" },
  va: { lat: 37.4316, lon: -78.6569, label: "Virginia, US" },
  or: { lat: 43.8041, lon: -120.5542, label: "Oregon, US" },
  pa: { lat: 41.2033, lon: -77.1945, label: "Pennsylvania, US" },
  mi: { lat: 44.3148, lon: -85.6024, label: "Michigan, US" },
  mn: { lat: 46.7296, lon: -94.6859, label: "Minnesota, US" },
  ut: { lat: 39.321, lon: -111.0937, label: "Utah, US" },
  az: { lat: 34.0489, lon: -111.0937, label: "Arizona, US" },
  oh: { lat: 40.4173, lon: -82.9071, label: "Ohio, US" },
};

export interface GeoCacheEntry {
  result: GeoResult | null;
  fetchedAt: number;
}

export type GeoCacheMap = Record<string, GeoCacheEntry>;

const POSITIVE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const NEGATIVE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function normalizeLocationKey(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N},\s'.-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function lookupBuiltinLocation(raw: string): GeoResult | null {
  const normalized = normalizeLocationKey(raw);
  if (!normalized || NON_GEO_STRINGS.has(normalized)) {
    return null;
  }

  // Exact match
  const exact = KNOWN_LOCATIONS[normalized];
  if (exact) {
    return { ...exact, source: "builtin" };
  }

  // Segment match (e.g. "San Francisco, CA, USA" -> try parts left-to-right for specificity)
  const parts = normalized
    .split(/[,/|]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  for (const part of parts) {
    const match = KNOWN_LOCATIONS[part];
    if (match) {
      return { ...match, source: "builtin" };
    }
  }

  // Check US state abbreviation only when paired with another segment (e.g. "Boulder, CO")
  if (parts.length >= 2) {
    const last = parts[parts.length - 1];
    if (US_STATE_ABBR[last]) {
      return { ...US_STATE_ABBR[last], source: "builtin" };
    }
    const second = parts[1];
    if (US_STATE_ABBR[second] && (!parts[2] || parts[2] === "us" || parts[2] === "usa" || parts[2] === "united states")) {
      return { ...US_STATE_ABBR[second], source: "builtin" };
    }
  }

  // Handle "City / Country" or "San Francisco CA" without commas (word-boundary safe)
  const compact = normalized.replace(/[.,]/g, "");
  for (const [key, coords] of Object.entries(KNOWN_LOCATIONS)) {
    if (key.length >= 5) {
      const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`\\b${escaped}\\b`).test(compact)) {
        return { ...coords, source: "builtin" };
      }
    }
  }

  return null;
}

export function isNonGeoString(raw: string): boolean {
  const normalized = normalizeLocationKey(raw);
  return !normalized || NON_GEO_STRINGS.has(normalized);
}

export async function geocodeLocation(
  raw: string,
  cache: GeoCacheMap,
  budget: { remaining: number; pending: number; dirty: boolean }
): Promise<GeoResult | null> {
  const key = normalizeLocationKey(raw);
  if (!key || NON_GEO_STRINGS.has(key)) {
    return null;
  }

  // 1. Zero-cost built-in lookup covers most developer hubs instantly.
  const builtin = lookupBuiltinLocation(raw);
  if (builtin) {
    return builtin;
  }

  // 2. Check cached Nominatim hit or negative miss.
  const now = Date.now();
  const cached = cache[key];
  if (cached) {
    const ttl = cached.result ? POSITIVE_TTL_MS : NEGATIVE_TTL_MS;
    if (now - cached.fetchedAt < ttl) {
      return cached.result;
    }
  }

  // 3. Respect subrequest budget & Nominatim politeness.
  if (budget.remaining <= 0) {
    budget.pending += 1;
    return null;
  }

  budget.remaining -= 1;

  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");
    url.searchParams.set("q", raw.trim());

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": "git-world-map/0.1 (Cloudflare Worker demo app)",
        Accept: "application/json",
      },
    });

    if (!res.ok) {
      // Do not permanently cache transient rate-limit or upstream failures.
      if (res.status === 429 || res.status >= 500) {
        budget.pending += 1;
      }
      return null;
    }

    const rows = (await res.json()) as Array<{
      lat: string;
      lon: string;
      display_name?: string;
    }>;

    if (!Array.isArray(rows) || rows.length === 0) {
      cache[key] = { result: null, fetchedAt: now };
      budget.dirty = true;
      return null;
    }

    const first = rows[0];
    const lat = Number.parseFloat(first.lat);
    const lon = Number.parseFloat(first.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      cache[key] = { result: null, fetchedAt: now };
      budget.dirty = true;
      return null;
    }

    const parts = (first.display_name || raw)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const shortLabel =
      parts.length >= 2 ? `${parts[0]}, ${parts[parts.length - 1]}` : parts[0] || raw.trim();

    const result: GeoResult = {
      label: shortLabel,
      lat,
      lon,
      source: "nominatim",
    };

    cache[key] = { result, fetchedAt: now };
    budget.dirty = true;
    return result;
  } catch {
    return null;
  }
}
