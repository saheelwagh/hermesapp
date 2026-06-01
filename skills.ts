/**
 * Skill representations for Hermes AI Fitness Coach
 */

export interface UserFitnessProfile {
  primaryGoal: 'fat_loss' | 'muscle_gain' | 'recomposition' | 'maintenance' | 'athletic_performance';
  fitnessPhase: 'aggressive_mini_cut' | 'moderate_cut' | 'recomposition' | 'maintenance' | 'lean_bulk' | 'long_bulk';
  experienceLevel: 'beginner' | 'intermediate' | 'advanced';
  equipment: 'none' | 'resistance_bands' | 'home_gym' | 'commercial_gym';
  availableDaysPerWeek: number;
  preferredSessionDurationMinutes: number;
  injuries: string[];
  timelineDays: number; // Enforced 21 to 180
}

export interface MasterTimeline {
  startDate: string;
  endDate: string;
  totalDurationDays: number;
  phaseSequence: string[];
  milestones: Milestone[];
}

export interface Milestone {
  title: string;
  targetDate: string;
  description: string;
}

export interface PeriodGoal {
  blockName: string; // e.g., "Month 1: Foundation"
  startDate: string;
  endDate: string;
  assignedSplit: 'Full_Body' | 'Upper_Lower' | 'Push_Pull_Legs';
  primaryMeasurable: string; // e.g., "Weight (weekly)", "Strength consistency"
  targetValue: string;
}

export interface HabitBlock {
  startDate: string;
  endDate: string;
  focusThemes: string[];
  complianceRate: number; // 0.0 to 1.0
  adjustmentDirectives: string[]; // Notes from the difficulty_adjuster
}

export interface WeeklyWorkoutPlan {
  weekStartDate: string;
  habitBlockId: string;
  sessions: DailySession[];
}

export interface DailySession {
  date: string;
  dayOfWeek: string;
  type: 'Push' | 'Pull' | 'Legs' | 'Upper' | 'Lower' | 'Full_Body' | 'Rest';
  exercises: Exercise[];
  status: 'pending' | 'completed' | 'partial' | 'skipped';
  feedback?: SessionFeedback;
}

export interface Exercise {
  name: string;
  sets: number;
  reps: string; // E.g., "8-10", "To failure"
  restPeriodSeconds: number;
  notes?: string;
}

export interface SessionFeedback {
  difficulty: 'too_easy' | 'right' | 'too_hard';
  energyLevel: number; // 1 to 5
  painReported: boolean;
  painNotes?: string;
}

export interface ExternalEvent {
  eventType: 'injury' | 'travel' | 'schedule_conflict' | 'other';
  startDate: string;
  endDate?: string;
  description: string;
  impactResolution: 'compress' | 'shift' | 'substitute' | 'skip';
}