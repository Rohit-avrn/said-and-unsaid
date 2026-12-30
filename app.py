import time
from collections import defaultdict, deque

from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_file
from werkzeug.exceptions import HTTPException
from werkzeug.middleware.proxy_fix import ProxyFix

load_dotenv()

import analyzer  # noqa: E402  (must load after .env)
from brief import build, to_pdf  # noqa: E402

app = Flask(__name__, static_folder="static", static_url_path="")
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1)
app.config["MAX_CONTENT_LENGTH"] = 100_000
MAX_CHARS = 5000
hits = defaultdict(deque)


def fail(message, code=400):
    return jsonify(error=message), code


def body():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


def clean_items(value):
    ok = isinstance(value, list) and len(value) <= 100 and all(
        isinstance(i, dict) and all(isinstance(v, (str, int, bool)) for v in i.values())
        and all(isinstance(i.get(k, ""), str) for k in ("summary", "quote", "topic", "question", "priority"))
        for i in value)
    return value if ok else None


@app.get("/")
def home():
    if (__import__("pathlib").Path(app.static_folder) / "index.html").exists():
        return app.send_static_file("index.html")
    return jsonify(service="Said & Unsaid API", status="running")


@app.get("/api/health")
def health():
    return jsonify(status="ok")


@app.post("/api/analyze")
def analyze():
    text = body().get("text")
    if not isinstance(text, str) or not text.strip():
        return fail("Paste a client request first.")
    text = text.strip()
    if len(text) > MAX_CHARS:
        return fail(f"Keep the request under {MAX_CHARS} characters.")
    recent, now = hits[request.remote_addr], time.time()
    while recent and now - recent[0] > 60:
        recent.popleft()
    if len(recent) >= 10:
        return fail("Too many requests. Please wait a minute.", 429)
    recent.append(now)
    try:
        found = analyzer.analyze(text)
    except analyzer.AIError as exc:
        return fail(str(exc), 502)
    output = build(text, found["confirmed"], found["unclear"], found["missing"])
    return jsonify(original=text, **found, **output)


@app.post("/api/brief")
def rebuild():
    """Call after the user edits findings."""
    data = body()
    lists = [clean_items(data.get(k)) for k in ("confirmed", "unclear", "missing")]
    if not isinstance(data.get("original"), str) or any(x is None for x in lists):
        return fail("Send original, confirmed, unclear and missing.")
    return jsonify(build(data["original"], *lists))


@app.post("/api/export/pdf")
def export_pdf():
    text = body().get("brief_text")
    if not isinstance(text, str) or not text.strip() or len(text) > 30_000:
        return fail("Send brief_text (up to 30,000 characters).")
    return send_file(to_pdf(text), mimetype="application/pdf",
                     as_attachment=True, download_name="project-brief.pdf")


@app.errorhandler(Exception)
def errors(exc):
    if isinstance(exc, HTTPException):
        return fail(exc.description, exc.code)
    print(f"Server error: {type(exc).__name__}", flush=True)
    return fail("Something went wrong on the server.", 500)


if __name__ == "__main__":
    app.run(port=5000)
