from collections import defaultdict
from datetime import datetime, timezone
from typing import Dict, List, Optional

from models import Holding, Order, PortfolioSnapshot, Trade, User


def compute_analytics(user: User, market_prices: Optional[Dict[str, float]] = None) -> dict:
    market_prices = market_prices or {}
    trades = list(Trade.select().where(Trade.user == user).order_by(Trade.executed_at.desc()))
    holdings = list(Holding.select().where(Holding.user == user, Holding.quantity > 0))
    orders = list(Order.select().where(Order.user == user))

    sell_trades = [t for t in trades if t.side == "SELL"]
    wins = [t for t in sell_trades if float(t.realized_pnl) > 0]
    losses = [t for t in sell_trades if float(t.realized_pnl) < 0]
    win_rate = (len(wins) / len(sell_trades) * 100) if sell_trades else 0

    best_trade = max(sell_trades, key=lambda t: float(t.realized_pnl), default=None)
    worst_trade = min(sell_trades, key=lambda t: float(t.realized_pnl), default=None)

    realized_pnl = sum(float(o.realized_pnl) for o in orders if o.status == "EXECUTED")
    unrealized_pnl = 0
    sector_map = defaultdict(float)

    for holding in holdings:
        price = market_prices.get(holding.symbol, float(holding.average_price))
        unrealized = (price - float(holding.average_price)) * holding.quantity
        unrealized_pnl += unrealized
        sector_map["Equity"] += price * holding.quantity

    total_invested = sum(float(h.invested_value) for h in holdings) or 1
    sector_allocation = [
        {"sector": sector, "weight": round(value / total_invested * 100, 2)}
        for sector, value in sector_map.items()
    ]

    streak = _compute_streak(sell_trades)
    monthly_pnl = _compute_monthly_pnl(trades)
    portfolio_curve = _compute_portfolio_curve(user)

    return {
        "realizedPnl": realized_pnl,
        "unrealizedPnl": unrealized_pnl,
        "dailyPnl": unrealized_pnl,
        "monthlyPnl": monthly_pnl,
        "winRate": round(win_rate, 2),
        "totalTrades": len(trades),
        "winningTrades": len(wins),
        "losingTrades": len(losses),
        "bestTrade": _serialize_trade(best_trade) if best_trade else None,
        "worstTrade": _serialize_trade(worst_trade) if worst_trade else None,
        "currentStreak": streak,
        "sectorAllocation": sector_allocation,
        "portfolioCurve": portfolio_curve,
        "openOrders": len([o for o in orders if o.status == "OPEN"]),
        "executedOrders": len([o for o in orders if o.status == "EXECUTED"]),
        "cancelledOrders": len([o for o in orders if o.status == "CANCELLED"]),
        "rejectedOrders": len([o for o in orders if o.status == "REJECTED"]),
    }


def _serialize_trade(trade: Optional[Trade]) -> Optional[dict]:
    if not trade:
        return None
    return {
        "symbol": trade.symbol,
        "side": trade.side,
        "quantity": trade.quantity,
        "price": float(trade.price),
        "realizedPnl": float(trade.realized_pnl),
        "executedAt": trade.executed_at.isoformat(),
    }


def _compute_streak(sell_trades: List[Trade]) -> dict:
    if not sell_trades:
        return {"type": "none", "count": 0}
    latest = sell_trades[0]
    streak_type = "win" if float(latest.realized_pnl) >= 0 else "loss"
    count = 0
    for trade in sell_trades:
        current = "win" if float(trade.realized_pnl) >= 0 else "loss"
        if current != streak_type:
            break
        count += 1
    return {"type": streak_type, "count": count}


def _compute_monthly_pnl(trades: List[Trade]) -> List[dict]:
    buckets = defaultdict(float)
    for trade in trades:
        month = trade.executed_at.strftime("%Y-%m")
        buckets[month] += float(trade.realized_pnl)
    return [{"month": month, "pnl": round(pnl, 2)} for month, pnl in sorted(buckets.items())]


def _compute_portfolio_curve(user: User) -> List[dict]:
    snapshots = (
        PortfolioSnapshot.select()
        .where(PortfolioSnapshot.user == user)
        .order_by(PortfolioSnapshot.snapshot_date)
        .limit(90)
    )
    return [
        {"date": s.snapshot_date, "netWorth": float(s.net_worth), "totalPnl": float(s.total_pnl)}
        for s in snapshots
    ]


def record_snapshot(user: User, summary: dict):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    snapshot, created = PortfolioSnapshot.get_or_create(
        user=user,
        snapshot_date=today,
        defaults={
            "net_worth": summary["netWorth"],
            "total_pnl": summary["totalPnl"],
            "realized_pnl": summary.get("realizedPnl", 0),
            "unrealized_pnl": summary.get("unrealizedPnl", 0),
        },
    )
    if not created:
        snapshot.net_worth = summary["netWorth"]
        snapshot.total_pnl = summary["totalPnl"]
        snapshot.realized_pnl = summary.get("realizedPnl", 0)
        snapshot.unrealized_pnl = summary.get("unrealizedPnl", 0)
        snapshot.save()
