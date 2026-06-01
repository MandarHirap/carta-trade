from models import User, Watchlist, WatchlistItem, db


DEFAULT_WATCHLISTS = ["Intraday", "Swing", "Long Term"]


def ensure_default_watchlists(user: User):
    existing = Watchlist.select().where(Watchlist.user == user).count()
    if existing > 0:
        return
    with db.atomic():
        for index, name in enumerate(DEFAULT_WATCHLISTS):
            wl = Watchlist.create(user=user, name=name, sort_order=index, is_pinned=index == 0)
            if name == "Intraday":
                for sym_index, symbol in enumerate(["RELIANCE", "TCS", "INFY", "HDFCBANK"]):
                    WatchlistItem.create(watchlist=wl, symbol=symbol, sort_order=sym_index)


def serialize_watchlist(watchlist: Watchlist) -> dict:
    items = (
        WatchlistItem.select()
        .where(WatchlistItem.watchlist == watchlist)
        .order_by(WatchlistItem.sort_order, WatchlistItem.added_at)
    )
    return {
        "id": watchlist.id,
        "name": watchlist.name,
        "sortOrder": watchlist.sort_order,
        "isPinned": watchlist.is_pinned,
        "symbols": [item.symbol for item in items],
        "itemCount": items.count(),
    }


def list_watchlists(user: User) -> list[dict]:
    ensure_default_watchlists(user)
    watchlists = (
        Watchlist.select()
        .where(Watchlist.user == user)
        .order_by(Watchlist.is_pinned.desc(), Watchlist.sort_order, Watchlist.id)
    )
    return [serialize_watchlist(wl) for wl in watchlists]


def create_watchlist(user: User, name: str) -> dict:
    count = Watchlist.select().where(Watchlist.user == user).count()
    if count >= 5:
        raise ValueError("Maximum 5 watchlists allowed")
    name = name.strip()
    if not name:
        raise ValueError("Watchlist name is required")
    if Watchlist.get_or_none(Watchlist.user == user, Watchlist.name == name):
        raise ValueError("Watchlist name already exists")
    wl = Watchlist.create(user=user, name=name, sort_order=count)
    return serialize_watchlist(wl)


def rename_watchlist(user: User, watchlist_id: int, name: str) -> dict:
    wl = Watchlist.get_or_none(Watchlist.id == watchlist_id, Watchlist.user == user)
    if not wl:
        raise ValueError("Watchlist not found")
    name = name.strip()
    if not name:
        raise ValueError("Watchlist name is required")
    wl.name = name
    wl.save()
    return serialize_watchlist(wl)


def delete_watchlist(user: User, watchlist_id: int):
    wl = Watchlist.get_or_none(Watchlist.id == watchlist_id, Watchlist.user == user)
    if not wl:
        raise ValueError("Watchlist not found")
    wl.delete_instance(recursive=True)


def add_symbol(user: User, watchlist_id: int, symbol: str) -> dict:
    wl = Watchlist.get_or_none(Watchlist.id == watchlist_id, Watchlist.user == user)
    if not wl:
        raise ValueError("Watchlist not found")
    symbol = symbol.upper().strip()
    if WatchlistItem.get_or_none(WatchlistItem.watchlist == wl, WatchlistItem.symbol == symbol):
        return serialize_watchlist(wl)
    count = WatchlistItem.select().where(WatchlistItem.watchlist == wl).count()
    WatchlistItem.create(watchlist=wl, symbol=symbol, sort_order=count)
    return serialize_watchlist(wl)


def remove_symbol(user: User, watchlist_id: int, symbol: str) -> dict:
    wl = Watchlist.get_or_none(Watchlist.id == watchlist_id, Watchlist.user == user)
    if not wl:
        raise ValueError("Watchlist not found")
    WatchlistItem.delete().where(
        WatchlistItem.watchlist == wl,
        WatchlistItem.symbol == symbol.upper().strip(),
    ).execute()
    return serialize_watchlist(wl)
