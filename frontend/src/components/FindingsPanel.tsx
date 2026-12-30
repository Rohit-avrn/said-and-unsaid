import { ArrowRight, Check, Pencil, Plus, Quote, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type {
  ActiveHighlight,
  ConfirmedFinding,
  FindingCategory,
  MissingFinding,
  PriorityLevel,
  UnclearFinding,
} from '../types';

interface FindingsPanelProps {
  confirmed: ConfirmedFinding[];
  unclear: UnclearFinding[];
  missing: MissingFinding[];
  activeHighlight: ActiveHighlight;
  onSelectHighlight: (highlight: ActiveHighlight) => void;
  onUpdateConfirmed: (items: ConfirmedFinding[]) => void;
  onUpdateUnclear: (items: UnclearFinding[]) => void;
  onUpdateMissing: (items: MissingFinding[]) => void;
  onPromoteUnclearToConfirmed: (item: UnclearFinding) => void;
}

const CATEGORIES: FindingCategory[] = [
  'deliverable',
  'feature',
  'constraint',
  'date',
  'responsibility',
  'other',
];

const PRIORITIES: PriorityLevel[] = ['high', 'medium', 'low'];

type FilterKind = 'all' | 'confirmed' | 'unclear' | 'missing';

function nextId(prefix: string, items: Array<{ id: string }>): string {
  const nums = items
    .map((i) => Number(i.id.replace(/^\D+/, '')))
    .filter((n) => Number.isFinite(n));
  return `${prefix}${(nums.length ? Math.max(...nums) : 0) + 1}`;
}

export default function FindingsPanel({
  confirmed,
  unclear,
  missing,
  activeHighlight,
  onSelectHighlight,
  onUpdateConfirmed,
  onUpdateUnclear,
  onUpdateMissing,
  onPromoteUnclearToConfirmed,
}: FindingsPanelProps) {
  const [filter, setFilter] = useState<FilterKind>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftConfirmed, setDraftConfirmed] = useState<ConfirmedFinding | null>(null);
  const [draftUnclear, setDraftUnclear] = useState<UnclearFinding | null>(null);
  const [draftMissing, setDraftMissing] = useState<MissingFinding | null>(null);

  const [addingKind, setAddingKind] = useState<'confirmed' | 'unclear' | 'missing' | null>(null);
  const [newSummary, setNewSummary] = useState('');
  const [newQuote, setNewQuote] = useState('');
  const [newCategory, setNewCategory] = useState<FindingCategory>('deliverable');
  const [newIsDeliverable, setNewIsDeliverable] = useState(true);
  const [newReason, setNewReason] = useState('');
  const [newQuestion, setNewQuestion] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [newPriority, setNewPriority] = useState<PriorityLevel>('high');

  const resetAddForm = () => {
    setAddingKind(null);
    setNewSummary('');
    setNewQuote('');
    setNewCategory('deliverable');
    setNewIsDeliverable(true);
    setNewReason('');
    setNewQuestion('');
    setNewTopic('');
    setNewPriority('high');
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (addingKind === 'confirmed' && newSummary.trim()) {
      onUpdateConfirmed([
        ...confirmed,
        {
          id: nextId('c', confirmed),
          category: newCategory,
          summary: newSummary.trim(),
          quote: newQuote.trim(),
          is_deliverable: newIsDeliverable,
        },
      ]);
      resetAddForm();
    } else if (addingKind === 'unclear' && newQuote.trim() && newQuestion.trim()) {
      onUpdateUnclear([
        ...unclear,
        {
          id: nextId('u', unclear),
          quote: newQuote.trim(),
          reason: newReason.trim() || 'Wording needs clarification.',
          question: newQuestion.trim(),
        },
      ]);
      resetAddForm();
    } else if (addingKind === 'missing' && newTopic.trim() && newQuestion.trim()) {
      onUpdateMissing([
        ...missing,
        {
          id: nextId('m', missing),
          topic: newTopic.trim(),
          question: newQuestion.trim(),
          priority: newPriority,
        },
      ]);
      resetAddForm();
    }
  };

  const showConfirmed = filter === 'all' || filter === 'confirmed';
  const showUnclear = filter === 'all' || filter === 'unclear';
  const showMissing = filter === 'all' || filter === 'missing';

  return (
    <div className="space-y-6">
      {/* Interactive filter & add row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center gap-1 rounded-lg bg-surface-subtle p-1"
          role="group"
          aria-label="Filter findings"
        >
          {(
            [
              ['all', `All (${confirmed.length + unclear.length + missing.length})`],
              ['confirmed', `Confirmed (${confirmed.length})`],
              ['unclear', `Unclear (${unclear.length})`],
              ['missing', `Missing (${missing.length})`],
            ] as Array<[FilterKind, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                filter === key
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setAddingKind(addingKind === 'confirmed' ? null : 'confirmed')}
            className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1.5 font-medium text-ink hover:bg-surface-subtle cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add confirmed
          </button>
          <button
            type="button"
            onClick={() => setAddingKind(addingKind === 'missing' ? null : 'missing')}
            className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1.5 font-medium text-ink hover:bg-surface-subtle cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add missing
          </button>
        </div>
      </div>

      {/* Add form */}
      {addingKind && (
        <form
          onSubmit={handleAddSubmit}
          className="space-y-3 rounded-lg border border-line-strong bg-surface-subtle/50 p-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink">
              {addingKind === 'confirmed'
                ? 'New confirmed requirement'
                : addingKind === 'unclear'
                  ? 'New unclear wording'
                  : 'New missing decision'}
            </h3>
            <button
              type="button"
              onClick={resetAddForm}
              className="rounded p-1 text-ink-subtle hover:text-ink cursor-pointer"
              aria-label="Close form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {addingKind === 'confirmed' && (
            <>
              <input
                type="text"
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                placeholder="Clear short requirement (e.g., 5-page marketing website)"
                className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
                required
              />
              <input
                type="text"
                value={newQuote}
                onChange={(e) => setNewQuote(e.target.value)}
                placeholder="Supporting quote from the request (optional for manual edits)"
                className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
              />
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="flex items-center gap-2 text-ink-muted">
                  Category
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as FindingCategory)}
                    className="rounded border border-line-strong bg-surface px-2 py-1 text-ink"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="inline-flex items-center gap-1.5 text-ink-muted">
                  <input
                    type="checkbox"
                    checked={newIsDeliverable}
                    onChange={(e) => setNewIsDeliverable(e.target.checked)}
                  />
                  Include in deliverables checklist
                </label>
              </div>
            </>
          )}

          {addingKind === 'unclear' && (
            <>
              <input
                type="text"
                value={newQuote}
                onChange={(e) => setNewQuote(e.target.value)}
                placeholder="Exact unclear phrase"
                className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
                required
              />
              <input
                type="text"
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
                placeholder="Why this wording is ambiguous"
                className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
              />
              <input
                type="text"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder="Clarifying question for the client"
                className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
                required
              />
            </>
          )}

          {addingKind === 'missing' && (
            <>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  placeholder="Missing topic (e.g., Hosting ownership)"
                  className="flex-1 rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
                  required
                />
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as PriorityLevel)}
                  className="rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p} priority
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder="Question for the client"
                className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
                required
              />
            </>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              className="rounded-md bg-accent px-3.5 py-1.5 text-xs font-medium text-white hover:bg-accent-hover cursor-pointer"
            >
              Add finding
            </button>
            <button
              type="button"
              onClick={resetAddForm}
              className="rounded-md border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Confirmed Requirements */}
      {showConfirmed && (
        <section>
          <div className="mb-3 flex items-baseline justify-between border-b border-line pb-2">
            <h3 className="font-display text-sm font-semibold text-confirmed-ink">
              Confirmed requirements
            </h3>
            <span className="text-xs text-ink-subtle tabular-nums">
              {confirmed.length} {confirmed.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          {confirmed.length === 0 ? (
            <p className="py-4 text-sm text-ink-subtle">
              No explicitly confirmed requirements identified yet.
            </p>
          ) : (
            <div className="divide-y divide-line">
              {confirmed.map((item) => {
                const isEditing = editingId === item.id && draftConfirmed;
                const isHighlighted = activeHighlight?.id === item.id;

                if (isEditing && draftConfirmed) {
                  return (
                    <div key={item.id} className="space-y-3 py-4">
                      <input
                        type="text"
                        value={draftConfirmed.summary}
                        onChange={(e) =>
                          setDraftConfirmed({ ...draftConfirmed, summary: e.target.value })
                        }
                        className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
                      />
                      <div className="flex flex-wrap items-center gap-4 text-xs">
                        <select
                          value={draftConfirmed.category}
                          onChange={(e) =>
                            setDraftConfirmed({
                              ...draftConfirmed,
                              category: e.target.value as FindingCategory,
                            })
                          }
                          className="rounded border border-line-strong bg-surface px-2 py-1 text-ink"
                        >
                          {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <label className="inline-flex items-center gap-1.5 text-ink-muted">
                          <input
                            type="checkbox"
                            checked={draftConfirmed.is_deliverable}
                            onChange={(e) =>
                              setDraftConfirmed({
                                ...draftConfirmed,
                                is_deliverable: e.target.checked,
                              })
                            }
                          />
                          Deliverable item
                        </label>
                        <div className="ml-auto flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateConfirmed(
                                confirmed.map((c) => (c.id === item.id ? draftConfirmed : c)),
                              );
                              setEditingId(null);
                              setDraftConfirmed(null);
                            }}
                            className="inline-flex items-center gap-1 rounded bg-accent px-2.5 py-1 font-medium text-white hover:bg-accent-hover cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" /> Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setDraftConfirmed(null);
                            }}
                            className="rounded border border-line px-2.5 py-1 text-ink-muted hover:text-ink cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <article
                    key={item.id}
                    className={`py-3.5 transition-colors ${isHighlighted ? 'bg-active-hl/30 -mx-2 px-2 rounded-md' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
                          <span className="font-medium text-confirmed-ink">Confirmed</span>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{item.category}</span>
                          {item.is_deliverable && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>Deliverable</span>
                            </>
                          )}
                        </div>
                        <p className="text-sm font-medium text-ink">{item.summary}</p>
                        {item.quote && (
                          <div className="pt-1">
                            {typeof item.start === 'number' && typeof item.end === 'number' ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onSelectHighlight({
                                    id: item.id,
                                    kind: 'confirmed',
                                    start: item.start!,
                                    end: item.end!,
                                  })
                                }
                                className="inline-flex items-start gap-1.5 text-left text-xs text-accent hover:text-accent-hover cursor-pointer"
                              >
                                <Quote className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                                <span>“{item.quote}”</span>
                              </button>
                            ) : (
                              <p className="text-xs text-ink-subtle">“{item.quote}”</p>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setDraftConfirmed({ ...item });
                          }}
                          className="rounded p-1.5 text-ink-subtle hover:bg-surface-subtle hover:text-ink cursor-pointer"
                          aria-label={`Edit ${item.summary}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateConfirmed(confirmed.filter((c) => c.id !== item.id))}
                          className="rounded p-1.5 text-ink-subtle hover:bg-missing-bg hover:text-missing-ink cursor-pointer"
                          aria-label={`Remove ${item.summary}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Unclear Wording */}
      {showUnclear && (
        <section>
          <div className="mb-3 flex items-baseline justify-between border-b border-line pb-2">
            <h3 className="font-display text-sm font-semibold text-unclear-ink">
              Unclear or vague wording
            </h3>
            <span className="text-xs text-ink-subtle tabular-nums">
              {unclear.length} {unclear.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          {unclear.length === 0 ? (
            <p className="py-4 text-sm text-ink-subtle">No ambiguous wording flagged.</p>
          ) : (
            <div className="divide-y divide-line">
              {unclear.map((item) => {
                const isEditing = editingId === item.id && draftUnclear;
                const isHighlighted = activeHighlight?.id === item.id;

                if (isEditing && draftUnclear) {
                  return (
                    <div key={item.id} className="space-y-2.5 py-4">
                      <input
                        type="text"
                        value={draftUnclear.reason}
                        onChange={(e) =>
                          setDraftUnclear({ ...draftUnclear, reason: e.target.value })
                        }
                        placeholder="Why this is unclear"
                        className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
                      />
                      <input
                        type="text"
                        value={draftUnclear.question}
                        onChange={(e) =>
                          setDraftUnclear({ ...draftUnclear, question: e.target.value })
                        }
                        placeholder="Clarifying question"
                        className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
                      />
                      <div className="flex items-center justify-end gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateUnclear(
                              unclear.map((u) => (u.id === item.id ? draftUnclear : u)),
                            );
                            setEditingId(null);
                            setDraftUnclear(null);
                          }}
                          className="inline-flex items-center gap-1 rounded bg-accent px-2.5 py-1 font-medium text-white hover:bg-accent-hover cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" /> Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setDraftUnclear(null);
                          }}
                          className="rounded border border-line px-2.5 py-1 text-ink-muted hover:text-ink cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <article
                    key={item.id}
                    className={`py-3.5 transition-colors ${isHighlighted ? 'bg-active-hl/30 -mx-2 px-2 rounded-md' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
                          <span className="font-medium text-unclear-ink">Unclear</span>
                          {typeof item.start === 'number' && typeof item.end === 'number' ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <button
                                type="button"
                                onClick={() =>
                                  onSelectHighlight({
                                    id: item.id,
                                    kind: 'unclear',
                                    start: item.start!,
                                    end: item.end!,
                                  })
                                }
                                className="font-medium text-accent hover:text-accent-hover cursor-pointer"
                              >
                                Cite “{item.quote}”
                              </button>
                            </>
                          ) : (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>“{item.quote}”</span>
                            </>
                          )}
                        </div>
                        <p className="text-sm text-ink">{item.reason}</p>
                        <p className="text-xs text-ink-muted">Question: {item.question}</p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onPromoteUnclearToConfirmed(item)}
                          className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-confirmed-ink hover:bg-confirmed-bg cursor-pointer whitespace-nowrap"
                          title="Move to confirmed"
                        >
                          Confirm
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setDraftUnclear({ ...item });
                          }}
                          className="rounded p-1.5 text-ink-subtle hover:bg-surface-subtle hover:text-ink cursor-pointer"
                          aria-label={`Edit unclear item ${item.quote}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateUnclear(unclear.filter((u) => u.id !== item.id))}
                          className="rounded p-1.5 text-ink-subtle hover:bg-missing-bg hover:text-missing-ink cursor-pointer"
                          aria-label={`Remove unclear item ${item.quote}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Missing Decisions */}
      {showMissing && (
        <section>
          <div className="mb-3 flex items-baseline justify-between border-b border-line pb-2">
            <h3 className="font-display text-sm font-semibold text-missing-ink">
              Missing decisions
            </h3>
            <span className="text-xs text-ink-subtle tabular-nums">
              {missing.length} {missing.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          {missing.length === 0 ? (
            <p className="py-4 text-sm text-ink-subtle">No missing decisions flagged.</p>
          ) : (
            <div className="divide-y divide-line">
              {missing.map((item) => {
                const isEditing = editingId === item.id && draftMissing;

                if (isEditing && draftMissing) {
                  return (
                    <div key={item.id} className="space-y-2.5 py-4">
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={draftMissing.topic}
                          onChange={(e) =>
                            setDraftMissing({ ...draftMissing, topic: e.target.value })
                          }
                          className="flex-1 rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
                        />
                        <select
                          value={draftMissing.priority}
                          onChange={(e) =>
                            setDraftMissing({
                              ...draftMissing,
                              priority: e.target.value as PriorityLevel,
                            })
                          }
                          className="rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
                        >
                          {PRIORITIES.map((p) => (
                            <option key={p} value={p}>
                              {p} priority
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="text"
                        value={draftMissing.question}
                        onChange={(e) =>
                          setDraftMissing({ ...draftMissing, question: e.target.value })
                        }
                        className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-ink"
                      />
                      <div className="flex items-center justify-end gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateMissing(
                              missing.map((m) => (m.id === item.id ? draftMissing : m)),
                            );
                            setEditingId(null);
                            setDraftMissing(null);
                          }}
                          className="inline-flex items-center gap-1 rounded bg-accent px-2.5 py-1 font-medium text-white hover:bg-accent-hover cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" /> Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setDraftMissing(null);
                          }}
                          className="rounded border border-line px-2.5 py-1 text-ink-muted hover:text-ink cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <article key={item.id} className="py-3.5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 text-xs text-ink-subtle">
                          <span
                            className={`font-medium capitalize ${
                              item.priority === 'high'
                                ? 'text-missing-ink'
                                : item.priority === 'medium'
                                  ? 'text-unclear-ink'
                                  : 'text-ink-muted'
                            }`}
                          >
                            {item.priority} priority
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Not stated in request</span>
                        </div>
                        <p className="text-sm font-medium text-ink">{item.topic}</p>
                        <p className="text-xs text-ink-muted">{item.question}</p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setDraftMissing({ ...item });
                          }}
                          className="rounded p-1.5 text-ink-subtle hover:bg-surface-subtle hover:text-ink cursor-pointer"
                          aria-label={`Edit ${item.topic}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateMissing(missing.filter((m) => m.id !== item.id))}
                          className="rounded p-1.5 text-ink-subtle hover:bg-missing-bg hover:text-missing-ink cursor-pointer"
                          aria-label={`Remove ${item.topic}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
