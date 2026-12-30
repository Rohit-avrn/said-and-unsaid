# Said & Unsaid: backend

**Live demo:** https://said-and-unsaid.onrender.com

## Run
    python -m venv .venv
    source .venv/bin/activate      # Windows: .venv\Scripts\activate
    pip install -r requirements.txt
    cp .env.example .env           # add your Gemini API key
    python app.py                  # http://localhost:5000
Tests: `pip install pytest` then `python -m pytest`

## Deploy on Render
Push to GitHub, create a Blueprint from the repo, and set GEMINI_API_KEY.

## API (JSON). Put the frontend in `static/` (index.html), same origin.
| Endpoint | Send | Returns |
|---|---|---|
| POST /api/analyze | {text} | original, confirmed, unclear, missing, warnings, questions, checklist, brief, completeness, brief_text |
| POST /api/brief | {original, confirmed, unclear, missing} | questions, checklist, brief, completeness, brief_text |
| POST /api/export/pdf | {brief_text} | PDF file |

Errors are {error: "message"}. `start`/`end` give highlight positions (counted in Unicode code
points: in JavaScript use `Array.from(original).slice(start, end)`).
Copy uses `navigator.clipboard.writeText(brief_text)`.

## Privacy and limits
- Requests are not stored or logged by this app. They are sent to Google Gemini.
- Quotes are verified, but summaries still need human review.
- PDF export supports Latin-script text only.
- The rate limit is basic and per server process.

## AI disclosure
The first version of this backend was written with Claude (Anthropic).
