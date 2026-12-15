// Hook PostToolUse (Write|Edit): pasa el archivo creado/editado por Prettier y, si es JS/TS, por ESLint --fix.
// Solo actúa sobre archivos dentro de este proyecto.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const projectDir = path.resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());

let raw = "";
for await (const chunk of process.stdin) raw += chunk;

let filePath;
try {
  const input = JSON.parse(raw);
  filePath = input?.tool_input?.file_path ?? input?.tool_response?.filePath;
} catch {
  process.exit(0);
}
if (!filePath) process.exit(0);

const file = path.resolve(projectDir, filePath);
const rel = path.relative(projectDir, file);

// Fuera del proyecto, o en carpetas generadas/dependencias: no tocar.
if (rel.startsWith("..") || path.isAbsolute(rel) || !existsSync(file)) process.exit(0);
if (/(^|[\\/])(node_modules|\.next|\.git)([\\/]|$)/.test(rel)) process.exit(0);

const run = (bin, args) =>
  spawnSync(process.execPath, [path.join(projectDir, "node_modules", ...bin), ...args], {
    cwd: projectDir,
    encoding: "utf8",
  });

// 1) Prettier (React, Markdown, CSS, JSON…; ignora los tipos que no conoce).
run(["prettier", "bin", "prettier.cjs"], ["--write", "--ignore-unknown", file]);

// 2) ESLint --fix solo para código.
if (/\.(m?[jt]sx?|cjs)$/.test(file)) {
  const res = run(["eslint", "bin", "eslint.js"], ["--fix", file]);
  if (res.status !== 0) {
    process.stderr.write(`ESLint encontró problemas en ${rel}:\n${res.stdout}${res.stderr}`);
    process.exit(2); // Claude ve los errores y los corrige.
  }
}
process.exit(0);
