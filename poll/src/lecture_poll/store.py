import os
import sqlite3
from contextlib import closing
from pathlib import Path
from secrets import token_urlsafe

QUESTION = "你平时最常使用哪个浏览器？"
OPTIONS = {
    "chrome": "Chrome",
    "edge": "Edge",
    "safari": "Safari",
    "firefox": "Firefox",
    "other": "其他",
}


class SubmissionRejected(Exception):
    pass


class PollStore:
    def __init__(self, path: Path):
        self.path = path.absolute()

    @classmethod
    def from_env(cls):
        return cls(Path(os.environ.get("POLL_DB") or "data/poll.sqlite3").expanduser())

    def _connect(self):
        return sqlite3.connect(self.path, timeout=5, isolation_level=None)

    def initialize(self):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with closing(self._connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            db.execute("""
                CREATE TABLE IF NOT EXISTS poll (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    state TEXT NOT NULL CHECK (state IN ('waiting', 'open', 'closed'))
                )
                """)
            db.execute("INSERT OR IGNORE INTO poll (id, state) VALUES (1, 'waiting')")
            db.execute("""
                CREATE TABLE IF NOT EXISTS poll_control (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    token TEXT NOT NULL
                )
                """)
            db.execute("INSERT OR IGNORE INTO poll_control (id, token) VALUES (1, ?)", (token_urlsafe(32),))
            db.execute("""
                CREATE TABLE IF NOT EXISTS ballot (
                    session_id TEXT NOT NULL PRIMARY KEY,
                    option_id TEXT
                )
                """)
            db.execute("""
                CREATE TABLE IF NOT EXISTS question (
                    id INTEGER PRIMARY KEY,
                    text TEXT NOT NULL CHECK (length(text) BETWEEN 1 AND 300)
                )
                """)
            db.execute("""
                CREATE TABLE IF NOT EXISTS question_allowance (
                    session_id TEXT NOT NULL PRIMARY KEY,
                    used INTEGER NOT NULL CHECK (used BETWEEN 1 AND 3)
                )
                """)

    def ballot(self, session_id: str | None):
        with closing(self._connect()) as db, db:
            state, known_id, voted_for = db.execute(
                """
                SELECT poll.state, ballot.session_id, ballot.option_id
                FROM poll LEFT JOIN ballot ON ballot.session_id = ? WHERE poll.id = 1
                """,
                (session_id,),
            ).fetchone()
            if known_id is not None:
                return state, known_id, voted_for

            db.execute("BEGIN IMMEDIATE")
            while True:
                new_id = token_urlsafe(32)
                if db.execute(
                    "INSERT OR IGNORE INTO ballot (session_id) VALUES (?)", (new_id,)
                ).rowcount:
                    return self._state(db), new_id, None

    def vote(self, session_id: str | None, option_id: str) -> bool:
        if option_id not in OPTIONS:
            raise SubmissionRejected("invalid_option")
        if session_id is None:
            raise SubmissionRejected("session_required")

        # Close/open and voting acquire the same writer lock before reading state.
        with closing(self._connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute(
                "SELECT option_id FROM ballot WHERE session_id = ?", (session_id,)
            ).fetchone()
            if row is None:
                raise SubmissionRejected("session_required")
            if row[0] == option_id:
                return False
            if row[0] is not None:
                raise SubmissionRejected("already_voted")
            if self._state(db) != "open":
                raise SubmissionRejected("poll_not_open")
            db.execute(
                "UPDATE ballot SET option_id = ? WHERE session_id = ?",
                (option_id, session_id),
            )
        return True  # The commit succeeded before announcing the vote.

    def submit_question(self, session_id: str | None, text: str):
        with closing(self._connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            if db.execute(
                "SELECT 1 FROM ballot WHERE session_id = ?", (session_id,)
            ).fetchone() is None:
                raise SubmissionRejected("session_required")
            quota = db.execute("""
                INSERT INTO question_allowance (session_id, used) VALUES (?, 1)
                ON CONFLICT (session_id) DO UPDATE SET used = used + 1 WHERE used < 3
                """, (session_id,))
            if quota.rowcount == 0:
                raise SubmissionRejected("question_limit")
            # Store text separately so the presenter cannot link it to a ballot.
            db.execute("INSERT INTO question (text) VALUES (?)", (text,))

    def questions(self):
        with closing(self._connect()) as db:
            return db.execute("SELECT id, text FROM question ORDER BY id").fetchall()

    def control_token(self) -> str:
        with closing(self._connect()) as db:
            return db.execute("SELECT token FROM poll_control WHERE id = 1").fetchone()[0]

    def set_state(self, state: str) -> bool:
        with closing(self._connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            return bool(db.execute("UPDATE poll SET state = ? WHERE id = 1 AND state != ?", (state, state)).rowcount)

    def snapshot(self):
        with closing(self._connect()) as db, db:
            db.execute("BEGIN")  # State and totals must describe the same database snapshot.
            state = self._state(db)
            counts = dict(db.execute(
                "SELECT option_id, COUNT(*) FROM ballot WHERE option_id IS NOT NULL GROUP BY option_id"
            ))
        return {
            "question": QUESTION,
            "state": state,
            "options": [
                {"id": option_id, "label": label, "count": counts.get(option_id, 0)}
                for option_id, label in OPTIONS.items()
            ],
            "total": sum(counts.values()),
        }

    @staticmethod
    def _state(db: sqlite3.Connection) -> str:
        return db.execute("SELECT state FROM poll WHERE id = 1").fetchone()[0]
