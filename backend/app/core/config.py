"""Application configuration loaded from environment variables."""

import os
from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]


def _default_sqlite_url() -> str:
    if os.environ.get("VERCEL") == "1":
        return "sqlite:////tmp/diabetes_screening.db"
    return f"sqlite:///{(BACKEND_DIR / 'diabetes_screening.db').as_posix()}"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "DiaCek API"
    app_env: str = "development"
    app_secret_key: str = "dev-insecure-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 480

    # Defaults to local SQLite for zero-friction local dev; use postgresql+psycopg://... in .env / Vercel
    database_url: str = _default_sqlite_url()
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    default_admin_email: str = "admin@screening-demo.org"
    default_admin_password: str = "Admin123!ChangeMe"
    default_staff_email: str = "staff@screening-demo.org"
    default_staff_password: str = "Staff123!ChangeMe"

    @field_validator("database_url", mode="before")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        if not value:
            return _default_sqlite_url()
        if value.startswith("postgres://"):
            return value.replace("postgres://", "postgresql+psycopg://", 1)
        if value.startswith("postgresql://") and "+psycopg" not in value:
            return value.replace("postgresql://", "postgresql+psycopg://", 1)
        return value

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
