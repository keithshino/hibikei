import type { Subject, ProblemType } from "@hibikei/shared";

const ENDPOINT = "/api/calc";

export type CalcRequest = {
  question: string;
  subject: Subject;
  unit: string;
  type: ProblemType;
};

export type CalcNumericResult = { answer: string };
export type CalcChoiceResult = { choices: string[]; correctIndex: number };
export type CalcResult = CalcNumericResult | CalcChoiceResult;

export async function calcAnswer(req: CalcRequest): Promise<CalcResult> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? `Failed to calc: ${res.status}`);
  return body;
}
