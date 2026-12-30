# VelocityBids public bid benchmarks
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-deep-velocity-velocitybids-benchmarks-mcp-0024327c/badge.svg)](https://www.tensorblock.co/mcp/servers/github-deep-velocity-velocitybids-benchmarks-mcp-0024327c)


Find a state DOT bid tab, compare historical pay-item prices or check how long public bids stayed open. The server reads local CSV files. It needs no account or API key.

## Install

Download the [MCP bundle](https://github.com/deep-velocity/velocitybids-benchmarks-mcp/releases/download/v0.2.0/velocitybids-benchmarks-mcp.mcpb) and open it in a client that supports MCPB. The bundle includes the server dependencies.

For a stdio client with Node.js and npm, add this entry to the client configuration. The first run downloads the package and dependencies.

```json
{
  "mcpServers": {
    "velocitybids-benchmarks": {
      "command": "npx",
      "args": ["-y", "https://github.com/deep-velocity/velocitybids-benchmarks-mcp/releases/download/v0.2.0/velocitybids-benchmarks-mcp-0.2.0.tgz"]
    }
  }
}
```

### Cline CLI

```sh
cline mcp add velocitybids-benchmarks --yes -- npx -y https://github.com/deep-velocity/velocitybids-benchmarks-mcp/releases/download/v0.2.0/velocitybids-benchmarks-mcp-0.2.0.tgz
```

### Gemini CLI

```sh
gemini extensions install https://github.com/deep-velocity/velocitybids-benchmarks-mcp
```

### Agent skill

```sh
npx skills add deep-velocity/velocitybids-benchmarks-mcp --skill public-bid-research
```

The [research skill](skills/public-bid-research/SKILL.md) also works with the public CSVs alone.

### Docker

Run these commands from a checkout of this repository.

```sh
docker build -t velocitybids/benchmarks-mcp .
docker run --rm -i --network none velocitybids/benchmarks-mcp
```

## Questions to try

| Question | Tool | Input |
| --- | --- | --- |
| Where does Texas post bid tabs? | `lookup_dot_bid_tabs` | `{"state":"TX"}` |
| What did asphalt items cost in Texas? | `lookup_unit_price_benchmark` | `{"state":"TX","item":"asphalt"}` |
| How long did Michigan bidders have to respond? | `lookup_response_window` | `{"state":"MI"}` |
| Which portals list Colorado bids? | `list_public_portals` | `{"state":"CO"}` |

[Browse the tools on Glama](https://glama.ai/mcp/servers/deep-velocity/velocitybids-benchmarks-mcp) or try the [MCP Inspector](https://glama.ai/mcp/inspector).

## Reading the results

The [public dataset](https://github.com/deep-velocity/public-bid-benchmarks/tree/e457263) documents the source, release date and publication thresholds for each file. The [Python loader](python/README.md) reads the same files.

- State DOT prices come from winning bid lines. Compare the same pay item and unit. Read the median with the quartiles, sample band and latest letting month.
- The separate quoted ranges file covers responsive bids across bidders. Leave suppressed values blank.
- Response windows measure days from posting to deadline. Report any source concentration warning alongside the median. Check the buyer's notice for current deadlines.

## Development

```sh
npm ci
npm test
python3 -m pip install ./python pytest
python3 -m pytest python
```

Run `npm run sync-data` after updating the source CSVs. Report security issues privately to colton@deepvelocity.ai.

## License

[MIT](LICENSE) covers the code. Credit [VelocityBids](https://www.velocitybids.ai) for the [CC BY 4.0 data](LICENSE-DATA).
