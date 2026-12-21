import hashlib
import json
from pathlib import Path

import pytest

from velocitybids_benchmarks import (
    DATASETS,
    dot_bid_tabs,
    load_dataset,
    portals,
    resolve_state,
    response_histogram,
    response_windows,
    unit_prices,
)
from velocitybids_benchmarks.cli import main

REPO = Path(__file__).resolve().parents[2]


def test_dataset_row_counts():
    assert len(load_dataset("us_dot_unit_price_benchmarks_by_state")) == 472
    assert len(load_dataset("us_50_state_dot_bid_tab_directory")) == 50
    assert len(load_dataset("response_window_by_state")) == 27
    assert len(load_dataset("response_window_histogram")) == 11
    assert len(load_dataset("public_portal_directory")) == 30
    assert load_dataset("award_competition_bidder_counts")
    assert load_dataset("unit_price_quoted_ranges")


def test_bundled_data_matches_npm_data_byte_for_byte():
    root_data = REPO / "data"
    if not root_data.exists():  # running from an sdist outside the monorepo
        pytest.skip("monorepo data dir not present")
    pkg = Path(__file__).resolve().parents[1] / "src" / "velocitybids_benchmarks" / "data"
    assert sorted(p.name for p in pkg.glob("*.csv")) == sorted(f"{d}.csv" for d in DATASETS)
    for name in DATASETS:
        a = (root_data / f"{name}.csv").read_bytes()
        b = (pkg / f"{name}.csv").read_bytes()
        assert hashlib.sha256(a).digest() == hashlib.sha256(b).digest(), name


def test_resolve_state():
    assert resolve_state("tx") == ("TX", "Texas")
    assert resolve_state(" new york ") == ("NY", "New York")
    assert resolve_state("Atlantis") is None


def test_dot_bid_tabs():
    tx = dot_bid_tabs("Texas")
    assert len(tx) == 1 and tx[0]["dot_acronym"] == "TxDOT"
    assert tx[0]["velocitybids_bid_tabs_url"] == "https://www.velocitybids.ai/bid-tabs/texas"
    assert len(dot_bid_tabs()) == 50
    with pytest.raises(ValueError):
        dot_bid_tabs("Atlantis")


def test_unit_prices():
    assert len(unit_prices()) == 472
    rows = unit_prices("TX", "asphalt")
    assert rows
    for r in rows:
        assert r["state"] == "TX"
        assert r["p25_usd"] <= r["median_usd"] <= r["p75_usd"]
        assert r["velocitybids_unit_prices_url"] == "https://www.velocitybids.ai/unit-prices/tx"
    assert len(unit_prices(limit=3)) == 3
    assert len({r["item_slug"] for r in unit_prices()}) == 74
    assert len({r["state"] for r in unit_prices()}) == 21


def test_response_windows():
    h = response_histogram()
    assert h["total_timed_bids"] == 15293
    assert h["share_under_2_weeks_pct"] == 18
    assert len(response_windows()) == 27
    mi = response_windows("MI")[0]
    assert mi["median_days"] == 18.46 and mi["one_source_dominates"] is True


def test_portals():
    assert len(portals()) == 30
    assert all(p["state"] == "CO" for p in portals("CO"))
    assert any(p["name"] == "DemandStar" and p["state"] is None for p in portals(query="multi-buyer"))


def test_no_private_strings_in_data():
    for name in DATASETS:
        text = json.dumps(load_dataset(name)).lower()
        assert "gmail" not in text and "nigp" not in text


def test_cli_commands(capsys):
    assert main(["dot", "TX"]) == 0
    assert "txdot.gov" in capsys.readouterr().out
    assert main(["prices", "TX", "asphalt"]) == 0
    out = capsys.readouterr().out
    assert "MEDIAN" in out and "Hot Mix Asphalt" in out
    assert main(["windows"]) == 0
    assert "15,293 timed bids" in capsys.readouterr().out
    assert main(["windows", "MI"]) == 0
    assert "caution" in capsys.readouterr().out
    assert main(["portals"]) == 0
    assert "30 portal(s)" in capsys.readouterr().out
    assert main(["portals", "statewide"]) == 0
    assert "statewide portal" in capsys.readouterr().out
    assert main(["prices", "TX", "asphalt", "--json"]) == 0
    payload = json.loads(capsys.readouterr().out)
    assert "CC BY 4.0" in payload["attribution"] and payload["data"]


def test_cli_bad_state_exits_2(capsys):
    assert main(["dot", "Atlantis"]) == 2
    assert "Unknown state" in capsys.readouterr().err
