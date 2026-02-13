"""
Fetch OHLCV and metadata from Yahoo Finance.
"""
from __future__ import annotations

import time
from datetime import datetime, timedelta
from typing import Any

import pandas as pd
import yfinance as yf


# yfinance interval: 1h for 4h (we resample), 1d, 1wk
INTERVAL_MAP = {"4h": "1h", "1d": "1d", "1w": "1wk"}


def resample_1h_to_4h(df: pd.DataFrame) -> pd.DataFrame:
    """Resample 1h OHLCV to 4h."""
    if df.empty or len(df) < 2:
        return df
    resampled = df.resample("4h").agg(
        {"Open": "first", "High": "max", "Low": "min", "Close": "last", "Volume": "sum"}
    ).dropna(how="all")
    return resampled


def get_ohlcv(
    ticker: str,
    timeframe: str,
    period_days: int = 365,
) -> pd.DataFrame | None:
    """
    Get OHLCV for ticker and timeframe (4h, 1d, 1w).
    For 4h we pull 1h and resample (yfinance has 60-day limit for 1h).
    """
    interval = INTERVAL_MAP.get(timeframe, "1d")
    if timeframe == "4h":
        # 1h data limited to ~60 days; use 60d period
        period_days = min(period_days, 60)
    period = f"{period_days}d"
    end = datetime.utcnow()
    start = end - timedelta(days=period_days)
    try:
        data = yf.download(
            ticker,
            start=start,
            end=end,
            interval=interval,
            progress=False,
            auto_adjust=True,
            threads=False,
        )
        if data.empty or len(data) < 200 and timeframe != "4h":
            return None
        if isinstance(data.columns, pd.MultiIndex):
            data.columns = data.columns.get_level_values(0)
        if timeframe == "4h" and interval == "1h":
            data = resample_1h_to_4h(data)
        if len(data) < 200 and timeframe != "4h":
            return None
        return data
    except Exception:
        return None


def get_ticker_info(ticker: str) -> dict[str, Any]:
    """Get company metadata and fundamentals from Yahoo Finance."""
    out = {
        "ticker": ticker,
        "name": "",
        "industry": "",
        "market_cap": None,
        "dividend_yield": None,
        "average_volume": None,
        "current_volume": None,
        "price": None,
        "earnings_date": "",
        "analyst_recommendation": "",
    }
    try:
        obj = yf.Ticker(ticker)
        info = obj.info
        out["name"] = info.get("shortName") or info.get("longName") or ticker
        out["industry"] = info.get("industry") or ""
        out["market_cap"] = info.get("marketCap")
        out["dividend_yield"] = info.get("dividendYield")
        if out["dividend_yield"] is not None:
            out["dividend_yield"] = round(out["dividend_yield"] * 100, 4)
        out["average_volume"] = info.get("averageVolume")
        out["current_volume"] = info.get("volume")
        out["price"] = info.get("currentPrice") or info.get("regularMarketPrice")
        ed = info.get("earningsDate")
        if ed:
            if isinstance(ed, (list, tuple)) and ed:
                ed = ed[0]
            if hasattr(ed, "strftime"):
                out["earnings_date"] = ed.strftime("%Y-%m-%d")
            else:
                out["earnings_date"] = str(ed)[:10]
        rec = info.get("recommendationKey") or info.get("recommendationMean")
        if rec:
            out["analyst_recommendation"] = str(rec).lower()
        return out
    except Exception:
        return out


def throttle(seconds: float = 0.1) -> None:
    time.sleep(seconds)
