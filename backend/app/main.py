"""FastAPI application entrypoint for MediCycle."""

from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.database import Base, SessionLocal, engine
import app.models  # noqa: F401
from app.routers import analytics_router, auth_router, inventory_router
from app.seed import seed_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db, force=False)
    finally:
        db.close()
    yield


settings = get_settings()

app = FastAPI(
    title="MediCycle API",
    description="AI-Powered Medicine Expiry & Inventory Optimization System",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(inventory_router.router)
app.include_router(analytics_router.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "medicycle-api"}


# Serve built React SPA when deployed as a unified service (e.g., Docker / Render)
_STATIC_DIR = next(
    (
        candidate
        for candidate in (
            Path(__file__).resolve().parent.parent / "static",
            Path(__file__).resolve().parent.parent.parent / "frontend" / "dist",
        )
        if candidate.is_dir() and (candidate / "index.html").is_file()
    ),
    None,
)

if _STATIC_DIR is not None:
    _assets_dir = _STATIC_DIR / "assets"
    if _assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=_assets_dir), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        if full_path.startswith("api/") or full_path == "api":
            raise HTTPException(status_code=404, detail="API endpoint not found")
        target = _STATIC_DIR / full_path
        if full_path and target.is_file():
            return FileResponse(target)
        return FileResponse(_STATIC_DIR / "index.html")
