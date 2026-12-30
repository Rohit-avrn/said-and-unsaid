import { Copy, Download, FileDown, RotateCcw } from 'lucide-react';
import type { BriefSections, ChecklistItem } from '../types';

interface BriefAndChecklistPanelProps {
  brief: BriefSections;
  checklist: ChecklistItem[];
  briefText: string;
  isExportingPdf: boolean;
  isSyncing: boolean;
  onToggleChecklistItem: (index: number) => void;
  onChangeBriefText: (nextText: string) => void;
  onResetBriefText: () => void;
  onCopyBrief: () => void;
  onDownloadMarkdown: () => void;
  onExportPdf: () => void;
}

export default function BriefAndChecklistPanel({
  brief,
  checklist,
  briefText,
  isExportingPdf,
  isSyncing,
  onToggleChecklistItem,
  onChangeBriefText,
  onResetBriefText,
  onCopyBrief,
  onDownloadMarkdown,
  onExportPdf,
}: BriefAndChecklistPanelProps) {
  return (
    <div className="space-y-6">
      {/* Action row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="space-y-0.5">
          <h3 className="font-display text-sm font-semibold text-ink">
            Confirmed-only project brief
          </h3>
          <p className="text-xs text-ink-subtle">
            Unclear and missing items are marked “To be confirmed”.
            {isSyncing ? ' Updating…' : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCopyBrief}
            className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle cursor-pointer whitespace-nowrap shrink-0"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy text
          </button>
          <button
            type="button"
            onClick={onDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download .md
          </button>
          <button
            type="button"
            onClick={onExportPdf}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
            {isExportingPdf ? 'Generating PDF…' : 'Export PDF'}
          </button>
        </div>
      </div>

      {/* Structured summary */}
      <div className="grid gap-5 md:grid-cols-3">
        <div>
          <h4 className="mb-2 text-xs font-semibold text-confirmed-ink">Confirmed</h4>
          {brief.confirmed.length === 0 ? (
            <p className="text-xs italic text-ink-subtle">To be confirmed</p>
          ) : (
            <ul className="space-y-1.5 text-sm text-ink">
              {brief.confirmed.map((line, i) => (
                <li key={i} className="leading-snug">
                  • {line}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h4 className="mb-2 text-xs font-semibold text-unclear-ink">Unclear</h4>
          {brief.unclear.length === 0 ? (
            <p className="text-xs text-ink-subtle">None identified</p>
          ) : (
            <ul className="space-y-1.5 text-sm text-ink-muted">
              {brief.unclear.map((line, i) => (
                <li key={i} className="leading-snug">
                  • {line}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h4 className="mb-2 text-xs font-semibold text-missing-ink">Missing</h4>
          {brief.missing.length === 0 ? (
            <p className="text-xs text-ink-subtle">None identified</p>
          ) : (
            <ul className="space-y-1.5 text-sm text-ink-muted">
              {brief.missing.map((line, i) => (
                <li key={i} className="leading-snug">
                  • {line}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Deliverables checklist */}
      <section className="border-t border-line pt-5">
        <div className="mb-3 flex items-baseline justify-between">
          <h4 className="font-display text-sm font-semibold text-ink">Deliverables checklist</h4>
          <span className="text-xs text-ink-subtle tabular-nums">
            {checklist.filter((c) => c.done).length} / {checklist.length} done
          </span>
        </div>

        {checklist.length === 0 ? (
          <p className="text-sm text-ink-subtle">
            No confirmed deliverables or features to track yet.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {checklist.map((entry, idx) => (
              <li key={`${entry.item}-${idx}`} className="py-2.5">
                <label className="flex cursor-pointer items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={entry.done}
                    onChange={() => onToggleChecklistItem(idx)}
                    className="mt-1 h-4 w-4 accent-accent"
                  />
                  <span className={entry.done ? 'text-ink-subtle line-through' : 'text-ink'}>
                    {entry.item}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Editable raw brief text */}
      <section className="border-t border-line pt-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <label htmlFor="briefTextArea" className="font-display text-sm font-semibold text-ink">
            Editable export text
          </label>
          <button
            type="button"
            onClick={onResetBriefText}
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Rebuild from findings
          </button>
        </div>
        <textarea
          id="briefTextArea"
          value={briefText}
          onChange={(e) => onChangeBriefText(e.target.value)}
          rows={12}
          className="w-full rounded-lg border border-line-strong bg-surface p-3.5 font-mono text-[12.5px] leading-relaxed text-ink focus:border-accent"
        />
        <p className="mt-2 text-xs text-ink-subtle">
          PDF export supports Latin-script text. Edits made here are included directly in Copy,
          Markdown, and PDF exports.
        </p>
      </section>
    </div>
  );
}
