import type { UnitDefinition } from "../types/unit";
import unitsData from "../../../problems/units.json";

/**
 * 単元マスタ。問題JSONと同じく Git 管理（problems/units.json）。
 * エディタから API 経由で追加・更新できる。
 */
export const UNITS: UnitDefinition[] = unitsData as UnitDefinition[];

export function findUnit(subject: string, name: string): UnitDefinition | undefined {
  return UNITS.find((u) => u.subject === subject && u.name === name);
}

export function unitsBySubject(subject: string): UnitDefinition[] {
  return UNITS.filter((u) => u.subject === subject);
}
