from . import *
from ..services.expiry_service import snapshot, horizon
from flask import Response
import csv, io


@api.get("/alerts/expiry")
@guard()
def expiry():
    days = horizon()
    return dict(
        page(
            sorted(
                [b for b in snapshot()[0] if b["days"] <= days], key=lambda b: b["days"]
            )
        ),
        days=days,
    )


@api.get("/alerts/low-stock")
@guard()
def low():
    return page(snapshot()[1])


@api.patch("/settings")
@guard("admin")
def settings():
    d = body(days=number(1, 365))
    db.session.merge(Setting(id=1, **d))
    audit("Configure expiry", 1)
    return d


@api.get("/analytics/overview")
@guard()
def overview():
    batches, low = snapshot()
    months = {}
    today = date.today()
    for offset in range(5, -1, -1):
        year, m = divmod(today.year * 12 + today.month - 1 - offset, 12)
        months[f"{year}-{m+1:02}"] = 0
    ranges = {"Expired": 0, "0–7 days": 0, "8–30 days": 0, "31+ days": 0}
    for b in batches:
        d = b["days"]
        ranges[list(ranges)[0 if d < 0 else 1 if d <= 7 else 2 if d <= 30 else 3]] += 1
        month = b["expiry_date"][:7]
        if d < 0 and month in months:
            months[month] += b["value_paise"]
    return dict(
        value=sum(b["value_paise"] for b in batches),
        week=sum(0 <= b["days"] <= 7 for b in batches),
        month=sum(0 <= b["days"] <= 30 for b in batches),
        low=len(low),
        loss=months[str(today)[:7]],
        history=[dict(name=k, value=n) for k, n in months.items()],
        distribution=[dict(name=k, value=n) for k, n in ranges.items()],
    )


def waste():
    return [b for b in snapshot()[0] if b["days"] < 0]


@api.get("/reports/wastage")
@guard(*manage)
def report():
    return page(waste())


@api.get("/reports/export")
@guard(*manage)
def export():
    out = io.StringIO()
    w = csv.writer(out)
    w.writerow(
        [
            "batch_id",
            "batch_number",
            "name",
            "expiry_date",
            "days",
            "quantity",
            "value_paise",
        ]
    )
    for b in waste():
        w.writerow(
            [
                (
                    "'" + x
                    if isinstance(x, str)
                    and x.lstrip().startswith(("=", "+", "-", "@"))
                    else x
                )
                for x in b.values()
            ]
        )
    return Response(
        out.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=wastage.csv"},
    )
