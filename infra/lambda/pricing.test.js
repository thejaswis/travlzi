"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  SNAPSHOT_DATE,
  DEFAULT_BASELINE,
  buildPricingSnapshot,
  buildDestinationPricingCatalogue
} = require("./pricing");
const catalogue = require("./destination-pricing-catalogue.json");

const dailyCosts = { paris: 18000, singapore: 16500 };

test("standard baseline is dated and uses two travellers, four nights and one room", () => {
  assert.equal(SNAPSHOT_DATE, "2026-12-15");
  assert.equal(DEFAULT_BASELINE.origin, "Bengaluru");
  assert.equal(DEFAULT_BASELINE.travellers, 2);
  assert.equal(DEFAULT_BASELINE.nights, 4);
  assert.equal(DEFAULT_BASELINE.rooms, 1);
  assert.equal(DEFAULT_BASELINE.currency, "INR");
});

test("route pricing accepts arbitrary source and destination cities", () => {
  const snapshot = buildPricingSnapshot({
    origin: "Hyderabad",
    destination: "Paris",
    travellers: 2,
    nights: 4,
    rooms: 1
  }, dailyCosts);
  assert.equal(snapshot.route.origin, "Hyderabad");
  assert.equal(snapshot.route.destination, "Paris");
  assert.equal(snapshot.components.flights.status, "unavailable");
  assert.equal(snapshot.components.flights.amount, null);
  assert.equal(snapshot.components.accommodation.status, "indicative-estimate");
  assert.equal(snapshot.total.amount, null);
});

test("unavailable hotel baselines remain unavailable, never zero-priced", () => {
  const snapshot = buildPricingSnapshot({
    origin: "Miami",
    destination: "Aizawl",
    travellers: 2,
    nights: 4,
    rooms: 1
  }, dailyCosts);
  assert.equal(snapshot.components.accommodation.status, "unavailable");
  assert.equal(snapshot.components.accommodation.amount, null);
  assert.equal(snapshot.total.status, "incomplete");
});

test("full catalogue retains every unique destination and never invents flight fares", () => {
  const result = buildDestinationPricingCatalogue(catalogue, dailyCosts);
  assert.equal(result.destinations.length, catalogue.length);
  assert.equal(result.coverage.liveFlightQuotes, 0);
  assert.ok(result.destinations.every(item => item.pricing.flights.amount === null));
});
