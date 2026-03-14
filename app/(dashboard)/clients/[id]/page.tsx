"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/layout/Header";
import { formatDate, statusColor, statusLabel, priorityColor, priorityLabel, formatCurrency } from "@/lib/utils";

interface Client {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  idNumber?: string;
  address?: string;
  notes?: string;
  createdAt: string;
  cases: Array<{
    id: string;
    caseNumber: string;
    title: string;
    status: string;
    priority: string;
    updatedAt: string;
    debts: Array<{ amount: number; paidAmount: number }>;
    tasks: Array<{ status: string }>;
    assignments: Array<{ user: { name: string; color: string } }>;
  }>;
}

export default function ClientPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", idNumber: "", address: "", notes: "" });

  useEffect(() => {
    fetch(`/api/clients/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setClient(data);
        setForm({ name: data.name, phone: data.phone || "", email: data.email || "", idNumber: data.idNumber || "", address: data.address || "", notes: data.notes || "" });
        setLoading(false);
      });
  }, [id]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch(`/api/clients/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const res = await fetch(`/api/clients/${id}`);
    setClient(await res.json());
    setEditing(false);
  };

  const deleteClient = async () => {
    if (!confirm("למחוק לקוח זה? כל התיקים שלו יימחקו!")) return;
    await fetch(`/api/clients/${id}`, { method: "DELETE" });
    router.push("/clients");
  };

  if (loading) return <div><Header title="טוען..." /></div>;
  if (!client) return null;

  const totalDebt = client.cases.flatMap((c) => c.debts).reduce((s, d) => s + d.amount - d.paidAmount, 0);

  return (
    <div>
      <Header title={client.name} />
      <div className="p-6 space-y-6">
        {/* Client Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          {editing ? (
            <form onSubmit={save} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="שם" className="col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400/30" />
                <input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="טלפון" className="px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none" />
                <input value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="אימייל" className="px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none" />
                <input value={form.idNumber} onChange={(e) => setForm((f) => ({ ...f, idNumber: e.target.value }))} placeholder="ת.ז." className="px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none" />
                <input value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} placeholder="כתובת" className="px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none" />
                <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="הערות" className="col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-sm resize-none focus:outline-none" rows={2} />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="px-4 py-2 bg-violet-600 text-white rounded-xl text-sm font-medium">שמור</button>
                <button type="button" onClick={() => setEditing(false)} className="px-4 py-2 bg-slate-100 rounded-xl text-sm">ביטול</button>
              </div>
            </form>
          ) : (
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-violet-100 rounded-2xl flex items-center justify-center text-violet-600 font-bold text-2xl">
                    {client.name.charAt(0)}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-slate-800">{client.name}</h2>
                    {client.idNumber && <div className="text-sm text-slate-500">ת.ז. {client.idNumber}</div>}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setEditing(true)} className="px-3 py-1.5 bg-slate-100 text-slate-600 rounded-xl text-sm hover:bg-slate-200 transition">ערוך</button>
                  <button onClick={deleteClient} className="px-3 py-1.5 bg-red-50 text-red-600 rounded-xl text-sm hover:bg-red-100 transition">מחק</button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-5 border-t border-slate-100 text-sm">
                {client.phone && <div><div className="text-xs text-slate-400 mb-1">טלפון</div><div className="font-medium">📞 {client.phone}</div></div>}
                {client.email && <div><div className="text-xs text-slate-400 mb-1">אימייל</div><div className="font-medium truncate">✉️ {client.email}</div></div>}
                {client.address && <div><div className="text-xs text-slate-400 mb-1">כתובת</div><div className="font-medium">📍 {client.address}</div></div>}
                <div><div className="text-xs text-slate-400 mb-1">חוב פתוח</div><div className={`font-bold ${totalDebt > 0 ? "text-red-600" : "text-green-600"}`}>{totalDebt > 0 ? formatCurrency(totalDebt) : "✓ אין חוב"}</div></div>
              </div>
              {client.notes && <div className="mt-4 p-3 bg-amber-50 rounded-xl text-sm text-amber-800">{client.notes}</div>}
            </div>
          )}
        </div>

        {/* Cases */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800">תיקים ({client.cases.length})</h3>
            <Link href={`/cases?clientId=${client.id}`} className="text-sm text-violet-600 hover:text-violet-700">כל התיקים</Link>
          </div>
          {client.cases.length === 0 ? (
            <div className="p-8 text-center text-slate-400">אין תיקים</div>
          ) : (
            <div className="divide-y divide-slate-50">
              {client.cases.map((c) => {
                const debt = c.debts.reduce((s, d) => s + d.amount - d.paidAmount, 0);
                const openTasks = c.tasks.filter((t) => t.status !== "done" && t.status !== "cancelled").length;
                return (
                  <Link key={c.id} href={`/cases/${c.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50 transition">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono text-slate-400">{c.caseNumber}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor(c.status)}`}>{statusLabel(c.status)}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${priorityColor(c.priority)}`}>{priorityLabel(c.priority)}</span>
                      </div>
                      <div className="font-medium text-slate-800">{c.title}</div>
                    </div>
                    <div className="text-sm text-right">
                      {debt > 0 && <div className="text-red-600 font-medium">{formatCurrency(debt)}</div>}
                      {openTasks > 0 && <div className="text-amber-600 text-xs">{openTasks} מטלות</div>}
                    </div>
                    <div className="flex items-center gap-1">
                      {c.assignments.map((a, i) => (
                        <div key={i} title={a.user.name} className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: a.user.color }}>
                          {a.user.name.charAt(0)}
                        </div>
                      ))}
                    </div>
                    <div className="text-xs text-slate-400">{formatDate(c.updatedAt)}</div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
