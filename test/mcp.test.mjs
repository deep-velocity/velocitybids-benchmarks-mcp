import test from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const bin = new URL("../dist/index.js", import.meta.url).pathname;

async function withClient(fn) {
  const transport = new StdioClientTransport({ command: process.execPath, args: [bin], stderr: "ignore" });
  const client = new Client({ name: "test", version: "0.0.0" });
  await client.connect(transport);
  try { await fn(client); } finally { await client.close(); }
}

const json = (res) => JSON.parse(res.content[0].text);

test("stdio server lists exactly 4 read-only tools with JSON schemas", async () => {
  await withClient(async (client) => {
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((t) => t.name).sort(), [
      "list_public_portals", "lookup_dot_bid_tabs", "lookup_response_window", "lookup_unit_price_benchmark",
    ]);
    for (const t of tools) {
      assert.equal(t.annotations.readOnlyHint, true, t.name);
      assert.equal(t.inputSchema.type, "object");
      assert.ok(t.description.length > 80);
    }
  });
});

test("each tool answers over stdio", async () => {
  await withClient(async (client) => {
    const dot = json(await client.callTool({ name: "lookup_dot_bid_tabs", arguments: { state: "Texas" } }));
    assert.equal(dot.states[0].state_code, "TX");

    const prices = json(await client.callTool({ name: "lookup_unit_price_benchmark", arguments: { state: "TX", item: "asphalt", limit: 5 } }));
    assert.ok(prices.returned > 0 && prices.returned <= 5);

    const win = json(await client.callTool({ name: "lookup_response_window", arguments: {} }));
    assert.equal(win.histogram.total_timed_bids, 15293);

    const portals = json(await client.callTool({ name: "list_public_portals", arguments: { state: "CO" } }));
    assert.ok(portals.count >= 1);
  });
});

test("bad input returns an MCP error result, not a crash", async () => {
  await withClient(async (client) => {
    const res = await client.callTool({ name: "lookup_dot_bid_tabs", arguments: { state: "Atlantis" } });
    assert.equal(res.isError, true);
    assert.match(res.content[0].text, /Unknown state/);
    const res2 = await client.callTool({ name: "lookup_unit_price_benchmark", arguments: { limit: 9999 } });
    assert.equal(res2.isError, true);
  });
});
