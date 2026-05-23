import { useState, useEffect, useRef } from "react";
import type { Problem, Subject, ProblemType, Level, UnitDefinition } from "@hibikei/shared";
import { MathField } from "./MathField";
import { Formula } from "./Formula";
import { MixedContent } from "./MixedContent";
import { calcAnswer } from "../api/calc";

type Props = {
  initial?: Problem;
  units: UnitDefinition[];
  onSave: (problem: Problem) => Promise<void>;
  onAddUnit: (unit: UnitDefinition) => Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
};

function emptyProblem(): Problem {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    subject: "algebra",
    unit: "",
    level: 2,
    type: "numeric",
    question: "",
    answer: "",
    createdAt: now,
    updatedAt: now,
  };
}

export function ProblemForm({ initial, units, onSave, onAddUnit, onDirtyChange }: Props) {
  const findUnit = (subject: string, name: string) =>
    units.find((u) => u.subject === subject && u.name === name);
  const unitsBySubject = (subject: string) => units.filter((u) => u.subject === subject);
  const [problem, setProblem] = useState<Problem>(initial ?? emptyProblem());
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [formulaBuffer, setFormulaBuffer] = useState("");
  const [calculating, setCalculating] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState<string>("");
  const questionRef = useRef<HTMLTextAreaElement>(null);

  const snapshotOf = (p: Problem) => {
    const { updatedAt: _u, ...rest } = p;
    return JSON.stringify(rest);
  };

  useEffect(() => {
    const next = initial ?? emptyProblem();
    setProblem(next);
    setSavedAt(null);
    setSavedSnapshot(initial ? snapshotOf(next) : "");
  }, [initial?.id]);

  const isDirty = initial
    ? snapshotOf(problem) !== savedSnapshot
    : problem.question.trim() !== "" || problem.answer.trim() !== "";

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const update = <K extends keyof Problem>(key: K, value: Problem[K]) => {
    setProblem((p) => ({ ...p, [key]: value, updatedAt: new Date().toISOString() }));
  };

  const handleTypeChange = (type: ProblemType) => {
    setProblem((p) => ({
      ...p,
      type,
      choices: type === "choice" ? (p.choices ?? ["", "", "", ""]) : undefined,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleChoiceChange = (idx: number, val: string) => {
    setProblem((p) => {
      const choices = [...(p.choices ?? ["", "", "", ""])];
      choices[idx] = val;
      return { ...p, choices, updatedAt: new Date().toISOString() };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(problem);
      setSavedAt(new Date().toLocaleTimeString());
      setSavedSnapshot(snapshotOf(problem));
    } finally {
      setSaving(false);
    }
  };

  const confirmDiscard = () => {
    if (!isDirty) return true;
    return confirm("未保存の変更があります。破棄して進めますか？");
  };

  const handleNew = () => {
    if (!confirmDiscard()) return;
    setProblem(emptyProblem());
    setSavedAt(null);
    setSavedSnapshot("");
  };

  const handleCopy = async () => {
    if (!initial) return;
    if (!confirmDiscard()) return;
    const now = new Date().toISOString();
    const copy: Problem = {
      ...problem,
      id: crypto.randomUUID(),
      answer: "",
      choices: problem.type === "choice" ? ["", "", "", ""] : undefined,
      createdAt: now,
      updatedAt: now,
    };
    setSaving(true);
    try {
      await onSave(copy);
    } finally {
      setSaving(false);
    }
  };

  const handleAutoCalc = async () => {
    if (!problem.question.trim()) {
      setCalcError("問題文を入力してから自動計算してください");
      return;
    }
    setCalcError(null);
    setCalculating(true);
    try {
      const result = await calcAnswer({
        question: problem.question,
        subject: problem.subject,
        unit: problem.unit,
        type: problem.type,
      });
      const now = new Date().toISOString();
      if (problem.type === "numeric" && "answer" in result) {
        setProblem((p) => ({ ...p, answer: result.answer, updatedAt: now }));
      } else if (problem.type === "choice" && "choices" in result) {
        setProblem((p) => ({
          ...p,
          choices: result.choices,
          answer: String(result.correctIndex),
          updatedAt: now,
        }));
      }
    } catch (e) {
      setCalcError((e as Error).message);
    } finally {
      setCalculating(false);
    }
  };

  const insertFormulaIntoQuestion = () => {
    const ta = questionRef.current;
    if (!ta || !formulaBuffer) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const insertion = `$${formulaBuffer}$`;
    const newValue = problem.question.slice(0, start) + insertion + problem.question.slice(end);
    update("question", newValue);
    setFormulaBuffer("");
    setTimeout(() => {
      ta.focus();
      const pos = start + insertion.length;
      ta.setSelectionRange(pos, pos);
    }, 0);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
        <h2 style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.5rem", flex: 1 }}>
          {initial ? "問題を編集" : "新規問題"}
          {isDirty && (
            <span
              style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "#dc2626",
                background: "#fee2e2",
                padding: "0.15rem 0.5rem",
                borderRadius: "0.25rem",
              }}
            >
              ● 未保存
            </span>
          )}
        </h2>
        <button onClick={handleNew}>新規作成</button>
        <button onClick={handleCopy} disabled={!initial || saving} title="この問題をコピーして新規作成（正解は空欄）">
          📋 コピー
        </button>
        <button onClick={handleSave} disabled={saving || !isDirty} style={{ fontWeight: 600 }}>
          {saving ? "保存中..." : "保存"}
        </button>
      </div>
      {savedAt && (
        <div style={{ color: "#16a34a", fontSize: "0.9rem" }}>
          ✓ {savedAt} に保存しました（problems/{problem.subject}/{problem.id}.json）
        </div>
      )}

      {(() => {
        const unitDef = findUnit(problem.subject, problem.unit);
        const defaultInstruction = unitDef?.instruction ?? "";
        const effective = problem.instruction || defaultInstruction;
        const isOverridden = !!problem.instruction && problem.instruction !== defaultInstruction;
        const unitMissing = !unitDef && !!problem.unit;
        const canAddToMaster = unitMissing && !!problem.instruction;
        return (
          <div
            style={{
              padding: "0.75rem",
              background: unitMissing ? "#fefce8" : isOverridden ? "#fef3c7" : "#eff6ff",
              border: `1px solid ${unitMissing ? "#fde68a" : isOverridden ? "#fcd34d" : "#bfdbfe"}`,
              borderRadius: "0.375rem",
            }}
          >
            <div
              style={{
                fontSize: "0.85rem",
                color: unitMissing ? "#854d0e" : isOverridden ? "#92400e" : "#1e40af",
                fontWeight: 600,
                marginBottom: "0.25rem",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                flexWrap: "wrap",
              }}
            >
              <span>
                共通指示文
                {unitMissing && " ⚠ この単元はマスタにありません"}
                {!unitMissing && isOverridden && "（この問題のみ上書き）"}
              </span>
              {!unitMissing && isOverridden && (
                <button
                  type="button"
                  onClick={() => update("instruction", undefined)}
                  style={{ fontSize: "0.75rem", padding: "0.15rem 0.5rem" }}
                >
                  マスタに戻す
                </button>
              )}
              {canAddToMaster && (
                <button
                  type="button"
                  onClick={async () => {
                    await onAddUnit({
                      subject: problem.subject,
                      name: problem.unit,
                      instruction: problem.instruction!,
                    });
                    update("instruction", undefined);
                  }}
                  style={{ fontSize: "0.75rem", padding: "0.15rem 0.5rem", fontWeight: 600 }}
                >
                  💾 マスタに追加
                </button>
              )}
            </div>
            <textarea
              value={problem.instruction ?? ""}
              onChange={(e) => update("instruction", e.target.value || undefined)}
              placeholder={defaultInstruction || "（マスタに追加する場合、ここに指示文を書いて「マスタに追加」ボタンを押す）"}
              rows={2}
              style={{
                width: "100%",
                padding: "0.5rem",
                fontSize: "0.95rem",
                background: "white",
                border: "1px solid #e5e7eb",
                borderRadius: "0.25rem",
              }}
            />
            <div style={{ fontSize: "0.75rem", color: "#6b7280", marginTop: "0.25rem" }}>
              {unitMissing
                ? "指示文を書いて「マスタに追加」を押すと、この単元がマスタ登録されて他の問題でも使えるようになります。"
                : `空欄なら単元マスタのデフォルト「${defaultInstruction || "未設定"}」が使われます。同単元の問題が連続した時、学習アプリ側で1度だけ表示されます。`}
              {!unitMissing && (
                <> 実際に出題される指示文: <strong>{effective || "（なし）"}</strong></>
              )}
            </div>
          </div>
        );
      })()}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.75rem" }}>
        <label>
          <div>教科</div>
          <select
            value={problem.subject}
            onChange={(e) => update("subject", e.target.value as Subject)}
          >
            <option value="algebra">代数</option>
            <option value="geometry">幾何</option>
            <option value="english">英語</option>
          </select>
        </label>
        <label>
          <div>単元</div>
          <select
            value={problem.unit}
            onChange={(e) => {
              if (e.target.value === "__new__") {
                const name = prompt("新しい単元名を入力してください");
                if (name) update("unit", name);
              } else {
                update("unit", e.target.value);
              }
            }}
            style={{ width: "100%", padding: "0.4rem" }}
          >
            <option value="">— 選択 —</option>
            {unitsBySubject(problem.subject).map((u) => (
              <option key={u.name} value={u.name}>
                {u.name}
              </option>
            ))}
            {problem.unit &&
              !unitsBySubject(problem.subject).some((u) => u.name === problem.unit) && (
                <option value={problem.unit}>⚠ {problem.unit}（マスタ未登録）</option>
              )}
            <option value="__new__">+ 新規単元を追加…</option>
          </select>
        </label>
        <label>
          <div>難易度</div>
          <select
            value={problem.level}
            onChange={(e) => update("level", Number(e.target.value) as Level)}
          >
            {[1, 2, 3, 4, 5].map((l) => (
              <option key={l} value={l}>
                Lv.{l}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label>
        <div>解答方式</div>
        <select
          value={problem.type}
          onChange={(e) => handleTypeChange(e.target.value as ProblemType)}
        >
          <option value="numeric">数値入力</option>
          <option value="choice">4択</option>
        </select>
      </label>

      <div>
        <div style={{ marginBottom: "0.25rem" }}>
          問題文（文章＋数式。数式は <code>$...$</code> で囲む。例: <code>次の $\sqrt{"{18}"}$ を簡単にせよ</code>）
        </div>
        <textarea
          ref={questionRef}
          value={problem.question}
          onChange={(e) => update("question", e.target.value)}
          rows={3}
          placeholder="次の $\sqrt{18}$ を簡単にせよ"
          style={{ width: "100%", padding: "0.5rem", fontFamily: "monospace" }}
        />

        <div
          style={{
            marginTop: "0.5rem",
            padding: "0.5rem",
            background: "#f3f4f6",
            border: "1px solid #d1d5db",
            borderRadius: "0.375rem",
          }}
        >
          <div style={{ fontSize: "0.85rem", color: "#374151", marginBottom: "0.25rem" }}>
            📐 数式挿入：仮想キーボードで作って「挿入」→ カーソル位置に <code>$...$</code> で入る
          </div>
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
            <div style={{ flex: 1 }}>
              <MathField
                value={formulaBuffer}
                onChange={setFormulaBuffer}
                placeholder="挿入したい数式"
              />
            </div>
            <button
              type="button"
              onClick={insertFormulaIntoQuestion}
              disabled={!formulaBuffer}
              style={{ alignSelf: "stretch", padding: "0 1rem", fontWeight: 600 }}
            >
              挿入 →
            </button>
          </div>
        </div>

        {problem.question && (
          <div
            style={{
              marginTop: "0.5rem",
              padding: "0.75rem",
              background: "#f9fafb",
              border: "1px solid #e5e7eb",
              borderRadius: "0.375rem",
              fontSize: "1.1rem",
            }}
          >
            <MixedContent source={problem.question} />
          </div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          padding: "0.5rem 0.75rem",
          background: "#f0fdf4",
          border: "1px solid #bbf7d0",
          borderRadius: "0.375rem",
        }}
      >
        <button
          type="button"
          onClick={handleAutoCalc}
          disabled={calculating || !problem.question.trim()}
          style={{
            padding: "0.4rem 0.9rem",
            fontWeight: 600,
            background: calculating ? "#d1d5db" : "#16a34a",
            color: "white",
            border: "none",
            borderRadius: "0.375rem",
            cursor: calculating ? "wait" : "pointer",
          }}
        >
          {calculating ? "計算中..." : "🤖 自動計算"}
        </button>
        <span style={{ fontSize: "0.85rem", color: "#166534" }}>
          {problem.type === "numeric"
            ? "問題文から答えを1つ自動計算"
            : "問題文から正解1つ＋誤答3つを自動生成"}
        </span>
        {calcError && (
          <span style={{ fontSize: "0.85rem", color: "#dc2626", marginLeft: "auto" }}>
            ⚠ {calcError}
          </span>
        )}
      </div>

      {problem.type === "numeric" && (
        <div>
          <div style={{ marginBottom: "0.25rem" }}>正解（LaTeX。例: 3, \frac{"{1}{2}"}, 3\sqrt{"{2}"}）</div>
          <MathField
            value={problem.answer}
            onChange={(latex) => update("answer", latex)}
            placeholder="正解を入力"
          />
        </div>
      )}

      {problem.type === "choice" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          <div>選択肢（正解のインデックスを下で指定）</div>
          {(problem.choices ?? ["", "", "", ""]).map((c, i) => (
            <div key={i} style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
              <span style={{ width: "1.5rem", paddingTop: "0.75rem" }}>{i}:</span>
              <div style={{ flex: 1 }}>
                <MathField
                  value={c}
                  onChange={(latex) => handleChoiceChange(i, latex)}
                  placeholder={`選択肢 ${i + 1}`}
                />
              </div>
            </div>
          ))}
          <label>
            <div>正解のインデックス（0〜3）</div>
            <input
              value={problem.answer}
              onChange={(e) => update("answer", e.target.value)}
              placeholder="0"
              style={{ width: "5rem", padding: "0.5rem" }}
            />
          </label>
        </div>
      )}

      <label>
        <div>ヒント（任意）</div>
        <textarea
          value={problem.hint ?? ""}
          onChange={(e) => update("hint", e.target.value || undefined)}
          rows={2}
          style={{ width: "100%", padding: "0.5rem" }}
        />
      </label>

      <label>
        <div>解説（任意、LaTeX可）</div>
        <textarea
          value={problem.solution ?? ""}
          onChange={(e) => update("solution", e.target.value || undefined)}
          rows={3}
          style={{ width: "100%", padding: "0.5rem" }}
        />
      </label>

      <details>
        <summary>プレビュー</summary>
        <div
          style={{
            padding: "1rem",
            border: "1px solid #e5e7eb",
            borderRadius: "0.5rem",
            marginTop: "0.5rem",
            background: "#f9fafb",
          }}
        >
          <div style={{ marginBottom: "0.5rem", fontSize: "0.85rem", color: "#6b7280" }}>
            {problem.subject} / {problem.unit} / Lv.{problem.level}
          </div>
          {(() => {
            const eff = problem.instruction || findUnit(problem.subject, problem.unit)?.instruction;
            return eff ? <div style={{ marginBottom: "0.75rem", fontWeight: 600 }}>{eff}</div> : null;
          })()}
          <div style={{ fontSize: "1.25rem", marginBottom: "1rem" }}>
            <MixedContent source={problem.question} />
          </div>
          {problem.type === "choice" &&
            problem.choices?.map((c, i) => (
              <div key={i} style={{ marginBottom: "0.25rem" }}>
                {i}: <Formula latex={c} />
              </div>
            ))}
          <div style={{ marginTop: "0.5rem", color: "#374151" }}>
            正解:{" "}
            {problem.type === "numeric" ? (
              problem.answer ? (
                <Formula latex={problem.answer} />
              ) : (
                <span style={{ color: "#9ca3af" }}>（未入力）</span>
              )
            ) : (
              <code>{problem.answer}</code>
            )}
          </div>
          {problem.solution && (
            <div style={{ marginTop: "0.5rem" }}>
              解説: <MixedContent source={problem.solution} />
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
