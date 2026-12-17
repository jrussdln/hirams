// Aliased: `usePostalPH` is a plain data factory, not a React hook —
// the default name would trip react-hooks/rules-of-hooks.
import getPostalPH from "use-postal-ph";

const normalize = (value) =>
  String(value ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();

/**
 * Format the part of the address typed before the city / municipality
 * (street, village, block number, barangay …) so the barangay carries a
 * "Brgy." label:
 *   "123 Rizal St., Brgy Barcenaga"   -> "123 Rizal St., Brgy. Barcenaga"
 *   "123 Rizal St., Barangay Barcenaga" -> "123 Rizal St., Brgy. Barcenaga"
 *   "123 Rizal St., Barcenaga"        -> "123 Rizal St., Brgy. Barcenaga"
 *   "Barcenaga"                        -> "Brgy. Barcenaga"
 * A prefix that is only a street address (no barangay typed) is left
 * unchanged, e.g. "123 Rizal St." stays "123 Rizal St.".
 */
const formatBarangayPrefix = (rawPrefix) => {
  if (!rawPrefix?.trim()) return "";

  // Normalise any explicit barangay label to "Brgy. "
  let formatted = String(rawPrefix).replace(/\b(?:barangay|brgy)\.?\s+/i, "Brgy. ");

  if (/brgy\./i.test(formatted)) return formatted.trim();

  const parts = formatted
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) return formatted.trim();

  // The segment immediately before the city / municipality is the barangay.
  // Only label it "Brgy. " when it doesn't look like a street address.
  const last = parts[parts.length - 1];
  const streetPattern =
    /\b(st|street|ave|avenue|rd|road|blvd|boulevard|hway|highway|block|lot|phase|zone|subdivision|subd|village|villa)\b/i;
  if (streetPattern.test(last)) return formatted.trim();

  parts[parts.length - 1] = `Brgy. ${last}`;
  return parts.join(", ");
};

// The dataset is static; load it once and normalise it for fast lookups.
let cachedPlaces = null;
const getPlaces = () => {
  if (cachedPlaces) return cachedPlaces;
  const data = getPostalPH().fetchDataLists({ limit: 20000 }).data ?? [];
  cachedPlaces = data.map((place) => ({
    municipality: place.municipality,
    post_code: place.post_code,
    location: place.location,
    townKey: normalize(place.municipality),
    provinceKey: normalize(place.location),
  }));
  return cachedPlaces;
};

/**
 * Find Philippine city / municipality matches for the text currently typed in
 * an address field. The typed value is checked against every town name in the
 * `use-postal-ph` dataset (case-insensitive, whole-word match). Where the
 * same town name repeats across provinces, a row whose province also appears
 * in the typed text is ranked first. Partial fragments are scored lower.
 *
 * @param addressValue  The current text typed in the address field.
 * @returns {Array<{municipality:string, post_code:number, location:string}>}
 */
export function usePostalSuggestions(addressValue) {
  if (!addressValue?.trim()) return [];

  const text = ` ${normalize(addressValue)} `;
  const results = [];

  for (const place of getPlaces()) {
    const town = place.townKey;
    if (town.length < 3) continue;

    const exact = text.includes(` ${town} `) || text.includes(` ${town} CITY `);
    // Partial match: last typed word is the start of the town name
    // (e.g. typed "calap" so "Calapan" is suggested as the user types).
    const fragment = text.trim().split(" ").pop() ?? "";
    const partial =
      !exact &&
      fragment.length >= 3 &&
      (town.startsWith(fragment) || town.includes(` ${fragment}`));

    if (!exact && !partial) continue;

    const province = place.provinceKey;
    const lowerText = ` ${normalize(addressValue)} `;
    const matchedIndex = exact
      ? lowerText.indexOf(` ${town} `)
      : -1;

    // Keep everything the user already typed that comes BEFORE the city /
    // municipality (street, village, block number, barangay …), drop the
    // matched town + anything after it, then rebuild the tail as
    // "<Municipality>, <Province> (<ZIP>), Philippines" (and a second
    // variant without ", Philippines"). Format the barangay with "Brgy. ".
    let prefix = "";
    if (exact && matchedIndex >= 0) {
      prefix = String(addressValue).slice(0, matchedIndex).replace(/[,\s]+$/, "").trim();
    } else {
      // Partial match while typing: drop the trailing fragment being typed.
      prefix = String(addressValue).replace(/[,\s]*[A-Za-z0-9.'-]*\s*$/, "").replace(/[,\s]+$/, "").trim();
    }
    prefix = formatBarangayPrefix(prefix);

    // Format town name: if dataset has "Calapan", make it "Calapan City"
    // (since Calapan is a city). For municipalities like Naujan, keep as-is.
    let townPart = place.municipality;
    const upperTown = townPart.toUpperCase();
    const citiesList = [
      "CALAPAN", "BATANGAS CITY", "LIPA CITY", "TANAUAN CITY", "STO. TOMAS",
      "MANILA", "QUEZON CITY", "CALOOCAN", "PASAY", "MAKATI", "TAGUIG", "PASIG",
      "MANDALUYONG", "MARIKINA", "PARAÑAQUE", "LAS PIÑAS", "MUNTINLUPA", "VALENZUELA",
      "MALABON", "NAVOTAS", "SAN JUAN", "PATEROS", "CEBU CITY", "MANDAUE", "LAPU-LAPU",
      "DAVAO CITY", "ILOILO CITY", "BACOLOD", "CAGAYAN DE ORO", "BAGUIO", "LEGAZPI",
      "NAGA", "ZAMBOANGA CITY", "GENERAL SANTOS", "ILIGAN", "COTABATO CITY", "BUTUAN"
    ];
    if (
      citiesList.some(c => upperTown.includes(c)) ||
      upperTown.includes("CITY")
    ) {
      if (!upperTown.endsWith("CITY")) {
        townPart = `${townPart} City`;
      }
    }

    const provincePart = place.post_code
      ? `${place.location} (${place.post_code})`
      : place.location;

    // Double suggestion per match — the first with ", Philippines", the
    // second without it (same address otherwise).
    const withPhilippines = [prefix, townPart, provincePart, "Philippines"]
      .filter(Boolean)
      .join(", ");
    const withoutPhilippines = [prefix, townPart, provincePart]
      .filter(Boolean)
      .join(", ");

    const score =
      (exact ? 1000 : 0) +
      town.length +
      (province && text.includes(` ${province} `) ? 100 : 0) +
      Number(place.post_code || 0) / 10000;

    // Small epsilon so the ", Philippines" variant always ranks first.
    results.push({
      municipality: place.municipality,
      post_code: place.post_code,
      location: place.location,
      completeAddress: withPhilippines,
      score: score + 0.5,
    });
    results.push({
      municipality: place.municipality,
      post_code: place.post_code,
      location: place.location,
      completeAddress: withoutPhilippines,
      score,
    });
  }

  results.sort((a, b) => b.score - a.score || b.municipality.length - a.municipality.length);
  return results;
}

export default usePostalSuggestions;
