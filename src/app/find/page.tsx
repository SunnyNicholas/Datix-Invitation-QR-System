"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles, Search, QrCode, ShieldCheck, MapPin, Calendar, Clock } from "lucide-react";
import { DatixLogoMark } from "@/components/DatixLogo";

interface ActiveEvent {
  name: string;
  honoree: string;
  date: string;
  time: string;
  venue: string;
}

export default function FindInvitationPage() {
  const router = useRouter();
  const [invNo, setInvNo] = useState("");
  const [event, setEvent] = useState<ActiveEvent | null>(null);

  useEffect(() => {
    fetch("/api/public/active-event")
      .then((res) => res.json())
      .then((data) => setEvent(data.event))
      .catch(() => {});
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invNo.trim()) return;
    router.push(`/invitation/${invNo.trim()}`);
  };

  return (
    <div className="min-h-screen bg-[#070B1A] text-orange-50 font-sans flex flex-col justify-between selection:bg-orange-500 selection:text-black">
      {/* Top Bar */}
      <header className="border-b border-orange-500/20 bg-[#111A33]/80 backdrop-blur-md px-6 py-4 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2">
            <div className="w-9 h-9 rounded-xl bg-orange-500/10 border border-orange-500/40 flex items-center justify-center text-orange-400">
              <DatixLogoMark className="w-5 h-5" />
            </div>
            <span className="font-serif font-bold text-orange-400 text-lg tracking-wider">
              DATIX SOLUTION
            </span>
          </Link>

          <div className="flex items-center space-x-3">
            <Link
              href="/scanner"
              className="flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-lg"
            >
              <QrCode className="w-4 h-4" />
              <span>Gate Scanner</span>
            </Link>
            <Link
              href="/admin/login"
              className="flex items-center space-x-1.5 bg-zinc-900 hover:bg-zinc-800 text-orange-300 border border-orange-500/30 px-3.5 py-2 rounded-xl text-xs font-semibold transition"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin Login</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-4xl mx-auto px-4 py-16 text-center space-y-8 flex-1 flex flex-col items-center justify-center">
        <div className="inline-flex items-center space-x-2 bg-orange-500/10 border border-orange-500/30 text-orange-400 text-xs font-semibold px-4 py-1.5 rounded-full uppercase tracking-widest">
          <Sparkles className="w-4 h-4" />
          <span>DIGITAL INVITATION PORTAL</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-serif font-bold text-white tracking-tight leading-tight">
          {event ? `Celebrate ${event.name}` : "Find Your Digital Invitation"}
        </h1>

        <p className="text-zinc-400 text-sm md:text-base max-w-xl mx-auto">
          {event ? (
            <>
              Honoring <span className="text-orange-300 font-semibold">{event.honoree}</span>. Enter
              your invitation number or scan your personal QR token to access your ceremony pass.
            </>
          ) : (
            "Enter your invitation number to access your digital card."
          )}
        </p>

        {/* Invitation Search Box */}
        <form onSubmit={handleSearch} className="w-full max-w-md bg-[#111A33] border border-orange-500/30 p-2.5 rounded-2xl shadow-2xl flex items-center space-x-2">
          <input
            type="text"
            placeholder="Enter Invitation Number"
            value={invNo}
            onChange={(e) => setInvNo(e.target.value)}
            className="flex-1 bg-transparent px-3 py-2 text-sm text-white placeholder-zinc-600 font-mono focus:outline-none"
          />
          <button
            type="submit"
            className="bg-orange-500 hover:bg-orange-400 text-black px-5 py-2.5 rounded-xl font-extrabold text-xs transition flex items-center space-x-1"
          >
            <Search className="w-4 h-4" />
            <span>Open Pass</span>
          </button>
        </form>

        {/* Event Quick Info */}
        {event && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-2xl pt-8">
            <div className="bg-[#111A33] border border-orange-500/20 p-4 rounded-2xl text-left space-y-1">
              <Calendar className="w-5 h-5 text-orange-400" />
              <div className="text-xs text-zinc-400">Date</div>
              <div className="text-sm font-bold text-white">{event.date}</div>
            </div>

            <div className="bg-[#111A33] border border-orange-500/20 p-4 rounded-2xl text-left space-y-1">
              <Clock className="w-5 h-5 text-orange-400" />
              <div className="text-xs text-zinc-400">Time</div>
              <div className="text-sm font-bold text-white">{event.time}</div>
            </div>

            <div className="bg-[#111A33] border border-orange-500/20 p-4 rounded-2xl text-left space-y-1">
              <MapPin className="w-5 h-5 text-orange-400" />
              <div className="text-xs text-zinc-400">Venue</div>
              <div className="text-sm font-bold text-white">{event.venue}</div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-orange-500/10 py-6 text-center text-xs text-zinc-500">
        <p>Powered by Datix Solution — Digital Invitation &amp; QR Check-In System</p>
      </footer>
    </div>
  );
}
