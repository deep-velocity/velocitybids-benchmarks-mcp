# VelocityBids Public Bid Benchmarks MCP Server

[![CI](https://github.com/deep-velocity/velocitybids-benchmarks-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/deep-velocity/velocitybids-benchmarks-mcp/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)
[![Data: CC BY 4.0](https://img.shields.io/badge/data-CC%20BY%204.0-lightgrey.svg)](LICENSE-DATA)
[![Glama MCP Server](https://glama.ai/mcp/servers/deep-velocity/velocitybids-benchmarks-mcp/badges/score.svg)](https://glama.ai/mcp/servers/deep-velocity/velocitybids-benchmarks-mcp)

An offline, read-only [Model Context Protocol](https://modelcontextprotocol.io) server (plus a zero-dependency Python CLI) that gives AI assistants real **US public-procurement benchmarks** from [VelocityBids](https://www.velocitybids.ai):

- where every state DOT publishes its **official bid tabulations**,
- **pay-item unit-price benchmarks** (25th percentile / median / 75th percentile) from state DOT bid tabs,
- how long public solicitations **give bidders to respond**, and
- a verified directory of **public procurement portals**.

All data is bundled in the package (CC BY 4.0). The server makes **no network calls** and exposes **read-only** tools.

## Try it on Glama

You can view this server on the [Glama MCP server directory](https://glama.ai/mcp/servers/deep-velocity/velocitybids-benchmarks-mcp) before installing it locally to:

- browse the server's tools and check its quality score
- test the server online using [MCP Inspector](https://glama.ai/mcp/inspector)

## Quick start

```bash
npx -y velocitybids-benchmarks-mcp
```

### Claude Desktop

Add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "velocitybids-benchmarks": {
      "command": "npx",
      "args": ["-y", "velocitybids-benchmarks-mcp"]
    }
  }
}
```

### Cursor

Add to `~/.cursor/mcp.json` (or `.cursor/mcp.json` in a project):

```json
{
  "mcpServers": {
    "velocitybids-benchmarks": {
      "command": "npx",
      "args": ["-y", "velocitybids-benchmarks-mcp"]
    }
  }
}
```

### Claude Code

```bash
claude mcp add velocitybids-benchmarks -- npx -y velocitybids-benchmarks-mcp
```

## Tools

| Tool | What it answers | Example input |
| --- | --- | --- |
| `lookup_dot_bid_tabs` | Official State DOT bid-tab/portal URL, bidding platform, letting cadence, tab format, posting timeline, and the canonical `https://www.velocitybids.ai/bid-tabs/<state>` page. All 50 states. | `{"state": "TX"}` or `{}` for all 50 |
| `lookup_unit_price_benchmark` | Pay-item unit-price IQR (p25 / median / p75 USD per unit), national median, `line_count_band`, and the `https://www.velocitybids.ai/unit-prices/<state>` page. 472 state/item rows, 74 pay items, 21 states. | `{"state": "TX", "item": "asphalt"}` |
| `lookup_response_window` | Median days from posting to due date per state (with p10/p90 and concentration caution flags), or the overall weekly histogram (15,293 timed bids; about 18% give under 2 weeks). Links to `https://www.velocitybids.ai/bids`. | `{"state": "MI"}` or `{}` |
| `list_public_portals` | The 30-portal public procurement directory (statewide, DOT, city, multi-buyer platforms). Links to `https://www.velocitybids.ai/portals`. | `{"state": "CO"}` or `{"query": "statewide"}` |

State arguments accept a 2-letter code (`TX`) or a full name (`Texas`). Every response includes a CC BY 4.0 attribution line and a link back to the canonical VelocityBids page, and unknown states return a clear MCP error instead of guessing.

Try asking your assistant: *"What does TxDOT's median hot mix asphalt price look like, and where do I find the official bid tabs?"* or *"How much time do Michigan agencies usually give bidders to respond?"*

## Python CLI and API

```bash
pip install velocitybids-benchmarks     # zero dependencies, Python 3.10+

velocitybids-benchmarks dot TX
velocitybids-benchmarks prices TX asphalt
velocitybids-benchmarks windows            # overall histogram
velocitybids-benchmarks windows MI         # one state with cautions
velocitybids-benchmarks portals CO
velocitybids-benchmarks prices TX asphalt --json
```

```python
from velocitybids_benchmarks import dot_bid_tabs, unit_prices

dot_bid_tabs("TX")[0]["official_bid_tabs_url"]
for r in unit_prices("TX", "asphalt"):
    print(r["item_name"], r["unit"], r["p25_usd"], r["median_usd"], r["p75_usd"])
```

Source lives in [`python/`](python); it bundles the same CSVs (a test enforces byte-identical copies).

## Data

Seven CSVs live in [`data/`](data) and ship inside both packages:

| File | Contents |
| --- | --- |
| `us_dot_unit_price_benchmarks_by_state.csv` | 472 state/pay-item unit-price IQR rows (21 states, 74 pay items) |
| `us_50_state_dot_bid_tab_directory.csv` | Official DOT bid-tab sources for all 50 states |
| `response_window_by_state.csv` | Median response windows for 27 states, with concentration flags |
| `response_window_histogram.csv` | Weekly response-window histogram (11 buckets, 15,293 timed bids) |
| `public_portal_directory.csv` | 30 public procurement portals |
| `award_competition_bidder_counts.csv` | Bidder-count benchmarks (bundled; exposed in the Python API) |
| `unit_price_quoted_ranges.csv` | Quoted unit-price ranges across bidders (bundled; exposed in the Python API) |

These are the same published files as the open dataset: [github.com/deep-velocity/public-bid-benchmarks](https://github.com/deep-velocity/public-bid-benchmarks), [Hugging Face](https://huggingface.co/datasets/Coltonheil/us-dot-public-procurement-benchmarks) and [Kaggle](https://www.kaggle.com/datasets/coltonheil13/us-dot-public-procurement-benchmarks).

**Read the numbers carefully.** Benchmarks are quoted market ranges from public solicitations, not winning-bid guarantees or price quotes. Respect `line_count_band` (support behind each row) and the response-window concentration flags before drawing conclusions.

## Links

- VelocityBids: <https://www.velocitybids.ai>
- State DOT bid tabs: <https://www.velocitybids.ai/bid-tabs>
- DOT unit prices: <https://www.velocitybids.ai/unit-prices>
- Public portals: <https://www.velocitybids.ai/portals>
- Open dataset: <https://github.com/deep-velocity/public-bid-benchmarks>
- Hugging Face: <https://huggingface.co/datasets/Coltonheil/us-dot-public-procurement-benchmarks>
- Kaggle: <https://www.kaggle.com/datasets/coltonheil13/us-dot-public-procurement-benchmarks>

## Development

```bash
npm ci
npm test                 # tsc build + node:test unit and stdio end-to-end tests
python3 -m pip install -e ./python pytest && pytest python
npm run sync-data        # copy data/*.csv into the Python package
```

Registry metadata: [`server.json`](server.json) (official MCP Registry), [`glama.json`](glama.json), [`smithery.yaml`](smithery.yaml).

## License

- **Code:** [MIT](LICENSE). This covers the source code only.
- **Data:** the bundled CSVs (`data/` and `python/src/velocitybids_benchmarks/data/`) are [CC BY 4.0](LICENSE-DATA). Please attribute as *"VelocityBids public bid benchmarks, https://www.velocitybids.ai"*.
