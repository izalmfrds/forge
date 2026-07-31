"use client";
import { useState, useRef, useEffect } from "react";
import { useStore, STAGES } from "@/lib/store";
import RequirementPanel from "./RequirementPanel";

const MODELS = [
  { id: "gpt-4o", label: "GPT-4o", hint: "OpenAI" },
  { id: "claude-3.5-sonnet", label: "Claude 3.5 Sonnet", hint: "Anthropic" },
  { id: "claude-3-opus", label: "Claude 3 Opus", hint: "Anthropic" },
  { id: "gemini-1.5-pro", label: "Gemini 1.5 Pro", hint: "Google" },
  { id: "gpt-4o-mini", label: "GPT-4o mini", hint: "OpenAI" },
  { id: "llama-3.1-70b", label: "Llama 3.1 70B", hint: "Meta" },
];

type AttachKind = "file" | "folder" | "knowledge";
const ATTACH_ORDER: AttachKind[] = ["knowledge", "folder", "file"];
const ATTACH_META: Record<AttachKind, { icon: string; label: string; active: string }> = {
  knowledge: { icon: "🧠", label: "Knowledge", active: "bg-violet-50 text-violet-700 border-violet-300" },
  folder: { icon: "📁", label: "Folder", active: "bg-violet-50 text-violet-700 border-violet-300" },
  file: { icon: "📎", label: "File", active: "bg-violet-50 text-violet-700 border-violet-300" },
};

function Dot() {
  return <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 border border-white" />;
}

export default function AIWorkspace() {
  const p = useStore((s) => s.current());
  const aiLog = useStore((s) => (p ? s.aiLog[p.id] : undefined));
  const sendChat = useStore((s) => s.sendChat);
  const openProject = useStore((s) => s.openProject);

  const [model, setModel] = useState("claude-3.5-sonnet");
  const [modelOpen, setModelOpen] = useState(false);
  const [modelQ, setModelQ] = useState("");
  const [attach, setAttach] = useState<Record<AttachKind, number>>({ file: 0, folder: 0, knowledge: 0 });
  const [menuOpen, setMenuOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [dragFiles, setDragFiles] = useState(0);

  const taRef = useRef<HTMLTextAreaElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // click-outside closes menu + model dropdown
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
      if (modelRef.current && !modelRef.current.contains(e.target as Node)) setModelOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  // focus search when model dropdown opens
  useEffect(() => { if (modelOpen) setTimeout(() => searchRef.current?.focus(), 30); }, [modelOpen]);

  if (!p) return null;
  const log = aiLog || [{ role: "ai" as const, text: `Requirement is live for ${p.name}. Ask me to draft the brief, generate the PRD, or run an impact analysis.` }];
  const activeModel = MODELS.find((m) => m.id === model)!;
  const attachCount = attach.file + attach.folder + attach.knowledge;

  const toggleAttach = (k: AttachKind) =>
    setAttach((a) => ({ ...a, [k]: a[k] > 0 ? 0 : Math.floor(Math.random() * 3) + 1 }));

  const autoGrow = () => {
    const ta = taRef.current; if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 160) + "px";
  };

  const submit = () => {
    const ta = taRef.current; if (!ta) return;
    const v = ta.value.trim();
    if (!v) return;
    const parts: string[] = [];
    if (attachCount > 0) parts.push(`[attached: ${attachCount} item(s) — ${Object.entries(attach).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${k}`).join(", ")}]`);
    parts.push(`[model: ${activeModel.label}]`);
    sendChat((parts.join(" ") + " " + v).trim());
    ta.value = ""; autoGrow();
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
  };

  // drag & drop
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const n = e.dataTransfer.files?.length || 0;
    if (n > 0) setAttach((a) => ({ ...a, file: a.file + n }));
    setDragFiles(0);
  };

  const filtered = MODELS.filter((m) => (m.label + m.hint).toLowerCase().includes(modelQ.toLowerCase()));

  return (
    <div className="flex-1 flex min-h-0">
      <div className="flex-1 flex flex-col min-h-0 border-r border-zinc-200">
        <div data-tour="ai-workspace" className="px-8 py-5 border-b border-zinc-200 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-zinc-900 text-white grid place-items-center font-bold">{p.name[0]}</div>
          <div>
            <div className="font-semibold">{p.name} · AI Workspace</div>
            <div className="text-[11px] uppercase tracking-wide text-zinc-400">{p.type} · {p.req ? "Requirement live" : "no requirement yet"}</div>
          </div>
          <span className="ml-auto flex items-center gap-2 text-[11px] text-zinc-500 border border-zinc-300 rounded-full px-3 py-1">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-700" />
            {p.live ? `In flight · ${STAGES[p.stage]}` : "Shipped"}
          </span>
          <div className="text-right">
            <div className="text-[11px] text-zinc-400">Stage</div>
            <div className="text-sm font-medium">{p.prog}%</div>
          </div>
          <div className="w-24 h-1.5 rounded-full bg-zinc-100 overflow-hidden">
            <div className="h-full bg-violet-700" style={{ width: `${p.prog}%` }} />
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6 flex flex-col gap-4">
          {log.map((m, i) => (
            <div key={i} className="flex items-end gap-2 max-w-[80%]">
              <div className={`w-7 h-7 rounded-full grid place-items-center text-[11px] font-bold ${m.role === "ai" ? "bg-zinc-900 text-white" : "bg-zinc-200 text-zinc-700"}`}>
                {m.role === "ai" ? "F" : "PM"}
              </div>
              <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${m.role === "ai" ? "bg-zinc-100 border border-zinc-200 rounded-bl-sm" : "bg-zinc-900 text-white rounded-br-sm"}`}>
                {m.text}
              </div>
            </div>
          ))}
        </div>

        {/* composer */}
        <div className="p-4 border-t border-zinc-200 bg-violet-50/40">
          <div
            className={`border rounded-2xl bg-white px-2 py-2 transition-all duration-150 ${dragging ? "border-violet-500 ring-2 ring-violet-200 bg-violet-50/60" : "border-zinc-200 focus-within:border-violet-400"}`}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); setDragFiles(e.dataTransfer.items?.length || 0); }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) { setDragging(false); setDragFiles(0); } }}
            onDrop={onDrop}
          >
            <div className="flex items-end gap-2">
              {/* + button → floating menu */}
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen((o) => !o)}
                  className="w-9 h-9 shrink-0 rounded-xl border border-violet-300 text-violet-700 grid place-items-center text-lg leading-none hover:bg-violet-50 transition"
                  title="Add attachment"
                >
                  +
                </button>
                {menuOpen && (
                  <div className="absolute bottom-full left-0 mb-2 w-56 bg-white border border-zinc-200 rounded-2xl shadow-xl p-2 z-30 animate-pop origin-bottom-left">
                    <div className="px-2 py-1 text-[10px] uppercase tracking-wide text-zinc-400">Attach</div>
                    {ATTACH_ORDER.map((k) => {
                      const meta = ATTACH_META[k];
                      const on = attach[k] > 0;
                      return (
                        <button
                          key={k}
                          onClick={() => toggleAttach(k)}
                          className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-2.5 transition ${on ? meta.active : "hover:bg-zinc-50"}`}
                        >
                          <span className="relative text-[15px]">
                            {meta.icon}
                            {k === "knowledge" && <Dot />}
                          </span>
                          <span className="text-[13px] font-medium">{meta.label}</span>
                          {on && <span className="ml-auto text-[10px] font-semibold bg-white/80 rounded-full px-1.5">{attach[k]}</span>}
                        </button>
                      );
                    })}
                    <div className="border-t border-zinc-100 mt-1 pt-1 px-3 py-1.5 text-[11px] text-zinc-400 flex items-center gap-1.5">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
                      or drop files anywhere
                    </div>
                  </div>
                )}
              </div>

              {/* textarea (auto-grow) */}
              <textarea
                ref={taRef}
                rows={1}
                placeholder="Ask the design partner..."
                onInput={autoGrow}
                onKeyDown={onKey}
                className="flex-1 outline-none text-sm bg-transparent px-1 py-1.5 resize-none leading-relaxed max-h-40"
              />

              {/* model searchable dropdown */}
              <div className="relative" ref={modelRef}>
                <button
                  type="button"
                  onClick={() => setModelOpen((o) => !o)}
                  className="text-[12px] rounded-full border border-violet-300 text-violet-700 px-3 py-1.5 flex items-center gap-1.5 hover:bg-violet-50 transition"
                >
                  <span className="relative">
                    <span className="text-violet-600">✦</span>
                    <Dot />
                  </span>
                  {activeModel.label}
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6" /></svg>
                </button>
                {modelOpen && (
                  <div className="absolute bottom-full right-0 mb-2 w-64 bg-white border border-zinc-200 rounded-2xl shadow-xl overflow-hidden z-30 animate-pop origin-bottom-right">
                    <div className="p-2 border-b border-zinc-100">
                      <input
                        ref={searchRef}
                        value={modelQ}
                        onChange={(e) => setModelQ(e.target.value)}
                        placeholder="Search models…"
                        className="w-full text-[13px] outline-none bg-zinc-50 rounded-lg px-3 py-2"
                      />
                    </div>
                    <div className="max-h-56 overflow-auto py-1">
                      {filtered.length === 0 && <div className="px-3 py-3 text-[12px] text-zinc-400">No models found</div>}
                      {filtered.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => { setModel(m.id); setModelOpen(false); setModelQ(""); }}
                          className={`w-full text-left px-3 py-2.5 flex items-center justify-between hover:bg-zinc-50 ${m.id === model ? "bg-zinc-50" : ""}`}
                        >
                          <span className="text-[13px] font-medium">{m.label}</span>
                          <span className="text-[10px] text-zinc-400">{m.hint}</span>
                          {m.id === model && <span className="text-emerald-600 text-[11px]">✓</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* send */}
              <button
                type="button"
                onClick={submit}
                className="bg-violet-700 text-white rounded-xl px-4 py-2 text-sm font-medium flex items-center gap-2 hover:bg-violet-800 hover:scale-[1.03] active:scale-95 transition-transform duration-150"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>
                Send
              </button>
            </div>

            {/* drag overlay */}
            {dragging && (
              <div className="mt-2 rounded-xl border-2 border-dashed border-violet-400 bg-violet-50/70 py-3 text-center text-[12px] text-violet-700">
                Drop {dragFiles > 0 ? `${dragFiles} file(s)` : "files"} to attach
              </div>
            )}
          </div>

          {/* active attachments summary */}
          {attachCount > 0 && (
            <div className="flex flex-wrap items-center gap-2 mt-2 px-1">
              {ATTACH_ORDER.map((k) => attach[k] > 0 && (
                <span key={k} className={`text-[12px] rounded-full border px-3 py-1 flex items-center gap-1.5 ${ATTACH_META[k].active}`}>
                  <span>{ATTACH_META[k].icon}</span>{ATTACH_META[k].label} · {attach[k]}
                </span>
              ))}
              <span className="text-[11px] text-zinc-400">· using {activeModel.label}</span>
            </div>
          )}
        </div>
      </div>

      <RequirementPanel p={p} onOpenKanban={() => openProject(p.id)} />
    </div>
  );
}
