export default function App() {
  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: "2rem" }}>
      <h1>日々計 — 問題制作エディタ</h1>
      <p>管理者専用・ローカル限定で動作します。</p>
      <p style={{ color: "#666" }}>
        セットアップ完了。フェーズ1で数式GUIパレットを実装します。
      </p>
      <p>
        問題JSONの書き出し先：<code>../problems/&lt;subject&gt;/&lt;id&gt;.json</code>
      </p>
    </main>
  );
}
