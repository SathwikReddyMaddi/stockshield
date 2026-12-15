from ..routes import *


def stock(batch_id, location_id):
    lookup(Location, location_id)
    return Stock.query.filter_by(
        batch_id=batch_id, location_id=location_id
    ).with_for_update().first() or add(
        Stock(batch_id=batch_id, location_id=location_id, quantity=0)
    )


def change(i, delta, kind, ref="", key=None):
    count = Stock.query.filter(Stock.id == i, Stock.quantity >= max(0, -delta)).update(
        {Stock.quantity: Stock.quantity + delta}, synchronize_session=False
    )
    if count != 1:
        abort(409, "Insufficient stock or concurrent change")
    db.session.add(
        Movement(
            batch_stock_id=i,
            quantity=delta,
            transaction_type=kind,
            performed_by=g.user.id,
            reference=ref,
            idempotency_key=key,
        )
    )
    audit(kind, i)
