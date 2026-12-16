export type TAttemptSummary = {
  attemptId: number;
  status: 'in_progress' | 'submitted' | 'graded';
  durationMinutes?: number;
};

export type SavedAttempt = {
  attemptId: string;
  lastSavedAt: string;
  timeSpentSeconds: number;
  currentPartNo: number;
  answeredCount: number;
};

export type AttemptSummary = TAttemptSummary;
