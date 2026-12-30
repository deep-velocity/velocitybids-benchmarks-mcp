# VelocityBids DOT prices

Read state DOT pay-item prices from a [public dataset](https://github.com/deep-velocity/public-bid-benchmarks/tree/e457263). The package includes the CSVs and uses only the Python standard library.

```sh
python -m pip install https://github.com/deep-velocity/velocitybids-benchmarks-mcp/releases/download/v0.2.0/velocitybids_dot_prices-0.2.0-py3-none-any.whl
velocitybids-benchmarks prices TX asphalt
velocitybids-benchmarks dot TX
```

```python
from velocitybids_benchmarks import unit_prices

for row in unit_prices("TX", "asphalt"):
    print(row["item_name"], row["unit"], row["median_usd"], row["line_count_band"])
```

Compare matching items and units. State DOT quartiles describe winning bid lines. The separate `quoted_ranges()` table covers responsive quotes across bidders. Check the period and sample band before citing a figure.

[Source and MCP server](https://github.com/deep-velocity/velocitybids-benchmarks-mcp). Code is MIT. Credit [VelocityBids](https://www.velocitybids.ai) for the [CC BY 4.0 data](https://creativecommons.org/licenses/by/4.0/).
