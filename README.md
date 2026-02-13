# Golden & Death Cross Stock Scanner

Web-based scanner for **Golden Cross** (SMA 50 crosses above SMA 200) and **Death Cross** (SMA 50 crosses below SMA 200) on large-cap U.S. equities. Includes fundamentals from Yahoo Finance and DCF intrinsic value from Financial Modeling Prep.

- **Platform:** Static web app (React + Vite + Tailwind), deployable on GitHub Pages
- **Data:** Python pipeline runs on a schedule (e.g. every 6 hours) via GitHub Actions; outputs JSON that the frontend loads

## Push to GitHub

From the project folder (with Git installed), run:

```bash
git init
git add .
git commit -m "Initial commit: Golden & Death Cross Stock Scanner"
git branch -M main
git remote add origin https://github.com/khang-tran15/ss.git
git push -u origin main
```

Or run the script: `.\push_to_github.ps1` (PowerShell).

## Quick start

### 1. Run the scanner (Python)

```bash
# From repo root
pip install -r requirements.txt
cd scripts
python run_scanner.py
```

This writes `data/scanner_results.json` and `data/company_metadata.json`. Optional: set `FMP_API_KEY` for DCF values.

### 2. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The app loads `/data/scanner_results.json`. For local dev, sample data is in `frontend/public/data/`. For production, ensure the built site is served with `data/` at the same origin (e.g. copy `data/` into your build output or serve it from the repo).

### 3. GitHub Actions (scheduled data refresh)

- In the repo: **Settings → Secrets and variables → Actions** add secret `FMP_API_KEY` (get a key from [Financial Modeling Prep](https://site.financialmodelingprep.com/)).
- The workflow in `.github/workflows/scanner.yml` runs every 6 hours and on manual trigger. It runs the Python scanner and commits updated `data/scanner_results.json` and `data/company_metadata.json` to the default branch.

### 4. GitHub Pages

- **Option A – Project site (`username.github.io/repo-name`):**  
  In `frontend/vite.config.js` set `base: '/repo-name/'` (replace with your repo name). Then build and deploy the `frontend` app (e.g. build to `dist`, then use a GitHub Actions “Deploy to Pages” job that deploys `dist` and ensures `data/` is available at `base/data/`, e.g. by copying repo `data/` into `dist/data/` before deploy).
- **Option B – User/org site:**  
  Keep `base: '/'`, build, and deploy so that `data/scanner_results.json` is served at `/data/scanner_results.json`.

## Stock universe

- By default the scanner uses `scripts/ticker_universe.json` (a small list of large caps). You can edit that file to add/remove tickers.
- If `FMP_API_KEY` is set, the script can instead pull a universe from the FMP stock screener (NYSE/NASDAQ, market cap ≥ $1B). See `scripts/fetch_universe.py`.

## Data sources

- **Yahoo Finance (yfinance):** OHLCV, market cap, industry, dividend yield, volume, earnings date, analyst recommendation.
- **Financial Modeling Prep:** DCF intrinsic value via `/api/v3/discounted-cash-flow/{symbol}` (and optional bulk). All DCF values are labeled in the UI as *Estimated intrinsic value (Financial Modeling Prep DCF)*.

## Disclaimer

DCF target prices are estimates from Financial Modeling Prep and are for educational use only. This tool is not investment advice.

## License

MIT
