from datetime import datetime, timezone
from peewee import (
    AutoField, BooleanField, CharField, DateTimeField,
    DecimalField, ForeignKeyField, IntegerField, Model, TextField,
)
from playhouse.db_url import connect
import os

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@127.0.0.1:5432/cartatrade")
INITIAL_PAPER_BALANCE = 1_000_000

db = connect(DATABASE_URL)


class BaseDbModel(Model):
    class Meta:
        database = db


class User(BaseDbModel):
    id = AutoField()
    name = CharField(max_length=120)
    email = CharField(max_length=255, unique=True, index=True)
    password_hash = CharField(max_length=255)
    created_at = DateTimeField(default=lambda: datetime.now(timezone.utc))


class PaperAccount(BaseDbModel):
    id = AutoField()
    user = ForeignKeyField(User, backref="paper_account", unique=True, on_delete="CASCADE")
    balance = DecimalField(max_digits=14, decimal_places=2, default=INITIAL_PAPER_BALANCE)
    created_at = DateTimeField(default=lambda: datetime.now(timezone.utc))


class AuthSession(BaseDbModel):
    id = AutoField()
    user = ForeignKeyField(User, backref="sessions", on_delete="CASCADE")
    token = CharField(max_length=128, unique=True, index=True)
    expires_at = DateTimeField()
    created_at = DateTimeField(default=lambda: datetime.now(timezone.utc))


class Watchlist(BaseDbModel):
    id = AutoField()
    user = ForeignKeyField(User, backref="watchlists", on_delete="CASCADE")
    name = CharField(max_length=80)
    sort_order = IntegerField(default=0)
    is_pinned = BooleanField(default=False)
    created_at = DateTimeField(default=lambda: datetime.now(timezone.utc))


class WatchlistItem(BaseDbModel):
    id = AutoField()
    watchlist = ForeignKeyField(Watchlist, backref="items", on_delete="CASCADE")
    symbol = CharField(max_length=32, index=True)
    sort_order = IntegerField(default=0)
    added_at = DateTimeField(default=lambda: datetime.now(timezone.utc))

    class Meta:
        indexes = ((("watchlist", "symbol"), True),)


class Order(BaseDbModel):
    id = AutoField()
    user = ForeignKeyField(User, backref="orders", on_delete="CASCADE")
    symbol = CharField(max_length=32, index=True)
    side = CharField(max_length=8)
    order_type = CharField(max_length=16)
    quantity = IntegerField()
    price = DecimalField(max_digits=14, decimal_places=4, default=0)
    limit_price = DecimalField(max_digits=14, decimal_places=4, null=True)
    stop_price = DecimalField(max_digits=14, decimal_places=4, null=True)
    target_price = DecimalField(max_digits=14, decimal_places=4, null=True)
    status = CharField(max_length=16, default="OPEN", index=True)
    rejection_reason = CharField(max_length=255, null=True)
    realized_pnl = DecimalField(max_digits=14, decimal_places=2, default=0)
    created_at = DateTimeField(default=lambda: datetime.now(timezone.utc))
    updated_at = DateTimeField(default=lambda: datetime.now(timezone.utc))
    executed_at = DateTimeField(null=True)


class Holding(BaseDbModel):
    id = AutoField()
    user = ForeignKeyField(User, backref="holdings", on_delete="CASCADE")
    symbol = CharField(max_length=32)
    quantity = IntegerField(default=0)
    average_price = DecimalField(max_digits=14, decimal_places=4, default=0)
    invested_value = DecimalField(max_digits=14, decimal_places=2, default=0)
    realized_pnl = DecimalField(max_digits=14, decimal_places=2, default=0)
    updated_at = DateTimeField(default=lambda: datetime.now(timezone.utc))

    class Meta:
        indexes = ((("user", "symbol"), True),)


class Trade(BaseDbModel):
    id = AutoField()
    user = ForeignKeyField(User, backref="trades", on_delete="CASCADE")
    order = ForeignKeyField(Order, backref="trades", null=True, on_delete="SET NULL")
    symbol = CharField(max_length=32, index=True)
    side = CharField(max_length=8)
    quantity = IntegerField()
    price = DecimalField(max_digits=14, decimal_places=4)
    realized_pnl = DecimalField(max_digits=14, decimal_places=2, default=0)
    executed_at = DateTimeField(default=lambda: datetime.now(timezone.utc))


class ChartDrawing(BaseDbModel):
    id = AutoField()
    user = ForeignKeyField(User, backref="drawings", on_delete="CASCADE")
    symbol = CharField(max_length=32, index=True)
    drawing_type = CharField(max_length=32)
    data_json = TextField()
    created_at = DateTimeField(default=lambda: datetime.now(timezone.utc))
    updated_at = DateTimeField(default=lambda: datetime.now(timezone.utc))


class PortfolioSnapshot(BaseDbModel):
    id = AutoField()
    user = ForeignKeyField(User, backref="snapshots", on_delete="CASCADE")
    snapshot_date = CharField(max_length=10, index=True)
    net_worth = DecimalField(max_digits=14, decimal_places=2, default=0)
    total_pnl = DecimalField(max_digits=14, decimal_places=2, default=0)
    realized_pnl = DecimalField(max_digits=14, decimal_places=2, default=0)
    unrealized_pnl = DecimalField(max_digits=14, decimal_places=2, default=0)
    created_at = DateTimeField(default=lambda: datetime.now(timezone.utc))

    class Meta:
        indexes = ((("user", "snapshot_date"), True),)


ALL_MODELS = [
    User, PaperAccount, AuthSession, Watchlist, WatchlistItem,
    Order, Holding, Trade, ChartDrawing, PortfolioSnapshot,
]
