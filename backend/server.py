from fastapi import FastAPI, APIRouter, HTTPException, WebSocket, WebSocketDisconnect, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, class_id: str):
        await websocket.accept()
        if class_id not in self.active_connections:
            self.active_connections[class_id] = []
        self.active_connections[class_id].append(websocket)

    def disconnect(self, websocket: WebSocket, class_id: str):
        if class_id in self.active_connections:
            self.active_connections[class_id].remove(websocket)

    async def broadcast(self, message: dict, class_id: str):
        if class_id in self.active_connections:
            for connection in self.active_connections[class_id]:
                try:
                    await connection.send_json(message)
                except:
                    pass

manager = ConnectionManager()

# Models
class UserCreate(BaseModel):
    email: EmailStr
    mobile: str
    password: str
    role: str
    class_id: Optional[str] = None
    subjects: Optional[List[str]] = []

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    mobile: str
    username: str
    role: str
    class_id: Optional[str] = None
    subjects: Optional[List[str]] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ClassCreate(BaseModel):
    name: str
    grade: str

class Class(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    grade: str
    students: List[str] = []
    teachers: List[str] = []
    admin_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MessageCreate(BaseModel):
    class_id: str
    text: str

class Message(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    class_id: str
    user_id: str
    username: str
    role: str
    text: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class HomeworkCreate(BaseModel):
    class_id: str
    title: str
    description: str
    due_date: datetime

class Homework(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    class_id: str
    title: str
    description: str
    due_date: datetime
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MarkCreate(BaseModel):
    student_id: str
    subject: str
    marks: float
    max_marks: float
    exam_type: str
    date: datetime

class Mark(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    subject: str
    marks: float
    max_marks: float
    exam_type: str
    date: datetime
    teacher_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CalendarEventCreate(BaseModel):
    title: str
    description: str
    date: datetime
    event_type: str

class CalendarEvent(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    date: datetime
    event_type: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AIAnalysisRequest(BaseModel):
    student_id: str

class AILessonPlanRequest(BaseModel):
    subject: str
    topic: str
    grade: str
    additional_context: Optional[str] = ""

# Helper functions
def generate_username(email: str) -> str:
    base = email.split('@')[0]
    random_suffix = str(uuid.uuid4())[:8]
    return f"{base}_{random_suffix}"

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return User(**user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

# Routes
@api_router.post("/auth/register", response_model=Dict[str, Any])
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    username = generate_username(user_data.email)
    hashed_pw = hash_password(user_data.password)
    
    user = User(
        email=user_data.email,
        mobile=user_data.mobile,
        username=username,
        role=user_data.role,
        class_id=user_data.class_id,
        subjects=user_data.subjects or []
    )
    
    user_dict = user.model_dump()
    user_dict['password'] = hashed_pw
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    token = create_access_token({"sub": user.id, "role": user.role})
    return {"token": token, "user": user.model_dump()}

@api_router.post("/auth/login", response_model=Dict[str, Any])
async def login(login_data: UserLogin):
    user_dict = await db.users.find_one({"email": login_data.email}, {"_id": 0})
    if not user_dict:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(login_data.password, user_dict['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    del user_dict['password']
    if isinstance(user_dict['created_at'], str):
        user_dict['created_at'] = datetime.fromisoformat(user_dict['created_at'])
    
    user = User(**user_dict)
    token = create_access_token({"sub": user.id, "role": user.role})
    return {"token": token, "user": user.model_dump()}

@api_router.get("/users/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@api_router.get("/classes", response_model=List[Class])
async def get_classes(current_user: User = Depends(get_current_user)):
    classes = await db.classes.find({}, {"_id": 0}).to_list(1000)
    for c in classes:
        if isinstance(c.get('created_at'), str):
            c['created_at'] = datetime.fromisoformat(c['created_at'])
    return classes

@api_router.post("/classes", response_model=Class)
async def create_class(class_data: ClassCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admins can create classes")
    
    new_class = Class(
        name=class_data.name,
        grade=class_data.grade,
        admin_id=current_user.id
    )
    
    class_dict = new_class.model_dump()
    class_dict['created_at'] = class_dict['created_at'].isoformat()
    
    await db.classes.insert_one(class_dict)
    return new_class

@api_router.get("/messages/{class_id}", response_model=List[Message])
async def get_messages(class_id: str, current_user: User = Depends(get_current_user)):
    messages = await db.messages.find({"class_id": class_id}, {"_id": 0}).sort("timestamp", 1).to_list(1000)
    for m in messages:
        if isinstance(m.get('timestamp'), str):
            m['timestamp'] = datetime.fromisoformat(m['timestamp'])
    return messages

@api_router.post("/messages", response_model=Message)
async def create_message(msg_data: MessageCreate, current_user: User = Depends(get_current_user)):
    message = Message(
        class_id=msg_data.class_id,
        user_id=current_user.id,
        username=current_user.username,
        role=current_user.role,
        text=msg_data.text
    )
    
    msg_dict = message.model_dump()
    msg_dict['timestamp'] = msg_dict['timestamp'].isoformat()
    
    await db.messages.insert_one(msg_dict)
    await manager.broadcast(message.model_dump(), msg_data.class_id)
    
    return message

@api_router.get("/homework/{class_id}", response_model=List[Homework])
async def get_homework(class_id: str, current_user: User = Depends(get_current_user)):
    homework = await db.homework.find({"class_id": class_id}, {"_id": 0}).sort("due_date", 1).to_list(100)
    for hw in homework:
        if isinstance(hw.get('due_date'), str):
            hw['due_date'] = datetime.fromisoformat(hw['due_date'])
        if isinstance(hw.get('created_at'), str):
            hw['created_at'] = datetime.fromisoformat(hw['created_at'])
    return homework

@api_router.post("/homework", response_model=Homework)
async def create_homework(hw_data: HomeworkCreate, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Only teachers and admins can create homework")
    
    homework = Homework(
        class_id=hw_data.class_id,
        title=hw_data.title,
        description=hw_data.description,
        due_date=hw_data.due_date,
        created_by=current_user.id
    )
    
    hw_dict = homework.model_dump()
    hw_dict['due_date'] = hw_dict['due_date'].isoformat()
    hw_dict['created_at'] = hw_dict['created_at'].isoformat()
    
    await db.homework.insert_one(hw_dict)
    return homework

@api_router.get("/marks/student/{student_id}", response_model=List[Mark])
async def get_student_marks(student_id: str, current_user: User = Depends(get_current_user)):
    marks = await db.marks.find({"student_id": student_id}, {"_id": 0}).sort("date", -1).to_list(1000)
    for m in marks:
        if isinstance(m.get('date'), str):
            m['date'] = datetime.fromisoformat(m['date'])
        if isinstance(m.get('created_at'), str):
            m['created_at'] = datetime.fromisoformat(m['created_at'])
    return marks

@api_router.post("/marks", response_model=Mark)
async def create_mark(mark_data: MarkCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "teacher":
        raise HTTPException(status_code=403, detail="Only teachers can add marks")
    
    mark = Mark(
        student_id=mark_data.student_id,
        subject=mark_data.subject,
        marks=mark_data.marks,
        max_marks=mark_data.max_marks,
        exam_type=mark_data.exam_type,
        date=mark_data.date,
        teacher_id=current_user.id
    )
    
    mark_dict = mark.model_dump()
    mark_dict['date'] = mark_dict['date'].isoformat()
    mark_dict['created_at'] = mark_dict['created_at'].isoformat()
    
    await db.marks.insert_one(mark_dict)
    return mark

@api_router.get("/marks/class/{class_id}")
async def get_class_marks(class_id: str, current_user: User = Depends(get_current_user)):
    students = await db.users.find({"class_id": class_id, "role": "student"}, {"_id": 0}).to_list(1000)
    result = []
    for student in students:
        marks = await db.marks.find({"student_id": student['id']}, {"_id": 0}).to_list(1000)
        for m in marks:
            if isinstance(m.get('date'), str):
                m['date'] = datetime.fromisoformat(m['date'])
            if isinstance(m.get('created_at'), str):
                m['created_at'] = datetime.fromisoformat(m['created_at'])
        result.append({"student": student, "marks": marks})
    return result

@api_router.get("/calendar/events", response_model=List[CalendarEvent])
async def get_events(current_user: User = Depends(get_current_user)):
    events = await db.calendar_events.find({}, {"_id": 0}).sort("date", 1).to_list(1000)
    for e in events:
        if isinstance(e.get('date'), str):
            e['date'] = datetime.fromisoformat(e['date'])
        if isinstance(e.get('created_at'), str):
            e['created_at'] = datetime.fromisoformat(e['created_at'])
    return events

@api_router.post("/calendar/events", response_model=CalendarEvent)
async def create_event(event_data: CalendarEventCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admins can create events")
    
    event = CalendarEvent(
        title=event_data.title,
        description=event_data.description,
        date=event_data.date,
        event_type=event_data.event_type
    )
    
    event_dict = event.model_dump()
    event_dict['date'] = event_dict['date'].isoformat()
    event_dict['created_at'] = event_dict['created_at'].isoformat()
    
    await db.calendar_events.insert_one(event_dict)
    return event

@api_router.post("/ai/analyze-performance")
async def analyze_performance(request: AIAnalysisRequest, current_user: User = Depends(get_current_user)):
    marks = await db.marks.find({"student_id": request.student_id}, {"_id": 0}).sort("date", -1).to_list(1000)
    
    if not marks:
        return {"analysis": "No performance data available yet. Keep working hard!"}
    
    performance_summary = ""
    for mark in marks[:10]:
        percentage = (mark['marks'] / mark['max_marks']) * 100
        performance_summary += f"{mark['subject']} - {mark['exam_type']}: {percentage:.1f}% ({mark['marks']}/{mark['max_marks']})\n"
    
    try:
        chat = LlmChat(
            api_key=os.environ['EMERGENT_LLM_KEY'],
            session_id=f"student_analysis_{request.student_id}",
            system_message="You are an educational AI assistant analyzing student performance. Provide encouraging, constructive feedback with specific improvement suggestions."
        ).with_model("gemini", "gemini-3-flash-preview")
        
        user_message = UserMessage(
            text=f"Analyze this student's performance and provide actionable improvement suggestions:\n\n{performance_summary}"
        )
        
        response = await chat.send_message(user_message)
        return {"analysis": response}
    except Exception as e:
        logging.error(f"AI analysis error: {e}")
        return {"analysis": "Unable to generate AI analysis at this time. Your performance data shows steady progress!"}

@api_router.post("/ai/lesson-plan")
async def generate_lesson_plan(request: AILessonPlanRequest, current_user: User = Depends(get_current_user)):
    if current_user.role != "teacher":
        raise HTTPException(status_code=403, detail="Only teachers can access lesson planning")
    
    try:
        chat = LlmChat(
            api_key=os.environ['EMERGENT_LLM_KEY'],
            session_id=f"lesson_plan_{current_user.id}_{request.subject}",
            system_message="You are an expert education consultant helping teachers create engaging lesson plans. Provide structured, practical lesson plans with clear objectives, activities, and assessments."
        ).with_model("gemini", "gemini-3-flash-preview")
        
        user_message = UserMessage(
            text=f"Create a detailed lesson plan for:\nSubject: {request.subject}\nTopic: {request.topic}\nGrade: {request.grade}\nAdditional Context: {request.additional_context}"
        )
        
        response = await chat.send_message(user_message)
        return {"lesson_plan": response}
    except Exception as e:
        logging.error(f"AI lesson plan error: {e}")
        raise HTTPException(status_code=500, detail="Unable to generate lesson plan")

@api_router.websocket("/ws/chat/{class_id}")
async def websocket_chat(websocket: WebSocket, class_id: str):
    await manager.connect(websocket, class_id)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, class_id)

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()