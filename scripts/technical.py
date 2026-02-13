"""
SMA 50/200 and Golden Cross / Death Cross detection.
"""
import pandas as pd

from config import SMA_FAST, SMA_SLOW


def sma(series: pd.Series, period: int) -> pd.Series:
    return series.rolling(period, min_periods=period).mean()


def detect_crossovers(
    close: pd.Series,
    fast_period: int = SMA_FAST,
    slow_period: int = SMA_SLOW,
) -> pd.DataFrame:
    """
    Compute SMA50, SMA200 and detect Golden Cross (SMA50 crosses above SMA200)
    and Death Cross (SMA50 crosses below SMA200).
    Returns a DataFrame with columns: date, close, sma50, sma200, golden_cross, death_cross.
    """
    sma50 = sma(close, fast_period)
    sma200 = sma(close, slow_period)
    prev_diff = sma50.shift(1) - sma200.shift(1)
    curr_diff = sma50 - sma200
    golden = (prev_diff < 0) & (curr_diff > 0)
    death = (prev_diff > 0) & (curr_diff < 0)
    df = pd.DataFrame(
        {
            "date": close.index,
            "close": close.values,
            "sma50": sma50.values,
            "sma200": sma200.values,
            "golden_cross": golden.values,
            "death_cross": death.values,
        }
    )
    df["date"] = pd.to_datetime(df["date"])
    return df


def last_crossover_within_days(
    crossovers_df: pd.DataFrame,
    recency_days: int,
) -> dict | None:
    """
    Find the most recent Golden or Death cross within the last recency_days.
    Returns dict with type, date, close, sma50, sma200 or None.
    """
    df = crossovers_df.dropna(subset=["sma50", "sma200"])
    df = df[df["golden_cross"] | df["death_cross"]]
    if df.empty:
        return None
    cutoff = pd.Timestamp.utcnow() - pd.Timedelta(days=recency_days)
    df = df[df["date"].dt.tz_localize(None) >= cutoff]
    if df.empty:
        return None
    row = df.iloc[-1]
    cross_type = "golden" if row["golden_cross"] else "death"
    return {
        "type": cross_type,
        "date": row["date"].strftime("%Y-%m-%d"),
        "close": float(row["close"]),
        "sma50": float(row["sma50"]),
        "sma200": float(row["sma200"]),
    }
