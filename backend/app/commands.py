import os, click
from datetime import date, timedelta
from werkzeug.security import generate_password_hash
from .models import *
from .routes import add
from .services.expiry_service import check


def account(role, email, password):
    return add(
        User(
            name=role.title(),
            email=email,
            role=role,
            password_hash=generate_password_hash(password),
            is_active=True,
            version=0,
        )
    )


def install(app):
    app.cli.command("run-expiry-check")(check)

    @app.cli.command("create-admin")
    @click.argument("email")
    @click.password_option()
    def admin(email, password):
        if len(password) < 10:
            raise click.ClickException("Minimum 10 characters")
        account("admin", email.lower(), password)
        db.session.commit()

    @app.cli.command("seed-demo")
    def seed():
        if User.query.first():
            click.echo("Existing accounts found. Demo seed skipped.")
            return
        users = [
            account(r, r + "@stockshield.test", "DemoStock!42")
            for r in ("admin", "manager", "staff")
        ]
        cats = [
            add(Category(name=n))
            for n in ["Dairy", "Drinks", "Pantry", "Fresh", "Bakery"]
        ]
        suppliers = [
            add(Supplier(name=n, email=f"orders{i}@example.org", phone=f"900000000{i}"))
            for i, n in enumerate(
                [
                    "Meadow Foods",
                    "Citrus Co",
                    "Harvest Mills",
                    "Fieldworks",
                    "Daily Bread",
                ]
            )
        ]
        locations = [
            add(Location(name=n, address="Bengaluru"))
            for n in ["Central", "North", "East"]
        ]
        for i, name in enumerate(
            "Whole milk|Greek yogurt|Paneer|Butter|Apple juice|Coconut water|Cold brew|Orange juice|Basmati rice|Rolled oats|Chickpeas|Almond flour|Baby spinach|Mushrooms|Sweet corn|Grapes|Sourdough|Brioche|Multigrain loaf|Bagels".split(
                "|"
            )
        ):
            p = add(
                Product(
                    name=name,
                    sku=f"SS-{101+i}",
                    category_id=cats[i // 4].id,
                    reorder_level=25,
                )
            )
            for j, d in enumerate(
                [-1 - (i * 8) % 165, 2 + i % 5, 12 + i % 18, 60 + i * 4]
            ):
                b = add(
                    Batch(
                        product_id=p.id,
                        supplier_id=suppliers[i // 4].id,
                        batch_number=f"LOT-{101+i}-{j+1}",
                        expiry_date=date.today() + timedelta(days=d),
                        unit_cost_paise=4500 + 375 * i,
                    )
                )
                qty = 4 if i % 6 == 0 else 20 + (i * 17 + j * 13) % 78
                s = add(
                    Stock(
                        batch_id=b.id,
                        location_id=locations[0 if j else i % 3].id,
                        quantity=qty,
                    )
                )
                db.session.add(
                    Movement(
                        batch_stock_id=s.id,
                        quantity=qty,
                        transaction_type="STOCK_IN",
                        performed_by=users[1].id,
                        reference="Demo receipt",
                        created_at=datetime.utcnow() - timedelta(days=max(1, 30 - d)),
                    )
                )
        db.session.commit()
        check()

    if not app.config["PRODUCTION"] and os.getenv("ENABLE_SCHEDULER") == "1" and not app.testing:
        from apscheduler.schedulers.background import BackgroundScheduler

        def daily():
            with app.app_context():
                check()

        scheduler = BackgroundScheduler(timezone="UTC")
        scheduler.add_job(daily, "cron", hour=2)
        scheduler.start()
