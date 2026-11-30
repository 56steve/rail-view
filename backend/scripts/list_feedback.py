"""Print the feedback stored in the local database, newest first.

Usage (from the backend directory): uv run python scripts/list_feedback.py
"""

from sqlalchemy import select

from app.db.session import get_session_factory
from app.models.feedback import Feedback


def main() -> None:
    with get_session_factory()() as session:
        entries = session.scalars(select(Feedback).order_by(Feedback.created_at.desc())).all()

    if not entries:
        print("No feedback yet.")
        return

    for entry in entries:
        rating = f"{entry.rating}/5" if entry.rating is not None else "no rating"
        contact = entry.contact or "no contact"
        print(f"#{entry.id}  {entry.created_at:%Y-%m-%d %H:%M}  {rating}  {contact}")
        print(f"    {entry.message}\n")


if __name__ == "__main__":
    main()
