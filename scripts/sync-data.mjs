// Copy the canonical CSVs in ./data into the Python package data directory.
import { cpSync, readdirSync, mkdirSync } from "node:fs";
const src = new URL("../data/", import.meta.url);
const dst = new URL("../python/src/velocitybids_benchmarks/data/", import.meta.url);
mkdirSync(dst, { recursive: true });
for (const f of readdirSync(src).filter((n) => n.endsWith(".csv"))) {
  cpSync(new URL(f, src), new URL(f, dst));
  console.log("synced", f);
}
