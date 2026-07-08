import sqlite3
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATABASE = 'users.db'

# Pydantic schemas for data validation
class UserSignUp(BaseModel):
    fullname: str
    email: str
    password: str

class ExpenseItem(BaseModel):
    expense_type: str
    amount: float

class BudgetSubmission(BaseModel):
    user_email: str
    income_type: str
    income_amount: float
    expenses: List[ExpenseItem]

def init_db():
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    # 1. Users Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fullname TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL
        )
    ''')
    # 2. Expenses Table (Linked via user_email)
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS budget_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_email TEXT NOT NULL,
            income_type TEXT NOT NULL,
            income_amount REAL NOT NULL,
            expense_type TEXT NOT NULL,
            expense_amount REAL NOT NULL
        )
    ''')
    conn.commit()
    conn.close()

init_db()

# --- 1. USER SIGN UP (POST) ---
@app.post("/sign_up", status_code=status.HTTP_201_CREATED)
def signup(user: UserSignUp):
    try:
        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO users (fullname, email, password) VALUES (?, ?, ?)",
            (user.fullname, user.email, user.password)
        )
        conn.commit()
        conn.close()
        return {"message": "User registered successfully!"}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="Email already exists")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# --- 2. SAVE BUDGET RECORD (POST) ---
@app.post("/save_budget", status_code=status.HTTP_201_CREATED)
def save_budget(budget: BudgetSubmission):
    try:
        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        
        for item in budget.expenses:
            cursor.execute('''
                INSERT INTO budget_records (user_email, income_type, income_amount, expense_type, expense_amount)
                VALUES (?, ?, ?, ?, ?)
            ''', (budget.user_email, budget.income_type, budget.income_amount, item.expense_type, item.amount))
            
        conn.commit()
        conn.close()
        return {"message": "Budget data saved successfully!"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/get_budget/{email}")
def get_budget(email: str):
    try:
        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT id, income_type, income_amount, expense_type, expense_amount 
            FROM budget_records 
            WHERE user_email = ?
        ''', (email,))
        rows = cursor.fetchall()
        conn.close()

        # Format records correctly by mapping each column index positional number
        history_list = []
        for row in rows:
            history_list.append({
                "id": row[0],
                "income_type": row[1],
                "income_amount": row[2],
                "expense_type": row[3],
                "expense_amount": row[4]
            })
            
        return {"email": email, "records": history_list}

    except Exception as e:
        raise HTTPException(
            status_code=500, 
            detail=str(e)
        )


# --- Add this new Pydantic verification schema model ---
class UserLogin(BaseModel):
    email: str
    password: str

# --- NEW ROUTE: AUTHENTICATE LOGIN DETAILS ---
@app.post("/login")
def login(credentials: UserLogin):
    try:
        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        
        # Query the database to find a user matching BOTH the email and password exactly
        cursor.execute(
            "SELECT fullname FROM users WHERE email = ? AND password = ?",
            (credentials.email, credentials.password)
        )
        user_record = cursor.fetchone()
        conn.close()

        if user_record:
            # Login successful, return their name context profile back to frontend
            return {"message": "Authenticated successfully", "fullname": user_record[0]}
        else:
            # Credentials don't match any active rows in SQLite
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED, 
                detail="Incorrect email or password credentials"
            )
            
    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, 
            detail=str(e)
        )
