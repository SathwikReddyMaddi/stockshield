from . import *
from ..services.inventory_service import stock, change
from ..services.fefo_service import issue


@api.post("/inventory/stock-in")
@guard(*manage)
def receive():
    d = body(
        product_id=number(),
        supplier_id=number(),
        batch_number=word(),
        expiry_date=f.Date(),
        unit_cost_paise=number(0),
        location_id=number(),
        quantity=number(),
    )
    loc = d.pop("location_id")
    qty = d.pop("quantity")
    lookup(Product, d["product_id"])
    lookup(Supplier, d["supplier_id"])
    b = Batch.query.filter_by(batch_number=d["batch_number"]).with_for_update().first()
    if b and any(getattr(b, k) != val for k, val in d.items()):
        abort(409, "Batch details differ")
    b = b or add(Batch(**d))
    s = stock(b.id, loc)
    change(s.id, qty, "STOCK_IN")
    return dict(stock_id=s.id, batch_id=b.id)


@api.post("/inventory/stock-out")
@api.post("/inventory/preview")
@guard()
def out():
    return issue(
        **body(product_id=number(), location_id=number(), quantity=number()),
        preview=request.path.endswith("preview")
    )


@api.post("/inventory/transfer")
@guard(*manage)
def transfer():
    d = body(stock_id=number(), location_id=number(), quantity=number())
    s = lookup(Stock, d["stock_id"])
    if s.location_id == d["location_id"]:
        abort(422, "Choose another location")
    qty = d["quantity"]
    change(s.id, -qty, "TRANSFER_OUT", str(d["location_id"]))
    dest = stock(s.batch_id, d["location_id"])
    change(dest.id, qty, "TRANSFER_IN", str(s.location_id))
    return {"stock_id": dest.id}


@api.post("/adjustments")
@guard()
def adjust():
    d = body(batch_stock_id=number(), quantity_delta=number(-1000000000), reason=word())
    if not d["quantity_delta"]:
        abort(422)
    lookup(Stock, d["batch_stock_id"])
    a = add(Adjustment(**d, status="PENDING", requested_by=g.user.id))
    audit("Request adjustment", a.id)
    return row(a)


@api.patch("/adjustments/<int:i>/approve")
@guard(*manage)
def approve(i):
    a = Adjustment.query.filter_by(id=i).with_for_update().first_or_404()
    if a.status != "PENDING":
        abort(409)
    a.approved_by = g.user.id
    a.status = (
        Schema.from_dict(
            dict(status=f.String(validate=v.OneOf(["APPROVED", "REJECTED"])))
        )()
        .load(request.get_json(silent=True) or {})
        .get("status", "APPROVED")
    )
    if a.status == "APPROVED":
        change(a.batch_stock_id, a.quantity_delta, "ADJUSTMENT", a.reason)
    audit(a.status, i)
    return row(a)
