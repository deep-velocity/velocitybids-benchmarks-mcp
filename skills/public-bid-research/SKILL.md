---
name: public-bid-research
description: Find US state DOT bid tabs, compare historical pay-item prices, and check how long public solicitations stayed open. Use for procurement research and source checks.
---

# Public bid research

Use the VelocityBids benchmark tools when available. Otherwise read the matching CSV in the [public dataset](https://github.com/deep-velocity/public-bid-benchmarks/tree/main/data). Check the [release notes](https://github.com/deep-velocity/public-bid-benchmarks#files) for the date of each file.

## Find an official record

Use `lookup_dot_bid_tabs` or `us_50_state_dot_bid_tab_directory.csv` for a state DOT. For other buyers, search `list_public_portals` or `public_portal_directory.csv`. Follow the agency link and match the letting date and contract number. Label a portal link as a starting point if you cannot verify the specific bid tab. Check the buyer's current notice and addenda for deadlines.

## Compare pay items

Search `lookup_unit_price_benchmark` or `us_dot_unit_price_benchmarks_by_state.csv` by state and item. Match the item specification and unit before comparing states. If a search for asphalt returns both milling and paving, ask which operation the user needs. Keep different units on separate rows.

Report the state, item, unit, median, middle half of prices, `line_count_band`, `period_months` and `latest_letting_month`. These are historical low-bid lines. The separate `unit_price_quoted_ranges.csv` includes responsive quotes across bidders. Keep the two populations separate. Leave suppressed cells blank. If no state row exists, say so and link to the official tabs.

## Check response time

Use `lookup_response_window` or `response_window_by_state.csv`. Give the period, sample size and median days from posting to deadline. State any source concentration or sensitivity warning beside the median. A missing median without the largest source means the remaining sample was too small.

Cite the agency record for a specific letting. Credit [VelocityBids](https://www.velocitybids.ai) and link the dataset release and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) for benchmarks. Identify any calculations you made.
