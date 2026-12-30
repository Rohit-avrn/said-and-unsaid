import { useEffect, useMemo, useRef } from 'react';
import type { ActiveHighlight, ConfirmedFinding, UnclearFinding } from '../types';

interface OriginalTextPanelProps {
  original: string;
  confirmed: ConfirmedFinding[];
  unclear: UnclearFinding[];
  activeHighlight: ActiveHighlight;
  onSelectHighlight: (highlight: ActiveHighlight) => void;
}

interface TextRange {
  id: string;
  kind: 'confirmed' | 'unclear';
  start: number;
  end: number;
  label: string;
}

interface TextSegment {
  key: string;
  text: string;
  isActive: boolean;
  unclearMatch?: TextRange;
  confirmedMatch?: TextRange;
}

export default function OriginalTextPanel({
  original,
  confirmed,
  unclear,
  activeHighlight,
  onSelectHighlight,
}: OriginalTextPanelProps) {
  const activeSpanRef = useRef<HTMLSpanElement | null>(null);

  const wordCount = useMemo(
    () => original.trim().split(/\s+/).filter(Boolean).length,
    [original],
  );

  const codePointCount = useMemo(() => Array.from(original).length, [original]);

  const segments = useMemo<TextSegment[]>(() => {
    const chars = Array.from(original);
    const total = chars.length;

    const ranges: TextRange[] = [];
    for (const c of confirmed) {
      if (typeof c.start === 'number' && typeof c.end === 'number' && c.end > c.start) {
        ranges.push({
          id: c.id,
          kind: 'confirmed',
          start: Math.max(0, Math.min(total, c.start)),
          end: Math.max(0, Math.min(total, c.end)),
          label: `Confirmed: ${c.summary}`,
        });
      }
    }
    for (const u of unclear) {
      if (typeof u.start === 'number' && typeof u.end === 'number' && u.end > u.start) {
        ranges.push({
          id: u.id,
          kind: 'unclear',
          start: Math.max(0, Math.min(total, u.start)),
          end: Math.max(0, Math.min(total, u.end)),
          label: `Unclear: ${u.reason}`,
        });
      }
    }

    const boundaries = new Set<number>([0, total]);
    for (const r of ranges) {
      boundaries.add(r.start);
      boundaries.add(r.end);
    }
    if (activeHighlight) {
      boundaries.add(Math.max(0, Math.min(total, activeHighlight.start)));
      boundaries.add(Math.max(0, Math.min(total, activeHighlight.end)));
    }

    const sorted = Array.from(boundaries).sort((a, b) => a - b);
    const result: TextSegment[] = [];

    for (let i = 0; i < sorted.length - 1; i++) {
      const s = sorted[i];
      const e = sorted[i + 1];
      if (e <= s) continue;

      const covering = ranges.filter((r) => r.start <= s && r.end >= e);
      const isActive = Boolean(
        activeHighlight && activeHighlight.start <= s && activeHighlight.end >= e,
      );
      const unclearMatch = covering.find((r) => r.kind === 'unclear');
      const confirmedMatch = covering.find((r) => r.kind === 'confirmed');

      result.push({
        key: `${s}-${e}`,
        text: chars.slice(s, e).join(''),
        isActive,
        unclearMatch,
        confirmedMatch,
      });
    }

    return result;
  }, [original, confirmed, unclear, activeHighlight]);

  useEffect(() => {
    if (activeHighlight && activeSpanRef.current) {
      activeSpanRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeHighlight]);

  let attachedActiveRef = false;

  return (
    <aside className="flex flex-col rounded-xl border border-line bg-surface lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.5rem)]">
      <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3.5">
        <h2 className="font-display text-base font-semibold tracking-tight text-ink">
          Original request
        </h2>
        <div className="flex items-center gap-2 text-xs text-ink-subtle tabular-nums">
          <span>{wordCount} words</span>
          <span aria-hidden="true">·</span>
          <span>{codePointCount} chars</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-line px-5 py-2.5 text-xs text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-xs border-b-2 border-confirmed-line bg-confirmed-bg"
            aria-hidden="true"
          />
          Confirmed quote
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-xs border-b-2 border-unclear-line bg-unclear-bg"
            aria-hidden="true"
          />
          Unclear wording
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-xs bg-active-hl ring-1 ring-amber-400"
            aria-hidden="true"
          />
          Selected citation
        </span>
        {activeHighlight && (
          <button
            type="button"
            onClick={() => onSelectHighlight(null)}
            className="ml-auto text-xs font-medium text-accent hover:text-accent-hover cursor-pointer whitespace-nowrap"
          >
            Clear highlight
          </button>
        )}
      </div>

      <div className="overflow-y-auto px-5 py-5">
        <p className="whitespace-pre-wrap text-[15px] leading-[1.75] text-ink">
          {segments.map((seg) => {
            const targetMatch = seg.unclearMatch ?? seg.confirmedMatch;

            if (!seg.isActive && !targetMatch) {
              return <span key={seg.key}>{seg.text}</span>;
            }

            let refProp: ((el: HTMLSpanElement | null) => void) | undefined;
            if (seg.isActive && !attachedActiveRef) {
              attachedActiveRef = true;
              refProp = (el) => {
                activeSpanRef.current = el;
              };
            }

            const className = seg.isActive
              ? 'rounded-xs bg-active-hl px-0.5 text-active-hl-ink ring-1 ring-amber-400 transition-colors cursor-pointer'
              : seg.unclearMatch
                ? 'rounded-xs border-b-2 border-unclear-line bg-unclear-bg/90 px-0.5 text-unclear-ink hover:bg-unclear-bg transition-colors cursor-pointer'
                : 'rounded-xs border-b-2 border-confirmed-line bg-confirmed-bg/90 px-0.5 text-confirmed-ink hover:bg-confirmed-bg transition-colors cursor-pointer';

            return (
              <span
                key={seg.key}
                ref={refProp}
                className={className}
                title={targetMatch?.label}
                onClick={() => {
                  if (targetMatch) {
                    onSelectHighlight({
                      id: targetMatch.id,
                      kind: targetMatch.kind,
                      start: targetMatch.start,
                      end: targetMatch.end,
                    });
                  }
                }}
              >
                {seg.text}
              </span>
            );
          })}
        </p>
      </div>
    </aside>
  );
}
