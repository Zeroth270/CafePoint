from datetime import datetime

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class AppError(Exception):
    def __init__(self, status_code: int, message: str) -> None:
        self.status_code = status_code
        self.message = message
        super().__init__(message)


class ResourceNotFoundError(AppError):
    def __init__(self, message: str) -> None:
        super().__init__(404, message)


class BusinessError(AppError):
    def __init__(self, message: str) -> None:
        super().__init__(400, message)


class UnauthorizedError(AppError):
    def __init__(self, message: str) -> None:
        super().__init__(403, message)


def _error_body(status_code: int, message: str) -> dict:
    return {
        "status": status_code,
        "message": message,
        "timestamp": datetime.now().isoformat(),
    }


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def handle_app_error(_request: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(status_code=exc.status_code, content=_error_body(exc.status_code, exc.message))

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(_request: Request, exc: RequestValidationError) -> JSONResponse:
        messages = []
        for err in exc.errors():
            loc = ".".join(str(p) for p in err.get("loc", []) if p != "body")
            msg = err.get("msg", "Invalid value")
            messages.append(f"{loc}: {msg}" if loc else msg)
        return JSONResponse(status_code=400, content=_error_body(400, ", ".join(messages)))

    @app.exception_handler(Exception)
    async def handle_unexpected_error(_request: Request, exc: Exception) -> JSONResponse:
        return JSONResponse(
            status_code=500,
            content=_error_body(500, f"Internal server error: {exc}"),
        )
