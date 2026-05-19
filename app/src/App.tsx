import { BADGES } from "@hibikei/shared";

export default function App() {
  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: "2rem" }}>
      <h1>日々計</h1>
      <p>中学〜大学受験まで伴走する、毎日10問の数学ドリル。</p>
      <p style={{ color: "#666" }}>
        セットアップ完了。フェーズ3以降で実装を進めます。
      </p>
      <h2>バッジ一覧（プレースホルダ）</h2>
      <ul>
        {BADGES.map((b) => (
          <li key={b.id}>
            {b.icon} {b.name} — {b.description}
          </li>
        ))}
      </ul>
    </main>
  );
}
