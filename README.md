# Recipe Vault

## Run the recipe-parser service locally

The parser (FastAPI, deployed to Modal in production) runs as a plain local
server for simulator testing. It loads `services/recipe-parser/.env.local` and
points JWT verification at local Supabase whenever `MODAL_ENVIRONMENT` is unset.

```bash
cd services/recipe-parser && .venv/bin/recipe-parser
```

This starts uvicorn on `http://0.0.0.0:8000` with `--reload`. The app defaults to
`http://localhost:8000` (`EXPO_PUBLIC_RECIPE_PARSER_URL`), which the iOS simulator
reaches directly.

Requirements:

- Local Supabase running (`npx supabase start`) — used for JWT verification.
- Model/Anthropic keys present in `services/recipe-parser/.env.local`, otherwise
  `/parse-image` fails.
