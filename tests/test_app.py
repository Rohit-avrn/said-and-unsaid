import analyzer
from app import app

TEXT = "Build a modern website for my bakery as soon as possible, with an online menu."


def fake(_):
    return analyzer.Analysis(
        confirmed=[
            {"category": "feature", "summary": "Online menu", "quote": "online menu", "is_deliverable": True},
            {"category": "feature", "summary": "Card payments", "quote": "card payments", "is_deliverable": True},
        ],
        unclear=[],
        missing=[{"topic": "Deadline", "question": "What date?", "priority": "high"}],
    )


def test_flow(monkeypatch):
    monkeypatch.setattr(analyzer, "call_gemini", fake)
    client = app.test_client()
    data = client.post("/api/analyze", json={"text": TEXT}).get_json()
    assert [c["summary"] for c in data["confirmed"]] == ["Online menu"]  # invented item dropped
    assert {"modern", "as soon as possible"} <= {u["quote"] for u in data["unclear"]}
    assert "Deadline: To be confirmed" in data["brief_text"]
    edited = client.post("/api/brief", json={k: data[k] for k in ("original", "confirmed", "unclear", "missing")})
    assert edited.status_code == 200
    pdf = client.post("/api/export/pdf", json={"brief_text": data["brief_text"]})
    assert pdf.data.startswith(b"%PDF")


def test_bad_input():
    client = app.test_client()
    assert client.post("/api/analyze", json={"text": " "}).status_code == 400
    assert client.post("/api/analyze", json={"text": "x" * 6000}).status_code == 400
    assert client.post("/api/brief", json={"confirmed": "no"}).status_code == 400
