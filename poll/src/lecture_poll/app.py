import asyncio
import os
import re
from collections.abc import AsyncIterable
from contextlib import asynccontextmanager
from hmac import compare_digest
from io import BytesIO
from ipaddress import IPv4Address, IPv6Address
from typing import Literal
from unicodedata import category

import segno
from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.concurrency import run_in_threadpool
from fastapi.sse import EventSourceResponse
from pydantic import BaseModel, ConfigDict, Field

from .store import OPTIONS, QUESTION, PollStore, SubmissionRejected

PREFIX = "/api/poll"
CONTROL_PATH = "/control/poll/state"
SESSION_COOKIE = "lecture_poll_session"
ORIGIN_RE = re.compile(r"(https?)://(\[[0-9a-f:.]+\]|[a-z\d.-]+)(?::(\d{1,5}))?", re.I | re.ASCII)
DNS_LABEL_RE = re.compile(r"[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?", re.I | re.ASCII)


class Vote(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    option_id: str


class QuestionSubmission(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    text: str = Field(min_length=1, max_length=300)


def validate_origin(value: str) -> str:
    match = ORIGIN_RE.fullmatch(value)
    if match is None:
        raise ValueError("expected an HTTP(S) origin with only a host and optional port")
    scheme, host, port = match.groups()
    if port is not None and not 1 <= int(port) <= 65535:
        raise ValueError("invalid origin port")
    if host.startswith("["):
        host = f"[{IPv6Address(host[1:-1])}]"
    else:
        hostname = host.removesuffix(".")
        labels = hostname.split(".")
        if len(hostname) > 253 or not all(DNS_LABEL_RE.fullmatch(label) for label in labels):
            raise ValueError("invalid origin hostname")
        if labels[-1].isdigit():
            host = str(IPv4Address(hostname))
    return f"{scheme.lower()}://{host.lower()}" + (f":{int(port)}" if port else "")


class StateChange(BaseModel):
    state: Literal["open", "closed"]


def create_app(
    store: PollStore, public_origin: str | None = None, slides_origin: str | None = None
) -> FastAPI:
    if slides_origin:
        try:
            slides_origin = validate_origin(slides_origin.removesuffix("/"))
        except ValueError as error:
            raise ValueError(f"Invalid POLL_SLIDES_ORIGIN: {error}") from error
    if public_origin is not None:
        try:
            public_origin = validate_origin(public_origin.removesuffix("/"))
        except ValueError as error:
            raise ValueError(f"Invalid POLL_PUBLIC_ORIGIN: {error}") from error

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        await run_in_threadpool(store.initialize)
        yield

    app = FastAPI(openapi_url=None, redirect_slashes=False, lifespan=lifespan)
    changes = asyncio.Event()
    write_lock = asyncio.Lock()
    latest: dict | None = None

    def notify_change():
        nonlocal latest, changes
        latest = None
        wake, changes = changes, asyncio.Event()
        wake.set()

    @app.get(f"{PREFIX}/ballot")
    def get_ballot(request: Request, response: Response):
        presented_id = request.cookies.get(SESSION_COOKIE)
        state, session_id, voted_for = store.ballot(presented_id)
        if session_id != presented_id:
            response.set_cookie(
                SESSION_COOKIE,
                session_id,
                path=PREFIX,
                httponly=True,
                secure=request.scope["scheme"] == "https",
                samesite="lax",
            )
        response.headers["Cache-Control"] = "no-store"
        return {
            "question": QUESTION,
            "state": state,
            "options": [{"id": key, "label": label} for key, label in OPTIONS.items()],
            "voted_for": voted_for,
        }

    @app.post(f"{PREFIX}/ballot")
    async def post_ballot(vote: Vote, request: Request):
        try:
            async with write_lock:
                if await run_in_threadpool(store.vote, request.cookies.get(SESSION_COOKIE), vote.option_id):
                    notify_change()
        except SubmissionRejected as error:
            detail = str(error)
            status = 422 if detail == "invalid_option" else 409
            raise HTTPException(status_code=status, detail=detail) from error
        return {"voted_for": vote.option_id}

    @app.post(CONTROL_PATH)
    async def set_poll_state(change: StateChange, request: Request):
        auth = request.headers.get("authorization", "").encode()
        token = await run_in_threadpool(store.control_token)
        if not compare_digest(auth, f"Bearer {token}".encode()):
            raise HTTPException(status_code=403, detail="forbidden")
        async with write_lock:
            if await run_in_threadpool(store.set_state, change.state):
                notify_change()

    @app.post(f"{PREFIX}/questions", status_code=201)
    def post_question(question: QuestionSubmission, request: Request):
        text = question.text.strip()
        if not text or not any(not c.isspace() and not category(c).startswith("C") for c in text):
            raise HTTPException(status_code=422, detail="invalid_question")
        if "\0" in text or any(category(c) == "Cs" for c in text):
            raise HTTPException(status_code=422, detail="invalid_question")
        try:
            store.submit_question(request.cookies.get(SESSION_COOKIE), text)
        except SubmissionRejected as error:
            detail = str(error)
            raise HTTPException(status_code=429 if detail == "question_limit" else 409, detail=detail) from error
        return {"ok": True}

    def allow_slide_reads(request: Request, response: Response):
        if slides_origin:
            response.headers.add_vary_header("Origin")
            if request.headers.get("origin") == slides_origin:
                response.headers["Access-Control-Allow-Origin"] = slides_origin

    @app.get(f"{PREFIX}/snapshot")
    def snapshot(request: Request, response: Response):
        allow_slide_reads(request, response)
        response.headers["Cache-Control"] = "no-store"
        return store.snapshot()

    @app.get(f"{PREFIX}/events", response_class=EventSourceResponse, dependencies=[Depends(allow_slide_reads)])
    async def events() -> AsyncIterable[dict]:
        nonlocal latest
        while True:
            async with write_lock:
                if latest is None:
                    latest = await run_in_threadpool(store.snapshot)
                snapshot, wake = latest, changes
            yield snapshot
            await wake.wait()

    @app.get(f"{PREFIX}/qr.svg")
    def qr_code(request: Request):
        origin = public_origin
        if origin is None:
            hosts = request.headers.getlist("host")
            if len(hosts) != 1:
                raise HTTPException(status_code=400, detail="invalid_host")
            try:
                origin = validate_origin(f"{request.scope['scheme']}://{hosts[0]}")
            except ValueError as error:
                raise HTTPException(status_code=400, detail="invalid_host") from error
        svg = BytesIO()
        target = "/vote/#question" if request.query_params.get("entry") == "questions" else "/vote/"
        segno.make_qr(f"{origin}{target}").save(svg, kind="svg", light="white", dark="black")
        return Response(
            svg.getvalue(),
            media_type="image/svg+xml",
            headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"},
        )

    return app


app = create_app(
    PollStore.from_env(), os.environ.get("POLL_PUBLIC_ORIGIN"), os.environ.get("POLL_SLIDES_ORIGIN")
)
