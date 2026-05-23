import type { UnitDefinition } from "@hibikei/shared";

const ENDPOINT = "/api/units";

export async function listUnits(): Promise<UnitDefinition[]> {
  const res = await fetch(ENDPOINT);
  if (!res.ok) throw new Error(`Failed to list units: ${res.status}`);
  return res.json();
}

export async function saveUnits(units: UnitDefinition[]): Promise<{ ok: true }> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(units),
  });
  if (!res.ok) throw new Error(`Failed to save units: ${res.status}`);
  return res.json();
}
