import { useMemo, useState } from "react";
import type { Problem, Subject } from "@hibikei/shared";
import { MixedContent } from "./MixedContent";

type Props = {
  problems: Problem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRefresh: () => void;
  onDelete: (problem: Problem) => Promise<void>;
};

export function ProblemList({ problems, selectedId, onSelect, onRefresh, onDelete }: Props) {
  const [filterSubject, setFilterSubject] = useState<Subject | "all">("all");
  const [filterUnit, setFilterUnit] = useState<string>("");

  const units = useMemo(() => {
    const set = new Set<string>();
    problems.forEach((p) => {
      if (filterSubject === "all" || p.subject === filterSubject) set.add(p.unit);
    });
    return Array.from(set).sort();
  }, [problems, filterSubject]);

  const filtered = problems.filter((p) => {
    if (filterSubject !== "all" && p.subject !== filterSubject) return false;
    if (filterUnit && p.unit !== filterUnit) return false;
    return true;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", height: "100%" }}>
      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
        <h2 style={{ margin: 0, flex: 1 }}>問題一覧 ({filtered.length})</h2>
        <button onClick={onRefresh}>↻</button>
      </div>

      <div style={{ display: "flex", gap: "0.5rem" }}>
        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value as Subject | "all")}
        >
          <option value="all">全教科</option>
          <option value="algebra">代数</option>
          <option value="geometry">幾何</option>
          <option value="english">英語</option>
        </select>
        <select value={filterUnit} onChange={(e) => setFilterUnit(e.target.value)}>
          <option value="">全単元</option>
          {units.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
      </div>

      <ul
        style={{
          listStyle: "none",
          margin: 0,
          padding: 0,
          overflowY: "auto",
          flex: 1,
          border: "1px solid #e5e7eb",
          borderRadius: "0.375rem",
        }}
      >
        {filtered.map((p) => (
          <li
            key={p.id}
            onClick={() => onSelect(p.id)}
            style={{
              padding: "0.5rem",
              cursor: "pointer",
              background: selectedId === p.id ? "#dbeafe" : "white",
              borderBottom: "1px solid #f3f4f6",
              display: "flex",
              alignItems: "flex-start",
              gap: "0.5rem",
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: "0.8rem", color: "#6b7280" }}>
                {p.subject} / {p.unit} / Lv.{p.level}
              </div>
              <div
                style={{
                  fontSize: "0.95rem",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {p.question ? <MixedContent source={p.question} /> : "（未入力）"}
              </div>
            </div>
            <button
              type="button"
              onClick={async (e) => {
                e.stopPropagation();
                const preview = p.question ? p.question.slice(0, 30) : "（未入力）";
                if (!confirm(`この問題を削除しますか？\n\n${p.subject} / ${p.unit}\n${preview}`)) return;
                await onDelete(p);
              }}
              title="削除"
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
                fontSize: "0.9rem",
                padding: "0.25rem 0.4rem",
                color: "#9ca3af",
                borderRadius: "0.25rem",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "#fee2e2";
                e.currentTarget.style.color = "#dc2626";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.color = "#9ca3af";
              }}
            >
              🗑
            </button>
          </li>
        ))}
        {filtered.length === 0 && (
          <li style={{ padding: "1rem", color: "#9ca3af", textAlign: "center" }}>
            該当する問題なし
          </li>
        )}
      </ul>
    </div>
  );
}
