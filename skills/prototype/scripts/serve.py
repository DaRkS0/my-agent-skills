#!/usr/bin/env python3
"""Serve plain HTML prototypes behind the review page. Needs only python3 and git.

    serve.py design/prototypes/checkout                         a folder
    serve.py origin/some-branch:design/prototypes/checkout-v2   a folder on a branch, no checkout needed

A folder is one prototype, or a set of them when its subfolders have their own index.html.
"""

import argparse
import functools
import html
import http.server
import json
import pathlib
import re
import signal
import subprocess
import sys
import tempfile

PAGE = pathlib.Path(__file__).resolve().parent.parent / "page"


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


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, mounts, prototypes, **kwargs):
        self.mounts, self.prototypes = mounts, prototypes
        super().__init__(*args, directory=str(PAGE), **kwargs)

    def translate_path(self, path):
        _, p, name, *rest = [*path.split("?")[0].split("#")[0].split("/"), "", "", ""]
        self.directory = str(PAGE)
        if p == "p" and name in self.mounts:
            self.directory = str(self.mounts[name])
            path = "/" + "/".join(rest).rstrip("/") + ("/" if path.split("?")[0].endswith("/") else "")
        return super().translate_path(path)

    def do_GET(self):
        if self.path != "/prototypes.json":
            return super().do_GET()
        body = json.dumps(self.prototypes).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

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

        handler = functools.partial(Handler, mounts=mounts, prototypes=prototypes)
        try:
            server = http.server.ThreadingHTTPServer(("127.0.0.1", args.port), handler)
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
