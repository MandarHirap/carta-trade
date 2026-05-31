from fastapi import FastAPI
import yfinance as yf
from fastapi.middleware.cors import CORSMiddleware


app = FastAPI(
    title="CartaTrade API"
)

@app.get("/")
def home():
    return {
        "message": "CartaTrade Backend Running"
    }

@app.get("/stock/{symbol}")
def get_stock(symbol: str):

    ticker = yf.Ticker(f"{symbol}.NS")

    data = ticker.history(period="1d")

    latest = data.tail(1)

    return {
        "symbol": symbol.upper(),
        "price": float(latest["Close"].iloc[0]),
        "volume": int(latest["Volume"].iloc[0])
    }

@app.get("/stock/{symbol}/history")
def get_stock_history(symbol: str):

    ticker = yf.Ticker(f"{symbol}.NS")

    data = ticker.history(period="1mo")

    history = []

    for index, row in data.iterrows():

        history.append({
            "date": str(index.date()),
            "open": float(row["Open"]),
            "high": float(row["High"]),
            "low": float(row["Low"]),
            "close": float(row["Close"]),
            "volume": int(row["Volume"])
        })

    return {
        "symbol": symbol.upper(),
        "history": history
    }