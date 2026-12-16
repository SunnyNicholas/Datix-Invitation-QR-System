"use client";

import React, { useEffect, useState } from "react";
import { HandCoins, Plus, Send, Wallet } from "lucide-react";
import { useEvent } from "@/components/EventProvider";

interface Contribution {
  id: number;
  guestId: number;
  guestName: string;
  guestPhone: string | null;
  amountPledged: number;
  amountPaid: number;
  currency: string;
  dueDate: string | null;
  notes: string | null;
  status: string;
}

interface GuestOption {
  guestId: number;
  guestName: string;
}

const STATUS_STYLES: Record<string, string> = {
  PLEDGED: "bg-orange-500/10 text-orange-300 border-orange-500/30",
  PARTIAL: "bg-blue-500/10 text-blue-300 border-blue-500/30",
  PAID: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  WAIVED: "bg-zinc-700/30 text-zinc-400 border-zinc-600/40",
};

export default function ContributionsPage() {
  const { currentEventId } = useEvent();
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [totals, setTotals] = useState({ totalPledged: 0, totalPaid: 0 });
  const [guests, setGuests] = useState<GuestOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [guestId, setGuestId] = useState("");
  const [amountPledged, setAmountPledged] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const [paymentTarget, setPaymentTarget] = useState<Contribution | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentSaving, setPaymentSaving] = useState(false);

  const [sendingId, setSendingId] = useState<number | null>(null);
  const [sendMessage, setSendMessage] = useState<string | null>(null);

  const fetchContributions = async () => {
    if (!currentEventId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/contributions?eventId=${currentEventId}`);
      const data = await res.json();
      if (res.ok) {
        setContributions(data.contributions || []);
        setTotals(data.totals || { totalPledged: 0, totalPaid: 0 });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchGuests = async () => {
    if (!currentEventId) return;
    try {
      const res = await fetch(`/api/guests?eventId=${currentEventId}&limit=1000`);
      const data = await res.json();
      if (res.ok && data.guests) {
        setGuests(data.guests.map((g: any) => ({ guestId: g.guestId, guestName: g.guestName })));
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchContributions();
    fetchGuests();
  }, [currentEventId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/contributions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestId: Number(guestId),
          amountPledged: Number(amountPledged),
          dueDate: dueDate || null,
          notes: notes || null,
        }),
      });
      if (res.ok) {
        setModalOpen(false);
        setGuestId("");
        setAmountPledged("");
        setDueDate("");
        setNotes("");
        fetchContributions();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentTarget) return;
    setPaymentSaving(true);
    try {
      const res = await fetch(`/api/contributions/${paymentTarget.id}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(paymentAmount) }),
      });
      if (res.ok) {
        setPaymentTarget(null);
        setPaymentAmount("");
        fetchContributions();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setPaymentSaving(false);
    }
  };

  const handleSendReminder = async (contributionId: number) => {
    setSendingId(contributionId);
    setSendMessage(null);
    try {
      const res = await fetch(`/api/contributions/${contributionId}/reminder`, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        const sent = data.results?.some((r: any) => r.status === "SENT");
        setSendMessage(sent ? "Reminder sent." : "Could not send — check WhatsApp/SMS configuration.");
      } else {
        setSendMessage(data.error || "Failed to send reminder.");
      }
    } catch (err) {
      console.error(err);
      setSendMessage("Failed to send reminder.");
    } finally {
      setSendingId(null);
      setTimeout(() => setSendMessage(null), 4000);
    }
  };

  const balance = totals.totalPledged - totals.totalPaid;

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl">
        <div>
          <h1 className="text-2xl font-serif font-bold text-orange-400 flex items-center space-x-2">
            <HandCoins className="w-6 h-6 text-orange-400" />
            <span>Contributions</span>
          </h1>
          <p className="text-xs text-zinc-400 font-mono mt-1">
            Track pledges and payments, and send balance reminders via WhatsApp/SMS.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center space-x-2 bg-orange-500 hover:bg-orange-400 text-black px-4 py-2.5 rounded-xl font-bold text-xs transition shadow-lg"
        >
          <Plus className="w-4 h-4" />
          <span>New Pledge</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#111A33] border border-orange-500/20 p-5 rounded-2xl">
          <div className="text-xs text-zinc-400 font-semibold">Total Pledged</div>
          <div className="text-2xl font-serif font-bold text-white mt-1">
            {totals.totalPledged.toLocaleString()} TZS
          </div>
        </div>
        <div className="bg-[#111A33] border border-emerald-500/30 p-5 rounded-2xl">
          <div className="text-xs text-emerald-300 font-semibold">Total Collected</div>
          <div className="text-2xl font-serif font-bold text-emerald-400 mt-1">
            {totals.totalPaid.toLocaleString()} TZS
          </div>
        </div>
        <div className="bg-[#111A33] border border-orange-500/20 p-5 rounded-2xl">
          <div className="text-xs text-zinc-400 font-semibold">Outstanding Balance</div>
          <div className="text-2xl font-serif font-bold text-orange-400 mt-1">
            {balance.toLocaleString()} TZS
          </div>
        </div>
      </div>

      {sendMessage && (
        <div className="bg-zinc-950/80 border border-orange-500/30 text-orange-300 text-xs p-3 rounded-xl font-semibold text-center">
          {sendMessage}
        </div>
      )}

      <div className="bg-[#111A33] border border-orange-500/20 rounded-3xl overflow-hidden shadow-2xl">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-zinc-950 border-b border-orange-500/20 text-zinc-400 font-mono uppercase">
              <th className="py-3 px-4">Guest</th>
              <th className="py-3 px-4">Pledged</th>
              <th className="py-3 px-4">Paid</th>
              <th className="py-3 px-4">Balance</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Due</th>
              <th className="py-3 px-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-orange-500/10 text-zinc-200">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-orange-400">Loading contributions...</td>
              </tr>
            ) : contributions.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-zinc-500 font-serif">
                  No pledges recorded yet for this event.
                </td>
              </tr>
            ) : (
              contributions.map((c) => (
                <tr key={c.id} className="hover:bg-zinc-900/60 transition">
                  <td className="py-3 px-4 font-bold text-white">{c.guestName}</td>
                  <td className="py-3 px-4 font-mono">{c.amountPledged.toLocaleString()} {c.currency}</td>
                  <td className="py-3 px-4 font-mono text-emerald-400">{c.amountPaid.toLocaleString()}</td>
                  <td className="py-3 px-4 font-mono text-orange-300">
                    {Math.max(0, c.amountPledged - c.amountPaid).toLocaleString()}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_STYLES[c.status] || STATUS_STYLES.PLEDGED}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-zinc-400">{c.dueDate || "—"}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-3">
                      <button
                        onClick={() => setPaymentTarget(c)}
                        className="flex items-center space-x-1 text-emerald-400 hover:text-emerald-300 font-semibold"
                      >
                        <Wallet className="w-3.5 h-3.5" />
                        <span>Record Payment</span>
                      </button>
                      <button
                        onClick={() => handleSendReminder(c.id)}
                        disabled={sendingId === c.id}
                        className="flex items-center space-x-1 text-orange-400 hover:text-orange-300 font-semibold disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{sendingId === c.id ? "Sending..." : "Remind"}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#111A33] border border-orange-500/40 rounded-3xl p-6 max-w-md w-full space-y-4">
            <h3 className="font-serif font-bold text-orange-400 text-lg">New Pledge</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <select
                required
                value={guestId}
                onChange={(e) => setGuestId(e.target.value)}
                className="w-full bg-zinc-950 border border-orange-500/30 text-orange-300 rounded-xl p-3 text-xs"
              >
                <option value="">Select Guest...</option>
                {guests.map((g) => (
                  <option key={g.guestId} value={g.guestId}>{g.guestName}</option>
                ))}
              </select>
              <input
                type="number"
                required
                min={1}
                placeholder="Pledged Amount (TZS)"
                value={amountPledged}
                onChange={(e) => setAmountPledged(e.target.value)}
                className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
              />
              <input
                type="date"
                placeholder="Due Date (optional)"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
              />
              <textarea
                rows={2}
                placeholder="Notes (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
              />
              <div className="flex justify-end space-x-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="bg-zinc-800 text-zinc-300 px-4 py-2 rounded-xl text-xs">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="bg-orange-500 text-black font-bold px-4 py-2 rounded-xl text-xs disabled:opacity-50">
                  {saving ? "Saving..." : "Save Pledge"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {paymentTarget && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#111A33] border border-orange-500/40 rounded-3xl p-6 max-w-sm w-full space-y-4">
            <h3 className="font-serif font-bold text-orange-400 text-lg">
              Record Payment — {paymentTarget.guestName}
            </h3>
            <p className="text-xs text-zinc-400">
              Outstanding balance: {Math.max(0, paymentTarget.amountPledged - paymentTarget.amountPaid).toLocaleString()} {paymentTarget.currency}
            </p>
            <form onSubmit={handleRecordPayment} className="space-y-3">
              <input
                type="number"
                required
                min={1}
                placeholder="Payment Amount"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
              />
              <div className="flex justify-end space-x-2 pt-2">
                <button type="button" onClick={() => setPaymentTarget(null)} className="bg-zinc-800 text-zinc-300 px-4 py-2 rounded-xl text-xs">
                  Cancel
                </button>
                <button type="submit" disabled={paymentSaving} className="bg-emerald-600 text-white font-bold px-4 py-2 rounded-xl text-xs disabled:opacity-50">
                  {paymentSaving ? "Saving..." : "Record Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
