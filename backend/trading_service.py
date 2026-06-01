from datetime import datetime, timezone
from decimal import Decimal

from typing import Dict, Optional

from models import Holding, Order, PaperAccount, Trade, User, db


def _dec(value) -> Decimal:
    return Decimal(str(value))


def serialize_order(order: Order) -> dict:
    return {
        "id": str(order.id),
        "symbol": order.symbol,
        "side": order.side,
        "type": order.order_type,
        "quantity": order.quantity,
        "price": float(order.price),
        "limitPrice": float(order.limit_price) if order.limit_price else None,
        "stopPrice": float(order.stop_price) if order.stop_price else None,
        "targetPrice": float(order.target_price) if order.target_price else None,
        "status": order.status,
        "rejectionReason": order.rejection_reason,
        "realizedPnl": float(order.realized_pnl),
        "timestamp": order.created_at.isoformat(),
        "executedAt": order.executed_at.isoformat() if order.executed_at else None,
    }


def serialize_holding(holding: Holding, market_price: float = 0) -> dict:
    avg = float(holding.average_price)
    qty = holding.quantity
    current_price = market_price or avg
    current_value = qty * current_price
    invested = float(holding.invested_value)
    unrealized = current_value - qty * avg
    realized = float(holding.realized_pnl)
    total_pnl = realized + unrealized
    return {
        "symbol": holding.symbol,
        "quantity": qty,
        "averagePrice": avg,
        "investedValue": invested,
        "realizedPnl": realized,
        "currentPrice": current_price,
        "currentValue": current_value,
        "unrealizedPnl": unrealized,
        "totalPnl": total_pnl,
        "returnPct": (total_pnl / invested * 100) if invested > 0 else 0,
    }


def get_account_summary(user: User, market_prices: Optional[Dict[str, float]] = None) -> dict:
    market_prices = market_prices or {}
    account = PaperAccount.get(PaperAccount.user == user)
    holdings = list(Holding.select().where(Holding.user == user, Holding.quantity > 0))
    orders = list(Order.select().where(Order.user == user))

    holding_views = [serialize_holding(h, market_prices.get(h.symbol, 0)) for h in holdings]
    invested = sum(h["quantity"] * h["averagePrice"] for h in holding_views)
    portfolio_value = sum(h["currentValue"] for h in holding_views)
    realized = sum(float(o.realized_pnl) for o in orders if o.status == "EXECUTED")
    unrealized = sum(h["unrealizedPnl"] for h in holding_views)
    cash = float(account.balance)

    return {
        "availableBalance": cash,
        "investedAmount": invested,
        "portfolioValue": portfolio_value,
        "totalPnl": realized + unrealized,
        "dailyPnl": unrealized,
        "netWorth": cash + portfolio_value,
        "realizedPnl": realized,
        "unrealizedPnl": unrealized,
    }


def place_order(user: User, payload: dict, market_price: float) -> Order:
    symbol = payload["symbol"].upper()
    side = payload["side"].upper()
    order_type = payload["type"].upper()
    quantity = int(payload["quantity"])
    limit_price = payload.get("limitPrice")
    stop_price = payload.get("stopPrice")
    target_price = payload.get("targetPrice")

    if quantity <= 0:
        return _reject(user, payload, market_price, "Quantity must be greater than zero")

    account = PaperAccount.get(PaperAccount.user == user)

    if order_type == "MARKET":
        return _execute(user, account, symbol, side, order_type, quantity, market_price)

    if order_type == "LIMIT":
        if not limit_price or limit_price <= 0:
            return _reject(user, payload, market_price, "Limit price is required")
        if side == "BUY" and market_price <= limit_price:
            return _execute(user, account, symbol, side, order_type, quantity, limit_price, limit_price=limit_price)
        if side == "SELL" and market_price >= limit_price:
            return _execute(user, account, symbol, side, order_type, quantity, limit_price, limit_price=limit_price)
        return _create_open(user, symbol, side, order_type, quantity, market_price, limit_price, stop_price, target_price)

    if order_type in ("SL", "SL-M"):
        if not stop_price or stop_price <= 0:
            return _reject(user, payload, market_price, "Stop price is required")
        if side == "SELL" and market_price <= stop_price:
            return _execute(user, account, symbol, side, order_type, quantity, stop_price, stop_price=stop_price)
        if side == "BUY" and market_price >= stop_price:
            return _execute(user, account, symbol, side, order_type, quantity, stop_price, stop_price=stop_price)
        return _create_open(user, symbol, side, order_type, quantity, market_price, limit_price, stop_price, target_price)

    return _reject(user, payload, market_price, f"Unsupported order type: {order_type}")


def _reject(user, payload, market_price, reason) -> Order:
    return Order.create(
        user=user,
        symbol=payload["symbol"].upper(),
        side=payload["side"].upper(),
        order_type=payload["type"].upper(),
        quantity=int(payload["quantity"]),
        price=_dec(market_price),
        status="REJECTED",
        rejection_reason=reason,
    )


def _create_open(user, symbol, side, order_type, quantity, market_price, limit_price, stop_price, target_price) -> Order:
    return Order.create(
        user=user,
        symbol=symbol,
        side=side,
        order_type=order_type,
        quantity=quantity,
        price=_dec(market_price),
        limit_price=_dec(limit_price) if limit_price else None,
        stop_price=_dec(stop_price) if stop_price else None,
        target_price=_dec(target_price) if target_price else None,
        status="OPEN",
    )


def _execute(user, account, symbol, side, order_type, quantity, exec_price, limit_price=None, stop_price=None, existing_order: Optional[Order] = None) -> Order:
    exec_price = float(exec_price)
    value = exec_price * quantity
    now = datetime.now(timezone.utc)
    realized = 0.0

    with db.atomic():
        if side == "BUY":
            if _dec(value) > account.balance:
                if existing_order:
                    existing_order.status = "REJECTED"
                    existing_order.rejection_reason = "Insufficient paper balance"
                    existing_order.updated_at = now
                    existing_order.save()
                    return existing_order
                return Order.create(
                    user=user, symbol=symbol, side=side, order_type=order_type,
                    quantity=quantity, price=_dec(exec_price), status="REJECTED",
                    rejection_reason="Insufficient paper balance",
                )
            account.balance = _dec(account.balance) - _dec(value)
            account.save()
            holding, _ = Holding.get_or_create(user=user, symbol=symbol, defaults={
                "quantity": 0, "average_price": 0, "invested_value": 0, "realized_pnl": 0,
            })
            prev_qty = holding.quantity
            next_qty = prev_qty + quantity
            next_invested = float(holding.average_price) * prev_qty + value
            holding.quantity = next_qty
            holding.average_price = _dec(next_invested / next_qty)
            holding.invested_value = _dec(float(holding.invested_value) + value)
            holding.updated_at = now
            holding.save()
        else:
            holding = Holding.get_or_none(Holding.user == user, Holding.symbol == symbol)
            if not holding or holding.quantity < quantity:
                if existing_order:
                    existing_order.status = "REJECTED"
                    existing_order.rejection_reason = "Not enough holdings to sell"
                    existing_order.updated_at = now
                    existing_order.save()
                    return existing_order
                return Order.create(
                    user=user, symbol=symbol, side=side, order_type=order_type,
                    quantity=quantity, price=_dec(exec_price), status="REJECTED",
                    rejection_reason="Not enough holdings to sell",
                )
            avg = float(holding.average_price)
            prev_qty = holding.quantity
            realized = (exec_price - avg) * quantity
            account.balance = _dec(account.balance) + _dec(value)
            account.save()
            next_qty = prev_qty - quantity
            if next_qty == 0:
                holding.delete_instance()
            else:
                holding.quantity = next_qty
                holding.invested_value = _dec(float(holding.invested_value) * (next_qty / prev_qty))
                holding.realized_pnl = _dec(float(holding.realized_pnl) + realized)
                holding.updated_at = now
                holding.save()

        if existing_order:
            existing_order.status = "EXECUTED"
            existing_order.price = _dec(exec_price)
            existing_order.realized_pnl = _dec(realized)
            existing_order.executed_at = now
            existing_order.updated_at = now
            existing_order.save()
            order = existing_order
        else:
            order = Order.create(
                user=user, symbol=symbol, side=side, order_type=order_type,
                quantity=quantity, price=_dec(exec_price),
                limit_price=_dec(limit_price) if limit_price else None,
                stop_price=_dec(stop_price) if stop_price else None,
                status="EXECUTED", realized_pnl=_dec(realized), executed_at=now, updated_at=now,
            )

        Trade.create(
            user=user, order=order, symbol=symbol, side=side,
            quantity=quantity, price=_dec(exec_price), realized_pnl=_dec(realized), executed_at=now,
        )
        return order


def cancel_order(user: User, order_id: int) -> Order:
    order = Order.get_or_none(Order.id == order_id, Order.user == user)
    if not order:
        raise ValueError("Order not found")
    if order.status != "OPEN":
        raise ValueError("Only open orders can be cancelled")
    order.status = "CANCELLED"
    order.updated_at = datetime.now(timezone.utc)
    order.save()
    return order


def process_open_orders(user: User, symbol: str, market_price: float):
    account = PaperAccount.get(PaperAccount.user == user)
    open_orders = list(Order.select().where(
        Order.user == user, Order.symbol == symbol.upper(), Order.status == "OPEN",
    ))
    for order in open_orders:
        if order.order_type == "LIMIT" and order.limit_price:
            lp = float(order.limit_price)
            if order.side == "BUY" and market_price <= lp:
                _execute(user, account, order.symbol, order.side, order.order_type, order.quantity, lp, limit_price=lp, existing_order=order)
            elif order.side == "SELL" and market_price >= lp:
                _execute(user, account, order.symbol, order.side, order.order_type, order.quantity, lp, limit_price=lp, existing_order=order)
        elif order.order_type in ("SL", "SL-M") and order.stop_price:
            sp = float(order.stop_price)
            if order.side == "SELL" and market_price <= sp:
                _execute(user, account, order.symbol, order.side, order.order_type, order.quantity, sp, stop_price=sp, existing_order=order)
            elif order.side == "BUY" and market_price >= sp:
                _execute(user, account, order.symbol, order.side, order.order_type, order.quantity, sp, stop_price=sp, existing_order=order)
