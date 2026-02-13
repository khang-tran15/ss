"""
Golden & Death Cross Stock Scanner - Main pipeline.
Fetches data from Yahoo Finance, computes SMA 50/200, detects crossovers,
pulls FMP DCF, and writes scanner_results.json + company_metadata.json.
"""
import json
import time
from datetime import datetime
from pathlib import Path

from config import (
    CROSSOVER_RECENCY_DAYS,
    DATA_DIR,
    FMP_API_KEY,
    MIN_MARKET_CAP,
)
from fetch_universe import load_universe
from fmp_dcf import fetch_dcf_bulk, fetch_dcf
from technical import detect_crossovers, last_crossover_within_days
from yahoo_data import get_ohlcv, get_ticker_info


TIMEFRAMES = ["4h", "1d", "1w"]


def run():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    tickers = load_universe()
    if not tickers:
        print("No tickers in universe. Exiting.")
        return

    results = []
    seen_tickers = set()
    info_cache = {}

    for i, ticker in enumerate(tickers):
        if (i + 1) % 50 == 0:
            print(f"Processing {i + 1}/{len(tickers)} ...")
        info = get_ticker_info(ticker)
        info_cache[ticker] = info
        # Filter by market cap if we have it
        mc = info.get("market_cap")
        if mc is not None and mc < MIN_MARKET_CAP:
            continue
        time.sleep(0.08)

        for tf in TIMEFRAMES:
            ohlcv = get_ohlcv(ticker, tf)
            if ohlcv is None or ohlcv.empty:
                continue
            close = ohlcv["Close"]
            if len(close) < 200:
                continue
            cross_df = detect_crossovers(close)
            event = last_crossover_within_days(cross_df, CROSSOVER_RECENCY_DAYS)
            if event is None:
                continue

            row = {
                "ticker": ticker,
                "company_name": info.get("name") or ticker,
                "industry": info.get("industry") or "",
                "market_cap": info.get("market_cap"),
                "timeframe": tf,
                "crossover_type": event["type"],
                "crossover_date": event["date"],
                "price": event["close"],
                "sma50": round(event["sma50"], 2),
                "sma200": round(event["sma200"], 2),
                "average_volume": info.get("average_volume"),
                "current_volume": info.get("current_volume"),
                "dividend_yield": info.get("dividend_yield"),
                "analyst_recommendation": info.get("analyst_recommendation") or "",
                "earnings_date": info.get("earnings_date") or "",
                "dcf_target_price": None,
                "upside_pct": None,
            }
            results.append(row)
            seen_tickers.add(ticker)
        time.sleep(0.05)

    # Fetch DCF in bulk for tickers that had crossovers
    unique_tickers = sorted(seen_tickers)
    dcf_map = {}
    if FMP_API_KEY and unique_tickers:
        dcf_map = fetch_dcf_bulk(unique_tickers)
        # If bulk returned few, fill in one-by-one for missing
        for t in unique_tickers:
            if t not in dcf_map:
                v = fetch_dcf(t)
                if v is not None:
                    dcf_map[t] = v
                time.sleep(0.15)

    for row in results:
        t = row["ticker"]
        target = dcf_map.get(t)
        row["dcf_target_price"] = round(target, 2) if target is not None else None
        if target is not None and row["price"] and row["price"] > 0:
            row["upside_pct"] = round(
                (target - row["price"]) / row["price"] * 100, 2
            )

    # Build company_metadata from cached info (one row per ticker with crossovers)
    metadata = {}
    for t in unique_tickers:
        info = info_cache.get(t) or get_ticker_info(t)
        metadata[t] = {
            "ticker": t,
            "name": info.get("name") or t,
            "industry": info.get("industry") or "",
            "market_cap": info.get("market_cap"),
            "dividend_yield": info.get("dividend_yield"),
            "average_volume": info.get("average_volume"),
            "current_volume": info.get("current_volume"),
            "price": info.get("price"),
            "earnings_date": info.get("earnings_date") or "",
            "analyst_recommendation": info.get("analyst_recommendation") or "",
        }

    meta = {
        "generated_at": datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"),
        "count": len(results),
        "tickers_with_crossovers": len(unique_tickers),
    }
    output = {
        "meta": meta,
        "results": results,
        "company_metadata": metadata,
    }

    out_path = DATA_DIR / "scanner_results.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2)
    print(f"Wrote {len(results)} rows to {out_path}")

    meta_path = DATA_DIR / "company_metadata.json"
    meta_out = {"meta": meta, "companies": metadata}
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta_out, f, indent=2)
    print(f"Wrote metadata for {len(metadata)} companies to {meta_path}")


if __name__ == "__main__":
    run()
