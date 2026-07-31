"use client";
import { useState, useEffect } from "react";
import { useStore } from "@/lib/store";
import type { Project, ReqItem } from "@/lib/types";

function itemText(x: string | ReqItem) {
  return typeof x === "string" ? x : x.text;
}

export default function RequirementPanel({ p, onOpenKanban }: { p: Project; onOpenKanban: () => void }) {
  const sendToKanban = useStore((s) => s.sendToKanban);
  const [sending, setSending] = useState(false);
  // timestamp is client-only to avoid SSR/CSR hydration mismatch
  const [ts, setTs] = useState("");
  useEffect(() => {
    if (p.reqUpdatedAt) setTs(new Date(p.reqUpdatedAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }));
  }, [p.reqUpdatedAt]);

  if (!p.req) {
    return (
      <div data-tour="requirement-panel" className="w-[420px] shrink-0 bg-zinc-50 border-l border-zinc-200 flex flex-col">
        <PanelHead />
        <div className="flex-1 flex flex-col items-center text-center gap-3 px-6 py-10 text-zinc-500">
          <div className="w-11 h-11 rounded-xl bg-white border border-zinc-200 grid place-items-center text-violet-700">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /><path d="M9 13h6M9 17h6" /></svg>
          </div>
          <h4 className="font-semibold text-zinc-800">No Requirement yet</h4>
          <p className="text-[13px] leading-relaxed max-w-[320px]">This document is the single source of truth — every canvas reads from it. Describe the feature you want to build in the chat and the Requirement will be generated automatically.</p>
        </div>
      </div>
    );
  }

  if (!p.requirement) return null;
  const r = p.requirement;
  const curVer = p.reqVersion || 1;
  const synced = p.kanbanSyncedVer === curVer;
  const total = (p.kanban?.backlog.length || 0) + (p.kanban?.todo.length || 0) + (p.kanban?.progress.length || 0) + (p.kanban?.done.length || 0);

  const onSend = () => {
    setSending(true);
    setTimeout(() => {
      sendToKanban(p.id);
      setSending(false);
    }, 750);
  };

  return (
    <div data-tour="requirement-panel" className="w-[420px] shrink-0 bg-zinc-50 border-l border-zinc-200 flex flex-col">
      <PanelHead />
      <div className="flex-1 overflow-auto px-5 py-4">
        <Section title="PRD"><p className={r._newPrd ? "req-new" : ""}>{r.prd}</p></Section>
        <Section title={`User Stories (${r.stories.length})`}>
          <ul>{r.stories.map((s, i) => <Li key={i} x={s} />)}</ul>
        </Section>
        <Section title={`Functional Requirements (${r.fr.length})`}>
          <ul>{r.fr.map((s, i) => <Li key={i} x={s} />)}</ul>
        </Section>
        <Section title={`Non-Functional Requirements (${r.nfr.length})`}>
          <ul>{r.nfr.map((s, i) => <Li key={i} x={s} />)}</ul>
        </Section>
        <Section title={`Acceptance Criteria (${r.ac.length})`}>
          <ul>{r.ac.map((s, i) => <Li key={i} x={s} />)}</ul>
        </Section>
        <Section title={`Business Rules (${r.rules.length})`}>
          <ul>{r.rules.map((s, i) => <Li key={i} x={s} />)}</ul>
        </Section>
      </div>

      {/* footer: meta + action */}
      <div className="m-3 p-3 bg-white border border-zinc-200 rounded-xl flex flex-wrap items-center gap-2">
        <span className={`w-2 h-2 rounded-full ${synced ? "bg-emerald-500" : "bg-amber-500"}`} />
        <span className="text-[10px] font-mono text-zinc-500">v{curVer}</span>
        <span className="text-[10px] font-mono text-zinc-500">auto-generated</span>
        <span className="text-[10px] font-mono text-zinc-500">source of truth</span>
        {ts && <span className="text-[10px] font-mono text-zinc-400">{ts}</span>}
        {sending ? (
          <button disabled className="ml-auto text-[12px] font-semibold px-3 py-1.5 rounded-lg bg-violet-700 text-white opacity-85 cursor-progress flex items-center gap-2">
            <span className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" /> Sending…
          </button>
        ) : synced ? (
          <button disabled className="ml-auto text-[12px] font-semibold px-3 py-1.5 rounded-lg bg-emerald-600 text-white cursor-default flex items-center gap-1.5">
            <span>✓</span> Synced to Kanban
          </button>
        ) : (
          <button onClick={onSend} className="ml-auto text-[12px] font-semibold px-3 py-1.5 rounded-lg bg-violet-700 text-white hover:bg-violet-800">
            {p.kanbanSyncedVer ? "Update Kanban" : "Send to Kanban"}
          </button>
        )}
      </div>

      {total > 0 && (
        <button onClick={onOpenKanban} className="mx-3 mb-3 text-left text-[12.5px] font-medium text-violet-700 bg-violet-50 border border-violet-200 rounded-xl px-3.5 py-2.5 hover:bg-violet-100">
          Extracted · {total} tasks → View Kanban
        </button>
      )}
    </div>
  );
}

function PanelHead() {
  return (
    <div className="px-5 py-3.5 border-b border-zinc-200 bg-white flex items-center">
      <h3 className="font-semibold text-sm">Requirement</h3>
      <span className="ml-auto flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-zinc-400">
        <span className="w-1.5 h-1.5 rounded-full bg-violet-700" /> AUTO
      </span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <h4 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">{title}</h4>
      {children}
    </div>
  );
}

function Li({ x }: { x: string | ReqItem }) {
  const isNew = typeof x === "object" && x._new;
  return <li className={`mb-1 text-[13px] leading-relaxed ${isNew ? "req-new" : ""}`}>{itemText(x)}</li>;
}
