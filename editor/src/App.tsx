import { useCallback, useEffect, useState } from "react";
import type { Problem, UnitDefinition } from "@hibikei/shared";
import { listProblems, saveProblem, deleteProblem } from "./api/problems";
import { listUnits, saveUnits } from "./api/units";
import { ProblemForm } from "./components/ProblemForm";
import { ProblemList } from "./components/ProblemList";

export default function App() {
  const [problems, setProblems] = useState<Problem[]>([]);
  const [units, setUnits] = useState<UnitDefinition[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formDirty, setFormDirty] = useState(false);

  const guardDirty = (action: () => void) => {
    if (formDirty && !confirm("未保存の変更があります。破棄して進めますか？")) return;
    action();
  };

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pList, uList] = await Promise.all([listProblems(), listUnits()]);
      setProblems(pList);
      setUnits(uList);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const selected = problems.find((p) => p.id === selectedId);

  const handleSave = async (problem: Problem) => {
    await saveProblem(problem);
    await refresh();
    setSelectedId(problem.id);
  };

  const handleDelete = async (problem: Problem) => {
    await deleteProblem(problem);
    if (selectedId === problem.id) setSelectedId(null);
    await refresh();
  };

  const handleAddUnit = async (unit: UnitDefinition) => {
    const next = [...units.filter((u) => !(u.subject === unit.subject && u.name === unit.name)), unit];
    await saveUnits(next);
    setUnits(next);
  };

  return (
    <div
      style={{
        fontFamily: "system-ui, -apple-system, sans-serif",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <header
        style={{
          padding: "0.75rem 1rem",
          borderBottom: "1px solid #e5e7eb",
          background: "#1e3a8a",
          color: "white",
          display: "flex",
          alignItems: "center",
          gap: "1rem",
        }}
      >
        <h1 style={{ margin: 0, fontSize: "1.1rem" }}>日々計 — 問題制作エディタ</h1>
        <span style={{ fontSize: "0.85rem", opacity: 0.85 }}>
          ローカル限定 / 出力先: problems/
        </span>
        {loading && <span style={{ marginLeft: "auto", fontSize: "0.85rem" }}>読み込み中...</span>}
        {error && (
          <span style={{ marginLeft: "auto", fontSize: "0.85rem", color: "#fca5a5" }}>
            エラー: {error}
          </span>
        )}
      </header>

      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <aside
          style={{
            width: "320px",
            padding: "1rem",
            borderRight: "1px solid #e5e7eb",
            background: "#f9fafb",
            overflow: "hidden",
          }}
        >
          <ProblemList
            problems={problems}
            selectedId={selectedId}
            onSelect={(id) => guardDirty(() => setSelectedId(id))}
            onRefresh={refresh}
            onDelete={handleDelete}
          />
        </aside>
        <main style={{ flex: 1, padding: "1.5rem", overflowY: "auto" }}>
          <ProblemForm
            key={selected?.id ?? "new"}
            initial={selected}
            units={units}
            onSave={handleSave}
            onAddUnit={handleAddUnit}
            onDirtyChange={setFormDirty}
          />
        </main>
      </div>
    </div>
  );
}
