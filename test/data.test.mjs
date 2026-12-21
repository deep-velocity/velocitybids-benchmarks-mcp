import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  DATASETS, loadDataset, parseCsv, resolveState, lookupDotBidTabs, lookupUnitPriceBenchmark,
  lookupResponseWindow, listPublicPortals, responseWindowHistogram,
} from "../dist/data.js";

const root = new URL("..", import.meta.url).pathname;

test("parseCsv handles quotes, escaped quotes, commas and CRLF", () => {
  const rows = parseCsv('a,b\r\n"x, y","he said ""hi"""\r\n1,\r\n');
  assert.deepEqual(rows, [{ a: "x, y", b: 'he said "hi"' }, { a: "1", b: "" }]);
});

test("exactly the 7 vetted CSVs are bundled, with expected row counts", () => {
  assert.deepEqual(readdirSync(join(root, "data")).sort(), DATASETS.map((d) => `${d}.csv`).sort());
  assert.equal(loadDataset("us_dot_unit_price_benchmarks_by_state").length, 472);
  assert.equal(loadDataset("us_50_state_dot_bid_tab_directory").length, 50);
  assert.equal(loadDataset("response_window_by_state").length, 27);
  assert.equal(loadDataset("response_window_histogram").length, 11);
  assert.equal(loadDataset("public_portal_directory").length, 30);
  assert.ok(loadDataset("award_competition_bidder_counts").length > 0);
  assert.ok(loadDataset("unit_price_quoted_ranges").length > 0);
});

test("no private fields or personal identifiers in bundled data", () => {
  for (const d of DATASETS) {
    const text = readFileSync(join(root, "data", `${d}.csv`), "utf8").toLowerCase();
    assert.ok(!text.includes("gmail"), `${d} mentions gmail`);
    assert.ok(!text.includes("nigp"), `${d} mentions nigp`);
  }
});

test("resolveState accepts codes and names case-insensitively", () => {
  assert.equal(resolveState("tx")?.code, "TX");
  assert.equal(resolveState(" Texas ")?.code, "TX");
  assert.equal(resolveState("new york")?.code, "NY");
  assert.equal(resolveState("Atlantis"), undefined);
});

test("lookup_dot_bid_tabs: single state and all 50", () => {
  const tx = lookupDotBidTabs({ state: "TX" });
  assert.equal(tx.scope, "state");
  assert.equal(tx.states[0].dot_acronym, "TxDOT");
  assert.match(tx.states[0].official_bid_tabs_url, /^https:\/\/www\.txdot\.gov\//);
  assert.equal(tx.states[0].velocitybids_bid_tabs_url, "https://www.velocitybids.ai/bid-tabs/texas");
  assert.equal(tx.states[0].has_unit_prices_page, true);
  const all = lookupDotBidTabs({});
  assert.equal(all.count, 50);
  for (const s of all.states) assert.match(s.velocitybids_bid_tabs_url, /^https:\/\/www\.velocitybids\.ai\/bid-tabs\/[a-z-]+$/);
  assert.throws(() => lookupDotBidTabs({ state: "Atlantis" }), /Unknown state/);
});

test("lookup_unit_price_benchmark: filters, numeric IQR ordering, canonical links", () => {
  const all = lookupUnitPriceBenchmark({ limit: 100 });
  assert.equal(all.total_matches, 472);
  assert.equal(all.covered_states.length, 21);
  assert.equal(new Set(loadDataset("us_dot_unit_price_benchmarks_by_state").map((r) => r.item_slug)).size, 74);
  const tx = lookupUnitPriceBenchmark({ state: "TX", item: "asphalt" });
  assert.ok(tx.total_matches > 0);
  for (const r of tx.results) {
    assert.equal(r.state, "TX");
    assert.ok(typeof r.median_usd === "number");
    assert.ok(r.p25_usd <= r.median_usd && r.median_usd <= r.p75_usd, `${r.item_name} IQR order`);
    assert.ok(["30 to 99", "100 to 499", "500 or more"].includes(r.line_count_band));
    assert.equal(r.velocitybids_unit_prices_url, "https://www.velocitybids.ai/unit-prices/tx");
  }
  const uncovered = lookupDotBidTabs({}).states.find((s) => !all.covered_states.includes(s.state_code));
  const none = lookupUnitPriceBenchmark({ state: uncovered.state_name, item: "asphalt" });
  assert.equal(none.total_matches, 0);
  assert.match(none.notes[0], /not one of the 21 states/);
  assert.equal(lookupUnitPriceBenchmark({ item: "culvert", limit: 3 }).returned, 3);
});

test("lookup_response_window: overall histogram and state detail", () => {
  const overall = lookupResponseWindow({});
  assert.equal(overall.scope, "overall");
  assert.equal(overall.histogram.total_timed_bids, 15293);
  assert.equal(overall.histogram.share_under_2_weeks_pct, 18);
  assert.equal(overall.states.length, 27);
  assert.equal(overall.browse_url, "https://www.velocitybids.ai/bids");
  const mi = lookupResponseWindow({ state: "MI" });
  assert.equal(mi.state.median_days, 18.46);
  assert.equal(mi.state.one_source_dominates, true);
  assert.match(mi.state.caution, /One source supplies 58\.4%/);
  assert.equal(responseWindowHistogram().buckets.length, 11);
  const covered = new Set(overall.states.map((s) => s.state_code));
  const gap = lookupDotBidTabs({}).states.find((s) => !covered.has(s.state_code));
  const missing = lookupResponseWindow({ state: gap.state_name });
  assert.equal(missing.state, null);
  assert.ok(missing.notes.length === 1);
});

test("list_public_portals: filters by state, keyword, and returns all 30", () => {
  assert.equal(listPublicPortals({}).count, 30);
  const co = listPublicPortals({ state: "CO" });
  assert.ok(co.count >= 1);
  assert.ok(co.portals.every((p) => p.state === "CO"));
  const multi = listPublicPortals({ query: "multi-buyer platform" });
  assert.ok(multi.portals.some((p) => p.name === "DemandStar" && p.state === null));
  assert.equal(listPublicPortals({}).browse_url, "https://www.velocitybids.ai/portals");
});

test("source performs no network access", () => {
  for (const f of ["data.ts", "server.ts", "index.ts"]) {
    const src = readFileSync(join(root, "src", f), "utf8");
    assert.ok(!/\bfetch\(|node:https?|node:net|node:dns|XMLHttpRequest|WebSocket/.test(src), `${f} touches the network`);
  }
});
