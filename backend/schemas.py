from pydantic import BaseModel
from decimal import Decimal
from typing import Optional

class MemberBase(BaseModel):
    name: str
    shares: int = 0
    paid_amount: Decimal = Decimal('0.00')
    balance_cf: Decimal = Decimal('0.00')
    grocery_shares: int = 0
    borrowed_amount: Decimal = Decimal('0.00')
    subs_due: Decimal = Decimal('0.00')
    grocery_due: Decimal = Decimal('0.00')

class MemberCreate(MemberBase):
    pass

class MemberUpdate(BaseModel):
    name: Optional[str] = None
    shares: Optional[int] = None
    paid_amount: Optional[Decimal] = None
    balance_cf: Optional[Decimal] = None
    grocery_shares: Optional[int] = None
    borrowed_amount: Optional[Decimal] = None
    subs_due: Optional[Decimal] = None
    grocery_due: Optional[Decimal] = None

class MemberResponse(MemberBase):
    id: int
    interest_on_balance: Decimal
    loan_interest: Decimal
    minimum_due: Decimal
    total_due: Decimal
    accumulated_borrowing: Decimal
    risk_score: float

    class Config:
        from_attributes = True

class AuditLogResponse(BaseModel):
    id: int
    timestamp: Decimal # Will be serialized
    action_type: str
    member_name: str
    amount: Optional[Decimal] = None
    description: str

    class Config:
        from_attributes = True

class SystemSettingBase(BaseModel):
    key: str
    value: str
    description: Optional[str] = None

class SystemSettingResponse(SystemSettingBase):
    class Config:
        from_attributes = True

class UserBase(BaseModel):
    username: str
    full_name: str
    role: str = "VIEWER"

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    username: Optional[str] = None
    full_name: Optional[str] = None
    password: Optional[str] = None

class UserResponse(UserBase):
    id: int
    is_active: bool

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None
