export type Subject = "algebra" | "geometry" | "english";

export type ProblemType = "numeric" | "choice";

export type AnswerFormat = "integer" | "decimal" | "fraction" | "exact";

export type Level = 1 | 2 | 3 | 4 | 5;

export type Problem = {
  id: string;
  subject: Subject;
  unit: string;
  level: Level;
  type: ProblemType;
  question: string;
  /** 共通指示文の上書き。空なら単元マスタから取得。 */
  instruction?: string;
  figure?: string;
  answer: string;
  answerFormat?: AnswerFormat;
  choices?: string[];
  hint?: string;
  solution?: string;
  source?: string;
  createdAt: string;
  updatedAt: string;
};

export type ProblemTemplate = {
  id: string;
  subject: Subject;
  unit: string;
  level: Level;
  type: ProblemType;
  questionTemplate: string;
  params: Record<string, { min: number; max: number; exclude?: number[] }>;
  answerExpr: string;
  choicesExpr?: string[];
  constraints?: string[];
  createdAt: string;
  updatedAt: string;
};
