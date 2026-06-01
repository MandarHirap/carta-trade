import csv
import time
import urllib.request

import yfinance as yf

NSE_EQUITY_LIST_URL = "https://archives.nseindia.com/content/equities/EQUITY_L.csv"
NSE_CACHE_TTL_SECONDS = 60 * 60 * 6

_nse_stock_cache = {"loaded_at": 0, "stocks": []}

FALLBACK_NSE_STOCKS = [
    {"symbol": "RELIANCE", "name": "Reliance Industries Limited", "series": "EQ"},
    {"symbol": "TCS", "name": "Tata Consultancy Services Limited", "series": "EQ"},
    {"symbol": "INFY", "name": "Infosys Limited", "series": "EQ"},
    {"symbol": "HDFCBANK", "name": "HDFC Bank Limited", "series": "EQ"},
    {"symbol": "ICICIBANK", "name": "ICICI Bank Limited", "series": "EQ"},
    {"symbol": "SBIN", "name": "State Bank of India", "series": "EQ"},
    {"symbol": "BHARTIARTL", "name": "Bharti Airtel Limited", "series": "EQ"},
    {"symbol": "ITC", "name": "ITC Limited", "series": "EQ"},
]

INTERVAL_CONFIG = {
    "1m": {"interval": "1m", "period": "5d"},
    "5m": {"interval": "5m", "period": "1mo"},
    "15m": {"interval": "15m", "period": "1mo"},
    "30m": {"interval": "30m", "period": "1mo"},
    "1H": {"interval": "1h", "period": "3mo"},
    "4H": {"interval": "1h", "period": "6mo"},
    "1D": {"interval": "1d", "period": "1y"},
    "1W": {"interval": "1wk", "period": "5y"},
    "1M": {"interval": "1mo", "period": "10y"},
    "1Y": {"interval": "1mo", "period": "10y"},
    "ALL": {"interval": "1mo", "period": "max"},
}


def load_nse_stocks():
    now = time.time()
    if _nse_stock_cache["stocks"] and now - _nse_stock_cache["loaded_at"] < NSE_CACHE_TTL_SECONDS:
        return _nse_stock_cache["stocks"]

    try:
        request = urllib.request.Request(
            NSE_EQUITY_LIST_URL,
            headers={"User-Agent": "Mozilla/5.0", "Accept": "text/csv,*/*"},
        )
        with urllib.request.urlopen(request, timeout=10) as response:
            decoded = response.read().decode("utf-8-sig").splitlines()

        rows = csv.DictReader(decoded)
        stocks = []
        for row in rows:
            normalized_row = {key.strip(): value for key, value in row.items() if key}
            if normalized_row.get("SYMBOL") and normalized_row.get("SERIES", "").strip() == "EQ":
                stocks.append({
                    "symbol": normalized_row["SYMBOL"].strip(),
                    "name": normalized_row["NAME OF COMPANY"].strip(),
                    "series": normalized_row["SERIES"].strip(),
                })

        if stocks:
            _nse_stock_cache["loaded_at"] = now
            _nse_stock_cache["stocks"] = stocks
            return stocks
    except Exception:
        if _nse_stock_cache["stocks"]:
            return _nse_stock_cache["stocks"]

    return FALLBACK_NSE_STOCKS


def fetch_quote(symbol: str) -> dict:
    ticker = yf.Ticker(f"{symbol.upper()}.NS")
    data = ticker.history(period="1d")
    if data.empty:
        raise ValueError(f"No quote for {symbol}")
    latest = data.tail(1)
    prev_close = float(data["Close"].iloc[-2]) if len(data) > 1 else float(latest["Close"].iloc[0])
    price = float(latest["Close"].iloc[0])
    change = price - prev_close
    change_pct = (change / prev_close * 100) if prev_close else 0
    return {
        "symbol": symbol.upper(),
        "price": price,
        "volume": int(latest["Volume"].iloc[0]),
        "change": change,
        "changePct": change_pct,
        "open": float(latest["Open"].iloc[0]),
        "high": float(latest["High"].iloc[0]),
        "low": float(latest["Low"].iloc[0]),
    }


def fetch_history(symbol: str, interval_key: str = "1D") -> list[dict]:
    config = INTERVAL_CONFIG.get(interval_key, INTERVAL_CONFIG["1D"])
    ticker = yf.Ticker(f"{symbol.upper()}.NS")
    data = ticker.history(period=config["period"], interval=config["interval"])
    if data.empty:
        return []

    history = []
    for index, row in data.iterrows():
        if config["interval"] in ("1m", "5m", "15m", "30m", "1h"):
            ts = int(index.timestamp())
            time_value = ts
        else:
            time_value = str(index.date())

        history.append({
            "time": time_value,
            "open": float(row["Open"]),
            "high": float(row["High"]),
            "low": float(row["Low"]),
            "close": float(row["Close"]),
            "volume": int(row["Volume"]),
        })

    if interval_key == "4H" and config["interval"] == "1h":
        history = _resample_4h(history)

    return history


def _resample_4h(bars: list[dict]) -> list[dict]:
    if not bars:
        return bars
    grouped: dict[int, list[dict]] = {}
    for bar in bars:
        ts = bar["time"] if isinstance(bar["time"], int) else int(bar["time"])
        bucket = ts - (ts % (4 * 3600))
        grouped.setdefault(bucket, []).append(bar)

    result = []
    for bucket in sorted(grouped):
        chunk = grouped[bucket]
        result.append({
            "time": bucket,
            "open": chunk[0]["open"],
            "high": max(b["high"] for b in chunk),
            "low": min(b["low"] for b in chunk),
            "close": chunk[-1]["close"],
            "volume": sum(b["volume"] for b in chunk),
        })
    return result


def fetch_fundamentals(symbol: str) -> dict:
    ticker = yf.Ticker(f"{symbol.upper()}.NS")
    info = ticker.info or {}
    return {
        "symbol": symbol.upper(),
        "marketCap": info.get("marketCap"),
        "peRatio": info.get("trailingPE"),
        "sector": info.get("sector"),
        "industry": info.get("industry"),
        "week52High": info.get("fiftyTwoWeekHigh"),
        "week52Low": info.get("fiftyTwoWeekLow"),
        "avgVolume": info.get("averageVolume"),
    }
