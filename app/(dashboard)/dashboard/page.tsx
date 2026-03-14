"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatCurrency, formatDate, formatDuration, statusLabel, statusColor } from "@/lib/utils";
import Header from "@/components/layout/Header";

interface DashboardData {
  stats: {
    totalCases: number;
    openCases: number;
    activeCases: number;
    closedCases: number;
    totalClients: number;
    totalDebt: number;
    pendingTasks: number;
  };
  upcomingReminders: Array<{
    id: string;
    title: string;
    dueAt: string;
    case?: { title: string; caseNumber: string; id: string };
  }>;
  timeByUser: Array<{
    userId: string;
    _sum: { duration: number | null };
    user?: { id: string; name: string; color: string; role: string };
  }>;
  recentCases: Array<{
    id: string;
    caseNumber: string;
    title: string;
    status: string;
    client: { name: string };
    updatedAt: string;
    assignments: Array<{ user: { name: string; color: string } }>;
  }>;
  users: Array<{ id: string; name: string; color: string; role: string }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div>
        <Header title="לוח בקרה" />
        <div className="flex items-center justify-center h-64">
          <div className="text-slate-400 text-lg">טוען...</div>
        </div>
      </div>
    );
  }

  if (!data) return null;
  const { stats, upcomingReminders, timeByUser, recentCases } = data;
  const totalTime = timeByUser.reduce((s, t) => s + (t._sum.duration || 0), 0);

  return (
    <div>
      <Header title="לוח בקרה" />
      <div className="p-6 space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon="📁" label="סה״כ תיקים" value={stats.totalCases} sub={`${stats.openCases} פתוחים · ${stats.activeCases} פעילים`} color="violet" />
          <StatCard icon="👥" label="לקוחות" value={stats.totalClients} color="blue" />
          <StatCard icon="⚠️" label="חובות פתוחים" value={formatCurrency(stats.totalDebt)} color="red" />
          <StatCard icon="✅" label="מטלות ממתינות" value={stats.pendingTasks} color="amber" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Cases */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">תיקים אחרונים</h2>
              <Link href="/cases" className="text-sm text-violet-600 hover:text-violet-700 font-medium">כל התיקים ←</Link>
            </div>
            <div className="divide-y divide-slate-50">
              {recentCases.length === 0 ? (
                <div className="p-8 text-center text-slate-400">אין תיקים עדיין</div>
              ) : (
                recentCases.map((c) => (
                  <Link key={c.id} href={`/cases/${c.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50 transition">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs text-slate-400 font-mono">{c.caseNumber}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor(c.status)}`}>
                          {statusLabel(c.status)}
                        </span>
                      </div>
                      <div className="font-medium text-slate-800 truncate">{c.title}</div>
                      <div className="text-sm text-slate-500">{c.client.name}</div>
                    </div>
                    <div className="flex items-center gap-1">
                      {c.assignments.map((a, i) => (
                        <div
                          key={i}
                          title={a.user.name}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
                          style={{ backgroundColor: a.user.color }}
                        >
                          {a.user.name.charAt(0)}
                        </div>
                      ))}
                    </div>
                    <div className="text-xs text-slate-400">{formatDate(c.updatedAt)}</div>
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Side Panel */}
          <div className="space-y-4">
            {/* Time by User */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
              <h2 className="font-semibold text-slate-800 mb-4">זמן טיפול לפי עובד</h2>
              {timeByUser.length === 0 ? (
                <div className="text-sm text-slate-400 text-center py-4">אין נתוני זמן</div>
              ) : (
                <div className="space-y-3">
                  {timeByUser.map((t) => {
                    const dur = t._sum.duration || 0;
                    const pct = totalTime > 0 ? (dur / totalTime) * 100 : 0;
                    return (
                      <div key={t.userId}>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: t.user?.color || "#6366f1" }} />
                            <span className="text-sm text-slate-700">{t.user?.name || "לא ידוע"}</span>
                          </div>
                          <span className="text-sm font-mono text-slate-600">{formatDuration(dur)}</span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${pct}%`, backgroundColor: t.user?.color || "#6366f1" }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  <div className="pt-2 border-t border-slate-100 flex justify-between text-sm">
                    <span className="text-slate-500">סה״כ</span>
                    <span className="font-mono font-semibold text-slate-700">{formatDuration(totalTime)}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Reminders */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-slate-800">תזכורות קרובות</h2>
                <Link href="/reminders" className="text-sm text-violet-600 hover:text-violet-700">כל התזכורות</Link>
              </div>
              {upcomingReminders.length === 0 ? (
                <div className="text-sm text-slate-400 text-center py-4">אין תזכורות קרובות 🎉</div>
              ) : (
                <div className="space-y-2">
                  {upcomingReminders.map((r) => {
                    const isToday = new Date(r.dueAt).toDateString() === new Date().toDateString();
                    return (
                      <div key={r.id} className={`p-3 rounded-xl text-sm ${isToday ? "bg-red-50 border border-red-100" : "bg-slate-50"}`}>
                        <div className={`font-medium ${isToday ? "text-red-700" : "text-slate-700"}`}>{r.title}</div>
                        {r.case && <div className="text-xs text-slate-500 mt-0.5">{r.case.title}</div>}
                        <div className={`text-xs mt-1 ${isToday ? "text-red-500 font-semibold" : "text-slate-400"}`}>
                          {isToday ? "⚡ היום" : formatDate(r.dueAt)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, sub, color }: {
  icon: string;
  label: string;
  value: string | number;
  sub?: string;
  color: string;
}) {
  const colors: Record<string, string> = {
    violet: "bg-violet-50 text-violet-600",
    blue: "bg-blue-50 text-blue-600",
    red: "bg-red-50 text-red-600",
    amber: "bg-amber-50 text-amber-600",
    green: "bg-green-50 text-green-600",
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl mb-3 ${colors[color] || colors.violet}`}>
        {icon}
      </div>
      <div className="text-2xl font-bold text-slate-800">{value}</div>
      <div className="text-sm text-slate-500 mt-1">{label}</div>
      {sub && <div className="text-xs text-slate-400 mt-0.5">{sub}</div>}
    </div>
  );
}
