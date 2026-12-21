"""Data loading and query helpers (stdlib only, no network access)."""

from __future__ import annotations

import csv
import io
import re
from functools import lru_cache
from importlib import resources
from typing import Any

ATTRIBUTION = (
    "Data: VelocityBids public bid benchmarks (https://www.velocitybids.ai), "
    "licensed CC BY 4.0. Medians/IQRs describe quoted market ranges from public "
    "solicitations, not guaranteed prices."
)

DATASETS = (
    "us_dot_unit_price_benchmarks_by_state",
    "us_50_state_dot_bid_tab_directory",
    "response_window_by_state",
    "response_window_histogram",
    "public_portal_directory",
    "award_competition_bidder_counts",
    "unit_price_quoted_ranges",
)

Row = dict[str, str]


@lru_cache(maxsize=None)
def _load(name: str) -> tuple[Row, ...]:
    if name not in DATASETS:
        raise ValueError(f"Unknown dataset {name!r}. Available: {', '.join(DATASETS)}")
    text = (
        resources.files("velocitybids_benchmarks")
        .joinpath("data", f"{name}.csv")
        .read_text(encoding="utf-8-sig")
    )
    return tuple(csv.DictReader(io.StringIO(text, newline="")))


def load_dataset(name: str) -> list[Row]:
    """Return one bundled dataset as a list of raw (string-valued) row dicts."""
    return [dict(r) for r in _load(name)]


def _norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def _num(s: str) -> float | None:
    try:
        return float(s) if s != "" else None
    except ValueError:
        return None


def _int(s: str) -> int | None:
    n = _num(s)
    return int(n) if n is not None else None


def _bool(s: str) -> bool:
    return s.strip().lower() in ("true", "yes")


def resolve_state(value: str) -> tuple[str, str] | None:
    """Resolve a 2-letter code or state name to ``(code, name)``; ``None`` if unknown."""
    q = _norm(value)
    if not q:
        return None
    states = [(r["state_code"], r["state_name"]) for r in _load("us_50_state_dot_bid_tab_directory")]
    for code, name in states:
        if _norm(code) == q or _norm(name) == q:
            return code, name
    return None


def _state_or_raise(value: str) -> tuple[str, str]:
    resolved = resolve_state(value)
    if resolved is None:
        raise ValueError(
            f'Unknown state "{value}". Use a 2-letter US state code (e.g. "TX") or a full state name.'
        )
    return resolved


def _tokens(s: str | None) -> list[str]:
    return [t for t in _norm(s or "").split(" ") if t]


def dot_bid_tabs(state: str | None = None) -> list[dict[str, Any]]:
    """Official State DOT bid-tab/portal info. ``state=None`` returns all 50 states."""
    rows = list(_load("us_50_state_dot_bid_tab_directory"))
    if state is not None and state.strip():
        code, _ = _state_or_raise(state)
        rows = [r for r in rows if r["state_code"] == code]
    out: list[dict[str, Any]] = []
    for r in rows:
        d: dict[str, Any] = dict(r)
        d["has_unit_prices_page"] = _bool(r["has_unit_prices_page"])
        d["velocitybids_unit_prices_url"] = r["velocitybids_unit_prices_url"] or None
        out.append(d)
    return out


def unit_prices(
    state: str | None = None, item: str | None = None, limit: int | None = None
) -> list[dict[str, Any]]:
    """State DOT pay-item unit-price benchmarks (p25 / median / p75, USD per unit).

    ``item`` is a keyword filter: every word must appear in the item name, slug,
    category or unit. Results are sorted by state then item name.
    """
    rows = list(_load("us_dot_unit_price_benchmarks_by_state"))
    if state is not None and state.strip():
        code, _ = _state_or_raise(state)
        rows = [r for r in rows if r["state"] == code]
    toks = _tokens(item)
    if toks:
        rows = [
            r
            for r in rows
            if all(
                t in _norm(f"{r['item_name']} {r['item_slug']} {r['category']} {r['unit']}")
                for t in toks
            )
        ]
    rows.sort(key=lambda r: (r["state"], r["item_name"]))
    if limit is not None:
        rows = rows[: max(limit, 0)]
    out = []
    for r in rows:
        d: dict[str, Any] = dict(r)
        for k in ("p25_usd", "median_usd", "p75_usd", "national_median_usd"):
            d[k] = _num(r[k])
        for k in ("states_reporting", "period_months"):
            d[k] = _int(r[k])
        out.append(d)
    return out


def unit_price_states() -> list[str]:
    """State codes that have published unit-price benchmarks."""
    return sorted({r["state"] for r in _load("us_dot_unit_price_benchmarks_by_state")})


def response_windows(state: str | None = None) -> list[dict[str, Any]]:
    """Median days from posting to due date per state, with concentration caution flags."""
    rows = list(_load("response_window_by_state"))
    if state is not None and state.strip():
        code, _ = _state_or_raise(state)
        rows = [r for r in rows if r["state"] == code]
    out = []
    for r in rows:
        d: dict[str, Any] = dict(r)
        for k in ("median_days", "p10_days", "p90_days", "top_source_share_pct",
                  "share_of_cleared_bids_pct", "median_without_top_source_days",
                  "leave_one_source_out_median_min_days", "leave_one_source_out_median_max_days"):
            d[k] = _num(r[k])
        d["timed_bids"] = _int(r["timed_bids"])
        d["sources"] = _int(r["sources"])
        d["one_source_dominates"] = _bool(r["one_source_dominates"])
        d["median_moves_materially"] = _bool(r["median_moves_materially"])
        out.append(d)
    return out


def response_histogram() -> dict[str, Any]:
    """Overall weekly histogram of response windows plus totals."""
    buckets = [
        {
            "weeks_from_posting_to_due_date": int(r["weeks_from_posting_to_due_date"]),
            "label": r["label"],
            "timed_bids": int(r["timed_bids"]),
            "share_pct": float(r["share_pct"]),
        }
        for r in _load("response_window_histogram")
    ]
    total = sum(b["timed_bids"] for b in buckets)
    under2 = sum(b["timed_bids"] for b in buckets if b["weeks_from_posting_to_due_date"] < 2)
    return {
        "total_timed_bids": total,
        "share_under_2_weeks_pct": round(100 * under2 / total),
        "buckets": buckets,
    }


def portals(state: str | None = None, query: str | None = None) -> list[dict[str, Any]]:
    """Public procurement portal directory. Multi-buyer platforms have ``state=None``."""
    rows = list(_load("public_portal_directory"))
    if state is not None and state.strip():
        code, _ = _state_or_raise(state)
        rows = [r for r in rows if r["state"] == code]
    toks = _tokens(query)
    if toks:
        rows = [
            r
            for r in rows
            if all(t in _norm(f"{r['name']} {r['kind']} {r['state']} {r['final_host']}") for t in toks)
        ]
    return [
        {**r, "state": r["state"] or None, "http_status": _int(r["http_status"])} for r in rows
    ]


def award_competition() -> list[Row]:
    """Award competition (bidder-count) benchmarks, as published."""
    return load_dataset("award_competition_bidder_counts")


def quoted_ranges() -> list[Row]:
    """Quoted unit-price ranges across bidders, as published."""
    return load_dataset("unit_price_quoted_ranges")
