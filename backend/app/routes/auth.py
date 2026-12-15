from . import *
from ..extensions import limit
from werkzeug.security import generate_password_hash, check_password_hash
from flask_jwt_extended import create_access_token, create_refresh_token


def tokens(user):
    args = dict(identity=str(user.id), additional_claims={"v": user.version})
    return dict(
        access=create_access_token(**args),
        refresh=create_refresh_token(**args),
        user=row(user),
    )


@api.post("/auth/login")
@limit.limit("10/minute")
def login():
    d = body(email=f.Email(), password=f.String(validate=v.Length(1, 256)))
    u = User.query.filter_by(email=d["email"].lower()).first()
    if (
        not u
        or not u.is_active
        or not check_password_hash(u.password_hash, d["password"])
    ):
        abort(401, "Invalid credentials")
    return tokens(u)


@api.post("/auth/register")
@guard("admin")
def register():
    d = body(
        name=word(),
        email=f.Email(),
        password=f.String(validate=v.Length(10, 256)),
        role=f.String(validate=v.OneOf(["admin", "manager", "staff"])),
    )
    d["email"] = d["email"].lower()
    hashed = generate_password_hash(d.pop("password"))
    u = add(User(**d, password_hash=hashed, is_active=True, version=0))
    audit("Register", u.id)
    return row(u)


@api.get("/auth/me")
@guard()
def me():
    return row(g.user)


@api.post("/auth/refresh")
@guard(refresh=True)
def refresh():
    return tokens(g.user)


@api.post("/auth/logout")
@guard()
def logout():
    g.user.version += 1
    return {"ok": True}


@api.patch("/users/<int:i>")
@guard("admin")
def toggle(i):
    if i == g.user.id:
        abort(409)
    u = lookup(User, i)
    u.is_active = body(is_active=f.Boolean())["is_active"]
    u.version += 1
    audit("Change access", i)
    return row(u)
