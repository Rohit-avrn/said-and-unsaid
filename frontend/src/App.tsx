import { AlertCircle, ArrowRight, Loader2, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import ApiAndLimitsView from './components/ApiAndLimitsView';
import BriefAndChecklistPanel from './components/BriefAndChecklistPanel';
import FindingsPanel from './components/FindingsPanel';
import OriginalTextPanel from './components/OriginalTextPanel';
import QuestionsPanel from './components/QuestionsPanel';
import { MAX_REQUEST_CHARS, SAMPLE_REQUESTS } from './samples';
import type {
  ActiveHighlight,
  AnalysisResponse,
  BriefRebuildResponse,
  ConfirmedFinding,
  MissingFinding,
  UnclearFinding,
} from './types';

type ViewMode = 'workspace' | 'docs';
type WorkspaceTab = 'findings' | 'questions' | 'brief';

function looksLikeHtml(text: string, contentType: string): boolean {
  return (
    contentType.toLowerCase().includes('text/html') ||
    /^\s*(?:<!doctype\s+html|<html[\s>])/i.test(text)
  );
}

async function postJson(
  url: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> {
  const maxAttempts = 2;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
      signal,
    });

    const contentType = res.headers.get('content-type') || '';
    const rawText = await res.text();
    const isHtml = looksLikeHtml(rawText, contentType);

    if (!rawText || isHtml || res.redirected) {
      const reason =
        isHtml || res.redirected
          ? 'The server returned a web page instead of analysis data (your preview session may have refreshed or expired). Please refresh the page and try again.'
          : `The server returned an empty response (HTTP ${res.status}). Please try again.`;
      lastError = new Error(reason);
      if (attempt < maxAttempts && !signal?.aborted) {
        console.warn(`Retrying ${url} after non-JSON response (status=${res.status}, type=${contentType || 'none'}, redirected=${res.redirected})`);
        await new Promise((r) => window.setTimeout(r, 600));
        continue;
      }
      throw lastError;
    }

    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      console.error(`Invalid JSON from ${url} (status=${res.status}, type=${contentType || 'none'}, len=${rawText.length})`);
      lastError = new Error(
        res.ok
          ? `The server returned an incomplete response (HTTP ${res.status}). Please try again.`
          : `Request failed (HTTP ${res.status}). Please try again in a moment.`,
      );
      if (attempt < maxAttempts && !signal?.aborted) {
        await new Promise((r) => window.setTimeout(r, 600));
        continue;
      }
      throw lastError;
    }

    if (!res.ok) {
      throw new Error(
        typeof payload?.error === 'string'
          ? payload.error
          : `Request failed (HTTP ${res.status}). Please try again in a moment.`,
      );
    }

    return payload;
  }

  throw lastError ?? new Error('Unable to reach the server. Please try again.');
}

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('workspace');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('findings');

  const [requestInput, setRequestInput] = useState('');
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [briefTextDraft, setBriefTextDraft] = useState('');
  const [activeHighlight, setActiveHighlight] = useState<ActiveHighlight>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [analyzingText, setAnalyzingText] = useState('');
  const [isSyncingBrief, setIsSyncingBrief] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const analyzeAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isAnalyzing) {
      setElapsedSeconds(0);
      return;
    }
    const started = Date.now();
    const id = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - started) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isAnalyzing]);

  const handleCancelAnalyze = useCallback(() => {
    analyzeAbortRef.current?.abort();
    analyzeAbortRef.current = null;
    setIsAnalyzing(false);
    setAnalyzingText('');
    setErrorMessage(null);
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const handleAnalyze = useCallback(
    async (textOverride?: string) => {
      const targetText = (textOverride ?? requestInput).trim();
      if (!targetText) {
        setErrorMessage('Paste a client request first.');
        return;
      }
      if (targetText.length > MAX_REQUEST_CHARS) {
        setErrorMessage(`Keep the request under ${MAX_REQUEST_CHARS} characters.`);
        return;
      }

      analyzeAbortRef.current?.abort();
      const controller = new AbortController();
      analyzeAbortRef.current = controller;
      const clientTimeout = window.setTimeout(() => controller.abort('timeout'), 55_000);

      setErrorMessage(null);
      setIsAnalyzing(true);
      setAnalyzingText(targetText);
      setActiveHighlight(null);
      setViewMode('workspace');
      window.scrollTo({ top: 0, behavior: 'smooth' });

      try {
        const payload = await postJson('/api/analyze', { text: targetText }, controller.signal);

        const safeOriginal = typeof payload.original === 'string' ? payload.original : targetText;
        const safeConfirmed = Array.isArray(payload.confirmed) ? payload.confirmed : [];
        const safeUnclear = Array.isArray(payload.unclear) ? payload.unclear : [];
        const safeMissing = Array.isArray(payload.missing) ? payload.missing : [];
        const safeWarnings = Array.isArray(payload.warnings) ? payload.warnings : [];
        const safeQuestions = Array.isArray(payload.questions) ? payload.questions : [];
        const safeChecklist = Array.isArray(payload.checklist) ? payload.checklist : [];
        const rawBrief =
          typeof payload.brief === 'object' && payload.brief !== null
            ? (payload.brief as Record<string, unknown>)
            : {};
        const rawCompleteness =
          typeof payload.completeness === 'object' && payload.completeness !== null
            ? (payload.completeness as Record<string, unknown>)
            : {};

        const data: AnalysisResponse = {
          original: safeOriginal,
          confirmed: safeConfirmed as ConfirmedFinding[],
          unclear: safeUnclear as UnclearFinding[],
          missing: safeMissing as MissingFinding[],
          warnings: safeWarnings as string[],
          questions: safeQuestions as AnalysisResponse['questions'],
          checklist: safeChecklist as AnalysisResponse['checklist'],
          brief: {
            confirmed: Array.isArray(rawBrief.confirmed) ? (rawBrief.confirmed as string[]) : [],
            unclear: Array.isArray(rawBrief.unclear) ? (rawBrief.unclear as string[]) : [],
            missing: Array.isArray(rawBrief.missing) ? (rawBrief.missing as string[]) : [],
          },
          completeness: {
            confirmed:
              typeof rawCompleteness.confirmed === 'number'
                ? rawCompleteness.confirmed
                : safeConfirmed.length,
            unclear:
              typeof rawCompleteness.unclear === 'number'
                ? rawCompleteness.unclear
                : safeUnclear.length,
            missing:
              typeof rawCompleteness.missing === 'number'
                ? rawCompleteness.missing
                : safeMissing.length,
            high_priority_open:
              typeof rawCompleteness.high_priority_open === 'number'
                ? rawCompleteness.high_priority_open
                : 0,
          },
          brief_text: typeof payload.brief_text === 'string' ? payload.brief_text : '',
        };

        setAnalysis(data);
        setBriefTextDraft(data.brief_text);
        setActiveTab('findings');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        if (controller.signal.aborted) {
          if (controller.signal.reason === 'timeout') {
            setErrorMessage(
              'The analysis took longer than expected and timed out. Try again or split very long requests into smaller sections.',
            );
          }
          return;
        }
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to reach the analysis server.',
        );
      } finally {
        window.clearTimeout(clientTimeout);
        if (analyzeAbortRef.current === controller) {
          analyzeAbortRef.current = null;
          setIsAnalyzing(false);
          setAnalyzingText('');
        }
      }
    },
    [requestInput],
  );

  const syncBrief = useCallback(
    async (
      original: string,
      nextConfirmed: ConfirmedFinding[],
      nextUnclear: UnclearFinding[],
      nextMissing: MissingFinding[],
    ) => {
      setIsSyncingBrief(true);
      setErrorMessage(null);
      try {
        const payload = await postJson('/api/brief', {
          original,
          confirmed: nextConfirmed,
          unclear: nextUnclear,
          missing: nextMissing,
        });
        const rebuilt = payload as unknown as BriefRebuildResponse;
        setAnalysis((prev) =>
          prev
            ? {
                ...prev,
                confirmed: nextConfirmed,
                unclear: nextUnclear,
                missing: nextMissing,
                questions: rebuilt.questions,
                checklist: rebuilt.checklist,
                brief: rebuilt.brief,
                completeness: rebuilt.completeness,
                brief_text: rebuilt.brief_text,
              }
            : null,
        );
        setBriefTextDraft(rebuilt.brief_text);
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Could not rebuild brief.');
      } finally {
        setIsSyncingBrief(false);
      }
    },
    [],
  );

  const handleUpdateConfirmed = useCallback(
    (items: ConfirmedFinding[]) => {
      if (!analysis) return;
      void syncBrief(analysis.original, items, analysis.unclear, analysis.missing);
    },
    [analysis, syncBrief],
  );

  const handleUpdateUnclear = useCallback(
    (items: UnclearFinding[]) => {
      if (!analysis) return;
      void syncBrief(analysis.original, analysis.confirmed, items, analysis.missing);
    },
    [analysis, syncBrief],
  );

  const handleUpdateMissing = useCallback(
    (items: MissingFinding[]) => {
      if (!analysis) return;
      void syncBrief(analysis.original, analysis.confirmed, analysis.unclear, items);
    },
    [analysis, syncBrief],
  );

  const handlePromoteUnclearToConfirmed = useCallback(
    (item: UnclearFinding) => {
      if (!analysis) return;
      const nextNum =
        Math.max(
          0,
          ...analysis.confirmed.map((c) => Number(c.id.replace(/^\D+/, '')) || 0),
        ) + 1;
      const promoted: ConfirmedFinding = {
        id: `c${nextNum}`,
        category: 'other',
        summary: item.quote,
        quote: item.quote,
        is_deliverable: false,
        start: item.start,
        end: item.end,
      };
      const nextConfirmed = [...analysis.confirmed, promoted];
      const nextUnclear = analysis.unclear.filter((u) => u.id !== item.id);
      void syncBrief(analysis.original, nextConfirmed, nextUnclear, analysis.missing);
      showToast(`Moved “${item.quote}” to confirmed`);
    },
    [analysis, syncBrief, showToast],
  );

  const handleToggleChecklistItem = useCallback((index: number) => {
    setAnalysis((prev) => {
      if (!prev) return null;
      const nextChecklist = prev.checklist.map((item, idx) =>
        idx === index ? { ...item, done: !item.done } : item,
      );
      return { ...prev, checklist: nextChecklist };
    });
  }, []);

  const handleCopyBrief = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(briefTextDraft);
      showToast('Brief copied to clipboard');
    } catch {
      setErrorMessage('Clipboard access was denied. Select and copy the text manually.');
    }
  }, [briefTextDraft, showToast]);

  const handleDownloadMarkdown = useCallback(() => {
    const blob = new Blob([briefTextDraft], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'project-brief.md';
    link.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded project-brief.md');
  }, [briefTextDraft, showToast]);

  const handleExportPdf = useCallback(async () => {
    if (!briefTextDraft.trim()) {
      setErrorMessage('There is no brief text to export.');
      return;
    }
    setIsExportingPdf(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/export/pdf', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brief_text: briefTextDraft }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.toLowerCase().includes('application/pdf')) {
        const raw = await res.text();
        let message = 'Could not generate the PDF.';
        if (looksLikeHtml(raw, contentType) || res.redirected) {
          message = 'Your preview session may have refreshed. Please refresh the page and try again.';
        } else {
          try {
            const parsed = JSON.parse(raw) as { error?: unknown };
            if (typeof parsed?.error === 'string') message = parsed.error;
          } catch {
            // Keep default message
          }
        }
        throw new Error(message);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'project-brief.pdf';
      link.click();
      URL.revokeObjectURL(url);
      showToast('Downloaded project-brief.pdf');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'PDF export failed.');
    } finally {
      setIsExportingPdf(false);
    }
  }, [briefTextDraft, showToast]);

  const handleCopyQuestions = useCallback(
    async (selectedQuestions: string[]) => {
      if (selectedQuestions.length === 0) {
        showToast('Select at least one question to copy');
        return;
      }
      const message = [
        'Thanks for sharing the project details! Before we lock in scope, timeline, and pricing, could you clarify a few quick points?',
        '',
        ...selectedQuestions.map((q, i) => `${i + 1}. ${q}`),
        '',
        "Once confirmed, we'll finalize the project brief and next steps.",
      ].join('\n');
      try {
        await navigator.clipboard.writeText(message);
        showToast('Client message copied to clipboard');
      } catch {
        setErrorMessage('Clipboard access was denied. Copy the questions manually.');
      }
    },
    [showToast],
  );

  const handleReset = useCallback(() => {
    setAnalysis(null);
    setRequestInput('');
    setBriefTextDraft('');
    setActiveHighlight(null);
    setErrorMessage(null);
    setViewMode('workspace');
  }, []);

  const handleEditOriginal = useCallback(() => {
    if (analysis) {
      setRequestInput(analysis.original);
    }
    setAnalysis(null);
    setActiveHighlight(null);
    setErrorMessage(null);
    setViewMode('workspace');
  }, [analysis]);

  const handleSelectHighlightFromText = useCallback((highlight: ActiveHighlight) => {
    setActiveHighlight(highlight);
    if (highlight) {
      setActiveTab('findings');
    }
  }, []);

  const charCount = requestInput.length;
  const overLimit = charCount > MAX_REQUEST_CHARS;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* Top Bar — 3 clean zones */}
      <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-6">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => setViewMode('workspace')}
            className="font-display text-lg font-bold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer"
          >
            Said &amp; Unsaid
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            className="hidden items-center gap-6 text-sm font-medium text-ink-muted md:flex"
            aria-label="Primary"
          >
            <button
              type="button"
              onClick={() => setViewMode('workspace')}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-ink ${
                viewMode === 'workspace' ? 'text-ink underline underline-offset-8 decoration-accent decoration-2' : ''
              }`}
            >
              Workspace
            </button>
            <button
              type="button"
              onClick={() => setViewMode('docs')}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-ink ${
                viewMode === 'docs' ? 'text-ink underline underline-offset-8 decoration-accent decoration-2' : ''
              }`}
            >
              API &amp; Limits
            </button>
            {analysis && viewMode === 'workspace' && (
              <button
                type="button"
                onClick={handleEditOriginal}
                className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-ink"
              >
                Edit text
              </button>
            )}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-3 shrink-0">
            {analysis ? (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-ink/90 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                New request
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setViewMode('workspace');
                  void handleAnalyze();
                }}
                disabled={isAnalyzing || !requestInput.trim() || overLimit}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                {isAnalyzing ? 'Analyzing…' : 'Analyze request'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-8">
        {/* Global error alert */}
        {errorMessage && (
          <div
            role="alert"
            className="mb-6 flex items-start justify-between gap-3 rounded-lg border border-missing-line/40 bg-missing-bg px-4 py-3 text-sm text-missing-ink"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-xs font-medium underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {viewMode === 'docs' ? (
          <ApiAndLimitsView onBack={() => setViewMode('workspace')} />
        ) : !analysis && !isAnalyzing ? (
          /* Entry State: Split hero workspace */
          <div className="space-y-12">
            <section className="grid items-start gap-10 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-5 lg:pt-4">
                <h1 className="font-display text-[clamp(2rem,3.6vw,3.1rem)] font-bold leading-[1.08] tracking-tight text-ink">
                  Separate what clients asked for from what was left unsaid
                </h1>
                <p className="max-w-lg text-[15px] leading-relaxed text-ink-muted">
                  Paste an email, message, or RFP snippet. Every confirmed requirement is tied to an
                  exact quote from the original wording, vague phrases are flagged, and missing
                  decisions become prioritized questions.
                </p>

                <div className="space-y-2.5 pt-2">
                  <p className="text-xs font-medium text-ink-subtle">Try a sample request</p>
                  <div className="flex flex-wrap gap-2">
                    {SAMPLE_REQUESTS.map((sample) => (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => {
                          setRequestInput(sample.text);
                          setErrorMessage(null);
                        }}
                        className="rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {sample.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-line pt-5 text-xs leading-relaxed text-ink-subtle">
                  Requests are sent to Gemini for analysis and are not stored or logged by this app.
                  Up to 5,000 characters per request.{' '}
                  <button
                    type="button"
                    onClick={() => setViewMode('docs')}
                    className="font-medium text-accent hover:text-accent-hover cursor-pointer"
                  >
                    Read API &amp; limits
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-line bg-surface p-6 lg:col-span-7">
                <div className="mb-3 flex items-baseline justify-between gap-4">
                  <label
                    htmlFor="requestInput"
                    className="font-display text-sm font-semibold text-ink"
                  >
                    Client project request
                  </label>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      overLimit ? 'font-medium text-missing-ink' : 'text-ink-subtle'
                    }`}
                  >
                    {charCount.toLocaleString()} / {MAX_REQUEST_CHARS.toLocaleString()}
                  </span>
                </div>

                <textarea
                  id="requestInput"
                  value={requestInput}
                  onChange={(e) => setRequestInput(e.target.value)}
                  placeholder="Paste one email, chat message, or brief snippet here. Exact wording will stay visible beside the analysis so you can verify every quote."
                  rows={10}
                  className="w-full resize-y rounded-lg border border-line-strong bg-canvas/40 p-4 text-[15px] leading-relaxed text-ink placeholder:text-ink-subtle focus:border-accent focus:bg-surface"
                />

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-ink-subtle">
                    Quote verification drops any claim not present verbatim.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleAnalyze()}
                    disabled={isAnalyzing || !requestInput.trim() || overLimit}
                    className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Analyze request
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>

            {/* Concise 3-column mechanism overview */}
            <section className="grid gap-8 border-t border-line pt-10 md:grid-cols-3">
              <div className="space-y-1.5">
                <h2 className="font-display text-sm font-semibold text-ink">
                  01. Verified citations
                </h2>
                <p className="text-sm leading-relaxed text-ink-muted">
                  Confirmed requirements include exact Unicode code-point offsets back to the
                  request text. Invented numbers or ungrounded quotes are filtered out.
                </p>
              </div>
              <div className="space-y-1.5">
                <h2 className="font-display text-sm font-semibold text-ink">
                  02. Vague term safety net
                </h2>
                <p className="text-sm leading-relaxed text-ink-muted">
                  Subjective language like “modern”, “simple”, “clean”, or “ASAP” is automatically
                  flagged as unclear alongside AI-detected ambiguities and open decisions.
                </p>
              </div>
              <div className="space-y-1.5">
                <h2 className="font-display text-sm font-semibold text-ink">
                  03. Confirmed-only brief &amp; PDF
                </h2>
                <p className="text-sm leading-relaxed text-ink-muted">
                  Edit findings live to rebuild questions, checklist, and brief text on the server,
                  then copy as text or export a formatted PDF.
                </p>
              </div>
            </section>
          </div>
        ) : isAnalyzing ? (
          /* High-contrast Analyzing State keeping the user's pasted text visible */
          <div
            className="grid items-start gap-6 lg:grid-cols-12"
            aria-busy="true"
            aria-label="Analyzing request"
          >
            <div className="rounded-xl border border-line bg-surface lg:col-span-5">
              <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
                <h2 className="font-display text-base font-semibold text-ink">
                  Original request
                </h2>
                <span className="text-xs text-ink-subtle tabular-nums">
                  {Array.from(analyzingText || requestInput).length.toLocaleString()} chars
                </span>
              </div>
              <div className="max-h-[60vh] overflow-y-auto px-5 py-5">
                <p className="whitespace-pre-wrap text-[15px] leading-[1.75] text-ink-muted">
                  {analyzingText || requestInput}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface p-6 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
                <div className="flex items-start gap-3">
                  <Loader2
                    className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-accent"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <h2 className="font-display text-base font-semibold text-ink">
                      Analyzing your request…{' '}
                      <span className="font-mono text-sm font-normal text-ink-subtle tabular-nums">
                        {elapsedSeconds}s
                      </span>
                    </h2>
                    <p className="text-sm text-ink-muted">
                      Extracting requirements, verifying exact quotes, flagging vague wording, and
                      building client questions.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCancelAnalyze}
                  className="rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle cursor-pointer whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
              </div>

              <div className="space-y-5 pt-6">
                {[1, 2, 3, 4].map((row) => (
                  <div key={row} className="space-y-2.5 border-b border-line pb-4 last:border-b-0">
                    <div className="h-3 w-28 animate-pulse rounded bg-slate-200/80" />
                    <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200/80" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200/80" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Side-by-side Analysis Workspace */
          analysis && (
            <div className="space-y-5">
              {/* Backend warnings if any */}
              {analysis.warnings.length > 0 && (
                <div className="rounded-lg border border-unclear-line/40 bg-unclear-bg px-4 py-3 text-xs text-unclear-ink">
                  {analysis.warnings.map((w, i) => (
                    <p key={i}>{w}</p>
                  ))}
                </div>
              )}

              {/* Unboxed Completeness Summary Strip */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm tabular-nums">
                  <span>
                    <strong className="font-semibold text-confirmed-ink">
                      {analysis.completeness.confirmed}
                    </strong>{' '}
                    <span className="text-ink-muted">confirmed</span>
                  </span>
                  <span aria-hidden="true" className="text-line-strong">
                    ·
                  </span>
                  <span>
                    <strong className="font-semibold text-unclear-ink">
                      {analysis.completeness.unclear}
                    </strong>{' '}
                    <span className="text-ink-muted">unclear</span>
                  </span>
                  <span aria-hidden="true" className="text-line-strong">
                    ·
                  </span>
                  <span>
                    <strong className="font-semibold text-missing-ink">
                      {analysis.completeness.missing}
                    </strong>{' '}
                    <span className="text-ink-muted">missing</span>
                  </span>
                  <span aria-hidden="true" className="text-line-strong">
                    ·
                  </span>
                  <span>
                    <strong className="font-semibold text-ink">
                      {analysis.completeness.high_priority_open}
                    </strong>{' '}
                    <span className="text-ink-muted">high-priority open</span>
                  </span>
                </div>

                <div className="flex items-center gap-3 md:hidden">
                  <button
                    type="button"
                    onClick={handleEditOriginal}
                    className="text-xs font-medium text-accent hover:text-accent-hover cursor-pointer"
                  >
                    Edit text
                  </button>
                </div>
              </div>

              <div className="grid items-start gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <OriginalTextPanel
                    original={analysis.original}
                    confirmed={analysis.confirmed}
                    unclear={analysis.unclear}
                    activeHighlight={activeHighlight}
                    onSelectHighlight={handleSelectHighlightFromText}
                  />
                </div>

                <section className="rounded-xl border border-line bg-surface lg:col-span-7">
                  {/* Tab bar */}
                  <div
                    className="flex items-center gap-1 overflow-x-auto border-b border-line px-5"
                    role="tablist"
                    aria-label="Review sections"
                  >
                    {(
                      [
                        ['findings', '1. Findings'],
                        ['questions', `2. Questions (${analysis.questions.length})`],
                        ['brief', '3. Brief & Checklist'],
                      ] as Array<[WorkspaceTab, string]>
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={activeTab === id}
                        onClick={() => setActiveTab(id)}
                        className={`border-b-2 px-3.5 py-3.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                          activeTab === id
                            ? 'border-accent text-accent'
                            : 'border-transparent text-ink-muted hover:text-ink'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="p-6">
                    {activeTab === 'findings' && (
                      <FindingsPanel
                        confirmed={analysis.confirmed}
                        unclear={analysis.unclear}
                        missing={analysis.missing}
                        activeHighlight={activeHighlight}
                        onSelectHighlight={setActiveHighlight}
                        onUpdateConfirmed={handleUpdateConfirmed}
                        onUpdateUnclear={handleUpdateUnclear}
                        onUpdateMissing={handleUpdateMissing}
                        onPromoteUnclearToConfirmed={handlePromoteUnclearToConfirmed}
                      />
                    )}

                    {activeTab === 'questions' && (
                      <QuestionsPanel
                        questions={analysis.questions}
                        onCopyQuestions={handleCopyQuestions}
                      />
                    )}

                    {activeTab === 'brief' && (
                      <BriefAndChecklistPanel
                        brief={analysis.brief}
                        checklist={analysis.checklist}
                        briefText={briefTextDraft}
                        isExportingPdf={isExportingPdf}
                        isSyncing={isSyncingBrief}
                        onToggleChecklistItem={handleToggleChecklistItem}
                        onChangeBriefText={setBriefTextDraft}
                        onResetBriefText={() => {
                          setBriefTextDraft(analysis.brief_text);
                          showToast('Brief text rebuilt from current findings');
                        }}
                        onCopyBrief={() => void handleCopyBrief()}
                        onDownloadMarkdown={handleDownloadMarkdown}
                        onExportPdf={() => void handleExportPdf()}
                      />
                    )}
                  </div>
                </section>
              </div>
            </div>
          )
        )}
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs text-ink-subtle">
          <span>Said &amp; Unsaid — AI-assisted request review</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setViewMode('docs')}
              className="hover:text-ink cursor-pointer"
            >
              API &amp; Limits
            </button>
            <button
              type="button"
              onClick={() => setViewMode('docs')}
              className="hover:text-ink cursor-pointer"
            >
              Privacy
            </button>
          </div>
        </div>
      </footer>

      {/* Toast confirmation */}
      <div
        aria-live="polite"
        className={`pointer-events-none fixed right-6 bottom-6 z-50 rounded-lg bg-ink px-4 py-2.5 text-xs font-medium text-white shadow-lg transition-all duration-200 ${
          toast ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
        }`}
      >
        {toast}
      </div>
    </div>
  );
}
