from ..models import db, Alert


def notify(batch_id, kind, key):
    db.session.add(Alert(batch_id=batch_id, alert_type=kind, active_key=key))


def send_email(recipient, message):
    raise NotImplementedError("Configure an email provider first")
