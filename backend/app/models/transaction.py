from ..extensions import db
from datetime import datetime


class Movement(db.Model):
    __tablename__ = "stock_transactions"
    id = db.Column(db.Integer, primary_key=True)
    batch_stock_id = db.Column(
        db.Integer, db.ForeignKey("batch_stock.id"), index=True, nullable=False
    )
    transaction_type = db.Column(db.Text, nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    performed_by = db.Column(
        db.Integer, db.ForeignKey("users.id"), index=True, nullable=False
    )
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    reference = db.Column(db.Text, nullable=False)
    idempotency_key = db.Column(db.String(255), unique=True, index=True, nullable=True)


class Adjustment(db.Model):
    __tablename__ = "stock_adjustments"
    id = db.Column(db.Integer, primary_key=True)
    batch_stock_id = db.Column(
        db.Integer, db.ForeignKey("batch_stock.id"), index=True, nullable=False
    )
    quantity_delta = db.Column(db.Integer, nullable=False)
    reason = db.Column(db.Text, nullable=False)
    requested_by = db.Column(
        db.Integer, db.ForeignKey("users.id"), index=True, nullable=False
    )
    approved_by = db.Column(
        db.Integer, db.ForeignKey("users.id"), index=True, nullable=True
    )
    status = db.Column(db.Text, nullable=False)


class Audit(db.Model):
    __tablename__ = "audit_logs"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id"), index=True, nullable=False
    )
    action = db.Column(db.Text, nullable=False)
    entity_id = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)


class Receipt(db.Model):
    __tablename__ = "receipts"
    id = db.Column(db.Integer, primary_key=True)
    key = db.Column(db.String(255), unique=True, index=True, nullable=False)
    payload = db.Column(db.Text, nullable=False)
    result = db.Column(db.Text, nullable=False)
