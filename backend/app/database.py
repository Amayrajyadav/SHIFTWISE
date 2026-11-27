from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base
from app.config import settings
import os

# SQLite specific connect_args for multithreading
connect_args = {"check_same_thread": False} if "sqlite" in settings.DATABASE_URL else {}

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
    echo=False
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    # Import models here to register them with Base.metadata
    from app.models.operational_entry import OperationalEntry
    from app.models.shift_handover import ShiftHandover
    from app.models.activity_log import ActivityLog

    Base.metadata.create_all(bind=engine)

    # Automatic schema migration for new columns if table existed
    try:
        with engine.connect() as conn:
            result = conn.execute(text("PRAGMA table_info(operational_entries)")).fetchall()
            existing_cols = {row[1] for row in result}
            new_cols = {
                "location": "VARCHAR(100)",
                "affected_item": "VARCHAR(150)",
                "quantity": "VARCHAR(100)",
                "reason": "TEXT",
                "responsible_person": "VARCHAR(100)"
            }
            for col_name, col_type in new_cols.items():
                if existing_cols and col_name not in existing_cols:
                    conn.execute(text(f"ALTER TABLE operational_entries ADD COLUMN {col_name} {col_type}"))
            conn.commit()
    except Exception as e:
        print(f"Migration notice: {e}")

    # Seed initial operational memory record if database is fresh
    db = SessionLocal()
    try:
        entry_count = db.query(OperationalEntry).count()
        if entry_count == 0:
            welcome_entry = OperationalEntry(
                title="Deep freezer temperature check & gasket maintenance",
                transcript="Deep freezer 2 in main kitchen running at minus 10 instead of minus 18. Rubber gasket on the door seems loose. Need technician before evening dinner rush.",
                category="maintenance",
                priority="urgent",
                status="open",
                shift_type="morning",
                logged_by="Vikram (Kitchen Head)",
                location="Main Kitchen",
                affected_item="Deep Freezer 2",
                reason="Rubber gasket loose, temperature rising"
            )
            db.add(welcome_entry)
            db.commit()
            db.refresh(welcome_entry)

            initial_log = ActivityLog(
                action="ENTRY_CREATED",
                entity_type="operational_entry",
                entity_id=welcome_entry.id,
                details=f"Initial record created: '{welcome_entry.title}' [Priority: {welcome_entry.priority}]"
            )
            db.add(initial_log)
            db.commit()
    finally:
        db.close()
