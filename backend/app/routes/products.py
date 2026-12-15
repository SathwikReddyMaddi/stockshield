import csv, io
from . import *


def listing(model, path, roles=()):
    @api.get("/" + path, endpoint=path)
    @guard(*roles)
    def get():
        q = query()
        p = db.paginate(
            db.select(model).order_by(model.id.desc()),
            page=q["page"],
            per_page=q["size"],
            error_out=False,
        )
        return dict(items=list(map(row, p.items)), total=p.total, page=p.page)


for model, path in [
    (Product, "products"),
    (Category, "categories"),
    (Supplier, "suppliers"),
    (Location, "locations"),
    (Movement, "inventory/transactions"),
]:
    listing(model, path)
listing(User, "users", ("admin",))
listing(Audit, "audit", ("admin",))
listing(Adjustment, "adjustments", manage)


def save(model, d):
    obj = add(model(**d))
    audit("Create " + model.__name__, obj.id)
    return row(obj)


@api.post("/suppliers")
@guard(*manage)
def supplier():
    return save(Supplier, body(name=word(), email=f.Email(), phone=word()))


@api.post("/categories")
@guard(*manage)
def category():
    return save(Category, body(name=word()))


@api.post("/locations")
@guard(*manage)
def location():
    return save(Location, body(name=word(), address=word()))


def product_fields():
    return dict(name=word(), sku=word(), category_id=number(), reorder_level=number(0))


@api.post("/products")
@guard(*manage)
def product():
    d = body(**product_fields())
    lookup(Category, d["category_id"])
    return save(Product, d)


@api.patch("/products/<int:i>")
@guard(*manage)
def edit(i):
    obj = lookup(Product, i)
    d = Schema.from_dict(product_fields())().load(request.get_json())
    if "category_id" in d:
        lookup(Category, d["category_id"])
    for k, val in d.items():
        setattr(obj, k, val)
    audit("Edit product", i)
    return row(obj)


@api.post("/products/import")
@guard(*manage)
def upload():
    file = request.files.get("file")
    if (
        not file
        or not file.filename.lower().endswith(".csv")
        or file.mimetype
        not in ("text/csv", "application/vnd.ms-excel", "application/csv")
    ):
        abort(400, "Expected CSV file")
    errors = {}
    seen = {p.sku for p in Product.query}
    cats = {c.id for c in Category.query}
    try:
        reader = csv.DictReader(
            io.StringIO(file.read().decode("utf-8-sig")), strict=True
        )
        if reader.fieldnames != list(product_fields()):
            abort(422, "Expected name,sku,category_id,reorder_level")
        for n, d in enumerate(reader, 2):
            try:
                for k in ["category_id", "reorder_level"]:
                    if not d[k] or not d[k].isdecimal():
                        raise ValueError()
                    d[k] = int(d[k])
                d = parse(d, **product_fields())
                if d["sku"] in seen:
                    raise ValueError("Duplicate SKU")
                if d["category_id"] not in cats:
                    raise ValueError("Unknown category")
                seen.add(d["sku"])
                db.session.add(Product(**d))
            except (ValidationError, ValueError, TypeError) as e:
                errors[str(n)] = str(e) or "Invalid integer"
    except (UnicodeError, csv.Error):
        abort(422, "Malformed CSV")
    if errors:
        raise ValidationError(errors)
    if reader.line_num < 2:
        abort(422, "No rows")
    audit("Import products", reader.line_num - 1)
    return {"imported": reader.line_num - 1}


@api.get("/batches")
@guard()
def batches():
    q = query(
        search=f.String(load_default=""),
        sort=f.String(
            load_default="expiry", validate=v.OneOf(["expiry", "quantity", "name"])
        ),
        location_id=f.Integer(),
        product_id=f.Integer(),
        status=f.String(validate=v.OneOf(["expired", "soon", "safe", "blocked"])),
    )
    stmt = (
        db.select(Stock, Batch, Product, Location)
        .select_from(Stock)
        .join(Batch)
        .join(Product)
        .join(Location, Location.id == Stock.location_id)
    )
    s = "%" + q["search"] + "%"
    stmt = stmt.where(
        db.or_(Batch.batch_number.ilike(s), Product.name.ilike(s), Product.sku.ilike(s))
    )
    for k, col in [
        ("location_id", Stock.location_id),
        ("product_id", Batch.product_id),
    ]:
        if k in q:
            stmt = stmt.where(col == q[k])
    from datetime import timedelta

    today = date.today()
    end = today + timedelta(days=30)
    if "status" in q:
        stmt = stmt.where(
            dict(
                expired=Batch.expiry_date < today,
                soon=Batch.expiry_date.between(today, end),
                safe=Batch.expiry_date > end,
                blocked=Batch.blocked,
            )[q["status"]]
        )
    stmt = stmt.order_by(
        dict(
            expiry=Batch.expiry_date, quantity=Stock.quantity.desc(), name=Product.name
        )[q["sort"]],
        Stock.id,
    )
    total = db.session.scalar(db.select(db.func.count()).select_from(stmt.subquery()))
    return dict(
        total=total,
        page=q["page"],
        items=[
            dict(
                row(b),
                name=p.name,
                location=l.name,
                location_id=l.id,
                stock_id=a.id,
                quantity=a.quantity,
                days=(b.expiry_date - today).days,
            )
            for a, b, p, l in db.session.execute(
                stmt.limit(q["size"]).offset((q["page"] - 1) * q["size"])
            )
        ],
    )


@api.get("/batches/<int:i>")
@guard()
def detail(i):
    return dict(
        row(lookup(Batch, i)), stock=list(map(row, Stock.query.filter_by(batch_id=i)))
    )


@api.patch("/batches/<int:i>")
@guard(*manage)
def block(i):
    b = lookup(Batch, i)
    b.blocked = body(blocked=f.Boolean())["blocked"]
    audit("Set blocked " + str(b.blocked), i)
    return row(b)
