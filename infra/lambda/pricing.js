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
  bangalore: "bengaluru",
  bombay: "mumbai",
  madras: "chennai",
  calcutta: "kolkata",
  mysore: "mysuru",
  pondicherry: "puducherry",
  cochin: "kochi",
  trivandrum: "thiruvananthapuram",
  calicut: "kozhikode",
  alleppey: "alappuzha",
  gurgaon: "gurugram",
  "new delhi": "delhi",
  "new york": "new york city",
  nyc: "new york city",
  kl: "kuala lumpur",
  hk: "hong kong"
});

function cityKey(value) {
  const key = String(value || "").trim().toLowerCase().replace(/\\s+/g, " ");
  return ALIASES[key] || key;
}

function roundHundred(value) {
  return Math.max(0, Math.round(value / 100) * 100);
}

function hotelEstimate(destination, dailyCosts, nights = 4, travellers = 2, rooms = 1) {
  const key = cityKey(destination);
  const daily = Number(dailyCosts[key]);
  if (!Number.isFinite(daily) || daily <= 0) {
    return {
      status: "unavailable",
      priceType: "unavailable",
      currency: "INR",
      amount: null,
      source: null,
      observedAt: null,
      reason: "No destination-specific hotel baseline is available. No price has been invented."
    };
  }

  // Existing daily benchmark is a per-person destination allowance with shared accommodation.
  // Accommodation is only a planning allocation (38%); this is not a hotel supplier quote.
  const roomNightMid = daily * 0.38 * 2;
  const nightly = { min: roundHundred(roomNightMid * 0.82), max: roundHundred(roomNightMid * 1.28) };
  return {
    status: "indicative-estimate",
    priceType: "indicative",
    currency: "INR",
    room: "one double-or-equivalent room for two travellers",
    rooms,
    nights,
    nightlyRoom: nightly,
    tripTotal: { min: nightly.min * nights * rooms, max: nightly.max * nights * rooms },
    source: "Travlzi destination daily planning baseline; accommodation allocation model (38%)",
    observedAt: null,
    reason: "Planning estimate only. Not a live hotel rate, property quote, or availability check."
  };
}

function buildPricingSnapshot(input, dailyCosts) {
  const origin = String(input.origin || DEFAULT_BASELINE.origin).trim();
  const destination = String(input.destination || "").trim();
  const travellers = Number.isInteger(input.travellers) ? input.travellers : DEFAULT_BASELINE.travellers;
  const nights = Number.isInteger(input.nights) ? input.nights : DEFAULT_BASELINE.nights;
  const rooms = Number.isInteger(input.rooms) ? input.rooms : Math.max(1, Math.ceil(travellers / 2));
  const snapshotDate = input.snapshotDate || SNAPSHOT_DATE;
  const accommodation = hotelEstimate(destination, dailyCosts, nights, travellers, rooms);

  return {
    schemaVersion: 1,
    snapshotDate,
    snapshotKind: "baseline-assumptions",
    currency: "INR",
    route: { origin, destination, routeSpecific: true },
    assumptions: {
      travellers,
      cabin: input.cabin || "economy",
      journeyType: "return",
      nights,
      rooms,
      roomType: "double-or-equivalent-for-two"
    },
    components: {
      flights: {
        status: "unavailable",
        priceType: "unavailable",
        currency: "INR",
        amount: null,
        origin,
        destination,
        cabin: input.cabin || "economy",
        journeyType: "return",
        provider: null,
        observedAt: null,
        reason: "No approved live airfare provider is configured. Route-specific prices require travel dates and a provider response."
      },
      accommodation
    },
    total: {
      status: "incomplete",
      amount: null,
      reason: "A complete trip total is not available because the flight component has no verified quote."
    },
    dataQuality: {
      verifiedLiveQuoteCount: 0,
      indicativeEstimateCount: accommodation.status === "indicative-estimate" ? 1 : 0,
      unavailableCount: accommodation.status === "unavailable" ? 2 : 1
    }
  };
}

function buildDestinationPricingCatalogue(records, dailyCosts) {
  return {
    snapshotDate: SNAPSHOT_DATE,
    snapshotKind: "baseline-assumptions",
    currency: "INR",
    baseline: DEFAULT_BASELINE,
    coverage: {
      destinations: records.length,
      liveFlightQuotes: 0,
      hotelIndicativeEstimates: records.filter(item => hotelEstimate(item.name, dailyCosts).status === "indicative-estimate").length,
      hotelUnavailable: records.filter(item => hotelEstimate(item.name, dailyCosts).status === "unavailable").length,
      note: "Catalogue coverage does not imply live inventory. All flight prices are unavailable until a live provider is configured."
    },
    destinations: records.map(item => ({
      ...item,
      pricing: {
        flights: {
          status: "unavailable",
          priceType: "unavailable",
          amount: null,
          currency: "INR",
          reason: "No route-specific live fare provider is configured."
        },
        accommodation: hotelEstimate(item.name, dailyCosts)
      }
    }))
  };
}

module.exports = {
  SNAPSHOT_DATE,
  DEFAULT_BASELINE,
  buildPricingSnapshot,
  buildDestinationPricingCatalogue
};
