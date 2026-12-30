import { Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { QuestionItem } from '../types';

interface QuestionsPanelProps {
  questions: QuestionItem[];
  onCopyQuestions: (selectedQuestions: string[]) => void;
}

export default function QuestionsPanel({ questions, onCopyQuestions }: QuestionsPanelProps) {
  const [selected, setSelected] = useState<boolean[]>(() => questions.map(() => true));
  const [edits, setEdits] = useState<string[]>(() => questions.map((q) => q.question));

  useEffect(() => {
    setSelected(questions.map(() => true));
    setEdits(questions.map((q) => q.question));
  }, [questions]);

  const handleCopy = () => {
    const active = edits.filter((_, idx) => selected[idx] && edits[idx].trim().length > 0);
    onCopyQuestions(active);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="space-y-0.5">
          <h3 className="font-display text-sm font-semibold text-ink">
            Prioritized questions for the client
          </h3>
          <p className="text-xs text-ink-subtle">
            Uncheck items to exclude them, or edit wording before copying into an email.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover cursor-pointer whitespace-nowrap shrink-0"
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          Copy client message
        </button>
      </div>

      {questions.length === 0 ? (
        <p className="py-4 text-sm text-ink-subtle">
          No open questions remaining. Everything is either confirmed or removed.
        </p>
      ) : (
        <div className="divide-y divide-line">
          {questions.map((q, idx) => (
            <div key={`${q.priority}-${idx}`} className="flex items-start gap-3 py-3.5">
              <input
                type="checkbox"
                checked={selected[idx] ?? true}
                onChange={(e) => {
                  const next = [...selected];
                  next[idx] = e.target.checked;
                  setSelected(next);
                }}
                aria-label={`Include question ${idx + 1}`}
                className="mt-1.5 h-4 w-4 accent-accent"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-xs font-medium">
                  <span
                    className={`capitalize ${
                      q.priority === 'high'
                        ? 'text-missing-ink'
                        : q.priority === 'medium'
                          ? 'text-unclear-ink'
                          : 'text-ink-muted'
                    }`}
                  >
                    {q.priority} priority
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={edits[idx] ?? q.question}
                  onChange={(e) => {
                    const next = [...edits];
                    next[idx] = e.target.value;
                    setEdits(next);
                  }}
                  className="w-full resize-y rounded-md border border-transparent bg-transparent px-1 py-0.5 text-sm leading-relaxed text-ink hover:border-line focus:border-line-strong focus:bg-surface"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
