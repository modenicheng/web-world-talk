import argparse
import json
import sys
from urllib.error import URLError
from urllib.request import ProxyHandler, Request, build_opener

from .store import PollStore


def main() -> None:
    parser = argparse.ArgumentParser(description="Control the lecture poll locally.")
    parser.add_argument("command", choices=("status", "open", "close", "questions"))
    parser.add_argument("--port", type=int, default=8766, help="Local FastAPI port for open and close")
    args = parser.parse_args()
    command = args.command

    store = PollStore.from_env()
    store.initialize()
    if command in ("open", "close"):
        try:
            change_state(store, "open" if command == "open" else "closed", args.port)
        except (URLError, TimeoutError) as error:
            parser.exit(1, f"Could not change poll state: {error}\n")
    if command == "questions":
        encoding = sys.stdout.encoding or "utf-8"
        for number, text in store.questions():
            plain = " ".join("".join(c if c.isprintable() else " " for c in text).split())
            printable = plain.encode(encoding, errors="backslashreplace").decode(encoding)
            print(f"{number}. {printable}")
        return
    snapshot = store.snapshot()
    print(f"{snapshot['state']} ({snapshot['total']} votes)")


def change_state(store: PollStore, state: str, port: int) -> None:
    request = Request(
        f"http://127.0.0.1:{port}/control/poll/state",
        data=json.dumps({"state": state}).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {store.control_token()}"},
    )
    with build_opener(ProxyHandler({})).open(request, timeout=5):
        pass
