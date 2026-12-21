#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./server.js";

async function main(): Promise<void> {
  const server = createServer();
  await server.connect(new StdioServerTransport());
  console.error("velocitybids-benchmarks-mcp running on stdio (read-only, no network access)");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
