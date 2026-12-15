import os
from flask import Flask
from flask_migrate import Migrate
from flask_cors import CORS
from .extensions import db, jwt, limit
from . import models


def create_app(settings=None):
    app = Flask(__name__)
    app.config.from_object("config")
    app.config.update(settings or {})
    db.init_app(app)
    jwt.init_app(app)
    limit.init_app(app)
    Migrate(app, db)
    CORS(app, origins=os.getenv("FRONTEND_URL", "http://localhost:5173").split(","))
    from .routes import api, auth, products, inventory, reports
    from .errors import setup

    setup(app)
    app.register_blueprint(api)
    from .commands import install

    install(app)
    return app
