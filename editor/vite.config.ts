import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { writeFile, mkdir, readdir, readFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROBLEMS_DIR = resolve(__dirname, "../problems");
const UNITS_FILE = resolve(PROBLEMS_DIR, "units.json");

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

export default defineConfig({
  plugins: [react(), problemsFsPlugin()],
  server: {
    port: 5180,
    strictPort: true,
  },
});
