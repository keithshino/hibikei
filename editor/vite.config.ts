import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { writeFile, mkdir, readdir, readFile, unlink } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type } from "@google/genai";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROBLEMS_DIR = resolve(__dirname, "../problems");
const UNITS_FILE = resolve(PROBLEMS_DIR, "units.json");

/**
 * Dev-only API to calculate answers via Gemini 2.5 Pro.
 * Used exclusively by the editor running locally.
 */
function calcPlugin(apiKey: string | undefined): Plugin {
  return {
    name: "hibikei-calc",
    configureServer(server) {
      server.middlewares.use("/api/calc", async (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.end("Method Not Allowed");
          return;
        }
        if (!apiKey) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(
            JSON.stringify({
              error:
                "GEMINI_API_KEY が editor/.env に設定されていません。Google AI Studio で取得してください。",
            }),
          );
          return;
        }
        try {
          let body = "";
          for await (const chunk of req) body += chunk;
          const { question, subject, unit, type } = JSON.parse(body) as {
            question: string;
            subject: string;
            unit: string;
            type: "numeric" | "choice";
          };

          const ai = new GoogleGenAI({ apiKey });

          const systemInstruction = [
            "あなたは中学・高校数学の専門家です。",
            "与えられた問題の答えを厳密に計算してください。",
            "",
            "【出力ルール】",
            "- 数値は厳密形式で答える（例: 3\\sqrt{2}、\\frac{1}{2}）。小数近似は禁止。",
            "- LaTeXは $ で囲まない（answer フィールドの中身だけ）。",
            "- バックスラッシュは1つ（JSONなので \\\\sqrt ではなく \\sqrt）。",
            type === "choice"
              ? "- 4択を返す。誤答3つは『中学生がよく間違える計算ミス』を想定して作る（符号ミス、簡約忘れ、二乗忘れなど）。"
              : "- 答えは1つ。",
            "- 答えが複数ある場合（二次方程式の解など）は、カンマ区切りで answer に入れる（例: x=2, x=-3）。",
          ].join("\n");

          const userPrompt = [
            `教科: ${subject}`,
            `単元: ${unit}`,
            `問題: ${question}`,
          ].join("\n");

          const responseSchema =
            type === "choice"
              ? {
                  type: Type.OBJECT,
                  properties: {
                    choices: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      minItems: 4,
                      maxItems: 4,
                    },
                    correctIndex: { type: Type.INTEGER, minimum: 0, maximum: 3 },
                  },
                  required: ["choices", "correctIndex"],
                }
              : {
                  type: Type.OBJECT,
                  properties: {
                    answer: { type: Type.STRING },
                  },
                  required: ["answer"],
                };

          const response = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: userPrompt,
            config: {
              systemInstruction,
              responseMimeType: "application/json",
              responseSchema,
            },
          });

          const text = response.text ?? "";
          const parsed = JSON.parse(text);

          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(parsed));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: (err as Error).message }));
        }
      });
    },
  };
}

/**
 * Dev-only API to read/write problem JSON files in /problems.
 * Used exclusively by the editor running locally.
 */
function problemsFsPlugin(): Plugin {
  return {
    name: "hibikei-problems-fs",
    configureServer(server) {
      server.middlewares.use("/api/units", async (req, res) => {
        try {
          if (req.method === "GET") {
            const content = await readFile(UNITS_FILE, "utf-8");
            res.setHeader("Content-Type", "application/json");
            res.end(content);
            return;
          }
          if (req.method === "POST" || req.method === "PUT") {
            let body = "";
            for await (const chunk of req) body += chunk;
            const units = JSON.parse(body);
            await writeFile(UNITS_FILE, JSON.stringify(units, null, 2) + "\n", "utf-8");
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ ok: true }));
            return;
          }
          res.statusCode = 405;
          res.end("Method Not Allowed");
        } catch (err) {
          res.statusCode = 500;
          res.end(`Error: ${(err as Error).message}`);
        }
      });

      server.middlewares.use("/api/problems", async (req, res) => {
        try {
          if (req.method === "GET") {
            const subjects = await readdir(PROBLEMS_DIR, { withFileTypes: true });
            const problems: Array<Record<string, unknown>> = [];
            for (const entry of subjects) {
              if (!entry.isDirectory()) continue;
              const subjectDir = resolve(PROBLEMS_DIR, entry.name);
              const files = await readdir(subjectDir);
              for (const file of files) {
                if (!file.endsWith(".json")) continue;
                const content = await readFile(resolve(subjectDir, file), "utf-8");
                problems.push(JSON.parse(content));
              }
            }
            problems.sort((a, b) => {
              const au = String(a.updatedAt ?? "");
              const bu = String(b.updatedAt ?? "");
              return bu.localeCompare(au);
            });
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify(problems));
            return;
          }
          if (req.method === "POST" || req.method === "PUT") {
            let body = "";
            for await (const chunk of req) body += chunk;
            const problem = JSON.parse(body);
            const dir = resolve(PROBLEMS_DIR, problem.subject);
            await mkdir(dir, { recursive: true });
            const filePath = resolve(dir, `${problem.id}.json`);
            await writeFile(filePath, JSON.stringify(problem, null, 2) + "\n", "utf-8");
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ ok: true, path: filePath }));
            return;
          }
          if (req.method === "DELETE") {
            let body = "";
            for await (const chunk of req) body += chunk;
            const { id, subject } = JSON.parse(body);
            if (!id || !subject) {
              res.statusCode = 400;
              res.end("Missing id or subject");
              return;
            }
            const filePath = resolve(PROBLEMS_DIR, subject, `${id}.json`);
            await unlink(filePath);
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ ok: true, path: filePath }));
            return;
          }
          res.statusCode = 405;
          res.end("Method Not Allowed");
        } catch (err) {
          res.statusCode = 500;
          res.end(`Error: ${(err as Error).message}`);
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), problemsFsPlugin(), calcPlugin(env.GEMINI_API_KEY)],
    server: {
      port: 5180,
      strictPort: true,
    },
  };
});
