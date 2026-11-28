from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from backend.auth import router as auth_router
from backend.limiter import limiter

app = FastAPI(
    title="NeuroVision AI Cloud API",
    description="Lightweight authentication API for NeuroVision AI",
    version="1.0.0"
)

app.state.limiter = limiter
app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://neurovision-ai-frontend.vercel.app"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(auth_router)


@app.get("/")
def home():
    return {"message": "NeuroVision AI Cloud API"}


@app.get("/health")
def health():
    return {"status": "healthy", "service": "cloud-api"}