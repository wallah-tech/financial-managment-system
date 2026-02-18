from sqlalchemy import Column, Integer, String, Numeric, Float, DateTime, Boolean, func
from sqlalchemy.sql import func
from .database import Base

class Member(Base):
    __tablename__ = "members"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    shares = Column(Integer, default=0)
    paid_amount = Column(Numeric(10, 2), default=0.0)
    balance_cf = Column(Numeric(10, 2), default=0.0)
    interest_on_balance = Column(Numeric(10, 2), default=0.0)
    borrowed_amount = Column(Numeric(10, 2), default=0.0)
    loan_interest = Column(Numeric(10, 2), default=0.0)
    subs_due = Column(Numeric(10, 2), default=0.0)
    grocery_shares = Column(Integer, default=0)
    grocery_due = Column(Numeric(10, 2), default=0.0)
    minimum_due = Column(Numeric(10, 2), default=0.0)
    total_due = Column(Numeric(10, 2), default=0.0)
    accumulated_borrowing = Column(Numeric(10, 2), default=0.0)
    risk_score = Column(Float, default=0.0)
    last_updated = Column(DateTime, server_default=func.now(), onupdate=func.now())

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, server_default=func.now())
    action_type = Column(String) # e.g., LOAN, PAYMENT, CREATE, UPDATE, DELETE
    member_name = Column(String)
    amount = Column(Numeric(10, 2), nullable=True)
    description = Column(String)

class SystemSetting(Base):
    __tablename__ = "system_settings"

    key = Column(String, primary_key=True, index=True)
    value = Column(String)
    description = Column(String)

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    full_name = Column(String)
    hashed_password = Column(String)
    role = Column(String, default="VIEWER") # VIEWER, ADMIN
    is_active = Column(Boolean, default=True)
