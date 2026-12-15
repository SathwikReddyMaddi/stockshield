from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from io import BytesIO
import pytest
from sqlalchemy import inspect
from sqlalchemy.exc import IntegrityError
from app import create_app
from app.models import *
from app.routes.auth import tokens
from app.services.fefo_service import allocate_stock


@pytest.fixture
def client(database):
    app = create_app(
        dict(
            TESTING=True,
            **database,
            RATELIMIT_ENABLED=False,
        )
    )
    with app.app_context():
        if db.engine.dialect.name == "postgresql":
            from flask_migrate import upgrade
            upgrade()
        else:
            db.create_all()
        user = User(
            name="M",
            email="m@test.org",
            role="manager",
            password_hash="x",
            version=0,
            is_active=True,
        )
        db.session.add_all(
            [
                user,
                Category(name="Food"),
                Location(name="Shop", address="A"),
                Supplier(name="S", email="s@test.org", phone="1"),
            ]
        )
        db.session.flush()
        db.session.add(Product(name="Milk", sku="M", category_id=1, reorder_level=5))
        db.session.commit()
        token = tokens(user)["access"]
    c = app.test_client()
    c.environ_base["HTTP_AUTHORIZATION"] = "Bearer " + token
    return c


def receive(c, n=100, days=10, code="B"):
    r = c.post(
        "/inventory/stock-in",
        json=dict(
            product_id=1,
            location_id=1,
            supplier_id=1,
            quantity=n,
            batch_number=code,
            expiry_date=str(date.today() + timedelta(days=days)),
            unit_cost_paise=500,
        ),
    )
    assert r.status_code == 200, r.json


def issue(c, n=20, key=""):
    return c.post(
        "/inventory/stock-out",
        json=dict(product_id=1, location_id=1, quantity=n),
        headers={"Idempotency-Key": key},
    )


def balance(c):
    return c.get("/batches").json["items"][0]["quantity"]


def test_receive(client):
    receive(client)
    assert balance(client) == 100


def test_issue(client):
    receive(client)
    assert issue(client).status_code == 200 and balance(client) == 80


def test_insufficient(client):
    receive(client)
    assert issue(client, 101).status_code == 409 and balance(client) == 100


def test_fefo(client):
    for i, (n, d) in enumerate([(40, 30), (25, 5), (60, 15)]):
        receive(client, n, d, "B" + str(101 + i))
    assert [
        (x["batch_number"], x["quantity"])
        for x in issue(client, 35).json["allocations"]
    ] == [("B102", 25), ("B103", 10)]


def test_expired(client):
    receive(client, 100, -1)
    assert issue(client).status_code == 409


def test_block(client):
    receive(client)
    client.patch("/batches/1", json={"blocked": True})
    assert issue(client).status_code == 409


def test_repeat(client):
    receive(client)
    a = issue(client, key="a")
    assert (
        a.status_code == 200
        and a.json == issue(client, key="a").json
        and balance(client) == 80
    )


def test_concurrent(client):
    receive(client)

    def buy(_):
        c = client.application.test_client()
        c.environ_base.update(client.environ_base)
        return issue(c, 70).status_code

    with ThreadPoolExecutor(2) as pool:
        assert sorted(pool.map(buy, range(2))) == [200, 409]
    assert balance(client) == 30


def test_transfer(client):
    receive(client)
    assert (
        client.post(
            "/inventory/transfer", json=dict(stock_id=1, location_id=99, quantity=10)
        ).status_code
        == 404
    )
    assert (
        balance(client) == 100
        and client.get("/inventory/transactions").json["total"] == 1
    )


def test_role(client):
    with client.application.app_context():
        User.query.update({"role": "staff"})
        db.session.commit()
    assert client.patch("/adjustments/1/approve").status_code == 403


def test_csv(client):
    r = client.post(
        "/products/import",
        data={
            "file": (
                BytesIO(b"name,sku,category_id,reorder_level\nA,X,1,10\nB,X,1,2"),
                "test.csv",
            )
        },
    )
    assert r.status_code == 422 and client.get("/products").json["total"] == 1


def test_constraint(client):
    receive(client)
    with client.application.app_context(), pytest.raises(IntegrityError):
        Stock.query.update({"quantity": -1})
        db.session.commit()


@pytest.mark.parametrize("n", [0, -1, True, 1.2])
def test_invalid(n):
    with pytest.raises(ValueError):
        allocate_stock([], n)



def test_health_and_origin(client):
    good = client.get("/health", headers={"Origin": "http://localhost:5173"})
    assert good.json == {"status": "ok"}
    assert good.headers["Access-Control-Allow-Origin"] == "http://localhost:5173"
    bad = client.get("/health", headers={"Origin": "http://localhost:5173.evil.test"})
    assert "Access-Control-Allow-Origin" not in bad.headers


def test_stock_constraints(client):
    with client.application.app_context():
        inspector = inspect(db.engine)
        assert any(
            "quantity>=0" in c["sqltext"].replace(" ", "").replace("(", "").replace(")", "")
            for c in inspector.get_check_constraints("batch_stock")
        )
        assert any(
            c["column_names"] == ["batch_id", "location_id"]
            for c in inspector.get_unique_constraints("batch_stock")
        )
