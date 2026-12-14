"""Restricted Mac demo. Run with python3 scripts/try_agent/server.py."""
import collections
import hashlib
import http.client
import json
import re
import secrets
import subprocess
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote

from knowledge import LIMITS, MAX_BYTES, MAX_PAGES, ROOT, WORKER, example, native, public_url, read_file, website

PORT = 18783
ORIGINS = {"http://localhost:8081", "http://127.0.0.1:8081", "http://[::1]:8081"}
LIMIT = LIMITS["questions"]
TTL = LIMITS["sessionHours"] * 3600
SESSIONS = {}
LOCK = threading.RLock()
SLOTS = threading.BoundedSemaphore(2)
REQUESTS = collections.deque()
CREATIONS = collections.deque()
EVENTS = collections.Counter()
UI_EVENTS = {"page_visit", "select_file", "select_website", "activate_click", "conversation_started", "limit_reached"}


class Problem(Exception):
    def __init__(self, message, status=400):
        self.status = status
        super().__init__(message)


def trim(now):
    with LOCK:
        for key in list(SESSIONS):
            if SESSIONS[key]["expires"] <= now:
                SESSIONS.pop(key)
        for items, window in ((REQUESTS, 60), (CREATIONS, 3600)):
            while items and items[0] <= now - window:
                items.popleft()


def cleanup():
    while True:
        time.sleep(30)
        trim(time.time())


def describe(session):
    return {"sources": [{k: s[k] for k in ("id", "name", "kind")} | {"pages": len(s.get("pages", []))}
                        for s in session["sources"]],
            "turns": session["turns"], "suggestions": session["suggestions"],
            "remaining": LIMIT - len(session["turns"]), "expires": session["expires"]}


def excerpts(sources, question):
    words = set(re.findall(r"[\w.-]{3,}", question.lower())) - {"the", "and", "what", "does", "for", "can", "have"}
    selection = []
    for s in sources:
        pages = s.get("pages") or [{"url": "", "text": s["text"]}]
        pieces = []
        for p in pages:
            content = p["text"]
            for start in range(0, len(content), 600):
                excerpt = content[max(0, start - 90):start + 600]
                score = sum(1 for word in words if word in excerpt.lower())
                pieces.append((score, p["url"], excerpt))
        for _, url, piece in sorted(pieces, key=lambda x: -x[0])[:3]:
            selection.append((s, url, piece))
    return selection


def clean(text):
    return " ".join(text.lower().split())


def chat(session, payload):
    question = payload.get("question")
    ident = payload.get("id")
    if not isinstance(question, str) or not 1 <= len(question.strip()) <= 500 or not isinstance(ident, str) or not re.fullmatch(r"[\w-]{8,80}", ident):
        raise Problem("Enter a question of up to 500 characters.")
    turns = session["turns"]
    if any(turn["id"] == ident for turn in turns):
        return
    if len(turns) >= LIMIT:
        raise Problem("Your preview question allowance is complete.", 429)
    if not session["sources"]:
        raise Problem("Add a readable source first.")
    if session["model_attempts"] >= 18:
        raise Problem("This session has reached its processing limit.", 429)
    session["model_attempts"] += 1
    history = [{"question": t["question"], "answer": t["reply"][:450]} for t in turns[-2:]]
    context = excerpts(session["sources"], question + " " + " ".join(t["question"] for t in history))
    material = [{"source": s["name"], "excerpt": p} for s, _, p in context]
    result = native("answer", json.dumps({"source_material": material, "recent_conversation": history, "customer_question": question}).encode())
    quotes = [clean(q) for q in result["evidence"] if isinstance(q, str) and len(q.strip()) >= 4]
    citations = []
    cited_text = []
    for source, url, passage in context:
        if not any(q in clean(passage) for q in quotes):
            continue
        cited_text.append(passage)
        if any(c["id"] == source["id"] for c in citations):
            continue
        links = source.get("links", [])
        link = next((href for href in links if href in passage), links[0] if len(links) == 1 else "")
        citations.append({"id": source["id"], "name": source["name"], "url": url or link,
                          "picture": bool(source.get("picture")), "catalogue": bool(source.get("catalogue"))})
    reply = result["reply"].strip()[:2400]
    nums = lambda txt: set(re.findall(r"\d+(?:[.,]\d+)*", txt))
    if not reply:
        raise Problem("The model returned an empty response. Please try again.", 503)
    # Keep factual quantities tied to input and require source support for factual answers.
    if not citations or not nums(reply) <= nums(" ".join(cited_text) + question):
        reply = "I couldn’t verify that from the sources you added. Could you share the relevant specification or ask about a product listed in your knowledge?"
        citations = []
    # A request to see an attachment can be fulfilled directly from source metadata.
    # Never guess which document the visitor means when multiple matches exist.
    wanted = None
    if re.search(r"\b(show|share|view|see|send|open|download)\b", question, re.I):
        for key, pattern in (("picture", "image|picture|diagram|photo"), ("catalogue", "catalogue|catalog|pdf"), ("links", "link|website|url")):
            if re.search(r"\b(" + pattern + r")s?\b", question, re.I):
                wanted = key
                break
    if wanted:
        matches = [s for s in session["sources"] if s.get(wanted) and
                   (not citations or any(c["id"] == s["id"] for c in citations))]
        if len(matches) == 1:
            s = matches[0]
            link = s["links"][0] if len(s.get("links", [])) == 1 else ""
            if wanted != "links" or link:
                citations = [{"id": s["id"], "name": s["name"], "url": link, "picture": bool(s.get("picture")),
                              "catalogue": bool(s.get("catalogue")), "showPicture": wanted == "picture"}]
                if not quotes or not cited_text:
                    reply = "Here is the requested source from your preview knowledge."
    turns.append({"id": ident, "question": question.strip(), "reply": reply, "citations": citations})


def add_source(session, data, kind, name):
    if len(session["turns"]) >= LIMIT:
        raise Problem("Your preview question allowance is complete.", 429)
    sources = session["sources"]
    digest = hashlib.sha256(kind.encode() + data).hexdigest()
    if any(s["digest"] == digest for s in sources):
        return
    if len(sources) >= LIMITS["sources"] or session["bytes"] + len(data) > MAX_BYTES:
        raise Problem(f"Use up to {LIMITS['sources']} sources and {LIMITS['uploadMiB']} MB in total.")
    if session["attempts"] >= 12:
        raise Problem("This session has reached its source processing limit.", 429)
    session["attempts"] += 1
    if kind == "website":
        remaining = MAX_PAGES - sum(len(s.get("pages", [])) for s in sources)
        if remaining <= 0:
            raise Problem(f"This preview already contains {MAX_PAGES} website pages.")
        source = website(data.decode(), remaining)
    elif kind == "example":
        source = example()
    elif kind == "file":
        source = read_file(name, data)
    else:
        raise Problem("Unknown source type.")
    if len(source["text"].strip()) < 15:
        raise Problem("No readable text was found. Try a text-based catalogue or a labelled image.")
    if not source.get("links"):
        links = []
        for link in re.findall(r"https://[^\s<>\]\)]+", source["text"])[:10]:
            try:
                public_url(link)
                links.append(link)
            except ValueError:
                continue
        source["links"] = links
    if sum(len(source.get(k) or "") for k in ("picture", "catalogue")) > 16_000_000:
        raise Problem("The document preview is too large. Try fewer pages.")
    source.update(id=secrets.token_urlsafe(12), digest=digest, size=len(data))
    sources.append(source)
    session["bytes"] += len(data)
    session["suggestions"] = []


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass  # Never log request headers, user content or source names.

    def respond(self, status, value):
        body = json.dumps(value).encode()
        self.send_response(status)
        if self.headers.get("Origin") in ORIGINS:
            self.send_header("Access-Control-Allow-Origin", self.headers["Origin"])
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Preview-Session, X-Preview-Name, X-Preview-Kind")
        self.send_header("X-Robots-Tag", "noindex, nofollow")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.respond(200, {})

    def do_POST(self):
        try:
            if self.headers.get("Host") not in (f"127.0.0.1:{PORT}", f"localhost:{PORT}") or self.headers.get("Origin") not in ORIGINS:
                raise Problem("Available only in the local Antbuildz preview.", 403)
            now = time.time()
            trim(now)
            with LOCK:
                if len(REQUESTS) >= 210:
                    raise Problem("The preview is busy. Try again in a minute.", 429)
                REQUESTS.append(now)
            length = int(self.headers.get("Content-Length", "-1"))
            maximum = MAX_BYTES if self.path == "/source" else 4096
            if length < 0 or length > maximum:
                raise Problem("This request exceeds the preview size limit.", 413)
            if not SLOTS.acquire(False):
                raise Problem("Both preview workers are busy. Please try again.", 429)
            try:
                self.connection.settimeout(15)
                data = self.rfile.read(length)
                if len(data) != length:
                    raise Problem("Upload incomplete. Select the source again.")
                result = self.action(data, now)
            finally:
                SLOTS.release()
            self.respond(200, result)
        except Problem as exc:
            self.respond(exc.status, {"error": str(exc)})
        except (ValueError, UnicodeError) as exc:
            # Known recovery messages only. Parser and decoder errors can contain user text.
            msg = str(exc)
            self.respond(422, {"error": msg if msg.startswith(("Use ", "The website", "This ", "Only public", "Export ", "Choose ", "The on-device", "No readable")) else "This source could not be processed. Check the format or choose another source."})
        except (OSError, http.client.HTTPException):
            self.respond(422, {"error": "The source could not be reached. Check the final public HTTPS URL and try again."})
        except Exception:
            self.respond(422, {"error": "The preview could not read this request. Try a different source or retry."})

    def action(self, data, now):
        if self.path == "/session":
            with LOCK:
                if len(CREATIONS) >= 24 or len(SESSIONS) >= 24:
                    raise Problem("The demo has reached its session limit. Try again later.", 429)
                token = secrets.token_urlsafe(32)
                session = dict(sources=[], turns=[], suggestions=[], attempts=0, bytes=0, model_attempts=0,
                               expires=now + TTL, lock=threading.Lock())
                SESSIONS[token] = session
                CREATIONS.append(now)
                return {"token": token, **describe(session)}
        if self.path == "/event":
            event = json.loads(data).get("event")
            if event in UI_EVENTS:
                EVENTS[event] += 1
            return {}
        session = SESSIONS.get(self.headers.get("X-Preview-Session", ""))
        if not session or session["expires"] <= time.time():
            raise Problem("Your preview has expired. Start a fresh preview to add your sources again.", 410)
        if not session["lock"].acquire(False):
            raise Problem("Another request is finishing in this preview. Please retry shortly.", 409)
        started = time.monotonic()
        try:
            payload = {} if self.path == "/source" else json.loads(data or b"{}")
            if self.path == "/source":
                EVENTS["ingestion_started"] += 1
                try:
                    name = unquote(self.headers.get("X-Preview-Name", "Document"))[:160]
                    add_source(session, data, self.headers.get("X-Preview-Kind", ""), name)
                except Exception:
                    EVENTS["ingestion_failed"] += 1
                    raise
                EVENTS["ingestion_succeeded"] += 1
            elif self.path == "/remove":
                target = next((s for s in session["sources"] if s["id"] == payload.get("id")), None)
                if target:
                    session["sources"].remove(target)
                    session["bytes"] -= target["size"]
                    session["suggestions"] = []
                    for turn in session["turns"]:
                        turn["citations"] = [c for c in turn["citations"] if c["id"] != target["id"]]
            elif self.path == "/suggest" and session["sources"] and not session["suggestions"]:
                if session["model_attempts"] >= 18:
                    raise Problem("This session has reached its processing limit.", 429)
                session["model_attempts"] += 1
                material = [(s["name"], s["text"][:1400]) for s in session["sources"]]
                session["suggestions"] = native("suggest", json.dumps(material).encode())["questions"]
            elif self.path == "/question":
                EVENTS["question_submitted"] += 1
                chat(session, payload)
            elif self.path == "/asset":
                src = next((s for s in session["sources"] if s["id"] == payload.get("id")), {})
                kind = payload.get("kind")
                if not src or kind not in ("catalogue", "picture", "text") or not src.get(kind):
                    raise Problem("This source is no longer available.", 404)
                return {"data": src[kind]}
            elif self.path not in ("/state", "/suggest"):
                raise Problem("Unknown preview operation.", 404)
            return describe(session)
        finally:
            if self.path in ("/source", "/suggest", "/question"):
                EVENTS[self.path + "_milliseconds"] += round((time.monotonic() - started) * 1000)
            session["lock"].release()


if __name__ == "__main__":
    WORKER.parent.mkdir(parents=True, exist_ok=True)
    source = ROOT / "scripts/try_agent/PreviewModel.swift"
    if not WORKER.exists() or WORKER.stat().st_mtime < source.stat().st_mtime:
        subprocess.run(["swiftc", "-parse-as-library", str(source), "-o", str(WORKER)], check=True)
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    threading.Thread(target=cleanup, daemon=True).start()
    print(f"Try Your AI Agent demo ready on loopback port {PORT}", flush=True)
    server.serve_forever()
