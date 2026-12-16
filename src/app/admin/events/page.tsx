"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarRange,
  Plus,
  CheckCircle2,
  Archive,
  RotateCcw,
  Users,
  UserCheck2,
  MapPin,
  ArrowRightCircle,
} from "lucide-react";
import { useEvent } from "@/components/EventProvider";

const emptyForm = {
  name: "",
  honoree: "",
  date: "",
  time: "",
  venue: "",
  dressCode: "",
  contact1: "",
  contact2: "",
};

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  COMPLETED: "bg-blue-500/10 text-blue-300 border-blue-500/30",
  ARCHIVED: "bg-zinc-700/30 text-zinc-400 border-zinc-600/40",
};

export default function EventsPage() {
  const router = useRouter();
  const { events, currentEventId, setCurrentEventId, refresh, loading } = useEvent();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => setIsAdmin(data?.user?.role === "ADMIN"))
      .catch(() => {});
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create event.");
        return;
      }
      await refresh();
      setCurrentEventId(data.event.id);
      setModalOpen(false);
      setForm(emptyForm);
      router.push("/admin");
    } catch (err) {
      console.error(err);
      setError("Failed to create event.");
    } finally {
      setSaving(false);
    }
  };

  const handleSwitch = (id: number) => {
    setCurrentEventId(id);
    router.push("/admin");
  };

  const handleStatusChange = async (id: number, status: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/events/${id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) await refresh();
    } catch (err) {
      console.error(err);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl">
        <div>
          <h1 className="text-2xl font-serif font-bold text-orange-400 flex items-center space-x-2">
            <CalendarRange className="w-6 h-6 text-orange-400" />
            <span>Events</span>
          </h1>
          <p className="text-xs text-zinc-400 font-mono mt-1">
            Manage multiple events, switch which one you're working on, and browse past events.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center space-x-2 bg-orange-500 hover:bg-orange-400 text-black px-4 py-2.5 rounded-xl font-bold text-xs transition shadow-lg"
          >
            <Plus className="w-4 h-4" />
            <span>New Event</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="text-center py-12 text-orange-400 font-serif">Loading events...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {events.map((ev) => {
            const isCurrent = ev.id === currentEventId;
            return (
              <div
                key={ev.id}
                className={`bg-[#111A33] border rounded-3xl p-6 space-y-4 transition ${
                  isCurrent ? "border-orange-400 ring-1 ring-orange-400/50" : "border-orange-500/20"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center space-x-2 mb-1">
                      <h3 className="font-serif text-lg font-bold text-white">{ev.name}</h3>
                      {isCurrent && (
                        <span className="text-[10px] font-bold text-orange-400 bg-orange-500/10 border border-orange-500/30 px-2 py-0.5 rounded-full">
                          CURRENT
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400">Honoring {ev.honoree}</p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${STATUS_STYLES[ev.status] || STATUS_STYLES.ACTIVE}`}
                  >
                    {ev.status}
                  </span>
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-zinc-400">
                  <span className="flex items-center space-x-1">
                    <CalendarRange className="w-3.5 h-3.5 text-orange-400" />
                    <span>{ev.date} • {ev.time}</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <MapPin className="w-3.5 h-3.5 text-orange-400" />
                    <span>{ev.venue}</span>
                  </span>
                </div>

                <div className="flex gap-4 text-xs">
                  <span className="flex items-center space-x-1.5 text-zinc-300">
                    <Users className="w-3.5 h-3.5 text-orange-400" />
                    <span>{ev.guestCount} Guests</span>
                  </span>
                  <span className="flex items-center space-x-1.5 text-zinc-300">
                    <UserCheck2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{ev.checkedInCount} Checked In</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-orange-500/10">
                  <button
                    onClick={() => handleSwitch(ev.id)}
                    disabled={isCurrent}
                    className="flex items-center space-x-1.5 bg-orange-500 hover:bg-orange-400 disabled:opacity-40 disabled:cursor-not-allowed text-black px-3 py-1.5 rounded-lg text-xs font-bold transition"
                  >
                    <ArrowRightCircle className="w-3.5 h-3.5" />
                    <span>{isCurrent ? "Managing This Event" : "Switch To This Event"}</span>
                  </button>

                  {isAdmin && ev.status !== "COMPLETED" && (
                    <button
                      onClick={() => handleStatusChange(ev.id, "COMPLETED")}
                      disabled={busyId === ev.id}
                      className="flex items-center space-x-1.5 bg-zinc-900 hover:bg-zinc-800 border border-blue-500/30 text-blue-300 px-3 py-1.5 rounded-lg text-xs font-semibold transition"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark Completed</span>
                    </button>
                  )}

                  {isAdmin && ev.status !== "ARCHIVED" && (
                    <button
                      onClick={() => handleStatusChange(ev.id, "ARCHIVED")}
                      disabled={busyId === ev.id}
                      className="flex items-center space-x-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-600/40 text-zinc-400 px-3 py-1.5 rounded-lg text-xs font-semibold transition"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>Archive</span>
                    </button>
                  )}

                  {isAdmin && ev.status !== "ACTIVE" && (
                    <button
                      onClick={() => handleStatusChange(ev.id, "ACTIVE")}
                      disabled={busyId === ev.id}
                      className="flex items-center space-x-1.5 bg-zinc-900 hover:bg-zinc-800 border border-emerald-500/30 text-emerald-300 px-3 py-1.5 rounded-lg text-xs font-semibold transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reactivate</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#111A33] border border-orange-500/40 rounded-3xl p-6 max-w-lg w-full space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="font-serif font-bold text-orange-400 text-lg">Create New Event</h3>

            {error && (
              <div className="bg-rose-950/80 border border-rose-500 text-rose-200 text-xs p-3 rounded-xl font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Event Title Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Honoree Name(s)"
                value={form.honoree}
                onChange={(e) => setForm({ ...form, honoree: e.target.value })}
                className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Date (e.g. 15/08/2026)"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Time (e.g. 11:00 AM)"
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                  className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
                />
              </div>
              <input
                type="text"
                required
                placeholder="Venue"
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
              />
              <input
                type="text"
                placeholder="Dress Code"
                value={form.dressCode}
                onChange={(e) => setForm({ ...form, dressCode: e.target.value })}
                className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="RSVP Contact 1"
                  value={form.contact1}
                  onChange={(e) => setForm({ ...form, contact1: e.target.value })}
                  className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
                />
                <input
                  type="text"
                  placeholder="RSVP Contact 2"
                  value={form.contact2}
                  onChange={(e) => setForm({ ...form, contact2: e.target.value })}
                  className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    setError(null);
                  }}
                  className="bg-zinc-800 text-zinc-300 px-4 py-2 rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-orange-500 text-black font-bold px-4 py-2 rounded-xl text-xs disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
