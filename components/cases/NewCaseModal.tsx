"use client";

import { useEffect, useState } from "react";

interface Client {
  id: string;
  name: string;
}

interface User {
  id: string;
  name: string;
  color: string;
  role: string;
}

interface Props {
  onClose: () => void;
  onSaved: () => void;
}

export default function NewCaseModal({ onClose, onSaved }: Props) {
  const [clients, setClients] = useState<Client[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    clientId: "",
    description: "",
    status: "open",
    priority: "medium",
    court: "",
    nextHearing: "",
    assignedUsers: [] as string[],
    newClientName: "",
  });
  const [addingClient, setAddingClient] = useState(false);

  useEffect(() => {
    fetch("/api/clients").then((r) => r.json()).then(setClients);
    fetch("/api/users").then((r) => r.json()).then(setUsers);
  }, []);

  const toggleUser = (uid: string) => {
    setForm((f) => ({
      ...f,
      assignedUsers: f.assignedUsers.includes(uid)
        ? f.assignedUsers.filter((u) => u !== uid)
        : [...f.assignedUsers, uid],
    }));
  };

  const createClient = async () => {
    if (!form.newClientName.trim()) return;
    const res = await fetch("/api/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: form.newClientName.trim() }),
    });
    const client = await res.json();
    setClients((c) => [...c, client]);
    setForm((f) => ({ ...f, clientId: client.id, newClientName: "" }));
    setAddingClient(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientId) return;
    setLoading(true);
    const { newClientName, ...data } = form;
    await fetch("/api/cases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    setLoading(false);
    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-800">תיק חדש</h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="text-sm font-medium text-slate-700 block mb-1.5">שם התיק *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400/30 focus:border-violet-400"
              placeholder="שם התיק"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700 block mb-1.5">לקוח *</label>
            {addingClient ? (
              <div className="flex gap-2">
                <input
                  value={form.newClientName}
                  onChange={(e) => setForm((f) => ({ ...f, newClientName: e.target.value }))}
                  className="flex-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400/30"
                  placeholder="שם הלקוח"
                  autoFocus
                />
                <button type="button" onClick={createClient} className="px-3 py-2 bg-violet-600 text-white rounded-xl text-sm">שמור</button>
                <button type="button" onClick={() => setAddingClient(false)} className="px-3 py-2 bg-slate-100 rounded-xl text-sm">ביטול</button>
              </div>
            ) : (
              <div className="flex gap-2">
                <select
                  required
                  value={form.clientId}
                  onChange={(e) => setForm((f) => ({ ...f, clientId: e.target.value }))}
                  className="flex-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400/30 bg-white"
                >
                  <option value="">בחר לקוח</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <button type="button" onClick={() => setAddingClient(true)} className="px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-sm">+ חדש</button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1.5">סטטוס</label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-400/30"
              >
                <option value="open">פתוח</option>
                <option value="active">פעיל</option>
                <option value="pending">ממתין</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1.5">עדיפות</label>
              <select
                value={form.priority}
                onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-400/30"
              >
                <option value="low">נמוכה</option>
                <option value="medium">בינונית</option>
                <option value="high">גבוהה</option>
                <option value="urgent">דחופה</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700 block mb-1.5">בית משפט</label>
            <input
              value={form.court}
              onChange={(e) => setForm((f) => ({ ...f, court: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400/30"
              placeholder="שם בית המשפט"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700 block mb-1.5">דיון הבא</label>
            <input
              type="datetime-local"
              value={form.nextHearing}
              onChange={(e) => setForm((f) => ({ ...f, nextHearing: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-400/30"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700 block mb-1.5">תיאור</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400/30 resize-none"
              rows={3}
              placeholder="פרטים נוספים..."
            />
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700 block mb-2">שיוך לעובדים</label>
            <div className="flex flex-wrap gap-2">
              {users.map((u) => {
                const selected = form.assignedUsers.includes(u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => toggleUser(u.id)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition border ${
                      selected ? "border-transparent text-white" : "border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                    style={selected ? { backgroundColor: u.color } : {}}
                  >
                    <span className="w-5 h-5 rounded-full flex items-center justify-center text-xs" style={{ backgroundColor: u.color, color: "white" }}>
                      {u.name.charAt(0)}
                    </span>
                    {u.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={loading || !form.clientId}
              className="flex-1 py-2.5 bg-violet-600 text-white font-semibold rounded-xl hover:bg-violet-700 transition disabled:opacity-50"
            >
              {loading ? "שומר..." : "צור תיק"}
            </button>
            <button type="button" onClick={onClose} className="px-4 py-2.5 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition">
              ביטול
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
