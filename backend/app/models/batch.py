from ..extensions import db
from datetime import datetime


class Batch(db.Model):
    __tablename__ = "batches"
    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(
        db.Integer, db.ForeignKey("products.id"), index=True, nullable=False
    )
    supplier_id = db.Column(
        db.Integer, db.ForeignKey("suppliers.id"), index=True, nullable=False
    )
    batch_number = db.Column(db.String(255), unique=True, index=True, nullable=False)
    expiry_date = db.Column(db.Date, index=True, nullable=False)
    unit_cost_paise = db.Column(db.BigInteger, nullable=False)
    blocked = db.Column(db.Boolean, default=False, nullable=False)


class Stock(db.Model):
    __tablename__ = "batch_stock"
    id = db.Column(db.Integer, primary_key=True)
    __table_args__ = (
        db.UniqueConstraint("batch_id", "location_id"),
        db.CheckConstraint("quantity >= 0"),
    )
    batch_id = db.Column(
        db.Integer, db.ForeignKey("batches.id"), index=True, nullable=False
    )
    location_id = db.Column(
        db.Integer, db.ForeignKey("locations.id"), index=True, nullable=False
    )
    quantity = db.Column(db.Integer, nullable=False)


class Alert(db.Model):
    __tablename__ = "alerts"
    id = db.Column(db.Integer, primary_key=True)
    batch_id = db.Column(
        db.Integer, db.ForeignKey("batches.id"), index=True, nullable=False
    )
    alert_type = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    is_resolved = db.Column(db.Boolean, default=False, nullable=False)
    active_key = db.Column(db.String(255), unique=True, index=True, nullable=True)
