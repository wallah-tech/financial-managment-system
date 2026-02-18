from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional
from . import models, database, schemas, logic, auth
from fastapi.security import OAuth2PasswordRequestForm
from datetime import datetime

models.Base.metadata.create_all(bind=database.engine)

app = FastAPI(title="Fly Higher Financial Management System API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Default settings
DEFAULT_SETTINGS = {
    "INTEREST_RATE": {"value": "0.10", "description": "Loan interest rate (e.g., 0.10 for 10%)"},
    "MIN_DUE_PERCENTAGE": {"value": "20.0", "description": "Minimum percentage of principal due (e.g., 20.0 for 20%)"},
    "NEXT_MONTH_SHARE_PRICE": {"value": "100.00", "description": "Projected share price for next month calculation"},
}


def get_setting(db: Session, key: str) -> logic.Decimal:
    setting = db.query(models.SystemSetting).filter(models.SystemSetting.key == key).first()
    if not setting:
        # Fallback to default if not in DB
        return logic.Decimal(DEFAULT_SETTINGS[key]["value"])
    return logic.Decimal(setting.value)

@app.on_event("startup")
def startup_populate_initial_data():
    db = database.SessionLocal()
    try:
        # Settings
        for key, data in DEFAULT_SETTINGS.items():
            exists = db.query(models.SystemSetting).filter(models.SystemSetting.key == key).first()
            if not exists:
                db_setting = models.SystemSetting(key=key, value=data["value"], description=data["description"])
                db.add(db_setting)
        
        # Initial Admin User if none exists
        admin_exists = db.query(models.User).filter(models.User.username == "admin").first()
        if not admin_exists:
            hashed_pwd = auth.get_password_hash("admin123")
            admin_user = models.User(
                username="admin", 
                full_name="System Administrator", 
                hashed_password=hashed_pwd, 
                role="ADMIN"
            )
            db.add(admin_user)
            
        db.commit()
    finally:
        db.close()

# Auth Endpoints
@app.post("/auth/login", response_model=schemas.Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(database.get_db)):
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = auth.create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/auth/me", response_model=schemas.UserResponse)
async def read_users_me(current_user: models.User = Depends(auth.get_current_active_user)):
    return current_user

@app.put("/auth/me", response_model=schemas.UserResponse)
async def update_user_me(
    user_update: schemas.UserUpdate,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_active_user)
):
    if user_update.username:
        # Check if username already exists for another user
        existing_user = db.query(models.User).filter(models.User.username == user_update.username).first()
        if existing_user and existing_user.id != current_user.id:
            raise HTTPException(status_code=400, detail="Username already registered")
        current_user.username = user_update.username
    
    if user_update.full_name:
        current_user.full_name = user_update.full_name
        
    if user_update.password:
        current_user.hashed_password = auth.get_password_hash(user_update.password)
        
    db.commit()
    db.refresh(current_user)
    return current_user

@app.get("/")
def read_root():
    return {"message": "Welcome to the FHFMS API"}

def log_action(db: Session, action_type: str, member_name: str, amount: logic.Decimal = None, description: str = ""):
    db_log = models.AuditLog(
        action_type=action_type,
        member_name=member_name,
        amount=amount,
        description=description
    )
    db.add(db_log)
    db.commit()

@app.post("/members/", response_model=schemas.MemberResponse)
def create_member(
    member: schemas.MemberCreate, 
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.check_admin)
):
    db_member = models.Member(**member.dict())
    
    interest_rate = get_setting(db, "INTEREST_RATE")
    min_due_pct = get_setting(db, "MIN_DUE_PERCENTAGE")

    # Initial calculations
    db_member.loan_interest = logic.calculate_loan_interest(db_member.borrowed_amount, interest_rate)
    db_member.total_due = logic.calculate_total_due(
        db_member.borrowed_amount, db_member.loan_interest, db_member.subs_due, db_member.grocery_due
    )
    db_member.minimum_due = logic.calculate_minimum_due(db_member.borrowed_amount, db_member.loan_interest, min_due_pct)
    db_member.risk_score = logic.calculate_risk_ratio(db_member.borrowed_amount, db_member.paid_amount)
    
    db.add(db_member)
    db.commit()
    db.refresh(db_member)
    
    log_action(db, "CREATE", db_member.name, description=f"Initial registration with {db_member.shares} shares.")
    
    return db_member

@app.get("/members/", response_model=List[schemas.MemberResponse])
def read_members(skip: int = 0, limit: int = 100, db: Session = Depends(database.get_db)):
    members = db.query(models.Member).offset(skip).limit(limit).all()
    return members

@app.get("/members/{member_id}", response_model=schemas.MemberResponse)
def read_member(member_id: int, db: Session = Depends(database.get_db)):
    db_member = db.query(models.Member).filter(models.Member.id == member_id).first()
    if db_member is None:
        raise HTTPException(status_code=404, detail="Member not found")
    return db_member

@app.put("/members/{member_id}", response_model=schemas.MemberResponse)
def update_member(
    member_id: int, 
    member: schemas.MemberUpdate, 
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.check_admin)
):
    db_member = db.query(models.Member).filter(models.Member.id == member_id).first()
    if db_member is None:
        raise HTTPException(status_code=404, detail="Member not found")
    
    update_data = member.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_member, key, value)
    
    interest_rate = get_setting(db, "INTEREST_RATE")
    min_due_pct = get_setting(db, "MIN_DUE_PERCENTAGE")

    # Recalculate financial logic
    db_member.loan_interest = logic.calculate_loan_interest(db_member.borrowed_amount, interest_rate)
    db_member.total_due = logic.calculate_total_due(
        db_member.borrowed_amount, db_member.loan_interest, db_member.subs_due, db_member.grocery_due
    )
    db_member.minimum_due = logic.calculate_minimum_due(db_member.borrowed_amount, db_member.loan_interest, min_due_pct)
    db_member.risk_score = logic.calculate_risk_ratio(db_member.borrowed_amount, db_member.paid_amount)
    
    db.commit()
    db.refresh(db_member)
    log_action(db, "UPDATE", db_member.name, description="Profile updated.")
    return db_member

@app.delete("/members/{member_id}")
def delete_member(
    member_id: int, 
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.check_admin)
):
    db_member = db.query(models.Member).filter(models.Member.id == member_id).first()
    if db_member is None:
        raise HTTPException(status_code=404, detail="Member not found")
    member_name = db_member.name
    db.delete(db_member)
    db.commit()
    
    log_action(db, "DELETE", member_name, description="Member accounts closed.")
    
    return {"message": "Member deleted successfully"}

@app.post("/members/{member_id}/loans", response_model=schemas.MemberResponse)
def issue_loan(
    member_id: int, 
    amount: float, 
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.check_admin)
):
    db_member = db.query(models.Member).filter(models.Member.id == member_id).first()
    if db_member is None:
        raise HTTPException(status_code=404, detail="Member not found")
    
    loan_amount = logic.Decimal(str(amount))
    db_member.borrowed_amount += loan_amount
    db_member.accumulated_borrowing += loan_amount
    
    interest_rate = get_setting(db, "INTEREST_RATE")
    min_due_pct = get_setting(db, "MIN_DUE_PERCENTAGE")

    # Recalculate
    db_member.loan_interest = logic.calculate_loan_interest(db_member.borrowed_amount, interest_rate)
    db_member.total_due = logic.calculate_total_due(
        db_member.borrowed_amount, db_member.loan_interest, db_member.subs_due, db_member.grocery_due
    )
    db_member.minimum_due = logic.calculate_minimum_due(db_member.borrowed_amount, db_member.loan_interest, min_due_pct)
    db_member.risk_score = logic.calculate_risk_ratio(db_member.borrowed_amount, db_member.paid_amount)
    
    db.commit()
    db.refresh(db_member)
    
    log_action(db, "LOAN", db_member.name, amount=loan_amount, description=f"Issued loan of {amount}")
    
    return db_member

@app.post("/members/{member_id}/payments", response_model=schemas.MemberResponse)
def record_payment(
    member_id: int, 
    amount: float, 
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.check_admin)
):
    db_member = db.query(models.Member).filter(models.Member.id == member_id).first()
    if db_member is None:
        raise HTTPException(status_code=404, detail="Member not found")
    
    payment_amount = logic.Decimal(str(amount))
    # Rules: Payment first covers interest, then principal
    db_member.borrowed_amount = max(logic.Decimal('0.00'), db_member.borrowed_amount - payment_amount)
    
    interest_rate = get_setting(db, "INTEREST_RATE")
    min_due_pct = get_setting(db, "MIN_DUE_PERCENTAGE")

    # Recalculate
    db_member.loan_interest = logic.calculate_loan_interest(db_member.borrowed_amount, interest_rate)
    db_member.total_due = logic.calculate_total_due(
        db_member.borrowed_amount, db_member.loan_interest, db_member.subs_due, db_member.grocery_due
    )
    db_member.minimum_due = logic.calculate_minimum_due(db_member.borrowed_amount, db_member.loan_interest, min_due_pct)
    db_member.risk_score = logic.calculate_risk_ratio(db_member.borrowed_amount, db_member.paid_amount)
    
    db.commit()
    db.refresh(db_member)
    
    log_action(db, "PAYMENT", db_member.name, amount=payment_amount, description=f"Recorded payment of {amount}")
    
    return db_member

@app.get("/analytics/summary")
def get_analytics_summary(db: Session = Depends(database.get_db)):
    members = db.query(models.Member).all()
    total_capital = sum(m.paid_amount for m in members)
    total_borrowed = sum(m.borrowed_amount for m in members)
    total_interest = sum(m.loan_interest for m in members)
    
    risk_counts = {"Low": 0, "Medium": 0, "High": 0, "Critical": 0}
    for m in members:
        level = logic.get_risk_level(m.risk_score)
        risk_counts[level] += 1
        
    return {
        "total_capital": total_capital,
        "total_borrowed": total_borrowed,
        "total_interest": total_interest,
        "risk_distribution": risk_counts,
        "member_count": len(members)
    }

@app.get("/analytics/export/csv")
def export_members_csv(
    token: Optional[str] = None,
    db: Session = Depends(database.get_db)
):
    # Manual token check for browser downloads
    if token:
        try:
            auth.jwt.decode(token, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
        except auth.JWTError:
            raise HTTPException(status_code=401, detail="Invalid token")
    else:
        # Fallback to standard dependency if no token in query
        raise HTTPException(status_code=401, detail="Token required")

    import csv
    import io
    from fastapi.responses import StreamingResponse

    members = db.query(models.Member).all()
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Header
    writer.writerow([
        "ID", "Name", "Shares", "Paid Capital", "Borrowed Amount", 
        "Loan Interest", "Total Due", "Risk Score", "Risk Level"
    ])
    
    for m in members:
        writer.writerow([
            m.id, m.name, m.shares, m.paid_amount, m.borrowed_amount,
            m.loan_interest, m.total_due, m.risk_score, logic.get_risk_level(m.risk_score)
        ])
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=fhfms_financial_report.csv"}
    )

@app.get("/analytics/export/excel")
def export_members_excel(
    token: Optional[str] = None,
    db: Session = Depends(database.get_db)
):
    # Token auth for browser-initiated downloads
    if token:
        try:
            auth.jwt.decode(token, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
        except auth.JWTError:
            # We skip local logging here to avoid recursion/spam, but re-raise for user
            raise HTTPException(status_code=401, detail="Invalid token")
    else:
        raise HTTPException(status_code=401, detail="Token required")

    import io
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter
    from fastapi.responses import StreamingResponse

    try:
        wb = Workbook()

        # ── Sheet 1: Members ──────────────────────────────────────────
        ws_members = wb.active
        ws_members.title = "Members"

        header_font = Font(bold=True, color="FFFFFF", size=11)
        header_fill = PatternFill(start_color="1E3A5F", end_color="1E3A5F", fill_type="solid")
        header_alignment = Alignment(horizontal="center", vertical="center")
        thin_border = Border(
            left=Side(style="thin"), right=Side(style="thin"),
            top=Side(style="thin"), bottom=Side(style="thin")
        )

        members_headers = [
            "ID", "Name", "Shares", "Paid Capital ($)", "Borrowed Amount ($)",
            "Loan Interest ($)", "Subs Due ($)", "Grocery Due ($)",
            "Minimum Due ($)", "Total Due ($)", "Risk Score", "Risk Level"
        ]
        ws_members.append(members_headers)
        for col_idx, header in enumerate(members_headers, 1):
            cell = ws_members.cell(row=1, column=col_idx)
            cell.font = header_font
            cell.fill = header_fill
            cell.alignment = header_alignment
            cell.border = thin_border

        members = db.query(models.Member).all()
        alt_fill = PatternFill(start_color="EAF0F6", end_color="EAF0F6", fill_type="solid")
        for row_idx, m in enumerate(members, 2):
            row = [
                m.id, m.name, m.shares,
                float(m.paid_amount or 0), float(m.borrowed_amount or 0),
                float(m.loan_interest or 0), float(m.subs_due or 0), float(m.grocery_due or 0),
                float(m.minimum_due or 0), float(m.total_due or 0),
                round(float(m.risk_score or 0), 4), logic.get_risk_level(m.risk_score or 0)
            ]
            ws_members.append(row)
            if row_idx % 2 == 0:
                for col_idx in range(1, len(members_headers) + 1):
                    ws_members.cell(row=row_idx, column=col_idx).fill = alt_fill
            for col_idx in range(1, len(members_headers) + 1):
                ws_members.cell(row=row_idx, column=col_idx).border = thin_border

        # Auto-fit column widths
        for col_idx, _ in enumerate(members_headers, 1):
            col_letter = get_column_letter(col_idx)
            max_row_idx = ws_members.max_row
            max_len = 0
            for r in range(1, max_row_idx + 1):
                val = ws_members.cell(row=r, column=col_idx).value
                max_len = max(max_len, len(str(val or "")))
            ws_members.column_dimensions[col_letter].width = min(max_len + 4, 30)

        ws_members.freeze_panes = "A2"

        # ── Summary Section ──────────────────────────────────────────
        summary_start_row = ws_members.max_row + 3
        
        # Calculate totals
        total_shares = sum(m.shares or 0 for m in members)
        total_due = sum(m.total_due or 0 for m in members)
        next_month_price = get_setting(db, "NEXT_MONTH_SHARE_PRICE")
        target_value = logic.Decimal(str(total_shares)) * next_month_price
        equity_diff = target_value - total_due

        summary_data = [
            ("Club Summary Statistics", ""),
            ("Total Members", len(members)),
            ("Total Shares", total_shares),
            ("Total Outstanding Debt", float(total_due)),
            ("Next Month Share Price", float(next_month_price)),
            ("Projected Target Value", float(target_value)),
            ("Equity Deficit/Surplus", float(equity_diff)),
        ]

        summary_fill = PatternFill(start_color="F1F5F9", end_color="F1F5F9", fill_type="solid")
        summary_font_bold = Font(bold=True)
        
        for i, (label, val) in enumerate(summary_data):
            row_idx = summary_start_row + i
            ws_members.cell(row=row_idx, column=1, value=label).font = summary_font_bold
            ws_members.cell(row=row_idx, column=2, value=val)
            if i == 0:
                ws_members.cell(row=row_idx, column=1).fill = header_fill
                ws_members.cell(row=row_idx, column=1).font = Font(bold=True, color="FFFFFF")
            else:
                ws_members.cell(row=row_idx, column=1).fill = summary_fill

        # ── Sheet 2: Audit Log ────────────────────────────────────────
        ws_audit = wb.create_sheet(title="Audit Log")
        audit_headers = ["ID", "Timestamp", "Member Name", "Action Type", "Amount ($)", "Description"]
        ws_audit.append(audit_headers)
        for col_idx, header in enumerate(audit_headers, 1):
            cell = ws_audit.cell(row=1, column=col_idx)
            cell.font = header_font
            cell.fill = header_fill
            cell.alignment = header_alignment
            cell.border = thin_border

        from sqlalchemy import desc
        logs = db.query(models.AuditLog).order_by(desc(models.AuditLog.timestamp)).all()
        for log_row_idx, log in enumerate(logs, 2):
            row = [
                log.id,
                log.timestamp.strftime("%Y-%m-%d %H:%M:%S") if log.timestamp else "",
                log.member_name,
                log.action_type,
                float(log.amount) if log.amount else 0.0,
                log.description or ""
            ]
            ws_audit.append(row)
            if log_row_idx % 2 == 0:
                for col_idx in range(1, len(audit_headers) + 1):
                    ws_audit.cell(row=log_row_idx, column=col_idx).fill = alt_fill
            for col_idx in range(1, len(audit_headers) + 1):
                ws_audit.cell(row=log_row_idx, column=col_idx).border = thin_border

        for col_idx, _ in enumerate(audit_headers, 1):
            col_letter = get_column_letter(col_idx)
            max_row_idx = ws_audit.max_row
            max_len = 0
            for r in range(1, max_row_idx + 1):
                val = ws_audit.cell(row=r, column=col_idx).value
                max_len = max(max_len, len(str(val or "")))
            ws_audit.column_dimensions[col_letter].width = min(max_len + 4, 45)

        ws_audit.freeze_panes = "A2"

        # Stream the file
        output = io.BytesIO()
        wb.save(output)
        output.seek(0)

        return StreamingResponse(
            output,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": "attachment; filename=FHFMS_Club_Report.xlsx"}
        )
    except Exception as e:
        import traceback
        error_detail = traceback.format_exc()
        with open("backend_error.log", "w") as f:
            f.write(f"--- Export Error at {datetime.now()} ---\n")
            f.write(f"Error type: {type(e)}\n")
            f.write(f"Error detail: {str(e)}\n")
            f.write(error_detail)
            f.write("\n-----------------------------------\n")
        raise HTTPException(status_code=500, detail=f"Export failed: {str(e)}")


@app.get("/audit/", response_model=List[schemas.AuditLogResponse])
def read_audit_logs(skip: int = 0, limit: int = 50, db: Session = Depends(database.get_db)):
    logs = db.query(models.AuditLog).order_by(models.AuditLog.timestamp.desc()).offset(skip).limit(limit).all()
    # Serialize timestamp for JSON
    for log in logs:
        log.timestamp = logic.Decimal(str(log.timestamp.timestamp()))
    return logs

@app.get("/settings/", response_model=List[schemas.SystemSettingResponse])
def read_settings(db: Session = Depends(database.get_db)):
    return db.query(models.SystemSetting).all()

@app.put("/settings/{key}", response_model=schemas.SystemSettingResponse)
def update_setting(
    key: str, 
    value: str, 
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.check_admin)
):
    db_setting = db.query(models.SystemSetting).filter(models.SystemSetting.key == key).first()
    if not db_setting:
        raise HTTPException(status_code=404, detail="Setting not found")
    
    db_setting.value = value
    db.commit()
    db.refresh(db_setting)
    
    log_action(db, "UPDATE", "SYSTEM", description=f"Updated system setting {key} to {value}")
    
    return db_setting

@app.get("/members/{member_id}/audit/", response_model=List[schemas.AuditLogResponse])
def read_member_audit(
    member_id: int, 
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_active_user)
):
    db_member = db.query(models.Member).filter(models.Member.id == member_id).first()
    if not db_member:
        raise HTTPException(status_code=404, detail="Member not found")
    return db.query(models.AuditLog).filter(models.AuditLog.member_name == db_member.name).order_by(models.AuditLog.timestamp.desc()).all()

@app.post("/auth/change-password")
async def change_password(
    old_password: str,
    new_password: str,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_active_user)
):
    if not auth.verify_password(old_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect old password")
    
    current_user.hashed_password = auth.get_password_hash(new_password)
    db.commit()
    return {"message": "Password updated successfully"}
