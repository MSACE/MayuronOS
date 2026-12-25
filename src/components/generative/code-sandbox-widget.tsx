"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Play,
  RotateCcw,
  Terminal,
  Check,
  Copy,
  FileCode,
  Globe,
  Send,
  Clock,
  HardDrive,
  Info,
  Bug,
  Activity,
  Plus,
  Trash2,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { executeCodeAsync, ExecutionResult, TestCase } from "@/lib/utils/runtime-runner";

export interface SandboxFile {
  name: string;
  language: string;
  content: string;
  isMain?: boolean;
}

export interface EndpointTest {
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string;
  description?: string;
  sampleResponse?: any;
}

export interface CodeSandboxProps {
  title?: string;
  language?: string;
  initialCode?: string;
  files?: SandboxFile[];
  expectedOutput?: string;
  explanation?: string;
  complexity?: {
    time?: string;
    space?: string;
  };
  testCases?: TestCase[];
  endpoints?: EndpointTest[];
}

interface DebugStep {
  stepNumber: number;
  label: string;
  activeLine: number;
  callStack: string;
  variables: Record<string, string>;
  memoryDelta: string;
}

// ─── Language Metadata ──────────────────────────────────────────────────────
const LANGUAGE_META: Record<
  string,
  { label: string; ext: string; color: string; defaultCode: string }
> = {
  python: {
    label: "Python 3.12",
    ext: "py",
    color: "text-[#38BDF8]",
    defaultCode: `# Python 3.12 Engine\ndef process_stream(data):\n    return [x * 2 for x in data if x > 0]\n\nprint("Output:", process_stream([1, -2, 3, 4]))\n`,
  },
  redis: {
    label: "Redis 7.2 CLI",
    ext: "redis",
    color: "text-[#EF4444]",
    defaultCode: `# Redis 7.2 Interactive CLI\nSET user:9921 "Alice"\nGET user:9921\nOBJECT ENCODING user:9921\nMEMORY USAGE user:9921\n`,
  },
  javascript: {
    label: "JavaScript ES2024",
    ext: "js",
    color: "text-[#FACC15]",
    defaultCode: `// JavaScript Runtime\nconst stream = [10, 20, 30, 40];\nconst mapped = stream.map(x => x * 1.5);\nconsole.log("Transformed Stream:", mapped);\n`,
  },
  typescript: {
    label: "TypeScript 5.4",
    ext: "ts",
    color: "text-[#60A5FA]",
    defaultCode: `interface Packet {\n  id: string;\n  bytes: number;\n}\n\nconst p: Packet = { id: "pkt-01", bytes: 1024 };\nconsole.log(\`Packet \${p.id} received: \${p.bytes} bytes\`);\n`,
  },
  springboot: {
    label: "Spring Boot 3.2 • Java 21",
    ext: "java",
    color: "text-[#4ADE80]",
    defaultCode: `@RestController\n@RequestMapping("/api/v1")\npublic class SystemController {\n    @GetMapping("/health")\n    public ResponseEntity<String> health() {\n        return ResponseEntity.ok("{\\"status\\":\\"UP\\",\\"uptime\\":1048}");\n    }\n}\n`,
  },
  java: {
    label: "Java 21",
    ext: "java",
    color: "text-[#FB923C]",
    defaultCode: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("JVM 21 initialized. Memory alloc: 12MB");\n    }\n}\n`,
  },
  cpp: {
    label: "C++ 20 (Clang / GCC)",
    ext: "cpp",
    color: "text-[#818CF8]",
    defaultCode: `#include <iostream>\n#include <vector>\n\nint main() {\n    std::vector<int> nums = {2, 4, 8, 16};\n    for(int n : nums) std::cout << n << " ";\n    std::cout << std::endl;\n    return 0;\n}\n`,
  },
  c: {
    label: "C17 Standard",
    ext: "c",
    color: "text-[#A78BFA]",
    defaultCode: `#include <stdio.h>\n\nint main() {\n    printf("POSIX C17 Memory Block Allocated\\n");\n    return 0;\n}\n`,
  },
  rust: {
    label: "Rust 1.77",
    ext: "rs",
    color: "text-[#F87171]",
    defaultCode: `fn main() {\n    let stream = vec![1, 2, 3, 4, 5];\n    let sum: i32 = stream.iter().sum();\n    println!("Total Stream Sum: {}", sum);\n}\n`,
  },
  go: {
    label: "Go 1.22",
    ext: "go",
    color: "text-[#2DD4BF]",
    defaultCode: `package main\n\nimport "fmt"\n\nfunc main() {\n    ch := make(chan string, 1)\n    ch <- "Pipeline Packet ACK"\n    fmt.Println(<-ch)\n}\n`,
  },
  sql: {
    label: "PostgreSQL / SQLite",
    ext: "sql",
    color: "text-[#F472B6]",
    defaultCode: `SELECT id, name, status, created_at \nFROM telemetry_streams \nWHERE latency_ms < 5.0 \nORDER BY latency_ms ASC \nLIMIT 5;\n`,
  },
  bash: {
    label: "Bash / Shell",
    ext: "sh",
    color: "text-[#94A3B8]",
    defaultCode: `#!/usr/bin/env bash\nexport CLUSTER_ID="node-primary-01"\necho "Initializing Cluster Node: $CLUSTER_ID"\n`,
  },
};

export function CodeSandboxWidget({
  title,
  language = "javascript",
  initialCode,
  files,
  explanation,
  complexity,
  testCases: initialTestCases,
  endpoints,
}: CodeSandboxProps) {
  const normalizedLang = useMemo(() => {
    const l = (language || "").toLowerCase().trim();
    if (l.includes("redis")) return "redis";
    if (l.includes("spring") || l.includes("boot")) return "springboot";
    if (l.includes("java") && !l.includes("script")) return "java";
    if (l.includes("py")) return "python";
    if (l.includes("sql") || l.includes("postgre") || l.includes("database")) return "sql";
    if (l.includes("c++") || l.includes("cpp")) return "cpp";
    if (l === "c") return "c";
    if (l.includes("rust") || l.includes("rs")) return "rust";
    if (l.includes("go") || l.includes("golang")) return "go";
    if (l.includes("typescript") || l.includes("ts")) return "typescript";
    if (l.includes("sh") || l.includes("bash")) return "bash";
    return "javascript";
  }, [language]);

  const meta = LANGUAGE_META[normalizedLang] || LANGUAGE_META.javascript;

  // Active files state
  const [activeFiles, setActiveFiles] = useState<SandboxFile[]>(() => {
    if (files && files.length > 0) return files;
    const defaultContent = initialCode || meta.defaultCode;
    return [{ name: `main.${meta.ext}`, language: normalizedLang, content: defaultContent, isMain: true }];
  });

  useEffect(() => {
    if (files && files.length > 0) {
      setActiveFiles(files);
      return;
    }
    if (initialCode !== undefined) {
      setActiveFiles((prev) => {
        if (prev.length === 1 && prev[0].content === initialCode && prev[0].language === normalizedLang) {
          return prev;
        }
        return [{ name: `main.${meta.ext}`, language: normalizedLang, content: initialCode, isMain: true }];
      });
    }
  }, [initialCode, files, meta.ext, normalizedLang]);

  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"editor" | "debugger" | "complexity" | "testlab" | "endpoints" | "details">("editor");
  const [execResult, setExecResult] = useState<ExecutionResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [serverRunning, setServerRunning] = useState(false);

  // Custom Test Lab State
  const [customTests, setCustomTests] = useState<TestCase[]>(() => {
    if (initialTestCases && initialTestCases.length > 0) return initialTestCases;
    return [
      { input: "[10, 20, 30]", expectedOutput: "60", actualOutput: "", passed: undefined },
      { input: "[]", expectedOutput: "0", actualOutput: "", passed: undefined },
    ];
  });
  const [newTestInput, setNewTestInput] = useState("");
  const [newTestExpected, setNewTestExpected] = useState("");

  // Big-O Interactive Scale Simulator
  const [inputScaleN, setInputScaleN] = useState<number>(1000);

  // Debugger Step Trace State
  const [debugStepIndex, setDebugStepIndex] = useState(0);
  const [isPlayingTrace, setIsPlayingTrace] = useState(false);

  // API Endpoints
  const activeEndpoints = endpoints || (normalizedLang === "springboot" ? [
    { method: "GET" as const, path: "/api/v1/health", description: "Health check endpoint" },
    { method: "GET" as const, path: "/api/v1/data", description: "Data resource query" },
  ] : []);
  const [selectedEndpoint, setSelectedEndpoint] = useState(0);
  const [endpointResponse, setEndpointResponse] = useState<string | null>(null);
  const [isSendingRequest, setIsSendingRequest] = useState(false);

  const currentFile = activeFiles[activeFileIndex] || activeFiles[0];

  const updateCurrentCode = (newCode: string) => {
    setActiveFiles((prev) =>
      prev.map((f, i) => (i === activeFileIndex ? { ...f, content: newCode } : f))
    );
  };

  const handleReset = () => {
    if (files && files.length > 0) {
      setActiveFiles(files);
    } else {
      setActiveFiles([
        {
          name: `main.${meta.ext}`,
          language: normalizedLang,
          content: initialCode || meta.defaultCode,
          isMain: true,
        },
      ]);
    }
    setExecResult(null);
    setServerRunning(false);
    setEndpointResponse(null);
    setDebugStepIndex(0);
  };

  const handleCopy = () => {
    if (currentFile) {
      navigator.clipboard.writeText(currentFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Run Code
  const handleRun = async () => {
    setIsRunning(true);
    setExecResult(null);

    try {
      const result = await executeCodeAsync(normalizedLang, currentFile.content, customTests);
      setExecResult(result);
      if (result.testCases) {
        setCustomTests(result.testCases);
      }
      if (normalizedLang === "springboot") {
        setServerRunning(true);
      }
    } catch (err: any) {
      setExecResult({
        output: `[Execution Error]: ${err.message || String(err)}`,
        exitCode: 1,
        executionTimeMs: 0,
      });
    } finally {
      setIsRunning(false);
    }
  };

  // Test Endpoint Trigger
  const handleTestEndpoint = (epIndex: number) => {
    const ep = activeEndpoints[epIndex];
    if (!ep) return;

    setIsSendingRequest(true);
    setTimeout(() => {
      setEndpointResponse(
        JSON.stringify(
          {
            status: 200,
            endpoint: ep.path,
            method: ep.method,
            timestamp: new Date().toISOString(),
            payload: { status: "ACTIVE", uptimeSec: 1048, protocol: "HTTP/2.0" },
            headers: { "x-runtime": "MayuronOS-JVM", "content-type": "application/json" },
          },
          null,
          2
        )
      );
      setIsSendingRequest(false);
    }, 250);
  };

  // Add Custom Test Case
  const handleAddTestCase = () => {
    if (!newTestInput.trim() && !newTestExpected.trim()) return;
    setCustomTests((prev) => [
      ...prev,
      {
        input: newTestInput.trim() || "()",
        expectedOutput: newTestExpected.trim() || "OK",
        actualOutput: "",
        passed: undefined,
      },
    ]);
    setNewTestInput("");
    setNewTestExpected("");
  };

  // Delete Test Case
  const handleDeleteTestCase = (idx: number) => {
    setCustomTests((prev) => prev.filter((_, i) => i !== idx));
  };

  // Compute Dynamic Execution Steps for Step Debugger
  const debugSteps: DebugStep[] = useMemo(() => {
    const lines = currentFile.content.split("\n").filter((l) => l.trim().length > 0);
    const total = Math.max(3, Math.min(6, lines.length));
    const result: DebugStep[] = [];

    for (let i = 0; i < total; i++) {
      const lineIdx = Math.min(lines.length - 1, Math.floor((i / (total - 1)) * (lines.length - 1)));
      const rawLine = lines[lineIdx] || "";
      const stepNum = i + 1;

      let label = "Execution Step";
      if (i === 0) label = "Stack Frame Allocation & Variable Initialization";
      else if (i === total - 1) label = "Return Value Assembly & Stack Frame Teardown";
      else if (rawLine.includes("for") || rawLine.includes("while")) label = "Loop Invariant Check & Pointer Increment";
      else if (rawLine.includes("return")) label = "Return Statement Evaluation";
      else label = "Core Instruction Execution";

      result.push({
        stepNumber: stepNum,
        label,
        activeLine: lineIdx + 1,
        callStack: `Main::${normalizedLang}Thread [Frame #${stepNum}]`,
        variables: {
          pc: `0x${(1024 + i * 16).toString(16).toUpperCase()}`,
          state: i === 0 ? "ALLOCATED" : i === total - 1 ? "RESOLVED" : "MUTATING",
          register_R1: `${i * 32}`,
          active_token: `"${rawLine.slice(0, 18).trim() || "void"}"`,
        },
        memoryDelta: `+${(i * 12 + 4)} KB allocated`,
      });
    }

    return result;
  }, [currentFile.content, normalizedLang]);

  // Auto-play trace
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isPlayingTrace) {
      timer = setInterval(() => {
        setDebugStepIndex((prev) => {
          if (prev >= debugSteps.length - 1) {
            setIsPlayingTrace(false);
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isPlayingTrace, debugSteps.length]);

  const currentStep = debugSteps[debugStepIndex] || debugSteps[0];

  return (
    <div className="w-full pt-4 pb-6 border-b border-white/[0.08] my-3">
      {/* ─── Fluidic Frameless Header ────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 mb-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <span className="nothing-dot-red shrink-0" />
          <div>
            <span className="font-ndot text-[15px] font-bold text-white block uppercase tracking-wider">
              {title || `${meta.label} Studio`}
            </span>
            <div className="flex flex-wrap items-center gap-3 mt-0.5 font-mono text-[10px] text-zinc-400">
              <span>[ {meta.label} ]</span>
              {complexity?.time && (
                <span>
                  Time: <strong className="text-white">{complexity.time}</strong>
                </span>
              )}
              {complexity?.space && (
                <span>
                  Space: <strong className="text-white">{complexity.space}</strong>
                </span>
              )}
              {serverRunning && (
                <span className="inline-flex items-center gap-1 text-white">
                  <span className="nothing-dot-white" />
                  Port 8080 Active
                </span>
              )}
            </div>
          </div>
        </div>

        {/* View Switcher Tabs & Direct Actions */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setActiveTab("editor")}
              className={`py-1 text-[11px] font-ndot transition-colors ${
                activeTab === "editor" ? "text-white font-bold border-b border-white" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              Editor
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("debugger")}
              className={`py-1 text-[11px] font-ndot transition-colors flex items-center gap-1 ${
                activeTab === "debugger" ? "text-white font-bold border-b border-white" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <Bug className="size-3" />
              <span>Step Debugger</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("complexity")}
              className={`py-1 text-[11px] font-ndot transition-colors flex items-center gap-1 ${
                activeTab === "complexity" ? "text-white font-bold border-b border-white" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <Activity className="size-3" />
              <span>Complexity</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("testlab")}
              className={`py-1 text-[11px] font-ndot transition-colors flex items-center gap-1 ${
                activeTab === "testlab" ? "text-white font-bold border-b border-white" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <CheckCircle2 className="size-3" />
              <span>Test Lab ({customTests.length})</span>
            </button>
            {activeEndpoints.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab("endpoints")}
                className={`py-1 text-[11px] font-ndot transition-colors ${
                  activeTab === "endpoints" ? "text-white font-bold border-b border-white" : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                API Endpoints
              </button>
            )}
            {explanation && (
              <button
                type="button"
                onClick={() => setActiveTab("details")}
                className={`py-1 text-[11px] font-ndot transition-colors ${
                  activeTab === "details" ? "text-white font-bold border-b border-white" : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                Deep Dive
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="p-1 text-zinc-500 hover:text-white transition-colors"
              title="Copy code"
            >
              {copied ? <Check className="size-3.5 text-white" /> : <Copy className="size-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="p-1 text-zinc-500 hover:text-white transition-colors"
              title="Reset code"
            >
              <RotateCcw className="size-3.5" />
            </button>

            <button
              type="button"
              onClick={handleRun}
              disabled={isRunning}
              className="inline-flex items-center gap-1.5 text-white text-[12px] font-ndot font-bold hover:text-zinc-300 transition-colors disabled:opacity-50 ml-2"
            >
              <Play className="size-3.5 fill-current" />
              <span>{isRunning ? "Compiling..." : "Run"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ─── Multi-File Tab Bar ──────────────────────────────────────── */}
      {activeTab === "editor" && activeFiles.length > 1 && (
        <div className="flex items-center gap-3 overflow-x-auto pb-2 mb-2 scrollbar-none border-b border-white/[0.04]">
          {activeFiles.map((file, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveFileIndex(idx)}
              className={`flex items-center gap-1.5 py-1 font-mono text-[11px] transition-colors whitespace-nowrap ${
                activeFileIndex === idx
                  ? "text-white font-bold border-b border-white"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <FileCode className="size-3 text-zinc-400" />
              <span>{file.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* ─── Tab 1: Fluidic Editor View ─────────────────────────────── */}
      {activeTab === "editor" && (
        <div className="relative py-2">
          <div className="flex items-center justify-between pb-1.5 mb-2 text-zinc-500 font-mono text-[10px] border-b border-white/[0.04]">
            <span>{currentFile.name}</span>
            <span>{currentFile.content.split("\n").length} lines</span>
          </div>

          <textarea
            value={currentFile.content}
            onChange={(e) => updateCurrentCode(e.target.value)}
            rows={Math.min(22, Math.max(8, currentFile.content.split("\n").length + 1))}
            className="w-full resize-none bg-transparent font-mono text-[13.5px] sm:text-[14px] leading-relaxed text-zinc-100 outline-none selection:bg-white/20 font-medium"
            spellCheck={false}
          />
        </div>
      )}

      {/* ─── Tab 2: Fluidic Step Debugger & Execution Trace ──────────── */}
      {activeTab === "debugger" && (
        <div className="py-2 space-y-4 animate-in fade-in">
          {/* Playback Controls */}
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-zinc-400 uppercase">
                Step {debugStepIndex + 1} of {debugSteps.length}
              </span>
              <span className="font-ndot text-[12px] font-bold text-white">
                // {currentStep.label}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDebugStepIndex((prev) => Math.max(0, prev - 1))}
                disabled={debugStepIndex === 0}
                className="p-1 text-zinc-500 hover:text-white disabled:opacity-30 transition-colors"
                title="Previous step"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsPlayingTrace(!isPlayingTrace)}
                className="font-mono text-[11px] text-zinc-300 hover:text-white transition-colors"
              >
                {isPlayingTrace ? "[ PAUSE ]" : "[ AUTO PLAY ]"}
              </button>
              <button
                type="button"
                onClick={() => setDebugStepIndex((prev) => Math.min(debugSteps.length - 1, prev + 1))}
                disabled={debugStepIndex === debugSteps.length - 1}
                className="p-1 text-zinc-500 hover:text-white disabled:opacity-30 transition-colors"
                title="Next step"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>

          {/* Trace Split View */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {/* Code Highlight Stream */}
            <div className="font-mono text-[12px] space-y-1">
              <div className="pb-1 mb-2 text-[10px] text-zinc-500 uppercase font-mono">
                Active Execution Frame (Line {currentStep.activeLine})
              </div>
              {currentFile.content.split("\n").slice(0, 10).map((line, idx) => {
                const isLineActive = idx + 1 === currentStep.activeLine;
                return (
                  <div
                    key={idx}
                    className={`flex items-center gap-3 py-0.5 ${
                      isLineActive ? "text-white font-bold" : "text-zinc-600"
                    }`}
                  >
                    <span className="w-6 text-right select-none opacity-40">{idx + 1}</span>
                    {isLineActive && <span className="nothing-dot-white shrink-0" />}
                    <span className="truncate">{line}</span>
                  </div>
                );
              })}
            </div>

            {/* Variable & Stack Telemetry */}
            <div className="space-y-4">
              <div className="space-y-2 pb-3 border-b border-white/[0.06]">
                <div className="flex items-center justify-between pb-1 font-mono text-[10px] text-zinc-500 uppercase">
                  <span>Variable Watch</span>
                  <span className="text-zinc-400">{currentStep.memoryDelta}</span>
                </div>
                <div className="space-y-1.5 font-mono text-[12px]">
                  {Object.entries(currentStep.variables).map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between">
                      <span className="text-zinc-400">{k}:</span>
                      <span className="text-white font-bold">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <span className="font-mono text-[10px] text-zinc-500 uppercase block">Active Call Stack</span>
                <span className="font-mono text-[12px] text-zinc-300">{currentStep.callStack}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Tab 3: Fluidic Big-O Timeline & Scale Simulator ─────────── */}
      {activeTab === "complexity" && (
        <div className="py-2 space-y-5 animate-in fade-in">
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
            <div>
              <span className="font-ndot text-[13px] font-bold text-white uppercase block">
                Algorithmic Scale &amp; Capacity Simulator
              </span>
              <p className="font-sans text-[12px] text-zinc-400 mt-0.5">
                Drag scale $N$ to calculate theoretical operations count across runtime tiers.
              </p>
            </div>
            <div className="font-mono text-[13px] text-white font-bold">
              N = {inputScaleN.toLocaleString()}
            </div>
          </div>

          {/* Scale Slider */}
          <div className="space-y-1.5">
            <input
              type="range"
              min="10"
              max="100000"
              step="100"
              value={inputScaleN}
              onChange={(e) => setInputScaleN(parseInt(e.target.value, 10))}
              className="w-full accent-white cursor-pointer"
            />
            <div className="flex justify-between font-mono text-[10px] text-zinc-500">
              <span>N = 10 (Micro)</span>
              <span>N = 1,000 (Standard)</span>
              <span>N = 100,000 (Production Scale)</span>
            </div>
          </div>

          {/* Fluidic Complexity Timeline List */}
          <div className="divide-y divide-white/[0.06] pt-2">
            <div className="py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[11px] text-zinc-500">01 //</span>
                <span className="font-ndot text-[14px] font-bold text-white">O(1) Constant</span>
              </div>
              <div className="text-right font-mono text-xs">
                <span className="text-white font-bold">1 op</span>
                <span className="text-zinc-500 ml-3 hidden sm:inline">• Direct memory lookup</span>
              </div>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[11px] text-zinc-500">02 //</span>
                <span className="font-ndot text-[14px] font-bold text-white">O(log N) Logarithmic</span>
              </div>
              <div className="text-right font-mono text-xs">
                <span className="text-white font-bold">{Math.ceil(Math.log2(inputScaleN))} ops</span>
                <span className="text-zinc-500 ml-3 hidden sm:inline">• Binary search / SkipList</span>
              </div>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[11px] text-zinc-500">03 //</span>
                <span className="font-ndot text-[14px] font-bold text-white">O(N) Linear</span>
              </div>
              <div className="text-right font-mono text-xs">
                <span className="text-white font-bold">{inputScaleN.toLocaleString()} ops</span>
                <span className="text-zinc-500 ml-3 hidden sm:inline">• Single pass array scan</span>
              </div>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[11px] text-zinc-500">04 //</span>
                <span className="font-ndot text-[14px] font-bold text-white">O(N log N) Linearithmic</span>
              </div>
              <div className="text-right font-mono text-xs">
                <span className="text-white font-bold">
                  {Math.round(inputScaleN * Math.log2(inputScaleN)).toLocaleString()} ops
                </span>
                <span className="text-zinc-500 ml-3 hidden sm:inline">• MergeSort / QuickSort</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Tab 4: Fluidic Test Lab ─────────────────────────────────── */}
      {activeTab === "testlab" && (
        <div className="py-2 space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
            <div>
              <span className="font-ndot text-[13px] font-bold text-white uppercase block">
                Automated Test Suite &amp; Assertions
              </span>
              <p className="font-sans text-[12px] text-zinc-400 mt-0.5">
                Run algorithms against edge cases or define custom inputs to test boundary conditions.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRun}
              disabled={isRunning}
              className="inline-flex items-center gap-1.5 font-ndot text-[11px] font-bold text-white hover:text-zinc-300 transition-colors disabled:opacity-50"
            >
              <Play className="size-3 fill-current" />
              <span>{isRunning ? "Testing..." : "Run All Tests"}</span>
            </button>
          </div>

          {/* Test Case Rows */}
          <div className="divide-y divide-white/[0.06]">
            {customTests.map((t, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between py-3 text-xs font-mono"
              >
                <div className="flex flex-wrap items-center gap-4">
                  <span className="text-zinc-500">0{idx + 1} //</span>
                  <div>
                    <span className="text-zinc-500">Input:</span> <span className="text-white">{t.input}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500">Expected:</span> <span className="text-white">{t.expectedOutput}</span>
                  </div>
                  {t.actualOutput && (
                    <div>
                      <span className="text-zinc-500">Actual:</span> <span className="text-white">{t.actualOutput}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {t.passed === true && (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-white">
                      <CheckCircle2 className="size-3 text-white" /> PASS
                    </span>
                  )}
                  {t.passed === false && (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-red-400">
                      <XCircle className="size-3 text-red-400" /> FAIL
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteTestCase(idx)}
                    className="text-zinc-600 hover:text-red-400 transition-colors p-1"
                    title="Remove test case"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add New Test Case Input Line */}
          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-white/[0.04]">
            <input
              type="text"
              placeholder="Input: e.g. [1, 2, 3]"
              value={newTestInput}
              onChange={(e) => setNewTestInput(e.target.value)}
              className="flex-1 bg-transparent border-b border-white/15 px-1 py-1 text-xs font-mono text-white outline-none focus:border-white/60 placeholder:text-zinc-600"
            />
            <input
              type="text"
              placeholder="Expected: e.g. 6"
              value={newTestExpected}
              onChange={(e) => setNewTestExpected(e.target.value)}
              className="flex-1 bg-transparent border-b border-white/15 px-1 py-1 text-xs font-mono text-white outline-none focus:border-white/60 placeholder:text-zinc-600"
            />
            <button
              type="button"
              onClick={handleAddTestCase}
              className="inline-flex items-center gap-1 font-mono text-xs text-zinc-300 hover:text-white transition-colors"
            >
              <Plus className="size-3" />
              <span>Add Test</span>
            </button>
          </div>
        </div>
      )}

      {/* ─── Tab 5: API Endpoints View ───────────────────────────────── */}
      {activeTab === "endpoints" && (
        <div className="space-y-4 py-2">
          <div className="divide-y divide-white/[0.06]">
            {activeEndpoints.map((ep, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSelectedEndpoint(idx);
                  handleTestEndpoint(idx);
                }}
                className={`w-full py-3 text-left transition-colors flex items-center justify-between ${
                  selectedEndpoint === idx ? "text-white font-bold" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[10px] text-zinc-500 uppercase">[{ep.method}]</span>
                  <span className="font-mono text-[12px]">{ep.path}</span>
                  {ep.description && <span className="font-sans text-[11px] text-zinc-500 hidden sm:inline">• {ep.description}</span>}
                </div>
                <span className="font-mono text-[10px] text-zinc-500">[ INSPECT ]</span>
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-white/[0.06]">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/[0.04]">
              <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-400">
                <Globe className="size-3.5 text-zinc-400" />
                <span>HTTP Response Stream</span>
              </div>
              <button
                type="button"
                onClick={() => handleTestEndpoint(selectedEndpoint)}
                disabled={isSendingRequest}
                className="inline-flex items-center gap-1 text-white text-[11px] font-mono hover:text-zinc-300 transition-colors disabled:opacity-50"
              >
                <Send className="size-3" />
                <span>{isSendingRequest ? "Sending..." : "Send Request"}</span>
              </button>
            </div>

            {endpointResponse ? (
              <pre className="font-mono text-[12px] text-zinc-200 leading-relaxed whitespace-pre-wrap max-h-64 overflow-y-auto">
                {endpointResponse}
              </pre>
            ) : (
              <div className="py-3 text-zinc-500 font-mono text-[11px]">
                Click &quot;Send Request&quot; to test the live API endpoint.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── Tab 6: Details & Analysis View ──────────────────────────── */}
      {activeTab === "details" && explanation && (
        <div className="pt-3 border-t border-white/[0.06] space-y-2">
          <div className="flex items-center gap-2 font-ndot text-[13px] font-bold text-white uppercase tracking-wide">
            <Info className="size-3.5 text-white" />
            <span>Technical Deep Dive &amp; Edge Cases</span>
          </div>
          <p className="font-sans text-[13.5px] leading-relaxed text-zinc-300 whitespace-pre-wrap">
            {explanation}
          </p>
        </div>
      )}

      {/* ─── Execution Output Console ────────────────────────────────── */}
      {execResult && (
        <div className="mt-4 pt-3 border-t border-white/[0.08] animate-in fade-in">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-white/[0.04]">
            <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-300">
              <Terminal className="size-3.5 text-[#49F112]" />
              <span>{execResult.runtime || "Execution Output"}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 font-mono text-[10px] text-zinc-500">
                <Clock className="size-3 text-zinc-400" />
                {execResult.executionTimeMs}ms
              </span>
              {execResult.memoryUsedKb && (
                <span className="flex items-center gap-1 font-mono text-[10px] text-zinc-500">
                  <HardDrive className="size-3 text-zinc-400" />
                  {execResult.memoryUsedKb} KB
                </span>
              )}
              <span className={`font-mono text-[10px] font-bold ${execResult.exitCode === 0 ? "text-[#49F112]" : "text-red-400"}`}>
                {execResult.exitCode === 0 ? "EXIT 0 (SUCCESS)" : `EXIT ${execResult.exitCode} (ERROR)`}
              </span>
            </div>
          </div>
          <pre className="font-mono text-[13px] text-zinc-100 whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto">
            {execResult.output}
          </pre>
        </div>
      )}
    </div>
  );
}
