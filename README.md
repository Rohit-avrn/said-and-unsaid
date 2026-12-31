# Said & Unsaid

**Live demo:** https://said-and-unsaid.onrender.com

Turns a vague client request into a reviewed, editable project brief.
Built by **The Gap Finders**: Rohit Roy, Prantik Banerjee and Deepika Shaw.

## How to use
1. Paste a client request and click **Analyze request**.
2. Review what is Confirmed, Unclear and Missing.
3. Edit the findings.
4. Copy the brief or export it as a PDF.

The free server sleeps when idle, so the first visit can take about a minute.

## Features
- Confirmed requirements linked to the client's own words
- Unclear wording and missing decisions kept separate
- Prioritised client questions and a deliverables checklist
- Editable brief, copy, Markdown download and PDF export

## Tech stack
Python, Flask, Google Gemini API, ReportLab, Render. The interface is served from `static/index.html`.

## Project structure
| Path | Purpose |
|---|---|
| `app.py` | Web server and API |
| `analyzer.py` | Gemini analysis and quote checking |
| `brief.py` | Brief, checklist, questions and PDF |
| `static/` | Built frontend |
| `tests/` | Automated tests |

## Run locally (Windows PowerShell)
    python -m venv .venv
    .venv\Scripts\Activate.ps1
    pip install -r requirements.txt
    copy .env.example .env      # then add your Gemini API key to .env
    python app.py               # open http://localhost:5000

On Mac or Linux, use `source .venv/bin/activate` and `cp`.
Tests: `pip install pytest`, then `python -m pytest`.

## API
| Endpoint | Send |
|---|---|
| `POST /api/analyze` | `{text}` |
| `POST /api/brief` | `{original, confirmed, unclear, missing}` |
| `POST /api/export/pdf` | `{brief_text}` |

## Privacy and limits
- Requests are not stored by this app. They are sent to Google Gemini.
- Do not paste passwords, payment details or private keys.
- Results are AI-assisted drafts and need human review.
- PDF export supports Latin-script text only.

## AI disclosure
Claude (Anthropic) wrote the first version of the backend and made fixes to the built frontend. The frontend was created with Google AI Studio. The app uses Google Gemini to analyse requests.