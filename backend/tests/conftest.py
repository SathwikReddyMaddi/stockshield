import os
from uuid import uuid4

import pytest
from sqlalchemy import create_engine
from config import database_uri


@pytest.fixture
def database(tmp_path):
    """Use a new schema for each test, never drop existing application data."""
    url = os.getenv("TEST_DATABASE_URL")
    if not url:
        yield {"SQLALCHEMY_DATABASE_URI": "sqlite:///" + (tmp_path / "test.db").as_posix()}
        return
    url = database_uri(url)
    if not url.startswith("postgresql+psycopg2://"):
        raise ValueError("TEST_DATABASE_URL must point at a PostgreSQL test database")
    schema = "stockshield_test_" + uuid4().hex
    engine = create_engine(url)
    with engine.begin() as conn:
        conn.exec_driver_sql(f"CREATE SCHEMA {schema}")
    try:
        yield dict(SQLALCHEMY_DATABASE_URI=url, SQLALCHEMY_ENGINE_OPTIONS={
            "connect_args": {"options": f"-csearch_path={schema}"}
        })
    finally:
        with engine.begin() as conn:
            conn.exec_driver_sql(f"DROP SCHEMA {schema} CASCADE")
        engine.dispose()