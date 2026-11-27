from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List
from app.models.activity_log import ActivityLog


class ActivityService:

    @staticmethod
    def get_activities(db: Session, limit: int = 50) -> List[ActivityLog]:
        return db.query(ActivityLog).order_by(desc(ActivityLog.created_at)).limit(limit).all()
