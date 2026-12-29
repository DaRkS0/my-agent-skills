#!/usr/bin/env python3
"""Serve plain HTML prototypes behind the review page. Needs only python3 and git.

    serve.py design/prototypes/checkout                         a folder
    serve.py origin/some-branch:design/prototypes/checkout-v2   a folder on a branch, no checkout needed

A folder is one prototype, or a set of them when its subfolders have their own index.html.
Only this computer can open the page, until its "Open on phone" button shares it with the network.
"""

import argparse
import functools
import html
import http.cookies
import http.server
import json
import pathlib
import re
import secrets
import signal
import socket
import socketserver
import subprocess
import sys
import tempfile
import threading
import urllib.parse

PAGE = pathlib.Path(__file__).resolve().parent.parent / "page"
MAX_BODY = 2_000_000  # bytes, far more than a long list of ratings


def export(source, into):
    """Copy a `ref:path` folder out of git and return where it landed."""
    ref, path = source.split(":", 1)
    path = path.strip("/")
    top = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True)
    if top.returncode:
        sys.exit(f"{source}: run this inside the git repository.")
    archive = subprocess.run(
        ["git", "archive", "--format=tar", ref, "--", path], cwd=top.stdout.strip(), capture_output=True
    )
    if archive.returncode:
        sys.exit(f"{source}: {archive.stderr.decode().strip()}\nIs the branch fetched? Try: git fetch origin")
    into.mkdir(parents=True)
    subprocess.run(["tar", "-x", "-C", str(into)], input=archive.stdout, check=True)
    return into / path


def title_of(page):
    found = re.search(r"<title>(.*?)</title>", page.read_text(encoding="utf-8"), re.S | re.I)
    return html.unescape(found.group(1)).strip() if found else page.parent.name


def find_prototypes(name, folder, skip):
    pages = [p for p in sorted(folder.glob("*/index.html")) if p.parent.name not in skip]
    if not pages and (folder / "index.html").is_file():
        pages = [folder / "index.html"]
    return [
        {
            "id": "/".join([name, *page.parent.relative_to(folder).parts]),
            "set": name,
            "title": title_of(page),
            "base": "/".join(["/p", name, *page.parent.relative_to(folder).parts, ""]),
        }
        for page in pages
    ]


def network_address():
    """This computer's address on the network it uses, or None. Nothing is sent."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
        try:
            probe.connect(("192.0.2.1", 9))
        except OSError:
            return None
        address = probe.getsockname()[0]
    return None if address.startswith("127.") else address


class Server(http.server.ThreadingHTTPServer):
    def server_bind(self):
        # The parent also looks up the host's name, which can hang for seconds on a home network.
        socketserver.TCPServer.server_bind(self)
        self.server_name, self.server_port = self.server_address[:2]

    def handle_error(self, request, client_address):
        # A phone that locks or leaves the Wi-Fi drops its connection. That is not worth a traceback.
        if not isinstance(sys.exc_info()[1], ConnectionError):
            super().handle_error(request, client_address)


class Review:
    """What this computer and the phone share: the prototypes, the ratings, and the network address."""

    def __init__(self, mounts, prototypes, port):
        self.mounts, self.prototypes, self.port = mounts, prototypes, port
        self.lock = threading.Lock()
        # A page that sees a new session knows the ratings here are gone and sends its own again.
        self.session, self.version, self.ratings = secrets.token_hex(8), 0, []
        self.view = {"n": 0}  # what the computer is showing. `n` goes up each time it moves
        self.network = self.url = None

    def state(self):
        return {"session": self.session, "version": self.version, "list": self.ratings, "view": self.view}

    def look(self, proto, route):
        with self.lock:
            self.view = {"n": self.view["n"] + 1, "proto": proto, "route": route}

    def replace(self, session, version, ratings):
        """Takes a new list only from a page that had seen the latest one, so no rating is overwritten."""
        with self.lock:
            fresh = (session, version) == (self.session, self.version)
            if fresh:
                self.version, self.ratings = version + 1, ratings
            return fresh, self.state()

    def share(self, on):
        """Opens or closes the page to the network. Returns why it could not be opened, or None."""
        with self.lock:
            address = network_address() if on else None
            if self.network and self.network.server_address[0] != address:
                self.network.shutdown()
                self.network.server_close()
                self.network = self.url = None
            if not on or self.network:
                return None
            if not address:
                return "no-network"
            code = secrets.token_urlsafe(12)
            try:
                self.network = Server((address, self.port), functools.partial(Handler, review=self, code=code))
            except OSError:
                return "port-in-use"
            self.url = f"http://{address}:{self.port}/k/{code}"
            threading.Thread(target=self.network.serve_forever, daemon=True).start()
            return None


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, review, code=None, **kwargs):
        # `code` is what a visitor from the network has to know. This computer needs none.
        self.review, self.code = review, code
        self.mounts = review.mounts
        super().__init__(*args, directory=str(PAGE), **kwargs)

    def translate_path(self, path):
        _, p, name, *rest = [*path.split("?")[0].split("#")[0].split("/"), "", "", ""]
        self.directory = str(PAGE)
        if p == "p" and name in self.mounts:
            self.directory = str(self.mounts[name])
            path = "/" + "/".join(rest).rstrip("/") + ("/" if path.split("?")[0].endswith("/") else "")
        return super().translate_path(path)

    def may_enter(self):
        """Lets in this computer, and a phone that opened the address with the code. Answers anyone else."""
        if self.code is None:
            return True
        cookie = f"review-{self.review.port}"
        if secrets.compare_digest(self.path.encode(), f"/k/{self.code}".encode()):
            self.send_response(303)
            self.send_header("Set-Cookie", f"{cookie}={self.code}; Path=/; HttpOnly; SameSite=Lax")
            self.send_header("Location", "/")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return False
        try:
            sent = http.cookies.SimpleCookie(self.headers.get("Cookie", "")).get(cookie)
        except http.cookies.CookieError:
            sent = None
        if sent and secrets.compare_digest(sent.value.encode(), self.code.encode()):
            return True
        self.send_error(403, "Scan the code on the computer again")
        return False

    def is_own(self, path):
        """Whether this computer asks for `path`, which a phone may not. The host is checked so another website can't pose as this page."""
        host = urllib.parse.urlsplit(f"//{self.headers.get('Host', '')}").hostname
        return self.path == path and self.code is None and host in ("localhost", "127.0.0.1")

    def answer(self, data, status=200):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_HEAD(self):
        if self.may_enter():
            super().do_HEAD()

    def do_GET(self):
        if not self.may_enter():
            return
        path, _, query = self.path.partition("?")
        if path == "/prototypes.json":
            self.answer(self.review.prototypes)
        elif path == "/ratings":
            state = self.review.state()
            if query == f"{state['session']}.{state['version']}.{state['view']['n']}":
                self.send_response(204)  # the page already has this list
                self.end_headers()
            else:
                self.answer({**state, "remote": self.code is not None})
        elif self.is_own("/share"):
            self.answer({"url": self.review.url})
        else:
            super().do_GET()

    def do_POST(self):
        if not self.may_enter():
            return
        # Another website can't send this type here without asking first, and it is never told yes.
        if self.headers.get_content_type() != "application/json":
            return self.send_error(415)
        try:
            size = int(self.headers.get("Content-Length", ""))
            if not 0 <= size <= MAX_BODY:
                return self.send_error(413)
            sent = json.loads(self.rfile.read(size))
            if self.path == "/ratings":
                session, version, ratings = sent["session"], sent["version"], sent["list"]
                if not isinstance(ratings, list) or not all(isinstance(r, dict) for r in ratings):
                    return self.send_error(400)
            elif self.is_own("/share"):
                on = sent["on"] is True
            elif self.is_own("/view"):
                proto, route = sent["proto"], sent["route"]
                if not isinstance(proto, str) or not isinstance(route, str):
                    return self.send_error(400)
            else:
                return self.send_error(404)
        except (ValueError, KeyError, TypeError):
            return self.send_error(400)
        if self.path == "/ratings":
            fresh, state = self.review.replace(session, version, ratings)
            self.answer({**state, "remote": self.code is not None}, 200 if fresh else 409)
        elif self.path == "/view":
            self.review.look(proto, route)
            self.answer({})
        else:
            error = self.review.share(on)
            self.answer({"url": self.review.url, "error": error})

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("sources", nargs="+", metavar="folder | ref:folder")
    parser.add_argument("--port", type=int, default=8790)
    parser.add_argument("--skip", action="append", default=[], help="subfolder that is not a prototype")
    args = parser.parse_args()
    # However it is stopped, leave through here so the exported copies are deleted.
    for stop in (signal.SIGINT, signal.SIGTERM):
        signal.signal(stop, signal.default_int_handler)

    with tempfile.TemporaryDirectory(prefix="prototype-review-") as temp:
        mounts, prototypes = {}, []
        for source in args.sources:
            local = pathlib.Path(source)
            if not local.is_dir() and ":" in source:
                local = export(source, pathlib.Path(temp) / str(len(mounts)))
            folder = local.resolve()
            if not folder.is_dir():
                sys.exit(f"{source}: no such folder.")
            if folder.name in mounts:
                sys.exit(f"Two folders are called {folder.name}. Ratings are saved by that name, so rename one.")
            found = find_prototypes(folder.name, folder, args.skip)
            if not found:
                sys.exit(f"{source}: no index.html in it or in its subfolders.")
            mounts[folder.name] = folder
            prototypes += found

        review = Review(mounts, prototypes, args.port)
        try:
            server = Server(("127.0.0.1", args.port), functools.partial(Handler, review=review))
        except OSError:
            # Never move to another port by itself: the browser keeps ratings per port.
            sys.exit(
                f"Port {args.port} is in use, maybe by a review that is still open. Stop that one, or pass "
                "--port. Ratings are kept per port, so another port starts with an empty list."
            )
        print(f"Review page: http://localhost:{args.port}/  ({len(prototypes)} prototypes)\nStop with Ctrl+C.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
