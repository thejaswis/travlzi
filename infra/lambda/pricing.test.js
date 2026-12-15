"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  SNAPSHOT_DATE, DEFAULT_BASELINE, completeDestinationDailyCosts, buildPricingSnapshot, buildDestinationPricingCatalogue
} = require("./pricing");
const catalogue = require("./destination-pricing-catalogue.json");
const coordinates = require("./city-pricing-coordinates.json").coordinates;

const dailyCosts = { paris: 18000, singapore: 16500 };

test("standard baseline is dated and uses two travellers, four nights and one room", () => {
  assert.equal(SNAPSHOT_DATE, "2026-12-15");
  assert.equal(DEFAULT_BASELINE.origin, "Bengaluru");
  assert.equal(DEFAULT_BASELINE.travellers, 2);
  assert.equal(DEFAULT_BASELINE.nights, 4);
  assert.equal(DEFAULT_BASELINE.rooms, 1);
  assert.equal(DEFAULT_BASELINE.currency, "INR");
});

test("known city pair receives a route-distance economy return estimate", () => {
  const snapshot = buildPricingSnapshot({
    origin: "Hyderabad", destination: "Paris", travellers: 2, nights: 4, rooms: 1
  }, dailyCosts, coordinates);
  assert.equal(snapshot.route.origin, "Hyderabad");
  assert.equal(snapshot.route.destination, "Paris");
  assert.equal(snapshot.components.flights.status, "indicative-estimate");
  assert.ok(snapshot.components.flights.distanceKm > 0);
  assert.ok(snapshot.components.flights.perPerson.min < snapshot.components.flights.perPerson.max);
  assert.equal(snapshot.components.accommodation.status, "indicative-estimate");
  assert.equal(snapshot.total.status, "indicative-estimate");
  assert.ok(snapshot.total.amount > snapshot.components.flights.amount);
});

test("changing the origin changes the route-specific estimate", () => {
  const a = buildPricingSnapshot({ origin: "Hyderabad", destination: "Paris", travellers: 2, nights: 4 }, dailyCosts, coordinates);
  const b = buildPricingSnapshot({ origin: "Bengaluru", destination: "Paris", travellers: 2, nights: 4 }, dailyCosts, coordinates);
  assert.notEqual(a.components.flights.distanceKm, b.components.flights.distanceKm);
  assert.notEqual(a.components.flights.amount, b.components.flights.amount);
});

test("unknown city coordinates and missing hotel baselines remain unavailable", () => {
  const snapshot = buildPricingSnapshot({
    origin: "Unknown Origin City", destination: "Aizawl", travellers: 2, nights: 4, rooms: 1
  }, dailyCosts, coordinates);
  assert.equal(snapshot.components.flights.status, "unavailable");
  assert.equal(snapshot.components.flights.amount, null);
  assert.equal(snapshot.components.accommodation.status, "unavailable");
  assert.equal(snapshot.components.accommodation.amount, null);
  assert.equal(snapshot.total.status, "incomplete");
  assert.equal(snapshot.total.amount, null);
});

test("full catalogue retains every destination without inventing a fixed route fare", () => {
  const result = buildDestinationPricingCatalogue(catalogue, dailyCosts);
  assert.equal(result.destinations.length, catalogue.length);
  assert.equal(result.coverage.liveFlightQuotes, 0);
  assert.ok(result.destinations.every(item => item.pricing.flights.amount === null));
});


test("all catalogue destinations receive an indicative accommodation estimate", () => {
  const result = buildDestinationPricingCatalogue(catalogue, dailyCosts);
  assert.equal(result.destinations.length, catalogue.length);
  assert.equal(result.coverage.hotelIndicativeEstimates, catalogue.length);
  assert.equal(result.coverage.hotelUnavailable, 0);
  assert.ok(result.coverage.hotelRegionalFallbackBaselines > 0);
});

test("Milan receives a clearly labelled European regional fallback", () => {
  const milan = catalogue.find(item => item.name === "Milan");
  assert.ok(milan);
  const result = buildDestinationPricingCatalogue([milan], dailyCosts);
  assert.equal(result.destinations[0].pricing.accommodation.status, "indicative-estimate");
  assert.equal(result.destinations[0].pricing.accommodation.baselineType, "regional-fallback");
  assert.equal(result.destinations[0].pricing.accommodation.nightlyRoom.estimate, 11400);
});
