"""Builds questions, checklist, brief and PDF from reviewed findings."""
from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

RANK = {"high": 0, "medium": 1, "low": 2}
TBC = "To be confirmed"


def build(original, confirmed, unclear, missing):
    missing = sorted(missing, key=lambda m: RANK.get(m.get("priority"), 1))
    questions = []
    for priority, question in ([(m.get("priority", "medium"), m.get("question")) for m in missing]
                               + [("medium", u.get("question")) for u in unclear]):
        if question and question not in [q["question"] for q in questions]:
            questions.append({"priority": priority, "question": question})
    questions.sort(key=lambda q: RANK.get(q["priority"], 1))

    checklist = [{"item": c.get("summary", ""), "done": False} for c in confirmed
                 if c.get("is_deliverable") or c.get("category") == "feature"]
    brief = {
        "confirmed": [c.get("summary", "") for c in confirmed],
        "unclear": [f"{u.get('quote', '')}: {TBC}" for u in unclear],
        "missing": [f"{m.get('topic', '')}: {TBC}" for m in missing],
    }
    completeness = {"confirmed": len(confirmed), "unclear": len(unclear), "missing": len(missing),
                    "high_priority_open": sum(m.get("priority") == "high" for m in missing)}

    def section(title, lines):
        return [title] + [f"- {line}" for line in lines or ["None identified"]] + [""]

    lines = (["PROJECT BRIEF (AI-assisted draft, please review)", "",
              "Original request", original, ""]
             + section("Confirmed requirements", brief["confirmed"])
             + section("Unclear wording", brief["unclear"])
             + section("Missing decisions", brief["missing"])
             + section("Deliverables checklist", [f"[ ] {c['item']}" for c in checklist])
             + section("Questions for the client", [q["question"] for q in questions]))
    return {"questions": questions, "checklist": checklist, "brief": brief,
            "completeness": completeness, "brief_text": "\n".join(lines)}


def to_pdf(text):
    text = text.replace("₹", "Rs. ")
    buffer, styles = BytesIO(), getSampleStyleSheet()
    story = [Paragraph(escape(line), styles["BodyText"]) if line.strip() else Spacer(1, 8)
             for line in text.splitlines()]
    SimpleDocTemplate(buffer, title="Project brief").build(story)
    buffer.seek(0)
    return buffer
