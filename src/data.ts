import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

/** Attribution that must travel with any redistributed benchmark output (CC BY 4.0). */
export const ATTRIBUTION =
  "Data: VelocityBids public bid benchmarks (https://www.velocitybids.ai), licensed CC BY 4.0. Medians/IQRs describe quoted market ranges from public solicitations, not guaranteed prices.";

export const LINKS = {
  home: "https://www.velocitybids.ai",
  bidTabs: "https://www.velocitybids.ai/bid-tabs",
  unitPrices: "https://www.velocitybids.ai/unit-prices",
  bids: "https://www.velocitybids.ai/bids",
  portals: "https://www.velocitybids.ai/portals",
} as const;

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "data");

export type Row = Record<string, string>;

/** Minimal RFC 4180 CSV parser (quoted fields, escaped quotes, CRLF). */
export function parseCsv(text: string): Row[] {
  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let inQuotes = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else {
      field += c;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  const [header, ...body] = rows;
  if (!header) return [];
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ""])));
}

const cache = new Map<string, Row[]>();

export const DATASETS = [
  "us_dot_unit_price_benchmarks_by_state",
  "us_50_state_dot_bid_tab_directory",
  "response_window_by_state",
  "response_window_histogram",
  "public_portal_directory",
  "award_competition_bidder_counts",
  "unit_price_quoted_ranges",
] as const;
export type DatasetName = (typeof DATASETS)[number];

export function loadDataset(name: DatasetName): Row[] {
  let rows = cache.get(name);
  if (!rows) {
    rows = parseCsv(readFileSync(join(DATA_DIR, `${name}.csv`), "utf8"));
    cache.set(name, rows);
  }
  return rows;
}

const num = (s: string): number | null => (s === "" || Number.isNaN(Number(s)) ? null : Number(s));
const bool = (s: string): boolean => s.trim().toLowerCase() === "true" || s.trim().toLowerCase() === "yes";
const norm = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// ---------------------------------------------------------------- states

export interface StateRef {
  code: string;
  name: string;
}

export function allStates(): StateRef[] {
  return loadDataset("us_50_state_dot_bid_tab_directory").map((r) => ({
    code: r.state_code,
    name: r.state_name,
  }));
}

/** Resolve a 2-letter code or full state name (case-insensitive) to a state. */
export function resolveState(input: string): StateRef | undefined {
  const q = norm(input);
  if (!q) return undefined;
  const states = allStates();
  return (
    states.find((s) => norm(s.code) === q) ?? states.find((s) => norm(s.name) === q)
  );
}

function stateOrThrow(input: string): StateRef {
  const s = resolveState(input);
  if (!s) {
    throw new Error(
      `Unknown state "${input}". Use a 2-letter US state code (e.g. "TX") or a full state name (e.g. "Texas").`,
    );
  }
  return s;
}

// ---------------------------------------------------------------- DOT bid tabs

export interface DotBidTabs {
  state_code: string;
  state_name: string;
  dot_name: string;
  dot_acronym: string;
  region: string;
  portal_system: string;
  official_bid_tabs_url: string;
  url_kind: string;
  verified_at: string;
  letting_cadence: string;
  tab_format: string;
  posting_timeline: string;
  has_unit_prices_page: boolean;
  velocitybids_bid_tabs_url: string;
  velocitybids_unit_prices_url: string | null;
}

function toDot(r: Row): DotBidTabs {
  return {
    state_code: r.state_code,
    state_name: r.state_name,
    dot_name: r.dot_name,
    dot_acronym: r.dot_acronym,
    region: r.region,
    portal_system: r.portal_system,
    official_bid_tabs_url: r.official_bid_tabs_url,
    url_kind: r.url_kind,
    verified_at: r.verified_at,
    letting_cadence: r.letting_cadence,
    tab_format: r.tab_format,
    posting_timeline: r.posting_timeline,
    has_unit_prices_page: bool(r.has_unit_prices_page),
    velocitybids_bid_tabs_url: r.velocitybids_bid_tabs_url,
    velocitybids_unit_prices_url: r.velocitybids_unit_prices_url || null,
  };
}

export function lookupDotBidTabs(input: { state?: string }) {
  const rows = loadDataset("us_50_state_dot_bid_tab_directory").map(toDot);
  if (input.state === undefined || input.state.trim() === "") {
    return {
      scope: "all_states" as const,
      count: rows.length,
      states: rows,
      browse_url: LINKS.bidTabs,
      attribution: ATTRIBUTION,
    };
  }
  const st = stateOrThrow(input.state);
  const match = rows.find((r) => r.state_code === st.code)!;
  return {
    scope: "state" as const,
    count: 1,
    states: [match],
    browse_url: LINKS.bidTabs,
    attribution: ATTRIBUTION,
  };
}

// ---------------------------------------------------------------- unit prices

export interface UnitPriceBenchmark {
  state: string;
  category: string;
  item_name: string;
  item_slug: string;
  unit: string;
  p25_usd: number | null;
  median_usd: number | null;
  p75_usd: number | null;
  national_median_usd: number | null;
  states_reporting: number | null;
  line_count_band: string;
  period_months: number | null;
  latest_letting_month: string;
  velocitybids_unit_prices_url: string;
}

function toPrice(r: Row): UnitPriceBenchmark {
  return {
    state: r.state,
    category: r.category,
    item_name: r.item_name,
    item_slug: r.item_slug,
    unit: r.unit,
    p25_usd: num(r.p25_usd),
    median_usd: num(r.median_usd),
    p75_usd: num(r.p75_usd),
    national_median_usd: num(r.national_median_usd),
    states_reporting: num(r.states_reporting),
    line_count_band: r.line_count_band,
    period_months: num(r.period_months),
    latest_letting_month: r.latest_letting_month,
    velocitybids_unit_prices_url: r.velocitybids_unit_prices_url,
  };
}

export const DEFAULT_PRICE_LIMIT = 25;
export const MAX_PRICE_LIMIT = 100;

export function lookupUnitPriceBenchmark(input: {
  state?: string;
  item?: string;
  limit?: number;
}) {
  const all = loadDataset("us_dot_unit_price_benchmarks_by_state");
  const coveredStates = [...new Set(all.map((r) => r.state))].sort();
  let rows = all;
  let stateRef: StateRef | undefined;
  if (input.state && input.state.trim() !== "") {
    stateRef = stateOrThrow(input.state);
    rows = rows.filter((r) => r.state === stateRef!.code);
  }
  const tokens = norm(input.item ?? "").split(" ").filter(Boolean);
  if (tokens.length > 0) {
    rows = rows.filter((r) => {
      const hay = norm(`${r.item_name} ${r.item_slug} ${r.category} ${r.unit}`);
      return tokens.every((t) => hay.includes(t));
    });
  }
  rows = [...rows].sort(
    (a, b) => a.state.localeCompare(b.state) || a.item_name.localeCompare(b.item_name),
  );
  const limit = Math.min(Math.max(Math.trunc(input.limit ?? DEFAULT_PRICE_LIMIT), 1), MAX_PRICE_LIMIT);
  const notes: string[] = [];
  if (stateRef && !coveredStates.includes(stateRef.code)) {
    notes.push(
      `${stateRef.name} is not one of the ${coveredStates.length} states with published unit-price benchmarks yet. Covered states: ${coveredStates.join(", ")}. Official bid tabs for ${stateRef.name} are available via lookup_dot_bid_tabs.`,
    );
  } else if (rows.length === 0) {
    notes.push("No pay items matched. Try a broader keyword such as 'asphalt', 'pipe', 'concrete', 'guardrail' or 'signal'.");
  }
  return {
    total_matches: rows.length,
    returned: Math.min(rows.length, limit),
    covered_states: coveredStates,
    results: rows.slice(0, limit).map(toPrice),
    notes,
    interpretation:
      "p25/median/p75 are the interquartile range of quoted unit prices (USD per unit) across public state DOT bid tabs over the stated period; line_count_band shows how many line items support each row.",
    browse_url: LINKS.unitPrices,
    attribution: ATTRIBUTION,
  };
}

// ---------------------------------------------------------------- response windows

export interface ResponseWindow {
  state_code: string;
  state_name: string;
  timed_bids: number | null;
  share_of_cleared_bids_pct: number | null;
  median_days: number | null;
  p10_days: number | null;
  p90_days: number | null;
  sources: number | null;
  top_source_share_pct: number | null;
  median_without_top_source_days: number | null;
  leave_one_source_out_median_min_days: number | null;
  leave_one_source_out_median_max_days: number | null;
  one_source_dominates: boolean;
  median_moves_materially: boolean;
  caution: string | null;
}

function toWindow(r: Row): ResponseWindow {
  const dominates = bool(r.one_source_dominates);
  const moves = bool(r.median_moves_materially);
  const cautions: string[] = [];
  if (dominates) {
    cautions.push(
      `One source supplies ${r.top_source_share_pct}% of timed bids, so this state's median may reflect that source's practice.`,
    );
  }
  if (moves) {
    cautions.push(
      `The median moves materially when one source is removed (${r.leave_one_source_out_median_min_days}-${r.leave_one_source_out_median_max_days} days).`,
    );
  }
  return {
    state_code: r.state,
    state_name: r.name,
    timed_bids: num(r.timed_bids),
    share_of_cleared_bids_pct: num(r.share_of_cleared_bids_pct),
    median_days: num(r.median_days),
    p10_days: num(r.p10_days),
    p90_days: num(r.p90_days),
    sources: num(r.sources),
    top_source_share_pct: num(r.top_source_share_pct),
    median_without_top_source_days: num(r.median_without_top_source_days),
    leave_one_source_out_median_min_days: num(r.leave_one_source_out_median_min_days),
    leave_one_source_out_median_max_days: num(r.leave_one_source_out_median_max_days),
    one_source_dominates: dominates,
    median_moves_materially: moves,
    caution: cautions.length ? cautions.join(" ") : null,
  };
}

export function responseWindowHistogram() {
  const buckets = loadDataset("response_window_histogram").map((r) => ({
    weeks_from_posting_to_due_date: Number(r.weeks_from_posting_to_due_date),
    label: r.label,
    timed_bids: Number(r.timed_bids),
    share_pct: Number(r.share_pct),
  }));
  const total = buckets.reduce((n, b) => n + b.timed_bids, 0);
  const under2 = buckets.filter((b) => b.weeks_from_posting_to_due_date < 2).reduce((n, b) => n + b.timed_bids, 0);
  return {
    total_timed_bids: total,
    share_under_2_weeks_pct: Math.round((under2 / total) * 100),
    buckets,
  };
}

export function lookupResponseWindow(input: { state?: string }) {
  const rows = loadDataset("response_window_by_state").map(toWindow);
  const histogram = responseWindowHistogram();
  if (input.state === undefined || input.state.trim() === "") {
    return {
      scope: "overall" as const,
      histogram,
      states: rows
        .map(({ state_code, state_name, timed_bids, median_days, one_source_dominates, median_moves_materially }) => ({
          state_code,
          state_name,
          timed_bids,
          median_days,
          one_source_dominates,
          median_moves_materially,
        }))
        .sort((a, b) => (a.median_days ?? 0) - (b.median_days ?? 0)),
      notes: [
        "Response window = days from posting to due date for solicitations with both dates. Pass a state for percentiles and concentration cautions.",
      ],
      browse_url: LINKS.bids,
      attribution: ATTRIBUTION,
    };
  }
  const st = stateOrThrow(input.state);
  const match = rows.find((r) => r.state_code === st.code);
  return {
    scope: "state" as const,
    state: match ?? null,
    histogram,
    notes: match
      ? []
      : [
          `${st.name} has no published response-window median (not one of the ${rows.length} states with enough timed bids). The overall histogram is included instead.`,
        ],
    browse_url: LINKS.bids,
    attribution: ATTRIBUTION,
  };
}

// ---------------------------------------------------------------- portals

export interface PublicPortal {
  name: string;
  state: string | null;
  kind: string;
  url: string;
  verified_on: string;
  http_status: number | null;
}

export function listPublicPortals(input: { state?: string; query?: string }) {
  let rows = loadDataset("public_portal_directory");
  let stateRef: StateRef | undefined;
  if (input.state && input.state.trim() !== "") {
    stateRef = stateOrThrow(input.state);
    rows = rows.filter((r) => r.state === stateRef!.code);
  }
  const tokens = norm(input.query ?? "").split(" ").filter(Boolean);
  if (tokens.length > 0) {
    rows = rows.filter((r) => {
      const hay = norm(`${r.name} ${r.kind} ${r.state} ${r.final_host}`);
      return tokens.every((t) => hay.includes(t));
    });
  }
  const results: PublicPortal[] = rows.map((r) => ({
    name: r.name,
    state: r.state || null,
    kind: r.kind,
    url: r.url,
    verified_on: r.verified_on,
    http_status: num(r.http_status),
  }));
  return {
    count: results.length,
    portals: results,
    notes: [
      ...(results.length === 0 && stateRef
        ? [`No directory portals for ${stateRef.name}. The directory covers ${new Set(loadDataset("public_portal_directory").map((r) => r.state).filter(Boolean)).size} states plus multi-buyer platforms (state null).`]
        : []),
      "Portals with state null are multi-buyer platforms that host solicitations for many agencies.",
    ],
    browse_url: LINKS.portals,
    attribution: ATTRIBUTION,
  };
}
