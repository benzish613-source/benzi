"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Header from "@/components/layout/Header";
import { formatDate, statusColor, statusLabel } from "@/lib/utils";

interface Client {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  idNumber?: string;
  createdAt: string;
  cases: Array<{ id: string; status: string }>;
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", idNumber: "", address: "", notes: "" });

  const load = useCallback(async () => {
    const res = await fetch(`/api/clients${search ? `?search=${encodeURIComponent(search)}` : ""}`);
    const data = await res.json();
    setClients(Array.isArray(data) ? data : []);
    setLoading(false);
  }, [search]);

  useEffect(() => { load(); }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/clients", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setForm({ name: "", phone: "", email: "", idNumber: "", address: "", notes: "" });
    setShowForm(false);
    load();
  };

  return (
    <div>
      <Header title="לקוחות" />
      <div className="p-6">
        <div className="flex gap-3 mb-6">
          <input
            type="text"
            placeholder="חיפוש לקוח..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-400/30"
          />
          <button onClick={() => setShowForm(!showForm)} className="px-4 py-2.5 bg-violet-600 text-white rounded-xl font-medium text-sm hover:bg-violet-700 transition">
            + לקוח חדש
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-6 space-y-3">
            <h3 className="font-semibold text-slate-800">לקוח חדש</h3>
            <div className="grid grid-cols-2 gap-3">
              <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="שם מלא *" className="col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-400/30" />
              <input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="טלפון" className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none" />
              <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="אימייל" className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none" />
              <input value={form.idNumber} onChange={(e) => setForm((f) => ({ ...f, idNumber: e.target.value }))} placeholder="ת.ז." className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none" />
              <input value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} placeholder="כתובת" className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none" />
              <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="הערות" className="col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none resize-none" rows={2} />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-2 bg-violet-600 text-white rounded-xl text-sm font-medium">שמור</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-slate-100 rounded-xl text-sm">ביטול</button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="text-center py-16 text-slate-400">טוען...</div>
        ) : clients.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">👥</div>
            <div className="text-slate-500">אין לקוחות עדיין</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {clients.map((c) => (
              <Link key={c.id} href={`/clients/${c.id}`} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md hover:border-violet-200 transition-all">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 bg-violet-100 rounded-xl flex items-center justify-center text-violet-600 font-bold text-lg">
                    {c.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-slate-800 truncate">{c.name}</div>
                    {c.phone && <div className="text-sm text-slate-500 mt-0.5">📞 {c.phone}</div>}
                    {c.email && <div className="text-sm text-slate-500 truncate">✉️ {c.email}</div>}
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 flex-wrap">
                  {c.cases.length === 0 ? (
                    <span className="text-xs text-slate-400">אין תיקים</span>
                  ) : (
                    c.cases.slice(0, 3).map((cas) => (
                      <span key={cas.id} className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor(cas.status)}`}>
                        {statusLabel(cas.status)}
                      </span>
                    ))
                  )}
                  {c.cases.length > 3 && <span className="text-xs text-slate-400">+{c.cases.length - 3}</span>}
                </div>
                <div className="mt-3 text-xs text-slate-400">{c.cases.length} תיקים · לקוח מ-{formatDate(c.createdAt)}</div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
