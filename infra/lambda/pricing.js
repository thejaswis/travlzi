"use strict";

const SNAPSHOT_DATE = "2026-12-15";
const DEFAULT_BASELINE = Object.freeze({
  origin: "Bengaluru",
  travellers: 2,
  cabin: "economy",
  journeyType: "return",
  nights: 4,
  rooms: 1,
  roomType: "double-or-equivalent-for-two",
  currency: "INR",
  snapshotDate: SNAPSHOT_DATE
});

const ALIASES = Object.freeze({
  bangalore: "bengaluru", bombay: "mumbai", madras: "chennai", calcutta: "kolkata",
  mysore: "mysuru", pondicherry: "puducherry", cochin: "kochi",
  trivandrum: "thiruvananthapuram", calicut: "kozhikode", alleppey: "alappuzha",
  gurgaon: "gurugram", "new delhi": "delhi", "new york": "new york city",
  nyc: "new york city", kl: "kuala lumpur", hk: "hong kong",
  mangalore: "mangaluru"
});

function cityKey(value) {
  const key = String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
  return ALIASES[key] || key;
}

const REGION_DAILY_BASELINES_INR = Object.freeze({
  India: 4200, Asia: 9000, Europe: 15000,
  "North America": 19000, "Latin America": 11000, Africa: 9000, Oceania: 17000
});

// Correct known Indian destinations whose legacy catalogue region is incomplete.
const INDIA_REGION_OVERRIDES = new Set(["jaipur", "kochi", "bangalore", "bengaluru"]);

function completeDestinationDailyCosts(records, dailyCosts = {}) {
  const result = { ...dailyCosts };
  for (const record of records || []) {
    const key = cityKey(record.name);
    if (Number.isFinite(Number(result[key])) && Number(result[key]) > 0) continue;
    const region = INDIA_REGION_OVERRIDES.has(key) ? "India" : record.region;
    const fallback = REGION_DAILY_BASELINES_INR[region];
    if (Number.isFinite(fallback) && fallback > 0) result[key] = fallback;
  }
  return result;
}

function destinationBaselineType(destination, records, dailyCosts = {}) {
  const key = cityKey(destination);
  if (Number.isFinite(Number(dailyCosts[key])) && Number(dailyCosts[key]) > 0) return "destination-specific";
  const record = (records || []).find(item => cityKey(item.name) === key);
  const region = record && (INDIA_REGION_OVERRIDES.has(key) ? "India" : record.region);
  return region && REGION_DAILY_BASELINES_INR[region] ? "regional-fallback" : "unavailable";
}

function roundHundred(value) {
  return Math.max(0, Math.round(value / 100) * 100);
}

function haversineKm(a, b) {
  const rad = value => value * Math.PI / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const lat1 = rad(a.lat);
  const lat2 = rad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function flightEstimate(origin, destination, travellers, coordinates) {
  const originKey = cityKey(origin);
  const destinationKey = cityKey(destination);
  const from = coordinates?.[originKey];
  const to = coordinates?.[destinationKey];
  if (!from || !to || !Number.isFinite(from.lat) || !Number.isFinite(from.lon) ||
      !Number.isFinite(to.lat) || !Number.isFinite(to.lon) || !from.country || !to.country) {
    return {
      status: "unavailable", priceType: "unavailable", currency: "INR",
      amount: null, perPerson: null, range: null, distanceKm: null,
      source: null, model: null,
      reason: "City-pair coordinate or country data is not available. No flight price has been fabricated."
    };
  }
  const distanceKm = Math.round(haversineKm(from, to));
  if (distanceKm < 80) {
    return {
      status: "unavailable", priceType: "unavailable", currency: "INR",
      amount: null, perPerson: null, range: null, distanceKm,
      source: null, model: null,
      reason: "The cities are too close for this air-fare model. Consider rail or road instead."
    };
  }

  const domestic = String(from.country).toLowerCase() === String(to.country).toLowerCase();
  // Planning model calibrated against published route-level fare examples:
  // India domestic: Mumbai-Goa and Delhi-Dehradun typical one-way ranges.
  // International: Hyderabad-Bangkok typical one-way fare and route distance.
  // This is a modelled planning range, not a route quote or a prediction.
  const oneWayPerPerson = domestic
    ? Math.max(2500, 2200 + distanceKm * 2.65)
    : Math.max(9000, 5000 + distanceKm * 4.46);
  const roundTripPerPerson = oneWayPerPerson * 2;
  const perPerson = {
    min: roundHundred(roundTripPerPerson * 0.78),
    estimate: roundHundred(roundTripPerPerson),
    max: roundHundred(roundTripPerPerson * 1.25)
  };
  return {
    status: "indicative-estimate",
    priceType: "indicative",
    currency: "INR",
    amount: perPerson.estimate * travellers,
    perPerson,
    range: {
      min: perPerson.min * travellers,
      estimate: perPerson.estimate * travellers,
      max: perPerson.max * travellers
    },
    distanceKm,
    routeType: domestic ? "domestic" : "international",
    origin,
    destination,
    travellers,
    cabin: "economy",
    journeyType: "return",
    source: "Travlzi route-distance model; benchmark references: India Cheap Flights December 2026 Fare Index and published route examples",
    sourceUrls: [
      "https://indiacheapflights.com/india-fare-index/",
      "https://indiacheapflights.com/hyderabad-to-bangkok-flights/"
    ],
    model: domestic
      ? "return economy estimate = 2 × max(INR 2,500, INR 2,200 + 2.65 × great-circle km)"
      : "return economy estimate = 2 × max(INR 9,000, INR 5,000 + 4.46 × great-circle km)",
    observedAt: null,
    reason: "Indicative route-specific model based on the origin-destination distance and domestic/international classification. Not a live fare, observed route quote, airline offer, or availability check."
  };
}

function hotelEstimate(destination, dailyCosts, nights = 4, travellers = 2, rooms = 1, baselineType = "destination-specific") {
  const key = cityKey(destination);
  const daily = Number(dailyCosts[key]);
  if (!Number.isFinite(daily) || daily <= 0) {
    return {
      status: "unavailable", priceType: "unavailable", currency: "INR",
      amount: null, source: null, observedAt: null,
      reason: "No destination-specific daily planning baseline is available. No hotel price has been invented."
    };
  }
  // Existing Travlzi daily destination baseline includes shared accommodation,
  // meals, local transport and ordinary sightseeing. 38% is allocated to one
  // shared room for two; this is a transparent planning split, not a hotel quote.
  const roomNightMid = daily * 0.38 * 2;
  const nightly = { min: roundHundred(roomNightMid * 0.82), estimate: roundHundred(roomNightMid), max: roundHundred(roomNightMid * 1.28) };
  return {
    status: "indicative-estimate", priceType: "indicative", currency: "INR",
    room: "one double-or-equivalent room for two travellers",
    rooms, nights, nightlyRoom: nightly, baselineType,
    tripTotal: {
      min: nightly.min * nights * rooms,
      estimate: nightly.estimate * nights * rooms,
      max: nightly.max * nights * rooms
    },
    source: baselineType === "destination-specific"
      ? "Travlzi destination-specific daily planning baseline; 38% accommodation allocation"
      : "Travlzi regional daily planning fallback; 38% accommodation allocation",
    observedAt: null,
    reason: baselineType === "destination-specific"
      ? "Indicative destination-specific planning estimate. Not a property rate, supplier quote, or room-availability check."
      : "Indicative regional fallback estimate because no destination-specific baseline exists. Not a property rate, supplier quote, or room-availability check."
  };
}

function buildPricingSnapshot(input, dailyCosts, coordinates, baselineType = "destination-specific") {
  const origin = String(input.origin || DEFAULT_BASELINE.origin).trim();
  const destination = String(input.destination || "").trim();
  const travellers = Number.isInteger(input.travellers) ? input.travellers : DEFAULT_BASELINE.travellers;
  const nights = Number.isInteger(input.nights) ? input.nights : DEFAULT_BASELINE.nights;
  const rooms = Number.isInteger(input.rooms) ? input.rooms : Math.max(1, Math.ceil(travellers / 2));
  const snapshotDate = input.snapshotDate || SNAPSHOT_DATE;
  const flights = flightEstimate(origin, destination, travellers, coordinates);
  const accommodation = hotelEstimate(destination, dailyCosts, nights, travellers, rooms, baselineType);
  const daily = Number(dailyCosts[cityKey(destination)]);
  const destinationSpendGroup = Number.isFinite(daily) && daily > 0 ? daily * (nights + 1) * travellers : null;
  const hasBoth = flights.status === "indicative-estimate" && destinationSpendGroup !== null;

  return {
    schemaVersion: 2,
    snapshotDate,
    snapshotKind: "indicative-model-snapshot",
    currency: "INR",
    route: { origin, destination, routeSpecific: true },
    assumptions: {
      travellers, cabin: input.cabin || "economy", journeyType: "return",
      nights, rooms, roomType: "double-or-equivalent-for-two"
    },
    components: { flights, accommodation },
    total: {
      status: hasBoth ? "indicative-estimate" : "incomplete",
      amount: hasBoth ? flights.amount + destinationSpendGroup : null,
      range: hasBoth ? {
        min: flights.range.min + destinationSpendGroup,
        estimate: flights.range.estimate + destinationSpendGroup,
        max: flights.range.max + destinationSpendGroup
      } : null,
      reason: hasBoth
        ? "Indicative total combines the route-distance flight model and destination daily-spend baseline (destination-specific where available, otherwise regional fallback)."
        : "A complete total is withheld because one or more destination-specific pricing components are unavailable."
    },
    dataQuality: {
      verifiedLiveQuoteCount: 0,
      indicativeEstimateCount: Number(flights.status === "indicative-estimate") + Number(accommodation.status === "indicative-estimate"),
      unavailableCount: Number(flights.status === "unavailable") + Number(accommodation.status === "unavailable")
    }
  };
}

function buildDestinationPricingCatalogue(records, dailyCosts) {
  const completedCosts = completeDestinationDailyCosts(records, dailyCosts);
  const specificCount = records.filter(item => destinationBaselineType(item.name, records, dailyCosts) === "destination-specific").length;
  const regionalCount = records.filter(item => destinationBaselineType(item.name, records, dailyCosts) === "regional-fallback").length;
  return {
    snapshotDate: SNAPSHOT_DATE,
    snapshotKind: "indicative-model-snapshot",
    currency: "INR",
    baseline: DEFAULT_BASELINE,
    coverage: {
      destinations: records.length,
      liveFlightQuotes: 0,
      routeFlightEstimates: "Generated when both city coordinates and country data are available.",
      hotelIndicativeEstimates: records.filter(item => hotelEstimate(item.name, completedCosts).status === "indicative-estimate").length,
      hotelDestinationSpecificBaselines: specificCount,
      hotelRegionalFallbackBaselines: regionalCount,
      hotelUnavailable: records.filter(item => hotelEstimate(item.name, completedCosts).status === "unavailable").length,
      note: "Catalogue rows do not have a fixed flight price: flights are estimated dynamically for each origin-destination pair. Accommodation uses destination-specific baselines where available and clearly labelled regional fallbacks elsewhere."
    },
    destinations: records.map(item => ({
      ...item,
      pricing: {
        flights: {
          status: "route-dependent",
          priceType: "indicative-model",
          amount: null,
          currency: "INR",
          reason: "A route estimate is calculated only when an origin city is supplied and both city coordinates are known."
        },
        accommodation: hotelEstimate(item.name, completedCosts, 4, 2, 1, destinationBaselineType(item.name, records, dailyCosts))
      }
    }))
  };
}

module.exports = {
  SNAPSHOT_DATE, DEFAULT_BASELINE, haversineKm, flightEstimate,
  hotelEstimate, completeDestinationDailyCosts, destinationBaselineType, buildPricingSnapshot, buildDestinationPricingCatalogue
};
