from werkzeug.exceptions import HTTPException
from sqlalchemy.exc import IntegrityError, OperationalError
from marshmallow import ValidationError
from .extensions import jwt, db


def setup(app):
    @app.errorhandler(HTTPException)
    def http(e):
        return {"error": e.description}, e.code

    @app.errorhandler(ValidationError)
    def bad(e):
        return {"error": "Invalid input", "fields": e.messages}, 422

    @app.errorhandler(IntegrityError)
    @app.errorhandler(OperationalError)
    def conflict(e):
        db.session.rollback()
        return {"error": "Duplicate or conflicting change. Refresh and retry."}, 409

    @jwt.expired_token_loader
    def expired(*args):
        return {"error": "Session expired"}, 401

    @jwt.invalid_token_loader
    @jwt.unauthorized_loader
    def invalid(*args):
        return {"error": "Authentication required"}, 401
