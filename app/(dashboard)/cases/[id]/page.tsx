"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/layout/Header";
import { formatCurrency, formatDate, formatDateTime, formatDuration, statusLabel, statusColor, priorityLabel, priorityColor } from "@/lib/utils";
import { useAuth } from "@/components/AuthProvider";

interface Case {
  id: string;
  caseNumber: string;
  title: string;
  description?: string;
  status: string;
  priority: string;
  court?: string;
  nextHearing?: string;
  openedAt: string;
  client: { id: string; name: string; phone?: string; email?: string };
  assignments: Array<{ user: { id: string; name: string; color: string } }>;
  debts: Debt[];
  tasks: Task[];
  timeEntries: TimeEntry[];
  reminders: Reminder[];
}

interface Debt {
  id: string;
  description: string;
  amount: number;
  paidAmount: number;
  status: string;
  dueDate?: string;
  currency: string;
  notes?: string;
}

interface Task {
  id: string;
  title: string;
  description?: string;
  status: string;
  priority: string;
  dueDate?: string;
  completedAt?: string;
}

interface TimeEntry {
  id: string;
  startTime: string;
  endTime?: string;
  duration?: number;
  description?: string;
  user: { id: string; name: string; color: string };
}

interface Reminder {
  id: string;
  title: string;
  description?: string;
  dueAt: string;
  isDone: boolean;
  user: { id: string; name: string };
}

type Tab = "overview" | "debts" | "tasks" | "time" | "reminders";

export default function CasePage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const id = params.id as string;

  const [caseData, setCaseData] = useState<Case | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("overview");

  // Timer state
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerDesc, setTimerDesc] = useState("");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerStartRef = useRef<Date | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/cases/${id}`);
    if (!res.ok) { router.push("/cases"); return; }
    setCaseData(await res.json());
    setLoading(false);
  }, [id, router]);

  useEffect(() => { load(); }, [load]);

  // Timer
  const startTimer = () => {
    timerStartRef.current = new Date();
    setTimerSeconds(0);
    setTimerRunning(true);
    timerRef.current = setInterval(() => {
      setTimerSeconds((s) => s + 1);
    }, 1000);
  };

  const stopTimer = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setTimerRunning(false);
    const duration = timerSeconds;
    if (duration < 5) { setTimerSeconds(0); return; }
    await fetch("/api/time-entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        caseId: id,
        startTime: timerStartRef.current!.toISOString(),
        endTime: new Date().toISOString(),
        duration,
        description: timerDesc || undefined,
      }),
    });
    setTimerSeconds(0);
    setTimerDesc("");
    load();
  };

  const updateStatus = async (status: string) => {
    await fetch(`/api/cases/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    load();
  };

  if (loading) return <div><Header title="טוען..." /><div className="flex justify-center py-16 text-slate-400">טוען...</div></div>;
  if (!caseData) return null;

  const totalDebt = caseData.debts.reduce((s, d) => s + d.amount, 0);
  const totalPaid = caseData.debts.reduce((s, d) => s + d.paidAmount, 0);
  const totalTime = caseData.timeEntries.reduce((s, e) => s + (e.duration || 0), 0);
  const timeByUser: Record<string, { name: string; color: string; seconds: number }> = {};
  caseData.timeEntries.forEach((e) => {
    if (!timeByUser[e.user.id]) timeByUser[e.user.id] = { name: e.user.name, color: e.user.color, seconds: 0 };
    timeByUser[e.user.id].seconds += e.duration || 0;
  });

  const tabs: Array<{ id: Tab; label: string; count?: number }> = [
    { id: "overview", label: "סקירה" },
    { id: "debts", label: "חובות", count: caseData.debts.length },
    { id: "tasks", label: "מטלות", count: caseData.tasks.filter((t) => t.status !== "done").length },
    { id: "time", label: "מעקב זמן" },
    { id: "reminders", label: "תזכורות", count: caseData.reminders.filter((r) => !r.isDone).length },
  ];

  return (
    <div>
      <Header title={caseData.title} />
      <div className="p-6 space-y-6">
        {/* Case Header Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <div className="flex flex-wrap items-start gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-xs font-mono text-slate-400">{caseData.caseNumber}</span>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColor(caseData.status)}`}>{statusLabel(caseData.status)}</span>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${priorityColor(caseData.priority)}`}>{priorityLabel(caseData.priority)}</span>
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mb-1">{caseData.title}</h2>
              <Link href={`/clients/${caseData.client.id}`} className="text-violet-600 hover:text-violet-700 font-medium">
                👤 {caseData.client.name}
              </Link>
              {caseData.client.phone && <span className="text-slate-400 text-sm mr-3">📞 {caseData.client.phone}</span>}
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap gap-2">
              <select
                value={caseData.status}
                onChange={(e) => updateStatus(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none cursor-pointer"
              >
                <option value="open">פתוח</option>
                <option value="active">פעיל</option>
                <option value="pending">ממתין</option>
                <option value="closed">סגור</option>
                <option value="archived">ארכיון</option>
              </select>
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-5 border-t border-slate-100">
            <div>
              <div className="text-xs text-slate-400 mb-1">חוב כולל</div>
              <div className="font-bold text-slate-800">{formatCurrency(totalDebt)}</div>
              {totalPaid > 0 && <div className="text-xs text-green-600">שולם: {formatCurrency(totalPaid)}</div>}
            </div>
            <div>
              <div className="text-xs text-slate-400 mb-1">מטלות פתוחות</div>
              <div className="font-bold text-slate-800">{caseData.tasks.filter((t) => t.status !== "done" && t.status !== "cancelled").length}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400 mb-1">זמן כולל</div>
              <div className="font-bold text-slate-800">{formatDuration(totalTime)}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400 mb-1">דיון הבא</div>
              <div className="font-bold text-slate-800">{caseData.nextHearing ? formatDate(caseData.nextHearing) : "—"}</div>
            </div>
          </div>

          {/* Assignments */}
          {caseData.assignments.length > 0 && (
            <div className="mt-4 flex items-center gap-2">
              <span className="text-xs text-slate-400">משויך:</span>
              {caseData.assignments.map((a) => (
                <span key={a.user.id} className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full text-white font-medium" style={{ backgroundColor: a.user.color }}>
                  {a.user.name.charAt(0)} {a.user.name}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Timer Widget */}
        <div className="bg-gradient-to-r from-violet-600 to-indigo-600 rounded-2xl p-5 text-white">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1">
              <div className="text-sm font-medium opacity-80 mb-1">מד זמן - {user?.name}</div>
              <div className="text-4xl font-mono font-bold tracking-wider">{formatDuration(timerSeconds)}</div>
            </div>
            <div className="flex flex-col gap-2">
              <input
                value={timerDesc}
                onChange={(e) => setTimerDesc(e.target.value)}
                placeholder="תיאור הפעילות..."
                className="px-3 py-2 rounded-xl bg-white/20 border border-white/30 text-white placeholder-white/60 text-sm focus:outline-none focus:border-white/60 w-52"
              />
              {timerRunning ? (
                <button
                  onClick={stopTimer}
                  className="py-2 px-5 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-xl transition text-sm"
                >
                  ⏹ עצור ושמור
                </button>
              ) : (
                <button
                  onClick={startTimer}
                  className="py-2 px-5 bg-white text-violet-700 font-semibold rounded-xl hover:bg-purple-50 transition text-sm"
                >
                  ▶ התחל טיימר
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="flex border-b border-slate-100 overflow-x-auto">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-6 py-3.5 text-sm font-medium whitespace-nowrap transition flex items-center gap-2 ${
                  tab === t.id
                    ? "border-b-2 border-violet-600 text-violet-600"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {t.label}
                {t.count !== undefined && t.count > 0 && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${tab === t.id ? "bg-violet-100 text-violet-600" : "bg-slate-100 text-slate-600"}`}>
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="p-6">
            {tab === "overview" && <OverviewTab caseData={caseData} />}
            {tab === "debts" && <DebtsTab caseId={id} debts={caseData.debts} onRefresh={load} />}
            {tab === "tasks" && <TasksTab caseId={id} tasks={caseData.tasks} onRefresh={load} />}
            {tab === "time" && <TimeTab entries={caseData.timeEntries} timeByUser={timeByUser} totalTime={totalTime} />}
            {tab === "reminders" && <RemindersTab caseId={id} reminders={caseData.reminders} onRefresh={load} />}
          </div>
        </div>
      </div>
    </div>
  );
}

function OverviewTab({ caseData }: { caseData: Case }) {
  return (
    <div className="space-y-4">
      {caseData.description && (
        <div>
          <h3 className="text-sm font-semibold text-slate-500 mb-2">תיאור</h3>
          <p className="text-slate-700 whitespace-pre-wrap">{caseData.description}</p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4 text-sm">
        {caseData.court && <InfoRow label="בית משפט" value={caseData.court} />}
        {caseData.nextHearing && <InfoRow label="דיון הבא" value={formatDateTime(caseData.nextHearing)} />}
        <InfoRow label="נפתח" value={formatDate(caseData.openedAt)} />
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-slate-400 mb-0.5">{label}</div>
      <div className="font-medium text-slate-700">{value}</div>
    </div>
  );
}

function DebtsTab({ caseId, debts, onRefresh }: { caseId: string; debts: Debt[]; onRefresh: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ description: "", amount: "", dueDate: "", notes: "" });
  const [loading, setLoading] = useState(false);

  const addDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await fetch("/api/debts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ caseId, description: form.description, amount: parseFloat(form.amount), dueDate: form.dueDate || undefined, notes: form.notes || undefined }),
    });
    setForm({ description: "", amount: "", dueDate: "", notes: "" });
    setShowForm(false);
    setLoading(false);
    onRefresh();
  };

  const markPaid = async (debt: Debt) => {
    await fetch(`/api/debts/${debt.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "paid", paidAmount: debt.amount, paidDate: new Date().toISOString() }),
    });
    onRefresh();
  };

  const deleteDebt = async (id: string) => {
    if (!confirm("למחוק חוב זה?")) return;
    await fetch(`/api/debts/${id}`, { method: "DELETE" });
    onRefresh();
  };

  const total = debts.reduce((s, d) => s + d.amount, 0);
  const paid = debts.reduce((s, d) => s + d.paidAmount, 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <span className="text-sm text-slate-500">סה״כ: </span>
          <span className="font-bold text-slate-800">{formatCurrency(total)}</span>
          {paid > 0 && <span className="text-green-600 text-sm mr-2">· שולם: {formatCurrency(paid)}</span>}
          {total - paid > 0 && <span className="text-red-600 text-sm mr-2">· יתרה: {formatCurrency(total - paid)}</span>}
        </div>
        <button onClick={() => setShowForm(!showForm)} className="px-3 py-1.5 bg-violet-600 text-white rounded-xl text-sm font-medium hover:bg-violet-700 transition">
          + הוסף חוב
        </button>
      </div>

      {showForm && (
        <form onSubmit={addDebt} className="bg-slate-50 rounded-xl p-4 mb-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input required value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="תיאור החוב" className="col-span-2 px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-400/30" />
            <input required type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} placeholder="סכום (₪)" className="px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-400/30" />
            <input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} className="px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-400/30" />
            <input value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="הערות" className="col-span-2 px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-400/30" />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={loading} className="px-4 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">שמור</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm">ביטול</button>
          </div>
        </form>
      )}

      {debts.length === 0 ? (
        <div className="text-center py-8 text-slate-400">אין חובות רשומים</div>
      ) : (
        <div className="space-y-2">
          {debts.map((d) => (
            <div key={d.id} className={`flex items-center gap-4 p-4 rounded-xl border ${d.status === "paid" ? "bg-green-50 border-green-100" : d.status === "overdue" ? "bg-red-50 border-red-100" : "bg-white border-slate-100"}`}>
              <div className="flex-1">
                <div className="font-medium text-slate-800">{d.description}</div>
                <div className="flex items-center gap-3 mt-1 text-sm">
                  <span className="font-bold">{formatCurrency(d.amount)}</span>
                  {d.paidAmount > 0 && <span className="text-green-600">שולם: {formatCurrency(d.paidAmount)}</span>}
                  {d.dueDate && <span className="text-slate-400">תאריך: {formatDate(d.dueDate)}</span>}
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor(d.status)}`}>{statusLabel(d.status)}</span>
                </div>
                {d.notes && <div className="text-xs text-slate-400 mt-1">{d.notes}</div>}
              </div>
              <div className="flex gap-2">
                {d.status !== "paid" && (
                  <button onClick={() => markPaid(d)} className="text-xs px-2.5 py-1 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition font-medium">✓ שולם</button>
                )}
                <button onClick={() => deleteDebt(d.id)} className="text-xs px-2.5 py-1 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition">מחק</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TasksTab({ caseId, tasks, onRefresh }: { caseId: string; tasks: Task[]; onRefresh: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", priority: "medium", dueDate: "" });
  const [loading, setLoading] = useState(false);

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ caseId, ...form, dueDate: form.dueDate || undefined }),
    });
    setForm({ title: "", description: "", priority: "medium", dueDate: "" });
    setShowForm(false);
    setLoading(false);
    onRefresh();
  };

  const updateTask = async (id: string, status: string) => {
    await fetch(`/api/tasks/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    onRefresh();
  };

  const deleteTask = async (id: string) => {
    if (!confirm("למחוק מטלה זו?")) return;
    await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    onRefresh();
  };

  const pending = tasks.filter((t) => t.status === "pending" || t.status === "in_progress");
  const done = tasks.filter((t) => t.status === "done" || t.status === "cancelled");

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm text-slate-500">{pending.length} ממתינות · {done.length} הושלמו</span>
        <button onClick={() => setShowForm(!showForm)} className="px-3 py-1.5 bg-violet-600 text-white rounded-xl text-sm font-medium hover:bg-violet-700 transition">
          + הוסף מטלה
        </button>
      </div>

      {showForm && (
        <form onSubmit={addTask} className="bg-slate-50 rounded-xl p-4 mb-4 space-y-3">
          <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="כותרת המטלה" className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-400/30" />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))} className="px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none">
              <option value="low">נמוכה</option>
              <option value="medium">בינונית</option>
              <option value="high">גבוהה</option>
              <option value="urgent">דחופה</option>
            </select>
            <input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} className="px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none" />
          </div>
          <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="תיאור..." className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none resize-none" rows={2} />
          <div className="flex gap-2">
            <button type="submit" disabled={loading} className="px-4 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">שמור</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm">ביטול</button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {tasks.length === 0 ? (
          <div className="text-center py-8 text-slate-400">אין מטלות</div>
        ) : (
          [...pending, ...done].map((t) => (
            <div key={t.id} className={`flex items-start gap-3 p-4 rounded-xl border transition ${t.status === "done" ? "bg-slate-50 border-slate-100 opacity-60" : "bg-white border-slate-100"}`}>
              <button
                onClick={() => updateTask(t.id, t.status === "done" ? "pending" : "done")}
                className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition ${t.status === "done" ? "bg-green-500 border-green-500 text-white" : "border-slate-300 hover:border-violet-400"}`}
              >
                {t.status === "done" && "✓"}
              </button>
              <div className="flex-1">
                <div className={`font-medium ${t.status === "done" ? "line-through text-slate-400" : "text-slate-800"}`}>{t.title}</div>
                {t.description && <div className="text-sm text-slate-500 mt-0.5">{t.description}</div>}
                <div className="flex items-center gap-2 mt-1.5">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${priorityColor(t.priority)}`}>{priorityLabel(t.priority)}</span>
                  {t.dueDate && <span className="text-xs text-slate-400">עד: {formatDate(t.dueDate)}</span>}
                  {t.status === "in_progress" && (
                    <button onClick={() => updateTask(t.id, "done")} className="text-xs text-blue-600 hover:text-blue-700">סמן כבטיפול</button>
                  )}
                </div>
              </div>
              <button onClick={() => deleteTask(t.id)} className="text-slate-300 hover:text-red-500 transition text-lg">×</button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function TimeTab({ entries, timeByUser, totalTime }: { entries: TimeEntry[]; timeByUser: Record<string, { name: string; color: string; seconds: number }>; totalTime: number }) {
  return (
    <div className="space-y-6">
      {/* Summary by user */}
      <div>
        <h3 className="text-sm font-semibold text-slate-500 mb-3">זמן לפי עובד</h3>
        <div className="space-y-3">
          {Object.entries(timeByUser).map(([uid, data]) => {
            const pct = totalTime > 0 ? (data.seconds / totalTime) * 100 : 0;
            return (
              <div key={uid}>
                <div className="flex justify-between text-sm mb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: data.color }} />
                    <span className="font-medium text-slate-700">{data.name}</span>
                  </div>
                  <span className="font-mono text-slate-600">{formatDuration(data.seconds)}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: data.color }} />
                </div>
              </div>
            );
          })}
          <div className="flex justify-between text-sm font-semibold pt-2 border-t border-slate-100">
            <span>סה״כ</span>
            <span className="font-mono">{formatDuration(totalTime)}</span>
          </div>
        </div>
      </div>

      {/* Entries */}
      <div>
        <h3 className="text-sm font-semibold text-slate-500 mb-3">רשומות זמן</h3>
        {entries.length === 0 ? (
          <div className="text-center py-6 text-slate-400">אין רשומות זמן. השתמש בטיימר למעלה.</div>
        ) : (
          <div className="space-y-2">
            {entries.map((e) => (
              <div key={e.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl text-sm">
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: e.user.color }}>
                  {e.user.name.charAt(0)}
                </div>
                <div className="flex-1">
                  <span className="font-medium text-slate-700">{e.user.name}</span>
                  {e.description && <span className="text-slate-500 mr-2">· {e.description}</span>}
                  <div className="text-xs text-slate-400 mt-0.5">{formatDateTime(e.startTime)}</div>
                </div>
                <span className="font-mono font-semibold text-slate-700">{formatDuration(e.duration || 0)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RemindersTab({ caseId, reminders, onRefresh }: { caseId: string; reminders: Reminder[]; onRefresh: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", dueAt: "" });
  const [loading, setLoading] = useState(false);

  const addReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await fetch("/api/reminders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ caseId, ...form }),
    });
    setForm({ title: "", description: "", dueAt: "" });
    setShowForm(false);
    setLoading(false);
    onRefresh();
  };

  const markDone = async (id: string) => {
    await fetch(`/api/reminders/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isDone: true }) });
    onRefresh();
  };

  const deleteReminder = async (id: string) => {
    await fetch(`/api/reminders/${id}`, { method: "DELETE" });
    onRefresh();
  };

  const active = reminders.filter((r) => !r.isDone);
  const done = reminders.filter((r) => r.isDone);

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button onClick={() => setShowForm(!showForm)} className="px-3 py-1.5 bg-violet-600 text-white rounded-xl text-sm font-medium hover:bg-violet-700 transition">
          + הוסף תזכורת
        </button>
      </div>

      {showForm && (
        <form onSubmit={addReminder} className="bg-slate-50 rounded-xl p-4 mb-4 space-y-3">
          <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="כותרת התזכורת" className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-400/30" />
          <input required type="datetime-local" value={form.dueAt} onChange={(e) => setForm((f) => ({ ...f, dueAt: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none" />
          <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="הערות..." className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none resize-none" rows={2} />
          <div className="flex gap-2">
            <button type="submit" disabled={loading} className="px-4 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">שמור</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm">ביטול</button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {reminders.length === 0 ? (
          <div className="text-center py-8 text-slate-400">אין תזכורות</div>
        ) : (
          <>
            {active.map((r) => {
              const isOverdue = new Date(r.dueAt) < new Date();
              return (
                <div key={r.id} className={`flex items-start gap-3 p-4 rounded-xl border ${isOverdue ? "bg-red-50 border-red-100" : "bg-white border-slate-100"}`}>
                  <div className="flex-1">
                    <div className={`font-medium ${isOverdue ? "text-red-700" : "text-slate-800"}`}>{r.title}</div>
                    {r.description && <div className="text-sm text-slate-500 mt-0.5">{r.description}</div>}
                    <div className={`text-xs mt-1 ${isOverdue ? "text-red-500 font-semibold" : "text-slate-400"}`}>
                      {isOverdue ? "⚡ באיחור · " : ""}{formatDateTime(r.dueAt)}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">נוצר ע״י: {r.user.name}</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => markDone(r.id)} className="text-xs px-2.5 py-1 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 font-medium">✓ בוצע</button>
                    <button onClick={() => deleteReminder(r.id)} className="text-xs px-2.5 py-1 bg-red-50 text-red-600 rounded-lg hover:bg-red-100">מחק</button>
                  </div>
                </div>
              );
            })}
            {done.length > 0 && (
              <details className="mt-2">
                <summary className="text-xs text-slate-400 cursor-pointer select-none py-2">הראה בוצעו ({done.length})</summary>
                <div className="space-y-2 mt-2">
                  {done.map((r) => (
                    <div key={r.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl opacity-60">
                      <div className="flex-1">
                        <div className="text-sm text-slate-500 line-through">{r.title}</div>
                        <div className="text-xs text-slate-400">{formatDateTime(r.dueAt)}</div>
                      </div>
                      <button onClick={() => deleteReminder(r.id)} className="text-xs text-red-400 hover:text-red-600">מחק</button>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </>
        )}
      </div>
    </div>
  );
}
