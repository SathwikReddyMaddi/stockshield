from datetime import date


def allocate_stock(batches, required_quantity):
    if type(required_quantity) != int or required_quantity <= 0:
        raise ValueError("Positive integer required")
    left = required_quantity
    result = []
    for b in sorted(batches, key=lambda x: (x["expiry_date"], x["batch_id"])):
        if b.get("blocked") or b["expiry_date"] < date.today():
            continue
        take = min(left, b["quantity"])
        if take > 0:
            result.append(
                dict(
                    batch_id=b["batch_id"],
                    batch_number=b["batch_number"],
                    expiry_date=b["expiry_date"].isoformat(),
                    quantity=take,
                )
            )
            left -= take
        if not left:
            break
    return result, left


def issue(product_id, location_id, quantity, preview=False):
    from ..models import Stock, Batch, db
    from .inventory_service import change
    from flask import abort, request

    stmt = (
        db.select(Stock, Batch)
        .join(Batch)
        .where(
            Batch.product_id == product_id,
            Stock.location_id == location_id,
            Stock.quantity > 0,
            Batch.blocked.is_(False),
            Batch.expiry_date >= date.today(),
        )
        .order_by(Batch.expiry_date, Batch.id)
    )
    rows = db.session.execute(stmt if preview else stmt.with_for_update()).all()
    ids = {b.id: s.id for s, b in rows}
    parts, left = allocate_stock(
        [
            dict(
                batch_id=b.id,
                batch_number=b.batch_number,
                expiry_date=b.expiry_date,
                quantity=s.quantity,
            )
            for s, b in rows
        ],
        quantity,
    )
    if not preview:
        if left:
            abort(409, f"Insufficient eligible stock. Short by {left} units.")
        for n, p in enumerate(parts):
            change(
                ids[p["batch_id"]],
                -p["quantity"],
                "STOCK_OUT",
                key=None if n else request.headers.get("Idempotency-Key") or None,
            )
    return dict(allocations=parts, remaining=left)
