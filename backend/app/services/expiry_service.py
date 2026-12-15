from datetime import date
from ..models import *
from .notification_service import notify


def horizon():
    setting = db.session.get(Setting, 1)
    return setting.days if setting else 30


def snapshot():
    products = {
        p.id: dict(
            product_id=p.id,
            name=p.name,
            reorder_level=p.reorder_level,
            quantity=0,
            batch_id=None,
        )
        for p in Product.query
    }
    batches = []
    for b, n in (
        db.session.query(Batch, db.func.sum(Stock.quantity))
        .join(Stock)
        .group_by(Batch.id)
        .order_by(Batch.id)
    ):
        p = products[b.product_id]
        p["batch_id"] = b.id
        days = (b.expiry_date - date.today()).days
        if days >= 0 and not b.blocked:
            p["quantity"] += int(n)
        if n:
            batches.append(
                dict(
                    batch_id=b.id,
                    batch_number=b.batch_number,
                    name=p["name"],
                    expiry_date=str(b.expiry_date),
                    days=days,
                    quantity=int(n),
                    value_paise=int(n) * b.unit_cost_paise,
                )
            )
    return batches, [
        p for p in products.values() if p["quantity"] <= p["reorder_level"]
    ]


def check():
    batches, low = snapshot()
    days = horizon()
    wanted = {}
    for b in batches:
        if b["days"] <= days:
            kind = "EXPIRED" if b["days"] < 0 else "EXPIRING_SOON"
            wanted[kind + str(b["batch_id"])] = (b["batch_id"], kind)
    for p in low:
        if p["batch_id"]:
            wanted["LOW" + str(p["product_id"])] = (p["batch_id"], "LOW_STOCK")
    for a in Alert.query.filter_by(is_resolved=False):
        if a.active_key in wanted:
            wanted.pop(a.active_key)
        else:
            a.active_key = None
            a.is_resolved = True
    for key, (i, kind) in wanted.items():
        notify(i, kind, key)
    db.session.commit()
