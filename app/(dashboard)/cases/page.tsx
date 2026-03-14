"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Header from "@/components/layout/Header";
import { formatDate, statusLabel, statusColor, priorityLabel, priorityColor, formatCurrency } from "@/lib/utils";
import NewCaseModal from "@/components/cases/NewCaseModal";

interface Case {
  id: string;
  caseNumber: string;
  title: string;
  status: string;
  priority: string;
  client: { id: string; name: string };
  assignments: Array<{ user: { id: string; name: string; color: string } }>;
  debts: Array<{ amount: number; paidAmount: number; status: string }>;
  tasks: Array<{ status: string }>;
  reminders: Array<{ id: string }>;
  updatedAt: string;
  nextHearing?: string;
}

const STATUS_FILTERS = [
  { value: "", label: "הכל" },
  { value: "open", label: "פתוח" },
  { value: "active", label: "פעיל" },
  { value: "pending", label: "ממתין" },
  { value: "closed", label: "סגור" },
];

export default function CasesPage() {
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [showNew, setShowNew] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (search) params.set("search", search);
    const res = await fetch(`/api/cases?${params}`);
    const data = await res.json();
    setCases(Array.isArray(data) ? data : []);
    setLoading(false);
  }, [statusFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const pendingTasks = (c: Case) => c.tasks.filter((t) => t.status !== "done" && t.status !== "cancelled").length;
  const totalDebt = (c: Case) => c.debts.reduce((s, d) => s + d.amount - d.paidAmount, 0);

  return (
    <div>
      <Header title="תיקים" />
      <div className="p-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <input
            type="text"
            placeholder="חיפוש תיק..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 min-w-48 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-400/30 focus:border-violet-400"
          />
          <div className="flex gap-1">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => setStatusFilter(f.value)}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                  statusFilter === f.value
                    ? "bg-violet-600 text-white"
                    : "bg-white text-slate-600 border border-slate-200 hover:border-violet-400"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowNew(true)}
            className="px-4 py-2.5 bg-violet-600 text-white rounded-xl font-medium text-sm hover:bg-violet-700 transition flex items-center gap-2"
          >
            + תיק חדש
          </button>
        </div>

        {/* Cases Table */}
        {loading ? (
          <div className="flex justify-center py-16 text-slate-400">טוען...</div>
        ) : cases.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">📁</div>
            <div className="text-slate-500 mb-2">אין תיקים</div>
            <button onClick={() => setShowNew(true)} className="text-violet-600 font-medium text-sm hover:text-violet-700">
              צור תיק חדש
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-right text-xs font-semibold text-slate-400 px-5 py-3">תיק</th>
                  <th className="text-right text-xs font-semibold text-slate-400 px-5 py-3">לקוח</th>
                  <th className="text-right text-xs font-semibold text-slate-400 px-5 py-3">סטטוס</th>
                  <th className="text-right text-xs font-semibold text-slate-400 px-5 py-3">עדיפות</th>
                  <th className="text-right text-xs font-semibold text-slate-400 px-5 py-3">חוב פתוח</th>
                  <th className="text-right text-xs font-semibold text-slate-400 px-5 py-3">מטלות</th>
                  <th className="text-right text-xs font-semibold text-slate-400 px-5 py-3">משויך ל</th>
                  <th className="text-right text-xs font-semibold text-slate-400 px-5 py-3">עדכון</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {cases.map((c) => {
                  const debt = totalDebt(c);
                  const tasks = pendingTasks(c);
                  return (
                    <tr key={c.id} className="hover:bg-slate-50 transition">
                      <td className="px-5 py-4">
                        <Link href={`/cases/${c.id}`} className="block">
                          <div className="font-medium text-slate-800 hover:text-violet-600 transition">{c.title}</div>
                          <div className="text-xs font-mono text-slate-400 mt-0.5">{c.caseNumber}</div>
                        </Link>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">{c.client.name}</td>
                      <td className="px-5 py-4">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColor(c.status)}`}>
                          {statusLabel(c.status)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${priorityColor(c.priority)}`}>
                          {priorityLabel(c.priority)}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-sm">
                        {debt > 0 ? (
                          <span className="text-red-600 font-medium">{formatCurrency(debt)}</span>
                        ) : (
                          <span className="text-green-600">✓</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-sm">
                        {tasks > 0 ? (
                          <span className="text-amber-600 font-medium">{tasks} ממתינות</span>
                        ) : (
                          <span className="text-green-600">✓</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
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
                          {c.assignments.length === 0 && <span className="text-xs text-slate-400">—</span>}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-400">{formatDate(c.updatedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showNew && <NewCaseModal onClose={() => setShowNew(false)} onSaved={load} />}
    </div>
  );
}
