"""Command line interface: ``velocitybids-benchmarks dot|prices|windows|portals``."""

from __future__ import annotations

import argparse
import json
import sys
from typing import Any, Sequence

from . import __version__
from .data import (
    ATTRIBUTION,
    dot_bid_tabs,
    portals,
    response_histogram,
    resolve_state,
    response_windows,
    unit_price_states,
    unit_prices,
)

BASE = "https://www.velocitybids.ai"


def _table(headers: Sequence[str], rows: Sequence[Sequence[Any]]) -> str:
    cells = [[("" if c is None else str(c)) for c in r] for r in rows]
    widths = [max(len(h), *(len(r[i]) for r in cells)) if cells else len(h) for i, h in enumerate(headers)]
    line = lambda r: "  ".join(c.ljust(w) for c, w in zip(r, widths)).rstrip()  # noqa: E731
    return "\n".join([line(headers), line(["-" * w for w in widths]), *(line(r) for r in cells)])


def _money(v: float | None) -> str:
    return "" if v is None else f"{v:,.2f}"


def _cmd_dot(a: argparse.Namespace) -> Any:
    rows = dot_bid_tabs(a.state)
    if a.json:
        return rows
    if a.state:
        r = rows[0]
        print(f"{r['state_name']} ({r['state_code']}): {r['dot_name']} ({r['dot_acronym']})")
        print(f"  Official bid tabs : {r['official_bid_tabs_url']}  [{r['url_kind']}]")
        print(f"  Platform          : {r['portal_system']}")
        print(f"  Letting cadence   : {r['letting_cadence']}")
        print(f"  Tab format        : {r['tab_format']}")
        print(f"  Posting timeline  : {r['posting_timeline']}")
        print(f"  Verified          : {r['verified_at']}")
        print(f"  VelocityBids      : {r['velocitybids_bid_tabs_url']}")
        if r["velocitybids_unit_prices_url"]:
            print(f"  Unit prices       : {r['velocitybids_unit_prices_url']}")
    else:
        print(_table(["ST", "DOT", "PLATFORM", "OFFICIAL BID TABS"],
                     [(r["state_code"], r["dot_acronym"], r["portal_system"], r["official_bid_tabs_url"]) for r in rows]))
        print(f"\nBrowse: {BASE}/bid-tabs")
    return None


def _cmd_prices(a: argparse.Namespace) -> Any:
    state = None if a.state in (None, "-", "all") else a.state
    item = " ".join(a.item) or None
    rows = unit_prices(state, item, a.limit)
    if a.json:
        return rows
    if not rows:
        print("No matching pay items.")
        if state:
            print(f"States with unit-price benchmarks: {', '.join(unit_price_states())}")
        return None
    print(_table(
        ["ST", "ITEM", "UNIT", "P25", "MEDIAN", "P75", "LINES"],
        [(r["state"], r["item_name"], r["unit"], _money(r["p25_usd"]), _money(r["median_usd"]),
          _money(r["p75_usd"]), r["line_count_band"]) for r in rows],
    ))
    print(f"\nUSD per unit; quartiles of winning bid lines. Browse: {BASE}/unit-prices")
    return None


def _cmd_windows(a: argparse.Namespace) -> Any:
    hist = response_histogram()
    rows = response_windows(a.state)
    if a.json:
        return {"histogram": hist, "states": rows}
    if a.state:
        if not rows:
            print(f"No published response-window median for {a.state}.")
        for r in rows:
            print(f"{r['name']} ({r['state']}): median {r['median_days']} days "
                  f"(p10 {r['p10_days']}, p90 {r['p90_days']}) over {r['timed_bids']} timed bids")
            if r["one_source_dominates"]:
                print(f"  caution: one source supplies {r['top_source_share_pct']}% of timed bids")
            if r["median_moves_materially"]:
                print(f"  caution: median moves materially without it "
                      f"({r['leave_one_source_out_median_min_days']}-{r['leave_one_source_out_median_max_days']} days)")
        return None
    print(f"{hist['total_timed_bids']:,} timed bids; {hist['share_under_2_weeks_pct']}% give under 2 weeks to respond.\n")
    print(_table(["WEEKS", "LABEL", "BIDS", "SHARE %"],
                 [(b["weeks_from_posting_to_due_date"], b["label"], b["timed_bids"], b["share_pct"]) for b in hist["buckets"]]))
    print()
    print(_table(["ST", "MEDIAN DAYS", "TIMED BIDS", "CAUTION"],
                 [(r["state"], r["median_days"], r["timed_bids"],
                   "one-source" if r["one_source_dominates"] else "") for r in sorted(rows, key=lambda r: r["median_days"] or 0)]))
    print(f"\nBrowse: {BASE}/bids")
    return None


def _cmd_portals(a: argparse.Namespace) -> Any:
    state, query = a.state, list(a.query)
    if state and resolve_state(state) is None:  # `portals statewide` -> keyword search
        state, query = None, [state, *query]
    rows = portals(state, " ".join(query) or None)
    if a.json:
        return rows
    print(_table(["ST", "NAME", "KIND", "URL"],
                 [(r["state"] or "--", r["name"], r["kind"], r["url"]) for r in rows]))
    print(f"\n{len(rows)} portal(s). Browse: {BASE}/portals")
    return None


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        prog="velocitybids-benchmarks",
        description="VelocityBids public bid benchmarks (bundled CC BY 4.0 data, offline).",
        epilog=ATTRIBUTION,
    )
    p.add_argument("--version", action="version", version=f"%(prog)s {__version__}")
    sub = p.add_subparsers(dest="command", required=True)

    def add(name: str, help_: str, fn: Any) -> argparse.ArgumentParser:
        sp = sub.add_parser(name, help=help_, description=help_)
        sp.add_argument("--json", action="store_true", help="emit JSON instead of a table")
        sp.set_defaults(fn=fn)
        return sp

    dot = add("dot", "Official State DOT bid-tabulation portal for a state (omit for all 50).", _cmd_dot)
    dot.add_argument("state", nargs="?", help='state code or name, e.g. "TX"')

    prices = add("prices", "DOT pay-item unit-price benchmarks (p25/median/p75).", _cmd_prices)
    prices.add_argument("state", nargs="?", help='state code/name, or "-" for all states')
    prices.add_argument("item", nargs="*", help='pay-item keyword(s), e.g. "asphalt" or "pipe 24"')
    prices.add_argument("--limit", type=int, default=None, help="maximum rows")

    win = add("windows", "Solicitation response windows (overall histogram, or one state).", _cmd_windows)
    win.add_argument("state", nargs="?", help="state code or name for percentiles and cautions")

    por = add("portals", "Public procurement portal directory.", _cmd_portals)
    por.add_argument("state", nargs="?", help="state code or name (a non-state word is treated as a keyword)")
    por.add_argument("query", nargs="*", help="keyword(s), e.g. statewide")
    return p


def main(argv: Sequence[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        result = args.fn(args)
    except ValueError as err:
        print(f"error: {err}", file=sys.stderr)
        return 2
    if args.json:
        json.dump({"attribution": ATTRIBUTION, "data": result}, sys.stdout, indent=2)
        print()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
