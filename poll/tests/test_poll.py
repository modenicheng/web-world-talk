import asyncio
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from contextlib import nullcontext
from threading import Barrier
from xml.etree import ElementTree

import fastapi.routing
import pytest
import segno
from fastapi.testclient import TestClient
from httpx import ASGITransport, AsyncClient

from lecture_poll.app import CONTROL_PATH, PREFIX, SESSION_COOKIE, create_app
from lecture_poll.cli import main
from lecture_poll.store import PollStore, SubmissionRejected

BALLOT = f"{PREFIX}/ballot"
SNAPSHOT = f"{PREFIX}/snapshot"
QUESTIONS = f"{PREFIX}/questions"
EVENTS = f"{PREFIX}/events"
QR = f"{PREFIX}/qr.svg"


@pytest.fixture
def store(tmp_path):
    return PollStore(tmp_path / "data" / "poll.sqlite3")


def test_ballot_workflow_uses_same_database_as_cli(store, monkeypatch, capsys):
    monkeypatch.setenv("POLL_DB", str(store.path))

    def command(name, expected):
        monkeypatch.setattr(sys, "argv", ["pollctl", name])
        main()
        assert capsys.readouterr().out.strip() == expected

    with TestClient(create_app(store)) as first, TestClient(create_app(store)) as second:
        class LocalControl:
            def open(self, request, *, timeout):
                assert request.full_url == f"http://127.0.0.1:8766{CONTROL_PATH}"
                response = first.post(CONTROL_PATH, content=request.data, headers=dict(request.header_items()))
                response.raise_for_status()
                return nullcontext(response)

        monkeypatch.setattr("lecture_poll.cli.build_opener", lambda proxy: LocalControl())
        command("status", "waiting (0 votes)")
        denied = first.post(CONTROL_PATH, json={"state": "open"})
        assert denied.status_code == 403
        no_session = first.post(BALLOT, json={"option_id": "chrome"})
        assert (no_session.status_code, no_session.json()) == (409, {"detail": "session_required"})
        response = first.get(BALLOT)
        assert response.json() == {
            "question": "你平时最常使用哪个浏览器？",
            "state": "waiting",
            "options": [
                {"id": "chrome", "label": "Chrome"},
                {"id": "edge", "label": "Edge"},
                {"id": "safari", "label": "Safari"},
                {"id": "firefox", "label": "Firefox"},
                {"id": "other", "label": "其他"},
            ],
            "voted_for": None,
        }
        set_cookie = response.headers["Set-Cookie"].lower()
        assert "httponly" in set_cookie and "samesite=lax" in set_cookie
        assert response.headers["Cache-Control"] == "no-store"
        assert "set-cookie" not in first.get(BALLOT).headers
        waiting = first.post(BALLOT, json={"option_id": "chrome"})
        assert (waiting.status_code, waiting.json()) == (409, {"detail": "poll_not_open"})

        command("open", "open (0 votes)")
        assert first.get(BALLOT).json()["state"] == "open"
        accepted = first.post(BALLOT, json={"option_id": "chrome"})
        assert (accepted.status_code, accepted.json()) == (200, {"voted_for": "chrome"})
        assert first.get(BALLOT).json()["voted_for"] == "chrome"
        assert second.get(BALLOT).json()["voted_for"] is None
        command("close", "closed (1 votes)")

        retry = first.post(BALLOT, json={"option_id": "chrome"})
        conflict = first.post(BALLOT, json={"option_id": "edge"})
        closed = second.post(BALLOT, json={"option_id": "firefox"})
        assert (retry.status_code, retry.json()) == (200, {"voted_for": "chrome"})
        assert (conflict.status_code, conflict.json()) == (409, {"detail": "already_voted"})
        assert (closed.status_code, closed.json()) == (409, {"detail": "poll_not_open"})

        command("open", "open (1 votes)")
        assert second.post(BALLOT, json={"option_id": "other"}).status_code == 200
        assert second.get(SNAPSHOT).json() == {
            "question": "你平时最常使用哪个浏览器？",
            "state": "open",
            "options": [
                {"id": "chrome", "label": "Chrome", "count": 1},
                {"id": "edge", "label": "Edge", "count": 0},
                {"id": "safari", "label": "Safari", "count": 0},
                {"id": "firefox", "label": "Firefox", "count": 0},
                {"id": "other", "label": "其他", "count": 1},
            ],
            "total": 2,
        }


def test_unknown_cookie_does_not_create_a_session_on_post(store):
    with TestClient(create_app(store), base_url="https://poll.example") as client:
        store.set_state("open")
        invented = "x" * 43
        response = client.post(
            BALLOT, json={"option_id": "edge"}, headers={"Cookie": f"{SESSION_COOKIE}={invented}"}
        )
        assert (response.status_code, response.json()) == (409, {"detail": "session_required"})
        response = client.get(BALLOT, headers={"Cookie": f"{SESSION_COOKIE}={invented}"})
        assert invented not in response.headers["Set-Cookie"]
        assert "secure" in response.headers["Set-Cookie"].lower()
        assert client.post(BALLOT, json={"option_id": "edge"}).status_code == 200


def test_invalid_post_payloads_do_not_cast_votes(store):
    with TestClient(create_app(store)) as client:
        store.set_state("open")
        client.get(BALLOT)
        for data in ({}, {"option_id": 1}, {"option_id": "edge", "extra": True}, ["edge"]):
            assert client.post(BALLOT, json=data).status_code == 422
        encoded_vote = '{"option_id": "edge"}'
        for content, headers in (
            (encoded_vote, {}),
            (encoded_vote, {"Content-Type": "text/plain"}),
            ("{", {"Content-Type": "application/json"}),
        ):
            assert client.post(BALLOT, content=content, headers=headers).status_code == 422
        response = client.post(BALLOT, json={"option_id": "netscape"})
        assert (response.status_code, response.json()) == (422, {"detail": "invalid_option"})
        assert client.get(SNAPSHOT).json()["total"] == 0


def test_questions_remain_open_after_vote_closes_and_are_read_only_by_cli(
    store, monkeypatch, capsys
):
    with TestClient(create_app(store)) as client:
        store.set_state("closed")
        no_session = client.post(QUESTIONS, json={"text": "Why?"})
        assert (no_session.status_code, no_session.json()) == (409, {"detail": "session_required"})
        client.get(BALLOT)
        for text in ("", "   ", "\x1b", "x\0", "a" * 301, 1):
            assert client.post(QUESTIONS, json={"text": text}).status_code == 422
        for text in ("  为什么？ ", "one\ntwo\x1b[31m", "last"):
            response = client.post(QUESTIONS, json={"text": text})
            assert (response.status_code, response.json()) == (201, {"ok": True})
        capped = client.post(QUESTIONS, json={"text": "one too many"})
        assert (capped.status_code, capped.json()) == (429, {"detail": "question_limit"})
        assert client.get(QUESTIONS).status_code == 405
        assert client.get(SNAPSHOT).json()["total"] == 0
        with TestClient(create_app(store)) as another:
            another.get(BALLOT)
            assert another.post(QUESTIONS, json={"text": "new browser"}).status_code == 201

    monkeypatch.setenv("POLL_DB", str(store.path))
    monkeypatch.setattr(sys, "argv", ["pollctl", "questions"])
    main()
    assert capsys.readouterr().out.splitlines() == [
        "1. 为什么？", "2. one two [31m", "3. last", "4. new browser"
    ]


def test_concurrent_conflicts_only_record_one_choice(store):
    store.initialize()
    store.set_state("open")
    _, session_id, _ = store.ballot(None)
    start = Barrier(2, timeout=5)

    def vote(option_id):
        start.wait()
        try:
            assert store.vote(session_id, option_id)
            return option_id
        except SubmissionRejected as error:
            return str(error)

    with ThreadPoolExecutor(max_workers=2) as pool:
        outcomes = list(pool.map(vote, ["chrome", "firefox"]))
    winner = next(outcome for outcome in outcomes if outcome != "already_voted")
    assert outcomes.count("already_voted") == 1
    assert store.ballot(session_id) == ("open", session_id, winner)
    assert store.snapshot()["total"] == 1


def test_concurrent_votes_and_close_agree_on_committed_counts(store):
    store.initialize()
    store.set_state("open")
    sessions = [store.ballot(None)[1] for _ in range(8)]
    start = Barrier(len(sessions) + 1, timeout=5)

    def vote(session_id):
        start.wait()
        try:
            assert store.vote(session_id, "edge")
            return "edge"
        except SubmissionRejected as error:
            return str(error)

    def close():
        start.wait()
        # A separate instance represents the CLI opening the same database.
        other = PollStore(store.path)
        other.set_state("closed")
        return other.snapshot()

    with ThreadPoolExecutor(max_workers=len(sessions) + 1) as pool:
        closer = pool.submit(close)
        outcomes = list(pool.map(vote, sessions))
    assert set(outcomes) <= {"edge", "poll_not_open"}
    assert closer.result() == store.snapshot()
    assert closer.result()["state"] == "closed"
    assert closer.result()["total"] == outcomes.count("edge")
    with pytest.raises(SubmissionRejected, match="poll_not_open"):
        store.vote(store.ballot(None)[1], "edge")


@pytest.mark.parametrize(
    ("configured", "host", "expected"),
    [
        (None, "10.0.0.8:8000", "https://10.0.0.8:8000/vote/"),
        (None, "[fd00::42]:8000", "https://[fd00::42]:8000/vote/"),
        ("http://classroom.lan:8000/", "ignored.lan", "http://classroom.lan:8000/vote/"),
    ],
)
def test_qr_encodes_only_the_absolute_vote_url(store, monkeypatch, configured, host, expected):
    seen = []
    generate = segno.make_qr

    def record_target(target):
        seen.append(target)
        return generate(target)

    monkeypatch.setattr(segno, "make_qr", record_target)
    with TestClient(create_app(store, configured), base_url="https://poll.example") as client:
        response = client.get(f"{QR}?url=https://ignored.example/", headers={"Host": host})
        questions = client.get(f"{QR}?entry=questions", headers={"Host": host})
    assert response.status_code == questions.status_code == 200
    assert response.headers["Content-Type"].startswith("image/svg+xml")
    assert "set-cookie" not in response.headers
    assert ElementTree.fromstring(response.content).tag == "{http://www.w3.org/2000/svg}svg"
    assert seen == [expected, f"{expected}#question"]


def test_qr_rejects_malformed_origins(store):
    for invalid in ("//example.test", "http://person@example.test", "http://example.test/path",
                    "https://example.test?", "https://example.test#fragment", "http://[:::]",
                    "http://host:0", "http://host:70000", "http://127.1", "http://.example.test"):
        with pytest.raises(ValueError, match="POLL_PUBLIC_ORIGIN"):
            create_app(store, invalid)
    with TestClient(create_app(store)) as client:
        assert client.get(QR, headers={"Host": "example.test/vote"}).status_code == 400


def test_cross_origin_is_only_enabled_for_configured_stats_reads(store):
    slides = "https://slides.example"
    with TestClient(create_app(store, slides_origin=slides)) as client:
        allowed = client.get(SNAPSHOT, headers={"Origin": slides})
        assert allowed.headers["Access-Control-Allow-Origin"] == slides
        assert "Origin" in allowed.headers["Vary"]
        assert "Access-Control-Allow-Credentials" not in allowed.headers
        foreign = client.get(SNAPSHOT, headers={"Origin": "https://other.example"})
        assert "Access-Control-Allow-Origin" not in foreign.headers
        assert "Origin" in foreign.headers["Vary"]
        assert "Access-Control-Allow-Origin" not in client.get(BALLOT, headers={"Origin": slides}).headers
        preflight = client.options(BALLOT, headers={"Origin": slides, "Access-Control-Request-Method": "POST"})
        assert "Access-Control-Allow-Origin" not in preflight.headers


def test_sse_initial_update_idle_ping_reconnect_and_disconnect(store, monkeypatch):
    monkeypatch.setattr(fastapi.routing, "_PING_INTERVAL", 0.15)
    store.initialize()
    _, session_id, _ = store.ballot(None)
    slides = b"https://slides.example"
    app = create_app(store, slides_origin=slides.decode())
    read_snapshot = store.snapshot
    reads = 0

    def counted_snapshot():
        nonlocal reads
        reads += 1
        return read_snapshot()

    monkeypatch.setattr(store, "snapshot", counted_snapshot)

    async def test_stream():
        async def connect():
            incoming = asyncio.Queue()
            sent = asyncio.Queue()
            await incoming.put({"type": "http.request", "body": b""})
            scope = {
                "type": "http",
                "asgi": {"version": "3.0", "spec_version": "2.3"},
                "http_version": "1.1",
                "method": "GET",
                "scheme": "http",
                "path": EVENTS,
                "query_string": b"",
                "headers": [(b"host", b"poll.example"), (b"origin", slides)],
            }
            task = asyncio.create_task(app(scope, incoming.get, sent.put))

            async def receive():
                return await asyncio.wait_for(sent.get(), timeout=3)

            async def disconnect():
                await incoming.put({"type": "http.disconnect"})
                await asyncio.wait_for(task, timeout=3)

            start = await receive()
            assert start["status"] == 200
            headers = dict(start["headers"])
            assert headers[b"content-type"].startswith(b"text/event-stream")
            assert headers[b"cache-control"] in {b"no-store", b"no-cache"}
            assert headers[b"access-control-allow-origin"] == slides
            assert b"Origin" in headers[b"vary"]
            assert b"access-control-allow-credentials" not in headers
            assert b"set-cookie" not in headers
            return receive, disconnect

        async def snapshot(receive):
            async with asyncio.timeout(3):
                while (body := (await receive())["body"]).startswith(b":"):
                    pass
            assert body.startswith(b"data: ") and body.endswith(b"\n\n")
            return json.loads(body.removeprefix(b"data: "))

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://poll.example") as client:
            auth = {"Authorization": f"Bearer {store.control_token()}"}
            client.cookies.set(SESSION_COOKIE, session_id)
            receive, disconnect = await connect()
            other, disconnect_other = await connect()
            try:
                assert await snapshot(receive) == await snapshot(other) == read_snapshot()
                # Stay idle across the old 750 ms database polling interval.
                for _ in range(7):
                    assert (await receive())["body"].startswith(b":")
                assert reads == 1, "idle SSE must not keep querying the database"

                assert (await client.post(CONTROL_PATH, json={"state": "open"}, headers=auth)).is_success
                assert await snapshot(receive) == await snapshot(other) == read_snapshot()
                assert reads == 2
                assert (await client.post(BALLOT, json={"option_id": "safari"})).is_success
                assert await snapshot(receive) == await snapshot(other) == read_snapshot()
                assert reads == 3

                # An identical retry and a rejected vote leave the result unchanged.
                assert (await client.post(BALLOT, json={"option_id": "safari"})).is_success
                assert (await client.post(BALLOT, json={"option_id": "edge"})).status_code == 409
                assert (await client.post(CONTROL_PATH, json={"state": "open"}, headers=auth)).is_success
                assert (await receive())["body"].startswith(b":")

                assert (await client.post(CONTROL_PATH, json={"state": "closed"}, headers=auth)).is_success
                assert await snapshot(receive) == await snapshot(other) == read_snapshot()
                assert reads == 4
            finally:
                await disconnect_other()
                await disconnect()

        receive, disconnect = await connect()
        try:
            assert await snapshot(receive) == read_snapshot()
            assert reads == 4
        finally:
            await disconnect()

    asyncio.run(test_stream())
