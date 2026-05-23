import jwt
from jwt import PyJWKClient
from fastapi import HTTPException, Header

from .config import settings

AUTH_ERROR = HTTPException(status_code=401, detail="Invalid or missing authentication")

jwks_client = PyJWKClient(settings.jwks_url)


def verify_token(authorization: str = Header()) -> dict:
    try:
        scheme, token = authorization.split(" ", 1)
        if scheme.lower() != "bearer":
            raise AUTH_ERROR
    except ValueError:
        raise AUTH_ERROR

    try:
        signing_key = jwks_client.get_signing_key_from_jwt(token)
        payload = jwt.decode(
            token,
            signing_key.key,
            algorithms=["ES256"],
            audience="authenticated",
            issuer=f"{settings.supabase_url}/auth/v1",
            options={"require": ["exp", "iss", "role"]},
        )
    except jwt.InvalidTokenError:
        raise AUTH_ERROR

    if payload.get("role") != "authenticated":
        raise AUTH_ERROR

    return payload
