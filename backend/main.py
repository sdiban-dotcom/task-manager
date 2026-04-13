from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import datetime
from typing import Optional
import os

from database import engine, get_db, Base  # noqa: E402
from models import Task  # noqa: E402
from jira_client import search_issues, get_issue
from auth import verify_password, create_token, get_current_user, ADMIN_USER, ADMIN_HASH

Base.metadata.create_all(bind=engine)


app = FastAPI(title="Task Manager API")

ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:5174").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Schemas ---
class TaskCreate(BaseModel):
    title: str
    description: str = ""


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    completed: Optional[bool] = None


class TaskResponse(BaseModel):
    id: int
    title: str
    description: str
    completed: bool
    created_at: datetime

    class Config:
        from_attributes = True


# --- Auth ---
class LoginRequest(BaseModel):
    username: str
    password: str


@app.post("/auth/login")
def login(req: LoginRequest):
    if req.username != ADMIN_USER or not ADMIN_HASH or not verify_password(req.password, ADMIN_HASH):
        raise HTTPException(status_code=401, detail="Credenciales inválidas")
    token = create_token(req.username)
    return {"access_token": token, "token_type": "bearer"}


# --- Endpoints ---
@app.get("/tasks", response_model=list[TaskResponse])
def list_tasks(db: Session = Depends(get_db), _user: str = Depends(get_current_user)):
    return db.query(Task).order_by(Task.created_at.desc()).all()


@app.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(task: TaskCreate, db: Session = Depends(get_db), _user: str = Depends(get_current_user)):
    db_task = Task(title=task.title, description=task.description)
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task


@app.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: int, db: Session = Depends(get_db), _user: str = Depends(get_current_user)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Tarea no encontrada")
    return task


@app.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(task_id: int, task_update: TaskUpdate, db: Session = Depends(get_db), _user: str = Depends(get_current_user)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Tarea no encontrada")
    for field, value in task_update.model_dump(exclude_unset=True).items():
        setattr(task, field, value)
    db.commit()
    db.refresh(task)
    return task


@app.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: int, db: Session = Depends(get_db), _user: str = Depends(get_current_user)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Tarea no encontrada")
    db.delete(task)
    db.commit()


# --- Jira Endpoints ---
@app.get("/jira/issues")
def jira_list_issues(jql: Optional[str] = None, max_results: int = 20, _user: str = Depends(get_current_user)):
    try:
        return search_issues(jql=jql, max_results=max_results)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Error al consultar Jira: {str(e)}")


@app.get("/jira/issues/{issue_key}")
def jira_get_issue(issue_key: str, _user: str = Depends(get_current_user)):
    try:
        return get_issue(issue_key)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Error al consultar Jira: {str(e)}")
