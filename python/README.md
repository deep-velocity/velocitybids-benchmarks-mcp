# velocitybids-benchmarks

Zero-dependency Python API and CLI for the [VelocityBids](https://www.velocitybids.ai) public bid benchmarks: state DOT bid-tab portals, pay-item unit-price IQRs, solicitation response windows and a public procurement portal directory. Data is bundled (CC BY 4.0) and the package never touches the network.

```bash
pip install velocitybids-benchmarks

velocitybids-benchmarks dot TX                 # official TxDOT bid-tab portal + cadence
velocitybids-benchmarks prices TX asphalt      # p25 / median / p75 unit prices
velocitybids-benchmarks prices - culvert       # all states, keyword only
velocitybids-benchmarks windows                # overall response-window histogram
velocitybids-benchmarks windows MI             # one state, with concentration cautions
velocitybids-benchmarks portals CO             # public portals (or: portals statewide)
velocitybids-benchmarks prices TX asphalt --json
```

```python
from velocitybids_benchmarks import dot_bid_tabs, unit_prices, response_windows, portals

dot_bid_tabs("TX")[0]["official_bid_tabs_url"]
[(r["item_name"], r["median_usd"]) for r in unit_prices("TX", "asphalt")]
```

Also available as an MCP server (`npx -y velocitybids-benchmarks-mcp`). Source, MCP docs and licensing: <https://github.com/deep-velocity/velocitybids-benchmarks-mcp>.

Code: MIT. Data: CC BY 4.0, attribution "VelocityBids public bid benchmarks, https://www.velocitybids.ai". Benchmarks are quoted market ranges from public solicitations, not guaranteed prices.
