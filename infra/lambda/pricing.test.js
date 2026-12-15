"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  SNAPSHOT_DATE, DEFAULT_BASELINE, destinationDailyCostInr,
  destinationBaselineType, flightEstimate, buildPricingSnapshot,
  buildDestinationPricingCatalogue
} = require("./pricing");
const catalogue = require("./destination-pricing-catalogue.json");

test("research snapshot records its source and current FX date", () => {
  assert.equal(SNAPSHOT_DATE, "2026-12-15");
  assert.equal(DEFAULT_BASELINE.origin, "Bengaluru");
  assert.equal(DEFAULT_BASELINE.travellers, 2);
  assert.equal(DEFAULT_BASELINE.nights, 4);
});

test("Milan uses published tier prices converted with the dated RBI/FBIL rate", () => {
  assert.equal(destinationDailyCostInr("Milan", "economy"), 5100);
  assert.equal(destinationDailyCostInr("Milan", "premium"), 12900);
  assert.equal(destinationDailyCostInr("Milan", "luxury"), 36900);
  assert.equal(destinationBaselineType("Milan"), "researched-city-source");
});

test("a city outside the researched set remains unavailable instead of receiving a regional guess", () => {
  assert.equal(destinationDailyCostInr("Puducherry", "premium"), null);
  assert.equal(destinationBaselineType("Puducherry"), "unavailable");
});

test("stored route fare sample is used instead of a distance formula", () => {
  const flight = flightEstimate("Bengaluru", "Delhi", 2);
  assert.equal(flight.status, "indicative-estimate");
  assert.equal(flight.oneWayPerPerson.estimate, 10514);
  assert.equal(flight.perPerson.estimate, 21000);
  assert.equal(flight.amount, 42000);
  assert.equal(flight.observedAt, "2026-12-15");
  assert.ok(flight.sourceUrl.includes("airindiaexpress.com"));
});

test("an unresearched flight route remains unavailable", () => {
  const flight = flightEstimate("Hyderabad", "Paris", 2);
  assert.equal(flight.status, "unavailable");
  assert.equal(flight.amount, null);
});

test("total combines sourced on-ground cost and a stored flight reference only when both exist", () => {
  const snapshot = buildPricingSnapshot({
    origin: "Bengaluru", destination: "Delhi", travellers: 2, nights: 4, budgetTier: "premium"
  });
  assert.equal(snapshot.components.onGround.status, "indicative-estimate");
  assert.equal(snapshot.components.flights.status, "indicative-estimate");
  assert.equal(snapshot.components.accommodation.status, "included-in-on-ground-total");
  assert.equal(snapshot.total.status, "indicative-estimate");
  assert.ok(snapshot.total.amount > snapshot.components.flights.amount);
  assert.equal(snapshot.dataQuality.liveQuotes, 0);
});

test("a complete total is withheld when route fare data is not available", () => {
  const snapshot = buildPricingSnapshot({
    origin: "Hyderabad", destination: "Milan", travellers: 2, nights: 4, budgetTier: "premium"
  });
  assert.equal(snapshot.components.onGround.status, "indicative-estimate");
  assert.equal(snapshot.components.flights.status, "unavailable");
  assert.equal(snapshot.total.status, "incomplete");
  assert.equal(snapshot.total.amount, null);
});

test("destination catalogue reports researched coverage without filling missing cities", () => {
  const result = buildDestinationPricingCatalogue(catalogue);
  assert.equal(result.destinations.length, catalogue.length);
  assert.equal(result.coverage.researchedCityCosts, 122);
  assert.equal(result.coverage.cityCostsUnavailable, catalogue.length - 122);
  assert.equal(result.coverage.liveFlightQuotes, 0);
  assert.ok(result.destinations.some(item => item.name === "Milan" && item.pricing.dailyCosts.midrangeFrom === 140));
  assert.ok(result.destinations.some(item => item.name === "Puducherry" && item.pricing.dailyCosts.status === "unavailable"));
});
