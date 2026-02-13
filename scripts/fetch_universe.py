"""
Build or load the stock universe (NYSE/NASDAQ, market cap >= $1B).
Falls back to ticker_universe.json if FMP is not configured or request fails.
"""
import json
import time
from pathlib import Path

import requests

from config import FMP_API_KEY, FMP_BASE_URL, MIN_MARKET_CAP, TICKER_LIST_PATH


def fetch_universe_from_fmp() -> list[str] | None:
    """Fetch stock screener from FMP (exchange NYSE/NASDAQ, market cap >= 1B)."""
    if not FMP_API_KEY:
        return None
    url = f"{FMP_BASE_URL}/stock-screener"
    params = {
        "apikey": FMP_API_KEY,
        "marketCapMoreThan": MIN_MARKET_CAP,
        "exchange": "nyse",
        "limit": 1000,
    }
    tickers = set()
    for exchange in ("nyse", "nasdaq"):
        params["exchange"] = exchange
        try:
            r = requests.get(url, params=params, timeout=30)
            r.raise_for_status()
            data = r.json()
            for row in data:
                sym = row.get("symbol")
                if sym and isinstance(sym, str):
                    tickers.add(sym)
            time.sleep(0.2)
        except Exception:
            pass
    return sorted(tickers) if tickers else None


def load_universe() -> list[str]:
    """Load ticker universe: try FMP first, then fall back to ticker_universe.json."""
    tickers = fetch_universe_from_fmp()
    if tickers:
        return tickers
    if TICKER_LIST_PATH.exists():
        with open(TICKER_LIST_PATH, encoding="utf-8") as f:
            return json.load(f)
    return []


if __name__ == "__main__":
    u = load_universe()
    print(f"Universe size: {len(u)}")
    print(u[:20])
