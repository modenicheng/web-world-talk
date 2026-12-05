import argparse
import sys

from .store import PollStore


def main() -> None:
    parser = argparse.ArgumentParser(description="Control the lecture poll locally.")
    parser.add_argument("command", choices=("status", "open", "close", "questions"))
    command = parser.parse_args().command

    store = PollStore.from_env()
    store.initialize()
    if command == "questions":
        encoding = sys.stdout.encoding or "utf-8"
        for number, text in store.questions():
            plain = " ".join("".join(c if c.isprintable() else " " for c in text).split())
            printable = plain.encode(encoding, errors="backslashreplace").decode(encoding)
            print(f"{number}. {printable}")
        return
    if command != "status":
        store.set_state("closed" if command == "close" else "open")
    snapshot = store.snapshot()
    print(f"{snapshot['state']} ({snapshot['total']} votes)")
