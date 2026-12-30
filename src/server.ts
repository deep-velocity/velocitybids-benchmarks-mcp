import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  listPublicPortals,
  lookupDotBidTabs,
  lookupResponseWindow,
  lookupUnitPriceBenchmark,
  DEFAULT_PRICE_LIMIT,
  MAX_PRICE_LIMIT,
} from "./data.js";

export const SERVER_NAME = "velocitybids-benchmarks-mcp";
export const SERVER_VERSION = "0.2.0";

const READ_ONLY = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };

function run(fn: () => unknown): ToolResult {
  try {
    return { content: [{ type: "text", text: JSON.stringify(fn(), null, 2) }] };
  } catch (err) {
    return {
      isError: true,
      content: [{ type: "text", text: err instanceof Error ? err.message : String(err) }],
    };
  }
}

export function createServer(): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });

  server.registerTool(
    "lookup_dot_bid_tabs",
    {
      title: "Look up State DOT bid tabulations",
      description:
        "Find where a US state DOT publishes official bid tabulations: the official bid-tab/portal URL, bidding platform, letting cadence, tab format and posting timeline, plus the canonical VelocityBids page (https://www.velocitybids.ai/bid-tabs/<state>). Pass a 2-letter state code or state name; omit it to list all 50 states. Read-only, bundled CC BY 4.0 data.",
      inputSchema: {
        state: z
          .string()
          .optional()
          .describe('2-letter state code ("TX") or state name ("Texas"). Omit to list all 50 states.'),
      },
      annotations: READ_ONLY,
    },
    ({ state }) => run(() => lookupDotBidTabs({ state })),
  );

  server.registerTool(
    "lookup_unit_price_benchmark",
    {
      title: "Look up DOT pay-item unit-price benchmarks",
      description:
        "Search state DOT pay-item unit-price benchmarks (472 state/item rows, 74 pay items, 21 states): 25th percentile, median and 75th percentile unit price in USD per unit, the national median, the supporting line_count_band, and the canonical VelocityBids page (https://www.velocitybids.ai/unit-prices/<state>). Filter by state and/or pay-item keyword (e.g. 'asphalt', 'culvert', 'guardrail'). Read-only, bundled CC BY 4.0 data.",
      inputSchema: {
        state: z.string().optional().describe('2-letter state code ("TX") or state name. Omit to search all states.'),
        item: z
          .string()
          .optional()
          .describe('Pay-item keyword(s); all words must match item name, category or unit (e.g. "hot mix asphalt", "pipe 24 in").'),
        limit: z
          .number()
          .int()
          .min(1)
          .max(MAX_PRICE_LIMIT)
          .optional()
          .describe(`Maximum rows to return (default ${DEFAULT_PRICE_LIMIT}, max ${MAX_PRICE_LIMIT}).`),
      },
      annotations: READ_ONLY,
    },
    ({ state, item, limit }) => run(() => lookupUnitPriceBenchmark({ state, item, limit })),
  );

  server.registerTool(
    "lookup_response_window",
    {
      title: "Look up solicitation response windows",
      description:
        "How long do public solicitations give bidders to respond? Pass a state to get its median days from posting to due date (with p10/p90 and concentration caution flags when one source dominates or the median moves materially without it). Omit state for the overall weekly histogram (15,293 timed bids; about 18% give under 2 weeks) and the per-state medians. Links to https://www.velocitybids.ai/bids. Read-only, bundled CC BY 4.0 data.",
      inputSchema: {
        state: z
          .string()
          .optional()
          .describe('2-letter state code ("MI") or state name. Omit for the overall histogram and all state medians.'),
      },
      annotations: READ_ONLY,
    },
    ({ state }) => run(() => lookupResponseWindow({ state })),
  );

  server.registerTool(
    "list_public_portals",
    {
      title: "List public procurement portals",
      description:
        "Browse the 30-portal public procurement directory (statewide portals, state transportation advertisement pages, city portals, multi-buyer platforms) with verified URLs. Filter by state and/or keyword. Links to https://www.velocitybids.ai/portals. Read-only, bundled CC BY 4.0 data.",
      inputSchema: {
        state: z.string().optional().describe('2-letter state code ("CO") or state name. Omit for all portals.'),
        query: z.string().optional().describe('Keyword(s) matched against portal name, kind and host (e.g. "statewide", "bonfire").'),
      },
      annotations: READ_ONLY,
    },
    ({ state, query }) => run(() => listPublicPortals({ state, query })),
  );

  return server;
}
