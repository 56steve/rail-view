from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.session import get_db
from app.main import app
from app.models.feedback import Feedback


@pytest.fixture
def session_factory() -> Generator[sessionmaker[Session], None, None]:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    # Only the feedback table: the other models use PostGIS geometry columns.
    Feedback.__table__.create(engine)
    yield sessionmaker(bind=engine, autoflush=False, autocommit=False)
    engine.dispose()


@pytest.fixture
def client(session_factory: sessionmaker[Session]) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        session = session_factory()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_feedback_is_stored(client: TestClient, session_factory: sessionmaker[Session]) -> None:
    response = client.post(
        "/api/feedback",
        json={"message": "  Love the 3D map  ", "rating": 5, "contact": " rider@example.com "},
    )

    assert response.status_code == 201
    body = response.json()
    assert set(body) == {"id", "created_at"}

    with session_factory() as session:
        stored = session.scalars(select(Feedback)).one()
    assert stored.message == "Love the 3D map"
    assert stored.rating == 5
    assert stored.contact == "rider@example.com"


def test_rating_and_contact_are_optional(client: TestClient, session_factory: sessionmaker[Session]) -> None:
    response = client.post("/api/feedback", json={"message": "Add Harbour line alerts", "contact": "   "})

    assert response.status_code == 201
    with session_factory() as session:
        stored = session.scalars(select(Feedback)).one()
    assert stored.rating is None
    assert stored.contact is None


@pytest.mark.parametrize(
    "payload",
    [
        {"message": ""},
        {"message": "   "},
        {"message": "x" * 2001},
        {"message": "ok", "rating": 0},
        {"message": "ok", "rating": 6},
        {"message": "ok", "contact": "c" * 121},
        {},
    ],
)
def test_invalid_feedback_is_rejected(client: TestClient, payload: dict[str, object]) -> None:
    assert client.post("/api/feedback", json=payload).status_code == 422
