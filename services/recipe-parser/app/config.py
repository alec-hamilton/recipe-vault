import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

LOCAL_SUPABASE_URL = "http://127.0.0.1:54321"
SERVICE_DIR = Path(__file__).resolve().parent.parent


@dataclass(frozen=True)
class Settings:
    supabase_url: str
    is_local: bool

    @property
    def jwks_url(self) -> str:
        return f"{self.supabase_url}/auth/v1/.well-known/jwks.json"


def load_settings() -> Settings:
    is_local = "MODAL_ENVIRONMENT" not in os.environ

    if is_local:
        load_dotenv(SERVICE_DIR / ".env.local")

    return Settings(
        supabase_url=os.environ.get("SUPABASE_URL", LOCAL_SUPABASE_URL),
        is_local=is_local,
    )


settings = load_settings()
