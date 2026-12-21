"""VelocityBids public bid benchmarks: bundled CC BY 4.0 data, zero dependencies.

Data: VelocityBids (https://www.velocitybids.ai), licensed CC BY 4.0.
"""

from .data import (
    ATTRIBUTION,
    DATASETS,
    award_competition,
    dot_bid_tabs,
    load_dataset,
    portals,
    quoted_ranges,
    resolve_state,
    response_histogram,
    response_windows,
    unit_prices,
)

__version__ = "0.1.0"

__all__ = [
    "ATTRIBUTION",
    "DATASETS",
    "__version__",
    "award_competition",
    "dot_bid_tabs",
    "load_dataset",
    "portals",
    "quoted_ranges",
    "resolve_state",
    "response_histogram",
    "response_windows",
    "unit_prices",
]
