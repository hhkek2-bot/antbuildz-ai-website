"""Bounded readers for the loopback-only knowledge preview."""
import base64
import csv
import http.client
import io
import ipaddress
import json
import re
import socket
import ssl
import subprocess
import time
import zipfile
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urldefrag, urljoin, urlsplit
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree as ET

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
WORKER = ROOT / "tmp/try-agent/native"
LIMITS = json.loads((ROOT / "lib/try-agent-limits.json").read_text())
MAX_BYTES = LIMITS["uploadMiB"] * 1024 * 1024
MAX_TEXT = 120_000
MAX_PAGES = LIMITS["webPages"]
AGENT = "AntbuildzPreview"


def native(mode, data):
    try:
        proc = subprocess.run([WORKER, mode], input=data, capture_output=True, timeout=45)
        if proc.returncode == 0:
            return json.loads(proc.stdout)
    except (OSError, ValueError, subprocess.TimeoutExpired):
        pass
    if mode in ("suggest", "answer"):
        raise ValueError("The on-device model could not complete this request. Please try again.")
    raise ValueError("This document could not be read. Try a text export or a smaller file.")


def public_url(value):
    url = urlsplit(value)
    if (len(value) > 1800 or url.scheme != "https" or not url.hostname or url.username is not None
            or url.password is not None or url.port not in (None, 443) or not url.hostname.isascii()
            or "." not in url.hostname or re.search(r"[\s\\\x00-\x1f]", value)):
        raise ValueError("Use the full HTTPS address of a public page.")
    return url


def fetch_page(value, deadline):
    url = public_url(value)
    addresses = socket.getaddrinfo(url.hostname, 443, type=socket.SOCK_STREAM)
    ips = [ipaddress.ip_address(entry[4][0]) for entry in addresses]
    if not ips or any(not ip.is_global or ip.is_multicast or getattr(ip, "ipv4_mapped", None) for ip in ips):
        raise ValueError("Only public website addresses can be read.")
    # Connect to the validated IP. Preserve the hostname for TLS verification and HTTP.
    remaining = min(6, deadline - time.monotonic())
    if remaining <= 0:
        raise ValueError("The website took too long to respond.")
    conn = http.client.HTTPSConnection(url.hostname, timeout=remaining)
    try:
        with socket.create_connection((str(ips[0]), 443), timeout=remaining) as sock:
            conn.sock = ssl.create_default_context().wrap_socket(sock, server_hostname=url.hostname)
            target = (url.path or "/") + ("?" + url.query if url.query else "")
            conn.request("GET", target, headers={"User-Agent": AGENT, "Accept-Encoding": "identity"})
            rsp = conn.getresponse()
            if 300 <= rsp.status < 400:
                raise ValueError("Use the final page address. This website redirects the reader.")
            if rsp.getheader("Content-Encoding", "identity").lower() != "identity":
                raise ValueError("The website requires a compressed response.")
            chunks = bytearray()
            while True:
                if time.monotonic() >= deadline:
                    raise ValueError("The website took too long to respond.")
                chunk = rsp.read1(32_768)
                if not chunk:
                    break
                chunks.extend(chunk)
                if len(chunks) > 1_500_000:
                    raise ValueError("This page is too large. Try a single product page.")
            return rsp.status, rsp.getheader("Content-Type", "").lower(), chunks.decode("utf-8", "replace")
    finally:
        conn.close()


class PageText(HTMLParser):
    hidden = {"script", "style", "svg", "nav", "footer", "form", "noscript", "header", "template"}

    def __init__(self):
        super().__init__()
        self.depth = 0
        self.parts = []
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag in self.hidden:
            self.depth += 1
        if not self.depth:
            if tag == "a" and dict(attrs).get("href"):
                self.links.append(dict(attrs)["href"])
            if tag in ("p", "tr", "li", "br", "div", "h1", "h2", "h3"):
                self.parts.append("\n")

    def handle_endtag(self, tag):
        if tag in self.hidden:
            self.depth = max(0, self.depth - 1)

    def handle_data(self, data):
        if not self.depth:
            self.parts.append(data.strip() + " ")


def website(value, page_limit=MAX_PAGES):
    start = public_url(value)
    origin = "https://" + start.netloc
    deadline = time.monotonic() + 25
    status, _, rules = fetch_page(origin + "/robots.txt", deadline)
    if status != 404 and status != 410 and status != 200:
        raise ValueError("The website did not grant access to its crawling rules.")
    # The standard parser does not implement wildcard / end-anchor path matching.
    # Decline ambiguous rules rather than silently reading a restricted path.
    if status == 200 and any(re.search(r"^\s*(allow|disallow)\s*:.*[\*$]", line.split("#", 1)[0], re.I) for line in rules.splitlines()):
        raise ValueError("The website uses crawling restrictions this preview cannot evaluate.")
    robots = RobotFileParser()
    robots.parse(rules.splitlines() if status == 200 else [])
    delay = robots.crawl_delay(AGENT)
    rate = robots.request_rate(AGENT)
    if delay or rate:
        pause = max(delay or 0, rate.seconds / max(1, rate.requests) if rate else 0)
        if pause > 5:
            raise ValueError("The website requests a longer crawl interval than this preview supports.")
        time.sleep(pause)
    queue = [urldefrag(value)[0]]
    seen = set()
    pages = []
    while queue and len(seen) < page_limit and time.monotonic() < deadline:
        address = queue.pop(0)
        if address in seen:
            continue
        seen.add(address)
        if not robots.can_fetch(AGENT, address):
            if not pages:
                raise ValueError("The website’s crawling rules restrict this page.")
            continue
        try:
            status, mime, body = fetch_page(address, deadline)
            if status != 200 or not any(t in mime for t in ["text/html", "text/plain"]):
                raise ValueError("This address did not return a readable public page.")
            parser = PageText()
            if "html" in mime:
                parser.feed(body)
                body = "".join(parser.parts)
            clean = "\n".join(" ".join(x.split()) for x in body.splitlines() if x.strip())
            if len(clean) < 25:
                raise ValueError("No readable product information was found on this page.")
            pages.append((address, clean[:24000]))
            # Conservative discovery, limited to static pages on the submitted host.
            if not robots.crawl_delay(AGENT) and not robots.request_rate(AGENT):
                for href in parser.links[:150]:
                    link = urldefrag(urljoin(address, href))[0]
                    u = urlsplit(link)
                    if u.scheme == "https" and u.netloc == start.netloc and not u.query and Path(u.path).suffix in ("", ".html", ".htm") and link not in seen and link not in queue:
                        queue.append(link)
        except (ValueError, OSError, http.client.HTTPException):
            if not pages:
                raise
    return {"name": start.hostname, "kind": "Website", "text": "\n".join(p[1] for p in pages),
            "pages": [{"url": u, "text": t} for u, t in pages], "links": [p[0] for p in pages]}


def read_xml(archive, name):
    data = archive.read(name)
    if b"<!" in data or b"\x00" in data:
        raise ValueError("This Office XML format is unsupported.")
    return ET.fromstring(data)


def office(data, ext):
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        items = archive.infolist()
        if (len(items) > 500 or sum(i.file_size for i in items) > 24_000_000
                or any(i.flag_bits & 1 or i.file_size > 8_000_000 or i.file_size > max(100000, 160*i.compress_size)
                       or re.search(r"(vbaproject|activex|embeddings/|externalLinks/)", i.filename, re.I) for i in items)):
            raise ValueError("Export a smaller, macro-free Office document.")
        if ext == "docx":
            xml = read_xml(archive, "word/document.xml")
            return "\n".join("".join(t.text or "" for t in p.iterfind(".//{*}t")) for p in xml.iterfind(".//{*}p"))
        strings = []
        if "xl/sharedStrings.xml" in archive.namelist():
            strings = ["".join(t.text or "" for t in item.iterfind(".//{*}t")) for item in read_xml(archive, "xl/sharedStrings.xml")]
        sheets = [f for f in archive.namelist() if re.fullmatch(r"xl/worksheets/sheet\d+\.xml", f)]
        if len(sheets) > 12:
            raise ValueError("Export up to 12 worksheets per file.")
        tables = []
        for sheet in sorted(sheets):
            lines = []
            for row in read_xml(archive, sheet).iterfind(".//{*}row"):
                cells = {}
                for cell in row.findall("{*}c"):
                    col = re.sub(r"[0-9]", "", cell.get("r", ""))
                    val = cell.findtext("{*}v", "")
                    if cell.get("t") == "s":
                        val = strings[int(val)]
                    elif cell.get("t") == "inlineStr":
                        val = "".join(t.text or "" for t in cell.iterfind(".//{*}t"))
                    cells[col] = val
                if cells:
                    lines.append(cells)
            if lines:
                header = lines[0]
                tables.extend(" | ".join(f"{header.get(k) or k}: {v}" for k,v in row.items()) for row in lines[1:] or lines)
        return "\n".join(tables)


def read_file(name, data):
    ext = name.rsplit(".", 1)[-1].lower()
    item = {"name": name, "kind": ext.upper()}
    if ext in ("txt", "csv", "md"):
        text = data.decode("utf-8-sig")
        if re.search(r"[\x00-\x08\x0e-\x1f]", text):
            raise ValueError("Use a UTF-8 text file.")
        if ext == "csv":
            rows = csv.reader(io.StringIO(text))
            header = next(rows, [])
            text = "\n".join(" | ".join(f"{k}: {v}" for k,v in zip(header, row)) for row in rows)
    elif ext in ("docx", "xlsx"):
        text = office(data, ext)
    elif ext == "pdf" and data.startswith(b"%PDF-"):
        pdf = native("pdf", data)
        text = pdf["text"]
        item["picture"] = pdf["picture"]
        item["catalogue"] = pdf.get("catalogue")
    elif ext in ("png", "jpg", "jpeg"):
        with Image.open(io.BytesIO(data)) as img:
            if img.format not in ("PNG", "JPEG") or img.width * img.height > 12_000_000:
                raise ValueError("Use a PNG or JPEG image under 12 megapixels.")
            img.thumbnail((1800, 1800))
            out = io.BytesIO()
            img.convert("RGB").save(out, format="JPEG", quality=85)
        text = native("image", out.getvalue())["text"]
        item["picture"] = base64.b64encode(out.getvalue()).decode()
    else:
        raise ValueError("Choose a supported file format.")
    return {**item, "text": text[:MAX_TEXT]}


def example():
    turns = json.loads((ROOT / "app/home-boomlift-turns.json").read_text())
    diagram = ROOT / "public/images/home-jlg-1250ajp-reach.png"
    with Image.open(diagram) as img:
        img.thumbnail((1000, 1000))
        out = io.BytesIO()
        img.convert("RGB").save(out, "JPEG")
    return {"name": "JLG 1250AJP specification sheet", "kind": "Example", "picture": base64.b64encode(out.getvalue()).decode(),
            "text": "JLG 1250AJP articulating boom lift\nIncluded illustration: JLG 1250AJP reach diagram.\n" + "\n".join(" | ".join(r) for r in turns[1]["rows"])}
