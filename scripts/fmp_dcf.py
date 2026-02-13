"""
Fetch DCF intrinsic value from Financial Modeling Prep API.
"""
import os
import time
from typing import Any

import requests

from config import FMP_API_KEY, FMP_BASE_URL


def fetch_dcf(symbol: str) -> float | None:
    """Get DCF value for one symbol from /api/v3/discounted-cash-flow/{symbol}."""
    if not FMP_API_KEY:
        return None
    url = f"{FMP_BASE_URL}/discounted-cash-flow/{symbol}"
    try:
        r = requests.get(url, params={"apikey": FMP_API_KEY}, timeout=15)
        r.raise_for_status()
        data = r.json()
        if isinstance(data, list) and data:
            d = data[0]
            # FMP returns 'dcf' or 'DCF' field
            val = d.get("dcf") or d.get("DCF")
            if val is not None:
                return float(val)
        return None
    except Exception:
        return None


def fetch_dcf_bulk(symbols: list[str]) -> dict[str, float]:
    """Fetch DCF for multiple symbols (uses bulk endpoint if available, else one-by-one)."""
    result = {}
    if not FMP_API_KEY:
        return result
    # FMP bulk: /api/v3/discounted-cash-flow-bulk
    url = f"{FMP_BASE_URL}/discounted-cash-flow-bulk"
    try:
        r = requests.get(
            url,
            params={"apikey": FMP_API_KEY, "symbol": ",".join(symbols[:100])},
            timeout=30,
        )
        if r.status_code == 200:
            data = r.json()
            if isinstance(data, list):
                for d in data:
                    sym = (d.get("symbol") or "").strip()
                    val = d.get("dcf") or d.get("DCF")
                    if sym and val is not None:
                        result[sym] = float(val)
                return result
    except Exception:
        pass
    for sym in symbols:
        val = fetch_dcf(sym)
        if val is not None:
            result[sym] = val
        time.sleep(0.15)
    return result
