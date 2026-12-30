export type FindingCategory =
  | 'deliverable'
  | 'feature'
  | 'constraint'
  | 'date'
  | 'responsibility'
  | 'other';

export type PriorityLevel = 'high' | 'medium' | 'low';

export interface ConfirmedFinding {
  id: string;
  category: FindingCategory;
  summary: string;
  quote: string;
  is_deliverable: boolean;
  start?: number;
  end?: number;
}

export interface UnclearFinding {
  id: string;
  quote: string;
  reason: string;
  question: string;
  start?: number;
  end?: number;
}

export interface MissingFinding {
  id: string;
  topic: string;
  question: string;
  priority: PriorityLevel;
}

export interface QuestionItem {
  priority: PriorityLevel;
  question: string;
}

export interface ChecklistItem {
  item: string;
  done: boolean;
}

export interface BriefSections {
  confirmed: string[];
  unclear: string[];
  missing: string[];
}

export interface CompletenessSummary {
  confirmed: number;
  unclear: number;
  missing: number;
  high_priority_open: number;
}

export interface AnalysisResponse {
  original: string;
  confirmed: ConfirmedFinding[];
  unclear: UnclearFinding[];
  missing: MissingFinding[];
  warnings: string[];
  questions: QuestionItem[];
  checklist: ChecklistItem[];
  brief: BriefSections;
  completeness: CompletenessSummary;
  brief_text: string;
}

export interface BriefRebuildResponse {
  questions: QuestionItem[];
  checklist: ChecklistItem[];
  brief: BriefSections;
  completeness: CompletenessSummary;
  brief_text: string;
}

export type ActiveHighlight =
  | {
      id: string;
      kind: 'confirmed' | 'unclear';
      start: number;
      end: number;
    }
  | null;
