import type { ExecutionResult, TestCase } from "./runtime-runner";

/**
 * Lightweight, safe TypeScript-to-JavaScript type-stripper for single-file snippets
 * so TypeScript learning snippets execute cleanly inside an isolated Web Worker.
 */
function transpileSimpleTS(code: string): string {
  return code
    .replace(/^\s*(?:export\s+)?interface\s+\w+\s*\{[\s\S]*?\}\s*$/gm, "")
    .replace(/^\s*(?:export\s+)?type\s+\w+\s*=[\s\S]*?;\s*$/gm, "")
    .replace(/(\w+)\s*:\s*(?:string|number|boolean|any|void|unknown|never|object|Record<[^>]+>|Array<[^>]+>|[A-Z]\w*(?:\[\])?)(?=[,)=;])/g, "$1")
    .replace(/\)\s*:\s*(?:string|number|boolean|any|void|unknown|never|Promise<[^>]+>|[A-Z]\w*(?:\[\])?)\s*(?=\{)/g, ") ")
    .replace(/\bas\s+(?:const|string|number|boolean|any|unknown|[A-Z]\w*)/g, "");
}

/**
 * Executes JavaScript/TypeScript inside an isolated Blob Web Worker with a 2.5s timeout.
 * Zero DOM/storage access; safe against infinite loops.
 */
export async function executeInBrowserWorker(
  language: string,
  code: string,
  testCases: TestCase[] = []
): Promise<ExecutionResult> {
  const startedAt = performance.now();
  const executableCode =
    language.toLowerCase().includes("ts") || language.toLowerCase().includes("typescript")
      ? transpileSimpleTS(code)
      : code;

  return new Promise((resolve) => {
    if (typeof Worker === "undefined" || typeof Blob === "undefined") {
      resolve({
        output: "Web Worker execution is unavailable in this environment.",
        exitCode: 1,
        executionTimeMs: 0,
        runtime: "Browser Worker",
      });
      return;
    }

    const workerScript = `
      self.onmessage = function(e) {
        const { code, testCases } = e.data;
        const logs = [];
        const formatVal = (v) => {
          if (typeof v === 'string') return v;
          try { return JSON.stringify(v); } catch { return String(v); }
        };
        const console = {
          log: (...args) => logs.push(args.map(formatVal).join(' ')),
          warn: (...args) => logs.push('[warn] ' + args.map(formatVal).join(' ')),
          error: (...args) => logs.push('[error] ' + args.map(formatVal).join(' ')),
          info: (...args) => logs.push(args.map(formatVal).join(' ')),
        };

        try {
          const fn = new Function('console', code);
          const ret = fn(console);
          if (ret !== undefined && logs.length === 0) {
            logs.push(formatVal(ret));
          }

          let evaluatedTests = undefined;
          if (Array.isArray(testCases) && testCases.length > 0) {
            // Find first top-level declared function to invoke for test cases
            const fnMatch = code.match(/(?:function\\s+([a-zA-Z_$][\\w$]*)\\s*\\(|(?:const|let|var)\\s+([a-zA-Z_$][\\w$]*)\\s*=\\s*(?:\\([^)]*\\)|[a-zA-Z_$][\\w$]*)\\s*=>)/);
            const targetFnName = fnMatch ? (fnMatch[1] || fnMatch[2]) : null;
            let testRunner = null;
            if (targetFnName) {
              try {
                testRunner = new Function('console', code + '\\nreturn typeof ' + targetFnName + ' === "function" ? ' + targetFnName + ' : null;')({
                  log: () => {}, warn: () => {}, error: () => {}, info: () => {}
                });
              } catch {}
            }

            evaluatedTests = testCases.map((tc) => {
              if (!testRunner) {
                return { ...tc, actualOutput: 'Define a named function to auto-run tests', passed: undefined };
              }
              try {
                let parsedArg;
                try { parsedArg = JSON.parse(tc.input); } catch { parsedArg = tc.input; }
                const out = testRunner(parsedArg);
                const actualStr = typeof out === 'string' ? out : JSON.stringify(out);
                const passed = String(actualStr).trim() === String(tc.expectedOutput).trim();
                return { ...tc, actualOutput: String(actualStr), passed };
              } catch (err) {
                return { ...tc, actualOutput: 'Error: ' + err.message, passed: false };
              }
            });
          }

          self.postMessage({
            ok: true,
            output: logs.length > 0 ? logs.join('\\n') : 'Program finished without output.',
            testCases: evaluatedTests,
          });
        } catch (err) {
          self.postMessage({
            ok: false,
            output: (logs.length > 0 ? logs.join('\\n') + '\\n' : '') + (err && err.stack ? err.message : String(err)),
          });
        }
      };
    `;

    const blob = new Blob([workerScript], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);

    const timer = window.setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        output: "[Timeout]: Execution exceeded 2,500ms limit (possible infinite loop).",
        exitCode: 1,
        executionTimeMs: 2500,
        runtime: "Browser Worker (Isolated)",
      });
    }, 2500);

    worker.onmessage = (event) => {
      window.clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      const data = event.data as { ok: boolean; output: string; testCases?: TestCase[] };
      resolve({
        output: data.output,
        exitCode: data.ok ? 0 : 1,
        executionTimeMs: Math.max(1, Math.round(performance.now() - startedAt)),
        testCases: data.testCases,
        runtime: language.toLowerCase().includes("ts")
          ? "Browser Worker (TS Transpiled)"
          : "Browser Worker (Isolated JS)",
      });
    };

    worker.onerror = (err) => {
      window.clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        output: `[Runtime Error]: ${err.message || "Worker execution failed"}`,
        exitCode: 1,
        executionTimeMs: Math.max(1, Math.round(performance.now() - startedAt)),
        runtime: "Browser Worker (Isolated)",
      });
    };

    worker.postMessage({ code: executableCode, testCases });
  });
}

/**
 * Stateful in-memory Redis 7.2 CLI command interpreter for hands-on Redis learning.
 */
export function executeRedisCliLocally(script: string): ExecutionResult {
  const startedAt = performance.now();
  const strings = new Map<string, string>();
  const hashes = new Map<string, Map<string, string>>();
  const lists = new Map<string, string[]>();
  const sets = new Map<string, Set<string>>();
  const zsets = new Map<string, Map<string, number>>();
  const expirations = new Map<string, number>();

  const deleteKey = (k: string) => {
    strings.delete(k);
    hashes.delete(k);
    lists.delete(k);
    sets.delete(k);
    zsets.delete(k);
    expirations.delete(k);
  };

  const getType = (k: string) => {
    if (strings.has(k)) return "string";
    if (hashes.has(k)) return "hash";
    if (lists.has(k)) return "list";
    if (sets.has(k)) return "set";
    if (zsets.has(k)) return "zset";
    return "none";
  };

  const tokenize = (line: string): string[] => {
    const tokens: string[] = [];
    let current = "";
    let quote: string | null = null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quote) {
        if (ch === quote) quote = null;
        else current += ch;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (/\s/.test(ch)) {
        if (current) {
          tokens.push(current);
          current = "";
        }
      } else {
        current += ch;
      }
    }
    if (current) tokens.push(current);
    return tokens;
  };

  const outputs: string[] = [];
  const rawLines = script.split("\n");

  for (const raw of rawLines) {
    const cleaned = raw.replace(/^\s*127\.0\.0\.1:\d+>\s*/, "").trim();
    if (!cleaned || cleaned.startsWith("#") || cleaned.startsWith("//")) continue;

    const parts = tokenize(cleaned);
    if (parts.length === 0) continue;
    const cmd = parts[0].toUpperCase();
    const args = parts.slice(1);

    outputs.push(`127.0.0.1:6379> ${cleaned}`);

    switch (cmd) {
      case "PING":
        outputs.push(args[0] ? `"${args[0]}"` : "PONG");
        break;
      case "SET": {
        const [k, v] = args;
        if (!k || v === undefined) {
          outputs.push("(error) ERR wrong number of arguments for 'set' command");
        } else {
          deleteKey(k);
          strings.set(k, v);
          const exIdx = args.findIndex((a) => a.toUpperCase() === "EX");
          if (exIdx !== -1 && args[exIdx + 1]) {
            expirations.set(k, Number(args[exIdx + 1]) || 0);
          }
          outputs.push("OK");
        }
        break;
      }
      case "GET": {
        const [k] = args;
        if (!k) outputs.push("(error) ERR wrong number of arguments for 'get' command");
        else if (strings.has(k)) outputs.push(`"${strings.get(k)}"`);
        else outputs.push("(nil)");
        break;
      }
      case "INCR":
      case "DECR": {
        const [k] = args;
        const curr = Number(strings.get(k) ?? "0");
        if (Number.isNaN(curr)) {
          outputs.push("(error) ERR value is not an integer or out of range");
        } else {
          const next = cmd === "INCR" ? curr + 1 : curr - 1;
          strings.set(k, String(next));
          outputs.push(`(integer) ${next}`);
        }
        break;
      }
      case "DEL": {
        let count = 0;
        for (const k of args) {
          if (getType(k) !== "none") {
            deleteKey(k);
            count++;
          }
        }
        outputs.push(`(integer) ${count}`);
        break;
      }
      case "EXISTS": {
        const count = args.filter((k) => getType(k) !== "none").length;
        outputs.push(`(integer) ${count}`);
        break;
      }
      case "EXPIRE": {
        const [k, sec] = args;
        if (getType(k) === "none") outputs.push("(integer) 0");
        else {
          expirations.set(k, Number(sec) || 0);
          outputs.push("(integer) 1");
        }
        break;
      }
      case "TTL": {
        const [k] = args;
        if (getType(k) === "none") outputs.push("(integer) -2");
        else if (!expirations.has(k)) outputs.push("(integer) -1");
        else outputs.push(`(integer) ${expirations.get(k)}`);
        break;
      }
      case "HSET": {
        const [k, ...pairs] = args;
        if (!k || pairs.length < 2) {
          outputs.push("(error) ERR wrong number of arguments for 'hset' command");
        } else {
          if (!hashes.has(k)) {
            deleteKey(k);
            hashes.set(k, new Map());
          }
          const h = hashes.get(k)!;
          let added = 0;
          for (let i = 0; i + 1 < pairs.length; i += 2) {
            if (!h.has(pairs[i])) added++;
            h.set(pairs[i], pairs[i + 1]);
          }
          outputs.push(`(integer) ${added}`);
        }
        break;
      }
      case "HGET": {
        const [k, field] = args;
        const val = hashes.get(k)?.get(field);
        outputs.push(val !== undefined ? `"${val}"` : "(nil)");
        break;
      }
      case "HGETALL": {
        const h = hashes.get(args[0]);
        if (!h || h.size === 0) outputs.push("(empty array)");
        else {
          let idx = 1;
          for (const [f, v] of h.entries()) {
            outputs.push(`${idx++}) "${f}"`);
            outputs.push(`${idx++}) "${v}"`);
          }
        }
        break;
      }
      case "LPUSH":
      case "RPUSH": {
        const [k, ...vals] = args;
        if (!lists.has(k)) {
          deleteKey(k);
          lists.set(k, []);
        }
        const list = lists.get(k)!;
        for (const v of vals) {
          if (cmd === "LPUSH") list.unshift(v);
          else list.push(v);
        }
        outputs.push(`(integer) ${list.length}`);
        break;
      }
      case "LPOP":
      case "RPOP": {
        const list = lists.get(args[0]);
        if (!list || list.length === 0) outputs.push("(nil)");
        else outputs.push(`"${cmd === "LPOP" ? list.shift() : list.pop()}"`);
        break;
      }
      case "LRANGE": {
        const [k, startStr, stopStr] = args;
        const list = lists.get(k) || [];
        const start = Math.max(0, Number(startStr) || 0);
        let stop = Number(stopStr);
        if (stop < 0) stop = list.length + stop;
        const sliced = list.slice(start, stop + 1);
        if (sliced.length === 0) outputs.push("(empty array)");
        else sliced.forEach((v, i) => outputs.push(`${i + 1}) "${v}"`));
        break;
      }
      case "SADD": {
        const [k, ...members] = args;
        if (!sets.has(k)) {
          deleteKey(k);
          sets.set(k, new Set());
        }
        const s = sets.get(k)!;
        let added = 0;
        members.forEach((m) => {
          if (!s.has(m)) {
            s.add(m);
            added++;
          }
        });
        outputs.push(`(integer) ${added}`);
        break;
      }
      case "SMEMBERS": {
        const s = sets.get(args[0]);
        if (!s || s.size === 0) outputs.push("(empty array)");
        else Array.from(s).forEach((m, i) => outputs.push(`${i + 1}) "${m}"`));
        break;
      }
      case "ZADD": {
        const [k, scoreStr, member] = args;
        const score = Number(scoreStr);
        if (!k || Number.isNaN(score) || !member) {
          outputs.push("(error) ERR syntax error");
        } else {
          if (!zsets.has(k)) {
            deleteKey(k);
            zsets.set(k, new Map());
          }
          const z = zsets.get(k)!;
          const isNew = !z.has(member);
          z.set(member, score);
          outputs.push(`(integer) ${isNew ? 1 : 0}`);
        }
        break;
      }
      case "ZRANGE": {
        const [k, startStr, stopStr, maybeWithScores] = args;
        const z = zsets.get(k);
        if (!z || z.size === 0) {
          outputs.push("(empty array)");
        } else {
          const sorted = Array.from(z.entries()).sort((a, b) => a[1] - b[1]);
          const start = Math.max(0, Number(startStr) || 0);
          let stop = Number(stopStr);
          if (stop < 0) stop = sorted.length + stop;
          const sliced = sorted.slice(start, stop + 1);
          const withScores = maybeWithScores?.toUpperCase() === "WITHSCORES";
          let idx = 1;
          for (const [m, sc] of sliced) {
            outputs.push(`${idx++}) "${m}"`);
            if (withScores) outputs.push(`${idx++}) "${sc}"`);
          }
        }
        break;
      }
      case "TYPE":
        outputs.push(getType(args[0]));
        break;
      case "OBJECT": {
        if (args[0]?.toUpperCase() === "ENCODING" && args[1]) {
          const k = args[1];
          const t = getType(k);
          if (t === "none") outputs.push("(nil)");
          else if (t === "string") {
            const v = strings.get(k)!;
            outputs.push(/^-?\d+$/.test(v) ? '"int"' : v.length <= 44 ? '"embstr"' : '"raw"');
          } else if (t === "hash") {
            outputs.push((hashes.get(k)?.size || 0) <= 512 ? '"listpack"' : '"hashtable"');
          } else if (t === "list") {
            outputs.push('"listpack"');
          } else if (t === "set") {
            outputs.push('"listpack"');
          } else {
            outputs.push('"skiplist"');
          }
        } else {
          outputs.push("(error) ERR unknown OBJECT subcommand");
        }
        break;
      }
      case "MEMORY": {
        if (args[0]?.toUpperCase() === "USAGE" && args[1]) {
          const k = args[1];
          const t = getType(k);
          if (t === "none") outputs.push("(nil)");
          else {
            const size = 48 + k.length + (strings.get(k)?.length || 24);
            outputs.push(`(integer) ${size}`);
          }
        } else {
          outputs.push("(error) ERR unknown MEMORY subcommand");
        }
        break;
      }
      case "KEYS": {
        const allKeys = [
          ...strings.keys(),
          ...hashes.keys(),
          ...lists.keys(),
          ...sets.keys(),
          ...zsets.keys(),
        ];
        if (allKeys.length === 0) outputs.push("(empty array)");
        else allKeys.forEach((k, i) => outputs.push(`${i + 1}) "${k}"`));
        break;
      }
      case "FLUSHALL":
        strings.clear();
        hashes.clear();
        lists.clear();
        sets.clear();
        zsets.clear();
        expirations.clear();
        outputs.push("OK");
        break;
      default:
        outputs.push(`(error) ERR unknown or unsupported command '${cmd.toLowerCase()}' in local Redis simulator`);
    }
  }

  return {
    output: outputs.length > 0 ? outputs.join("\n") : "Enter Redis commands (SET, GET, HSET, ZADD, OBJECT ENCODING, MEMORY USAGE) and click Run.",
    exitCode: 0,
    executionTimeMs: Math.max(1, Math.round(performance.now() - startedAt)),
    runtime: "In-Memory Redis 7.2 Engine (Local)",
  };
}
