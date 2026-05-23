import type { Problem } from "@hibikei/shared";

const ENDPOINT = "/api/problems";

export async function listProblems(): Promise<Problem[]> {
  const res = await fetch(ENDPOINT);
  if (!res.ok) throw new Error(`Failed to list problems: ${res.status}`);
  return res.json();
}

export async function saveProblem(problem: Problem): Promise<{ ok: true; path: string }> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(problem),
  });
  if (!res.ok) throw new Error(`Failed to save problem: ${res.status}`);
  return res.json();
}

export async function deleteProblem(
  problem: Pick<Problem, "id" | "subject">,
): Promise<{ ok: true; path: string }> {
  const res = await fetch(ENDPOINT, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: problem.id, subject: problem.subject }),
  });
  if (!res.ok) throw new Error(`Failed to delete problem: ${res.status}`);
  return res.json();
}
