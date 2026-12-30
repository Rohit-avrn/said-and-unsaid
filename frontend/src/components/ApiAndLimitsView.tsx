interface ApiAndLimitsViewProps {
  onBack: () => void;
}

export default function ApiAndLimitsView({ onBack }: ApiAndLimitsViewProps) {
  return (
    <div className="mx-auto max-w-4xl space-y-12 py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-line pb-6">
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">
            API, privacy &amp; limits
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-ink-muted">
            Endpoint contract, verification rules, privacy boundaries, and runtime configuration
            for Said &amp; Unsaid.
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="text-sm font-medium text-accent hover:text-accent-hover cursor-pointer whitespace-nowrap"
        >
          Back to workspace
        </button>
      </div>

      {/* API Table */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-ink">HTTP endpoints</h2>
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs font-medium text-ink-subtle">
                <th className="px-4 py-3">Endpoint</th>
                <th className="px-4 py-3">Request body</th>
                <th className="px-4 py-3">Response</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr>
                <td className="px-4 py-3 font-mono text-xs text-ink whitespace-nowrap">
                  GET /api/health
                </td>
                <td className="px-4 py-3 text-ink-subtle">None</td>
                <td className="px-4 py-3 font-mono text-xs text-ink-muted">
                  {'{ status: "ok" }'}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-xs text-ink whitespace-nowrap">
                  POST /api/analyze
                </td>
                <td className="px-4 py-3 font-mono text-xs text-ink-muted">{'{ text }'}</td>
                <td className="px-4 py-3 font-mono text-xs text-ink-muted">
                  original, confirmed, unclear, missing, warnings, questions, checklist, brief,
                  completeness, brief_text
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-xs text-ink whitespace-nowrap">
                  POST /api/brief
                </td>
                <td className="px-4 py-3 font-mono text-xs text-ink-muted">
                  {'{ original, confirmed, unclear, missing }'}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-ink-muted">
                  questions, checklist, brief, completeness, brief_text
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-xs text-ink whitespace-nowrap">
                  POST /api/export/pdf
                </td>
                <td className="px-4 py-3 font-mono text-xs text-ink-muted">{'{ brief_text }'}</td>
                <td className="px-4 py-3 text-xs text-ink-muted">
                  PDF file attachment (<span className="font-mono">project-brief.pdf</span>)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs leading-relaxed text-ink-subtle">
          Errors return <span className="font-mono">{'{ error: "message" }'}</span>. Citation{' '}
          <span className="font-mono">start</span> / <span className="font-mono">end</span> offsets
          are counted in Unicode code points — slice in JavaScript with{' '}
          <span className="font-mono">Array.from(original).slice(start, end)</span>.
        </p>
      </section>

      {/* Privacy & limits */}
      <section id="privacy" className="grid gap-8 border-t border-line pt-8 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-ink">Privacy &amp; limits</h2>
          <ul className="space-y-2.5 text-sm leading-relaxed text-ink-muted">
            <li>• Requests are not stored or logged by this app; they are sent to Google Gemini.</li>
            <li>• Quotes are verified against the exact source text, and numbers not in the quote are stripped.</li>
            <li>• Summaries still require human review before sending externally.</li>
            <li>• Maximum input length is 5,000 characters (100 KB request body limit).</li>
            <li>• PDF export supports up to 30,000 characters of Latin-script text.</li>
            <li>• Basic per-process rate limit of 10 analyses per minute per IP address.</li>
          </ul>
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-ink">Verification pipeline</h2>
          <ul className="space-y-2.5 text-sm leading-relaxed text-ink-muted">
            <li>• Prompt treats pasted client requests strictly as untrusted data.</li>
            <li>• Findings whose quoted phrase cannot be located verbatim are removed with a warning.</li>
            <li>• Rule-based safety net catches vague terms such as “modern”, “simple”, “ASAP”, “soon”, “clean”, “fast”, and “cheap”.</li>
            <li>• Short requests under 8 words emit an uncertainty notice.</li>
            <li>• Every edit to findings re-runs <span className="font-mono text-xs">POST /api/brief</span> to keep questions, checklist, and exports in sync.</li>
          </ul>
        </div>
      </section>

      {/* Original blueprint reference */}
      <section className="space-y-3 border-t border-line pt-8 text-xs text-ink-subtle">
        <h2 className="font-display text-sm font-semibold text-ink">Reference files reflected</h2>
        <p className="leading-relaxed">
          Adapted from the submitted Flask/Python backend (
          <span className="font-mono">app.py</span>, <span className="font-mono">analyzer.py</span>,{' '}
          <span className="font-mono">brief.py</span>,{' '}
          <span className="font-mono">requirements.txt</span>,{' '}
          <span className="font-mono">render.yaml</span>, and{' '}
          <span className="font-mono">README.md</span>) alongside the original ScopeCheck HTML
          interface, running live on Express and TypeScript with server-side Gemini API calls and
          PDFKit export.
        </p>
      </section>
    </div>
  );
}
