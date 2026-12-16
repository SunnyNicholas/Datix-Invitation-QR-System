"use client";

import React, { useState, useEffect } from "react";
import { Settings, Save, Sparkles, MessageCircle, Send } from "lucide-react";
import { useEvent } from "@/components/EventProvider";

export default function EventSettingsPage() {
  const { currentEventId, refresh: refreshEvents } = useEvent();
  const [eventData, setEventData] = useState<any>({
    id: 1,
    name: "Sample Send-Off",
    honoree: "Jane Doe",
    date: "15/08/2026",
    time: "11:00 Jioni",
    venue: "Sample Hall - Dar es Salaam",
    dressCode: "Black & Gold",
    contact1: "Host: 0700000001",
    contact2: "Co-host: 0700000002",
    eventDateValue: "",
    reminderDaysBefore: 3,
  });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [msgStatus, setMsgStatus] = useState<{ whatsapp: boolean; sms: boolean } | null>(null);
  const [sendingReminders, setSendingReminders] = useState(false);

  useEffect(() => {
    if (!currentEventId) return;
    fetch(`/api/events/${currentEventId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.event) setEventData(data.event);
      });
  }, [currentEventId]);

  useEffect(() => {
    fetch("/api/messaging/status")
      .then((res) => res.json())
      .then((data) => setMsgStatus(data))
      .catch(() => {});
  }, []);

  const handleSendRemindersNow = async () => {
    if (!currentEventId) return;
    setSendingReminders(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/events/${currentEventId}/send-reminders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force: true }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(`Reminders sent: ${data.sent} of ${data.attempted} guests.`);
      } else {
        setMessage(data.error || "Failed to send reminders.");
      }
    } catch (err) {
      console.error(err);
      setMessage("Failed to send reminders.");
    } finally {
      setSendingReminders(false);
      setTimeout(() => setMessage(null), 5000);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentEventId) return;
    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch(`/api/events/${currentEventId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(eventData),
      });
      if (res.ok) await refreshEvents();

      if (res.ok) {
        setMessage("Event configuration updated successfully!");
        setTimeout(() => setMessage(null), 3000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 font-sans max-w-3xl mx-auto">
      <div className="bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl">
        <h1 className="text-2xl font-serif font-bold text-orange-400 flex items-center space-x-2">
          <Settings className="w-6 h-6 text-orange-400" />
          <span>Event Settings & Details</span>
        </h1>
        <p className="text-xs text-zinc-400 font-mono mt-1">
          Configure event details. Dynamic cards and public invitations will automatically pull these updated values.
        </p>
      </div>

      {message && (
        <div className="bg-emerald-950/80 border border-emerald-500 text-emerald-200 text-xs p-3 rounded-xl font-bold text-center">
          {message}
        </div>
      )}

      <form onSubmit={handleSave} className="bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl space-y-4">
        <div className="space-y-1">
          <label className="text-xs font-bold text-zinc-300">Event Title Name</label>
          <input
            type="text"
            required
            value={eventData.name}
            onChange={(e) => setEventData({ ...eventData, name: e.target.value })}
            className="w-full bg-zinc-950 border border-orange-500/30 text-white text-sm rounded-xl p-3"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-zinc-300">Honoree Name(s)</label>
          <input
            type="text"
            required
            value={eventData.honoree}
            onChange={(e) => setEventData({ ...eventData, honoree: e.target.value })}
            className="w-full bg-zinc-950 border border-orange-500/30 text-white text-sm rounded-xl p-3"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-300">Event Date</label>
            <input
              type="text"
              required
              value={eventData.date}
              onChange={(e) => setEventData({ ...eventData, date: e.target.value })}
              className="w-full bg-zinc-950 border border-orange-500/30 text-white text-sm rounded-xl p-3"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-300">Event Time</label>
            <input
              type="text"
              required
              value={eventData.time}
              onChange={(e) => setEventData({ ...eventData, time: e.target.value })}
              className="w-full bg-zinc-950 border border-orange-500/30 text-white text-sm rounded-xl p-3"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-zinc-300">Venue Location</label>
          <input
            type="text"
            required
            value={eventData.venue}
            onChange={(e) => setEventData({ ...eventData, venue: e.target.value })}
            className="w-full bg-zinc-950 border border-orange-500/30 text-white text-sm rounded-xl p-3"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-zinc-300">Dress Code</label>
          <input
            type="text"
            required
            value={eventData.dressCode}
            onChange={(e) => setEventData({ ...eventData, dressCode: e.target.value })}
            className="w-full bg-zinc-950 border border-orange-500/30 text-orange-300 text-sm rounded-xl p-3 font-semibold"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-300">RSVP Contact 1</label>
            <input
              type="text"
              value={eventData.contact1}
              onChange={(e) => setEventData({ ...eventData, contact1: e.target.value })}
              className="w-full bg-zinc-950 border border-orange-500/30 text-white text-sm rounded-xl p-3"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-300">RSVP Contact 2</label>
            <input
              type="text"
              value={eventData.contact2}
              onChange={(e) => setEventData({ ...eventData, contact2: e.target.value })}
              className="w-full bg-zinc-950 border border-orange-500/30 text-white text-sm rounded-xl p-3"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-orange-500/10">
          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-300">
              Event Date (for reminder scheduling)
            </label>
            <input
              type="date"
              value={eventData.eventDateValue || ""}
              onChange={(e) => setEventData({ ...eventData, eventDateValue: e.target.value })}
              className="w-full bg-zinc-950 border border-orange-500/30 text-white text-sm rounded-xl p-3"
            />
            <p className="text-[10px] text-zinc-500">
              Separate from the display date above — used to calculate when automatic reminders go out.
            </p>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-300">Send Reminders (days before)</label>
            <input
              type="number"
              min={0}
              max={60}
              value={eventData.reminderDaysBefore ?? 3}
              onChange={(e) => setEventData({ ...eventData, reminderDaysBefore: Number(e.target.value) })}
              className="w-full bg-zinc-950 border border-orange-500/30 text-white text-sm rounded-xl p-3 font-mono"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full bg-orange-500 hover:bg-orange-400 text-black font-extrabold py-3.5 rounded-xl text-sm transition shadow-lg flex items-center justify-center space-x-2"
        >
          <Save className="w-5 h-5" />
          <span>{saving ? "Saving Settings..." : "Save Event Settings"}</span>
        </button>
      </form>

      <div className="bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl space-y-4">
        <h3 className="font-serif font-bold text-orange-400 text-lg flex items-center space-x-2">
          <MessageCircle className="w-5 h-5 text-orange-400" />
          <span>WhatsApp & SMS Delivery</span>
        </h3>

        {msgStatus && (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className={`p-3 rounded-xl border ${msgStatus.whatsapp ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-300" : "border-orange-500/30 bg-orange-950/20 text-orange-300"}`}>
              WhatsApp: {msgStatus.whatsapp ? "Connected" : "Not configured (set WHATSAPP_PHONE_NUMBER_ID / WHATSAPP_ACCESS_TOKEN)"}
            </div>
            <div className={`p-3 rounded-xl border ${msgStatus.sms ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-300" : "border-orange-500/30 bg-orange-950/20 text-orange-300"}`}>
              SMS (Beem): {msgStatus.sms ? "Connected" : "Not configured (set BEEM_API_KEY / BEEM_SECRET_KEY / BEEM_SENDER_ID)"}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleSendRemindersNow}
          disabled={sendingReminders}
          className="flex items-center space-x-2 bg-zinc-900 hover:bg-zinc-800 border border-orange-500/30 text-orange-300 px-4 py-2.5 rounded-xl text-xs font-bold transition disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span>{sendingReminders ? "Sending..." : "Send Reminders Now to All Guests"}</span>
        </button>
        <p className="text-[10px] text-zinc-500">
          Automatic reminders also go out on their own once the event is within the days-before window
          above, as long as the event date and status (ACTIVE) are set.
        </p>
      </div>
    </div>
  );
}
