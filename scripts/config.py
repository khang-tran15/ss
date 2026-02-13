"""
Configuration for the Golden & Death Cross scanner data pipeline.
"""
import os
from pathlib import Path

# Paths
REPO_ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = REPO_ROOT / "data"
TICKER_LIST_PATH = REPO_ROOT / "scripts" / "ticker_universe.json"

# Crossover recency: only include crossovers within this many calendar days
CROSSOVER_RECENCY_DAYS = 7

# FMP API (set FMP_API_KEY in env or GitHub Actions secrets)
FMP_API_KEY = os.environ.get("FMP_API_KEY", "")
FMP_BASE_URL = "https://financialmodelingprep.com/api/v3"

# Minimum market cap filter (USD)
MIN_MARKET_CAP = 1_000_000_000

# SMA periods
SMA_FAST = 50
SMA_SLOW = 200
