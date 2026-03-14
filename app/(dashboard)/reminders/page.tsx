"use client";

import { useEffect, useState, useCallback } from "react";
import Header from "@/components/layout/Header";
import { formatDateTime } from "@/lib/utils";

interface Reminder {
  id: string;
  title: string;
  description?: string;
  dueAt: string;
  isDone: boolean;
  isRead: boolean;
  case?: { id: string; title: string; caseNumber: string };
}

export default function RemindersPage() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", dueAt: "" });
  const [filter, setFilter] = useState<"active" | "done" | "all">("active");

  const load = useCallback(async () => {
    const res = await fetch("/api/reminders");
    const data = await res.json();
    setReminders(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const addReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/reminders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setForm({ title: "", description: "", dueAt: "" });
    setShowForm(false);
    load();
  };

  const markDone = async (id: string) => {
    await fetch(`/api/reminders/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isDone: true }) });
    load();
  };

  const deleteReminder = async (id: string) => {
    await fetch(`/api/reminders/${id}`, { method: "DELETE" });
    load();
  };

  const filtered = reminders.filter((r) => {
    if (filter === "active") return !r.isDone;
    if (filter === "done") return r.isDone;
    return true;
  });

  const now = new Date();
  const overdue = filtered.filter((r) => !r.isDone && new Date(r.dueAt) < now);
  const upcoming = filtered.filter((r) => !r.isDone && new Date(r.dueAt) >= now);
  const done = filtered.filter((r) => r.isDone);

  return (
    <div>
      <Header title="תזכורות" />
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex gap-1">
            {[["active", "פעילות"], ["done", "בוצעו"], ["all", "הכל"]].map(([v, l]) => (
              <button
                key={v}
                onClick={() => setFilter(v as typeof filter)}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition ${filter === v ? "bg-violet-600 text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-violet-400"}`}
              >
                {l}
              </button>
            ))}
          </div>
          <button onClick={() => setShowForm(!showForm)} className="px-4 py-2.5 bg-violet-600 text-white rounded-xl font-medium text-sm hover:bg-violet-700 transition">
            + תזכורת חדשה
          </button>
        </div>

        {showForm && (
          <form onSubmit={addReminder} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-6 space-y-3">
            <h3 className="font-semibold text-slate-800">תזכורת חדשה</h3>
            <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="כותרת *" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400/30" />
            <input required type="datetime-local" value={form.dueAt} onChange={(e) => setForm((f) => ({ ...f, dueAt: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none bg-white" />
            <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="הערות..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm resize-none focus:outline-none" rows={2} />
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-2 bg-violet-600 text-white rounded-xl text-sm font-medium">שמור</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-slate-100 rounded-xl text-sm">ביטול</button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="text-center py-16 text-slate-400">טוען...</div>
        ) : (
          <div className="space-y-6">
            {overdue.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-red-600 mb-3 flex items-center gap-2">⚡ באיחור ({overdue.length})</h2>
                <div className="space-y-2">
                  {overdue.map((r) => <ReminderCard key={r.id} r={r} onDone={markDone} onDelete={deleteReminder} />)}
                </div>
              </section>
            )}
            {upcoming.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-slate-600 mb-3">🔔 קרובות ({upcoming.length})</h2>
                <div className="space-y-2">
                  {upcoming.map((r) => <ReminderCard key={r.id} r={r} onDone={markDone} onDelete={deleteReminder} />)}
                </div>
              </section>
            )}
            {done.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-slate-400 mb-3">✓ בוצעו ({done.length})</h2>
                <div className="space-y-2">
                  {done.map((r) => <ReminderCard key={r.id} r={r} onDone={markDone} onDelete={deleteReminder} />)}
                </div>
              </section>
            )}
            {filtered.length === 0 && (
              <div className="text-center py-16">
                <div className="text-5xl mb-4">🎉</div>
                <div className="text-slate-500">אין תזכורות</div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ReminderCard({ r, onDone, onDelete }: {
  r: { id: string; title: string; description?: string; dueAt: string; isDone: boolean; case?: { id: string; title: string; caseNumber: string } };
  onDone: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const isOverdue = !r.isDone && new Date(r.dueAt) < new Date();
  return (
    <div className={`flex items-start gap-3 p-4 rounded-2xl border transition ${r.isDone ? "bg-slate-50 border-slate-100 opacity-60" : isOverdue ? "bg-red-50 border-red-100" : "bg-white border-slate-100"}`}>
      <button
        onClick={() => !r.isDone && onDone(r.id)}
        className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition ${r.isDone ? "bg-green-500 border-green-500 text-white" : isOverdue ? "border-red-400 hover:bg-red-100" : "border-slate-300 hover:border-violet-400"}`}
      >
        {r.isDone && "✓"}
      </button>
      <div className="flex-1">
        <div className={`font-medium ${r.isDone ? "line-through text-slate-400" : isOverdue ? "text-red-700" : "text-slate-800"}`}>{r.title}</div>
        {r.description && <div className="text-sm text-slate-500 mt-0.5">{r.description}</div>}
        {r.case && <div className="text-xs text-violet-600 mt-1">📁 {r.case.title}</div>}
        <div className={`text-xs mt-1 ${isOverdue ? "text-red-500 font-semibold" : "text-slate-400"}`}>
          {isOverdue ? "⚡ " : ""}{formatDateTime(r.dueAt)}
        </div>
      </div>
      <div className="flex gap-2">
        {!r.isDone && <button onClick={() => onDone(r.id)} className="text-xs px-2.5 py-1 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 font-medium">✓ בוצע</button>}
        <button onClick={() => onDelete(r.id)} className="text-xs px-2.5 py-1 bg-red-50 text-red-600 rounded-lg hover:bg-red-100">מחק</button>
      </div>
    </div>
  );
}
