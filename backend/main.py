import asyncio
import json
from datetime import datetime, timezone

from fastapi import Depends, FastAPI, Header, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional

from pydantic import BaseModel, Field

from analytics_service import compute_analytics, record_snapshot
from auth_utils import (
    create_session, current_user, ensure_db, hash_password,
    serialize_user, verify_password,
)
from market_data import fetch_fundamentals, fetch_history, fetch_quote, load_nse_stocks
from models import (
    ALL_MODELS, AuthSession, ChartDrawing, Holding, Order,
    PaperAccount, User, db,
)
from models import INITIAL_PAPER_BALANCE
from trading_service import (
    cancel_order, get_account_summary, place_order,
    process_open_orders, serialize_holding, serialize_order,
)
from watchlist_service import (
    add_symbol, create_watchlist, delete_watchlist,
    list_watchlists, remove_symbol, rename_watchlist, ensure_default_watchlists,
)

app = FastAPI(title="CartaTrade API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AuthRequest(BaseModel):
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=8, max_length=128)


class SignupRequest(AuthRequest):
    name: str = Field(min_length=2, max_length=120)


class WatchlistCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=80)


class WatchlistRenameRequest(BaseModel):
    name: str = Field(min_length=1, max_length=80)


class WatchlistSymbolRequest(BaseModel):
    symbol: str = Field(min_length=1, max_length=32)


class PlaceOrderRequest(BaseModel):
    symbol: str
    side: str
    type: str
    quantity: int = Field(gt=0)
    limitPrice: Optional[float] = None
    stopPrice: Optional[float] = None
    targetPrice: Optional[float] = None


class FundsRequest(BaseModel):
    amount: float = Field(gt=0)


class DrawingRequest(BaseModel):
    symbol: str
    drawingType: str
    dataJson: str


class WSClientManager:
    def __init__(self):
        self.connections: dict[WebSocket, set[str]] = {}

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.connections[websocket] = set()

    def disconnect(self, websocket: WebSocket):
        self.connections.pop(websocket, None)

    def update_symbols(self, websocket: WebSocket, symbols: set[str]):
        self.connections[websocket] = symbols

    def all_symbols(self) -> set[str]:
        symbols: set[str] = set()
        for subscribed in self.connections.values():
            symbols.update(subscribed)
        return symbols


ws_manager = WSClientManager()


@app.on_event("startup")
async def startup():
    ensure_db()
    db.create_tables(ALL_MODELS)
    asyncio.create_task(price_broadcast_loop())


@app.get("/")
def home():
    return {"message": "CartaTrade Backend Running"}


# ── Auth ──────────────────────────────────────────────────────────────────────

@app.post("/auth/signup")
def signup(payload: SignupRequest):
    ensure_db()
    email = payload.email.lower().strip()
    if "@" not in email or "." not in email:
        raise HTTPException(status_code=422, detail="Valid email is required")
    if User.get_or_none(User.email == email):
        raise HTTPException(status_code=409, detail="Email already registered")

    with db.atomic():
        user = User.create(
            name=payload.name.strip(),
            email=email,
            password_hash=hash_password(payload.password),
        )
        PaperAccount.create(user=user, balance=INITIAL_PAPER_BALANCE)
        ensure_default_watchlists(user)
        token = create_session(user)

    return {"token": token, "user": serialize_user(user)}


@app.post("/auth/signin")
def signin(payload: AuthRequest):
    ensure_db()
    email = payload.email.lower().strip()
    user = User.get_or_none(User.email == email)
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    ensure_default_watchlists(user)
    token = create_session(user)
    return {"token": token, "user": serialize_user(user)}


@app.get("/auth/me")
def me(user: User = Depends(current_user)):
    return {"user": serialize_user(user)}


@app.post("/auth/logout")
def logout(authorization: str = Header(default="")):
    ensure_db()
    if authorization.startswith("Bearer "):
        token = authorization.removeprefix("Bearer ").strip()
        AuthSession.delete().where(AuthSession.token == token).execute()
    return {"ok": True}


# ── Market ────────────────────────────────────────────────────────────────────

@app.get("/stocks")
def get_stocks(q: str = "", limit: int = 50, user: User = Depends(current_user)):
    stocks = load_nse_stocks()
    query = q.strip().upper()
    capped_limit = max(1, min(limit, 2000))
    if query:
        stocks = [s for s in stocks if query in s["symbol"].upper() or query in s["name"].upper()]
    return {"count": len(stocks), "stocks": stocks[:capped_limit]}


@app.get("/stock/{symbol}")
def get_stock(symbol: str, user: User = Depends(current_user)):
    try:
        return fetch_quote(symbol)
    except ValueError:
        raise HTTPException(status_code=404, detail=f"No stock data found for {symbol.upper()}")


@app.get("/stock/{symbol}/history")
def get_stock_history(symbol: str, interval: str = "1D", user: User = Depends(current_user)):
    history = fetch_history(symbol, interval)
    if not history:
        raise HTTPException(status_code=404, detail=f"No stock history found for {symbol.upper()}")
    return {"symbol": symbol.upper(), "interval": interval, "history": history}


@app.get("/stock/{symbol}/fundamentals")
def get_stock_fundamentals(symbol: str, user: User = Depends(current_user)):
    return fetch_fundamentals(symbol)


# ── Watchlists ────────────────────────────────────────────────────────────────

@app.get("/watchlists")
def get_watchlists(user: User = Depends(current_user)):
    return {"watchlists": list_watchlists(user)}


@app.post("/watchlists")
def post_watchlist(payload: WatchlistCreateRequest, user: User = Depends(current_user)):
    try:
        return create_watchlist(user, payload.name)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.patch("/watchlists/{watchlist_id}")
def patch_watchlist(watchlist_id: int, payload: WatchlistRenameRequest, user: User = Depends(current_user)):
    try:
        return rename_watchlist(user, watchlist_id, payload.name)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.delete("/watchlists/{watchlist_id}")
def remove_watchlist(watchlist_id: int, user: User = Depends(current_user)):
    try:
        delete_watchlist(user, watchlist_id)
        return {"ok": True}
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.post("/watchlists/{watchlist_id}/symbols")
def post_watchlist_symbol(watchlist_id: int, payload: WatchlistSymbolRequest, user: User = Depends(current_user)):
    try:
        return add_symbol(user, watchlist_id, payload.symbol)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.delete("/watchlists/{watchlist_id}/symbols/{symbol}")
def delete_watchlist_symbol(watchlist_id: int, symbol: str, user: User = Depends(current_user)):
    try:
        return remove_symbol(user, watchlist_id, symbol)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


# ── Trading ───────────────────────────────────────────────────────────────────

@app.get("/portfolio")
def portfolio(user: User = Depends(current_user)):
    summary = get_account_summary(user)
    holdings = Holding.select().where(Holding.user == user, Holding.quantity > 0)
    orders = Order.select().where(Order.user == user).order_by(Order.created_at.desc()).limit(200)
    return {
        "summary": summary,
        "holdings": [serialize_holding(h) for h in holdings],
        "orders": [serialize_order(o) for o in orders],
    }


@app.post("/orders")
def create_order(payload: PlaceOrderRequest, user: User = Depends(current_user)):
    try:
        quote = fetch_quote(payload.symbol)
    except ValueError:
        raise HTTPException(status_code=404, detail="Symbol not found")
    market_price = quote["price"]
    order = place_order(user, payload.model_dump(), market_price)
    if order.status == "OPEN":
        process_open_orders(user, payload.symbol, market_price)
    summary = get_account_summary(user, {payload.symbol.upper(): market_price})
    record_snapshot(user, summary)
    return serialize_order(order)


@app.post("/orders/{order_id}/cancel")
def cancel_order_route(order_id: int, user: User = Depends(current_user)):
    try:
        order = cancel_order(user, order_id)
        return serialize_order(order)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/portfolio/funds")
def add_funds(payload: FundsRequest, user: User = Depends(current_user)):
    account = PaperAccount.get(PaperAccount.user == user)
    account.balance = float(account.balance) + payload.amount
    account.save()
    return {"paperBalance": float(account.balance)}


@app.post("/portfolio/reset")
def reset_portfolio(user: User = Depends(current_user)):
    with db.atomic():
        account = PaperAccount.get(PaperAccount.user == user)
        account.balance = INITIAL_PAPER_BALANCE
        account.save()
        Order.delete().where(Order.user == user).execute()
        Holding.delete().where(Holding.user == user).execute()
    return {"ok": True, "paperBalance": INITIAL_PAPER_BALANCE}


# ── Analytics ─────────────────────────────────────────────────────────────────

@app.get("/analytics")
def analytics(user: User = Depends(current_user)):
    return compute_analytics(user)


# ── Chart Drawings ────────────────────────────────────────────────────────────

@app.get("/drawings/{symbol}")
def get_drawings(symbol: str, user: User = Depends(current_user)):
    drawings = ChartDrawing.select().where(
        ChartDrawing.user == user,
        ChartDrawing.symbol == symbol.upper(),
    )
    return {
        "drawings": [
            {
                "id": d.id,
                "symbol": d.symbol,
                "drawingType": d.drawing_type,
                "dataJson": d.data_json,
                "updatedAt": d.updated_at.isoformat(),
            }
            for d in drawings
        ]
    }


@app.post("/drawings")
def save_drawing(payload: DrawingRequest, user: User = Depends(current_user)):
    drawing = ChartDrawing.create(
        user=user,
        symbol=payload.symbol.upper(),
        drawing_type=payload.drawingType,
        data_json=payload.dataJson,
    )
    return {"id": drawing.id}


@app.delete("/drawings/{drawing_id}")
def delete_drawing(drawing_id: int, user: User = Depends(current_user)):
    ChartDrawing.delete().where(ChartDrawing.id == drawing_id, ChartDrawing.user == user).execute()
    return {"ok": True}


# ── WebSocket ─────────────────────────────────────────────────────────────────

async def price_broadcast_loop():
    while True:
        symbols = ws_manager.all_symbols()
        if symbols:
            updates = []
            for symbol in symbols:
                try:
                    quote = fetch_quote(symbol)
                    updates.append(quote)
                except ValueError:
                    continue
            if updates:
                message = json.dumps({"type": "quotes", "data": updates})
                dead = []
                for ws in list(ws_manager.connections.keys()):
                    try:
                        await ws.send_text(message)
                    except Exception:
                        dead.append(ws)
                for ws in dead:
                    ws_manager.disconnect(ws)
        await asyncio.sleep(2.5)


@app.on_event("startup")
async def start_price_loop():
    asyncio.create_task(price_broadcast_loop())


@app.websocket("/ws/prices")
async def websocket_prices(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        while True:
            raw = await websocket.receive_text()
            payload = json.loads(raw)
            if payload.get("type") == "subscribe":
                symbols = {s.upper() for s in payload.get("symbols", [])}
                ws_manager.update_symbols(websocket, symbols)
                await websocket.send_text(json.dumps({"type": "subscribed", "symbols": list(symbols)}))
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
