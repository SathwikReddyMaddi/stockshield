import re
from flask import Flask
from flask_migrate import Migrate
from flask_cors import CORS
from werkzeug.middleware.proxy_fix import ProxyFix
from sqlalchemy.exc import SQLAlchemyError
from .extensions import db, jwt, limit
from . import models


def create_app(settings=None):
    app = Flask(__name__)
    app.config.from_object("config")
    app.config.update(settings or {})
    if app.config["PRODUCTION"]:
        app.debug = False
        # Only trust the last address supplied by Render's reverse proxy.
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1)
    db.init_app(app)
    jwt.init_app(app)
    limit.init_app(app)
    Migrate(app, db)
    CORS(app, origins=[re.compile(re.escape(s) + r"\Z") for s in app.config["CORS_ORIGINS"]])

    @app.get("/health")
    def health():
        try:
            db.session.execute(db.text("SELECT 1"))
        except SQLAlchemyError:
            db.session.rollback()
            return {"status": "unavailable"}, 503
        return {"status": "ok"}

    from .routes import api, auth, products, inventory, reports
    from .errors import setup

    setup(app)
    app.register_blueprint(api)
    from .commands import install

    install(app)
    return app