"use strict";

const RESEARCHED_PRICING_DATA = require("./researched-pricing-data.json");
const SNAPSHOT_DATE = RESEARCHED_PRICING_DATA.checkedAt;
const DEFAULT_BASELINE = Object.freeze({
  origin: "Bengaluru", travellers: 2, cabin: "economy", journeyType: "return",
  nights: 4, rooms: 1, roomType: "double-or-equivalent-for-two",
  currency: "INR", snapshotDate: SNAPSHOT_DATE
});

const ALIASES = Object.freeze({
  bangalore: "bengaluru", bombay: "mumbai", madras: "chennai", calcutta: "kolkata", delhi: "new delhi",
  mysore: "mysuru", pondicherry: "puducherry", cochin: "kochi",
  trivandrum: "thiruvananthapuram", calicut: "kozhikode", alleppey: "alappuzha",
  gurgaon: "gurugram", "new delhi": "new delhi", "new york": "new york city",
  nyc: "new york city", kl: "kuala lumpur", hk: "hong kong", mangalore: "mangaluru"
});

function cityKey(value) {
  const key = String(value || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");
  return ALIASES[key] || key;
}

function tierKey(value) {
  return ({ economy: "budget", premium: "midrange", luxury: "luxury" })[value] || "midrange";
}

function findDestinationPrice(destination, data = RESEARCHED_PRICING_DATA) {
  const key = cityKey(destination);
  return (data.destinations || []).find(item => cityKey(item.city) === key) || null;
}

function destinationDailyCostInr(destination, tier = "premium", data = RESEARCHED_PRICING_DATA) {
  const item = findDestinationPrice(destination, data);
  if (!item) return null;
  const usd = Number(item[tierKey(tier) + "Usd"]);
  const fx = Number(data.fx?.usdInr);
  if (!Number.isFinite(usd) || usd <= 0 || !Number.isFinite(fx) || fx <= 0) return null;
  return Math.round(usd * fx / 100) * 100;
}

function completeDestinationDailyCosts(records, _dailyCosts = {}) {
  const result = {};
  for (const record of records || []) {
    const key = cityKey(record.name);
    const amount = destinationDailyCostInr(record.name, "premium");
    if (amount !== null) result[key] = amount;
  }
  return result;
}

function destinationBaselineType(destination) {
  return findDestinationPrice(destination) ? "researched-city-source" : "unavailable";
}

function roundHundred(value) {
  return Math.max(0, Math.round(value / 100) * 100);
}

function flightEstimate(origin, destination, travellers, _coordinates, data = RESEARCHED_PRICING_DATA) {
  const route = (data.flights || []).find(item =>
    cityKey(item.origin) === cityKey(origin) && cityKey(item.destination) === cityKey(destination)
  );
  if (!route) {
    return {
      status: "unavailable", priceType: "unavailable", currency: "INR",
      amount: null, perPerson: null, range: null, source: null, sourceUrl: null,
      observedAt: null, route: { origin, destination },
      reason: "No researched fare sample is stored for this exact route. No distance-based fare has been invented."
    };
  }
  const oneWay = {
    min: Number(route.lowINR || route.oneWayINR),
    estimate: Number(route.oneWayINR),
    max: Number(route.highINR || route.oneWayINR)
  };
  const perPerson = {
    min: roundHundred(oneWay.min * 2),
    estimate: roundHundred(oneWay.estimate * 2),
    max: roundHundred(oneWay.max * 2)
  };
  return {
    status: "indicative-estimate",
    priceType: "stored-route-reference",
    currency: "INR",
    amount: perPerson.estimate * travellers,
    perPerson,
    range: {
      min: perPerson.min * travellers,
      estimate: perPerson.estimate * travellers,
      max: perPerson.max * travellers
    },
    oneWayPerPerson: oneWay,
    route: { origin: route.origin, destination: route.destination },
    travellers,
    cabin: "economy",
    journeyType: "return-reference",
    source: route.source,
    sourceUrl: route.sourceUrl,
    fareBasis: route.fareBasis,
    observedAt: route.observedDate,
    departureDate: route.departureDate || null,
    lowestDatedFareINR: route.lowestDatedFareINR || null,
    lowestDatedFareDate: route.lowestDatedFareDate || null,
    reason: "A stored one-way fare observation is doubled to create a rough return-trip reference. It is not date-matched, live, bookable or guaranteed."
  };
}

function buildPricingSnapshot(input, _dailyCosts, _coordinates, _baselineType, tier = input.budgetTier || "premium") {
  const origin = String(input.origin || DEFAULT_BASELINE.origin).trim();
  const destination = String(input.destination || "").trim();
  const travellers = Number.isInteger(input.travellers) ? input.travellers : DEFAULT_BASELINE.travellers;
  const nights = Number.isInteger(input.nights) ? input.nights : DEFAULT_BASELINE.nights;
  const days = nights + 1;
  const snapshotDate = input.snapshotDate || SNAPSHOT_DATE;
  const flights = flightEstimate(origin, destination, travellers);
  const daily = destinationDailyCostInr(destination, tier);
  const onGround = daily === null ? {
    status: "unavailable",
    currency: "INR",
    perPersonPerDay: null,
    groupForTrip: null,
    reason: "No sourced city cost is in the current 122-city research set."
  } : {
    status: "indicative-estimate",
    currency: "INR",
    tier: tierKey(tier),
    perPersonPerDay: daily,
    perPersonForTrip: daily * days,
    groupForTrip: daily * days * travellers,
    source: RESEARCHED_PRICING_DATA.destinationSource.name,
    sourceUrl: RESEARCHED_PRICING_DATA.destinationSource.url,
    sourceUpdatedAt: RESEARCHED_PRICING_DATA.destinationSource.updatedAt,
    sourceCurrency: "USD",
    sourcePriceFromUsd: findDestinationPrice(destination)[tierKey(tier) + "Usd"],
    fxRate: RESEARCHED_PRICING_DATA.fx.usdInr,
    fxDate: RESEARCHED_PRICING_DATA.fx.date,
    fxSource: RESEARCHED_PRICING_DATA.fx.source,
    priceBasis: "published-from-price-lower-bound"
  };
  const hasBoth = flights.status === "indicative-estimate" && onGround.status === "indicative-estimate";
  const groundGroup = onGround.groupForTrip;
  return {
    schemaVersion: 3,
    snapshotDate,
    snapshotKind: "researched-static-reference-snapshot",
    currency: "INR",
    route: { origin, destination, routeSpecific: true },
    assumptions: { travellers, cabin: "economy", journeyType: "return-reference", nights, days, tier: tierKey(tier) },
    components: {
      flights,
      onGround,
      accommodation: {
        status: onGround.status === "indicative-estimate" ? "included-in-on-ground-total" : "unavailable",
        reason: "Accommodation is included in the published destination daily total; no separate hotel-only price is inferred."
      }
    },
    total: {
      status: hasBoth ? "indicative-estimate" : "incomplete",
      amount: hasBoth ? flights.amount + groundGroup : null,
      range: hasBoth ? {
        min: flights.range.min + groundGroup,
        estimate: flights.range.estimate + groundGroup,
        max: flights.range.max + groundGroup
      } : null,
      reason: hasBoth
        ? "Total combines the stored route fare reference with the published city daily 'from' price converted at the dated RBI/FBIL USD-INR rate."
        : "A complete total is withheld when either the exact route fare sample or destination daily-cost source is unavailable."
    },
    dataQuality: {
      liveQuotes: 0,
      researchedCityPrices: onGround.status === "indicative-estimate" ? 1 : 0,
      storedRouteFareSamples: flights.status === "indicative-estimate" ? 1 : 0,
      unavailableComponents: Number(flights.status === "unavailable") + Number(onGround.status === "unavailable")
    }
  };
}

function buildDestinationPricingCatalogue(records) {
  const researchedCount = (records || []).filter(item => findDestinationPrice(item.name)).length;
  return {
    snapshotDate: SNAPSHOT_DATE,
    snapshotKind: "researched-static-reference-snapshot",
    currency: "INR",
    baseline: DEFAULT_BASELINE,
    coverage: {
      destinations: (records || []).length,
      researchedCityCosts: researchedCount,
      cityCostsUnavailable: (records || []).length - researchedCount,
      storedRouteFareSamples: RESEARCHED_PRICING_DATA.flights.length,
      liveFlightQuotes: 0,
      note: "Only city and route prices with a named source and observation date are included. Unresearched destinations and routes remain unavailable."
    },
    destinations: (records || []).map(item => {
      const price = findDestinationPrice(item.name);
      return {
        ...item,
        pricing: {
          dailyCosts: price ? {
            currency: "USD",
            budgetFrom: price.budgetUsd,
            midrangeFrom: price.midrangeUsd,
            luxuryFrom: price.luxuryUsd,
            source: RESEARCHED_PRICING_DATA.destinationSource.name,
            sourceUrl: RESEARCHED_PRICING_DATA.destinationSource.url,
            sourceUpdatedAt: RESEARCHED_PRICING_DATA.destinationSource.updatedAt,
            fxRateUsdInr: RESEARCHED_PRICING_DATA.fx.usdInr,
            fxDate: RESEARCHED_PRICING_DATA.fx.date
          } : { status: "unavailable" },
          flights: { status: "route-dependent", storedRouteSamples: RESEARCHED_PRICING_DATA.flights.length, liveQuotes: 0 }
        }
      };
    })
  };
}

module.exports = {
  SNAPSHOT_DATE, DEFAULT_BASELINE, cityKey, tierKey, findDestinationPrice,
  destinationDailyCostInr, completeDestinationDailyCosts, destinationBaselineType,
  flightEstimate, buildPricingSnapshot, buildDestinationPricingCatalogue
};
