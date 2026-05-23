import modal

app = modal.App("recipe-parser")

image = (
    modal.Image.debian_slim(python_version="3.12")
    .pip_install_from_pyproject("pyproject.toml")
    .add_local_python_source("app")
)


@app.function(
    image=image,
    min_containers=1,
    secrets=[
        modal.Secret.from_name("supabase"),
        modal.Secret.from_name("anthropic"),
    ],
)
@modal.asgi_app()
def web():
    from app.main import app

    return app
