export type UserRole = "user" | "admin";

export type User = {
  id: string;
  name: string;
  avatar?: string;
  role: UserRole;
  pin?: string;
  createdAt: string;
};

export type UserProgress = {
  userId: string;
  currentStreak: number;
  longestStreak: number;
  lastPlayedDate: string;
  totalProblems: number;
  totalCorrect: number;
  rescueTickets: number;
  ticketsEarnedTotal: number;
  ticketsConsumedTotal: number;
};

export type DailyRecord = {
  userId: string;
  date: string;
  problems: {
    problemId: string;
    correct: boolean;
    timeMs: number;
  }[];
  completed: boolean;
};

export type WeakUnits = {
  userId: string;
  byUnit: Record<string, { attempts: number; correct: number }>;
};
