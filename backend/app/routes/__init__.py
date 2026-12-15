from flask import Blueprint, request, g, abort
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity, get_jwt
from functools import wraps
from datetime import date
import json
from ..models import *
from ..schemas import *

api = Blueprint("api", __name__)
manage = ("admin", "manager")


def row(obj):
    return {
        c.name: (val.isoformat() if isinstance(val, date) else val)
        for c in obj.__table__.columns
        if c.name not in ("password_hash", "version")
        for val in [getattr(obj, c.name)]
    }


def page(items, q=None):
    q = query() if q is None else q
    i = (q["page"] - 1) * q["size"]
    return dict(items=items[i : i + q["size"]], total=len(items), page=q["page"])


def lookup(model, i):
    return db.get_or_404(model, i)


def audit(action, i):
    db.session.add(Audit(action=action, user_id=g.user.id, entity_id=i))


def add(obj):
    db.session.add(obj)
    db.session.flush()
    return obj


def guard(*roles, refresh=False):
    def wrap(fn):
        @wraps(fn)
        def call(*args, **kw):
            verify_jwt_in_request(refresh=refresh)
            write = request.method != "GET"
            if write and db.engine.dialect.name == "sqlite":
                db.session.execute(db.text("BEGIN IMMEDIATE"))
            g.user = db.session.get(User, int(get_jwt_identity()))
            if not g.user or not g.user.is_active or get_jwt()["v"] != g.user.version:
                abort(401)
            if roles and g.user.role not in roles:
                abort(403)
            key = request.headers.get("Idempotency-Key")
            if write and key:
                word().deserialize(key)
                payload = json.dumps(
                    [g.user.id, request.path, request.get_json(silent=True)],
                    sort_keys=True,
                )
                if db.engine.dialect.name == "postgresql":
                    db.session.execute(
                        db.text("select pg_advisory_xact_lock(hashtext(:key))"),
                        dict(key=key),
                    )
                old = Receipt.query.filter_by(key=key).first()
                if old:
                    if payload != old.payload:
                        abort(409, "Key reused with different parameters")
                    return json.loads(old.result)
            result = fn(*args, **kw)
            if write:
                if key:
                    db.session.add(
                        Receipt(key=key, payload=payload, result=json.dumps(result))
                    )
                db.session.commit()
            return result

        return call

    return wrap
