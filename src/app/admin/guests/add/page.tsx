"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Sparkles, CheckCircle2, ChevronLeft, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { InvitationCardRenderer, InvitationCardData } from "@/components/InvitationCardRenderer";
import { useEvent } from "@/components/EventProvider";

export default function AddGuestPage() {
  const router = useRouter();
  const { currentEventId } = useEvent();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState("Guest");
  const [invitationType, setInvitationType] = useState("Double");
  const [seats, setSeats] = useState(2);
  const [notes, setNotes] = useState("");
  const [autoSend, setAutoSend] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Event details for live preview
  const [eventData, setEventData] = useState<any>({
    name: "Sample Send-Off",
    honoree: "Jane Doe",
    date: "15/08/2026",
    time: "11:00 Jioni",
    venue: "Sample Hall - Dar es Salaam",
    dressCode: "Black & Gold",
    contact1: "Host: 0700000001",
    contact2: "Co-host: 0700000002",
  });

  useEffect(() => {
    if (!currentEventId) return;
    fetch(`/api/events/${currentEventId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.event) setEventData(data.event);
      })
      .catch(() => {});
  }, [currentEventId]);

  // Automatic Seat Logic
  const handleTypeChange = (type: string) => {
    setInvitationType(type);
    switch (type) {
      case "Single":
        setSeats(1);
        break;
      case "Double":
        setSeats(2);
        break;
      case "Triple":
        setSeats(3);
        break;
      case "Family":
        setSeats(4);
        break;
      case "VIP":
        setSeats(2);
        break;
      default:
        setSeats(1);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Guest Name is required.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/guests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: currentEventId,
          name,
          phone,
          email,
          category,
          invitationType,
          seats: Number(seats),
          notes,
          autoSend,
        }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setError(data.error || "Failed to create guest invitation.");
      } else {
        router.push("/admin/guests");
      }
    } catch (err) {
      console.error(err);
      setError("Server error creating invitation.");
    } finally {
      setLoading(false);
    }
  };

  // Preview Card Data Model
  const previewCardData: InvitationCardData = {
    invitationNumber: "SAMPLE-2026-DEMO",
    invitationType,
    seats,
    guestName: name.trim() || "SAMPLE GUEST NAME",
    category,
    tokenRaw: "demo-token-preview-12345",
    event: {
      name: eventData.name,
      honoree: eventData.honoree,
      date: eventData.date,
      time: eventData.time,
      venue: eventData.venue,
      dressCode: eventData.dressCode,
      contact1: eventData.contact1,
      contact2: eventData.contact2,
    },
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex items-center space-x-3 bg-[#111A33] border border-orange-500/20 p-4 rounded-3xl">
        <Link
          href="/admin/guests"
          className="p-2 rounded-xl bg-zinc-900 border border-orange-500/20 text-orange-400 hover:bg-zinc-800"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-serif font-bold text-orange-400 flex items-center space-x-2">
            <UserPlus className="w-6 h-6 text-orange-400" />
            <span>Create New Digital Invitation</span>
          </h1>
          <p className="text-xs text-zinc-400 font-mono">
            Automatically generates a unique invitation number, secure QR code, and personalized luxury card.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Form Column */}
        <div className="lg:col-span-7 bg-[#111A33] border border-orange-500/20 p-6 md:p-8 rounded-3xl space-y-6">
          {error && (
            <div className="bg-rose-950/80 border border-rose-500 text-rose-200 text-xs p-3 rounded-xl font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs text-zinc-300 font-bold">
                Guest Full Name <span className="text-orange-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. John Peter"
                className="w-full bg-zinc-950 border border-orange-500/30 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-orange-400 font-sans"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-zinc-300 font-bold">Phone Number</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 0700000003"
                  className="w-full bg-zinc-950 border border-orange-500/30 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-orange-400 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-zinc-300 font-bold">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. john@example.com"
                  className="w-full bg-zinc-950 border border-orange-500/30 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-orange-400 font-sans"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-zinc-300 font-bold">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-zinc-950 border border-orange-500/30 text-orange-300 text-sm rounded-xl px-3 py-3"
                >
                  <option value="VIP">VIP</option>
                  <option value="Guest">Guest</option>
                  <option value="Family">Family</option>
                  <option value="Friend">Friend</option>
                  <option value="Special Guest">Special Guest</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-zinc-300 font-bold">Invitation Type</label>
                <select
                  value={invitationType}
                  onChange={(e) => handleTypeChange(e.target.value)}
                  className="w-full bg-zinc-950 border border-orange-500/30 text-orange-300 text-sm rounded-xl px-3 py-3"
                >
                  <option value="Single">Single</option>
                  <option value="Double">Double</option>
                  <option value="Triple">Triple</option>
                  <option value="Family">Family</option>
                  <option value="VIP">VIP</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-zinc-300 font-bold">Seats (Override)</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={seats}
                  onChange={(e) => setSeats(Number(e.target.value))}
                  className="w-full bg-zinc-950 border border-orange-500/30 text-white font-bold text-sm rounded-xl px-3 py-3 font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-zinc-300 font-bold">Internal Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Special seating requests or notes..."
                className="w-full bg-zinc-950 border border-orange-500/30 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-orange-400 font-sans"
              />
            </div>

            <label className="flex items-center space-x-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={autoSend}
                onChange={(e) => setAutoSend(e.target.checked)}
                className="accent-orange-500"
              />
              <span>Send invitation automatically via WhatsApp/SMS after creating</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-500 hover:bg-orange-400 text-black font-extrabold py-4 rounded-xl text-sm transition shadow-lg flex items-center justify-center space-x-2"
            >
              <Sparkles className="w-5 h-5" />
              <span>{loading ? "Generating Digital Invitation..." : "CREATE INVITATION"}</span>
            </button>
          </form>
        </div>

        {/* Live Preview Column */}
        <div className="lg:col-span-5 flex flex-col items-center justify-start space-y-3">
          <span className="text-xs font-mono uppercase text-orange-400 tracking-wider flex items-center space-x-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>REAL-TIME CARD PREVIEW</span>
          </span>
          <InvitationCardRenderer data={previewCardData} scale={0.45} />
        </div>
      </div>
    </div>
  );
}
