"use client";

import React, { useEffect, useState, use } from "react";
import { InvitationCardRenderer, InvitationCardData } from "@/components/InvitationCardRenderer";
import { Download, Printer, Share2, Sparkles, MapPin, Calendar, Clock, Phone, AlertTriangle, CheckCircle, Shield } from "lucide-react";
import { DatixLogoMark } from "@/components/DatixLogo";

export default function PublicInvitationPage({ params }: { params: Promise<{ number: string }> }) {
  const resolvedParams = use(params);
  const [data, setData] = useState<InvitationCardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [renderedCanvas, setRenderedCanvas] = useState<HTMLCanvasElement | null>(null);

  useEffect(() => {
    async function loadInvitation() {
      try {
        const res = await fetch(`/api/public/invitation/${resolvedParams.number}`);
        const json = await res.json();

        if (!res.ok || json.error) {
          setError(json.error || "Invitation not found");
        } else {
          setData(json.invitation);
        }
      } catch (err) {
        console.error("Error loading invitation:", err);
        setError("Failed to load digital invitation.");
      } finally {
        setLoading(false);
      }
    }

    loadInvitation();
  }, [resolvedParams.number]);

  const handleDownloadPNG = () => {
    if (!renderedCanvas || !data) return;
    const url = renderedCanvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${data.invitationNumber}-${data.guestName.replace(/\s+/g, "-")}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppShare = () => {
    if (!data) return;
    const invUrl = window.location.href;
    const msg = `Hello ${data.guestName},\n\nYou are warmly invited to ${data.event.name}.\n\nHonoree: ${data.event.honoree}\nDate: ${data.event.date}\nVenue: ${data.event.venue}\nTime: ${data.event.time}\nDress Code: ${data.event.dressCode}\n\nYour digital invitation:\n${invUrl}\n\nPlease present your QR code at the entrance.\n\nThank you.`;
    const whatsappUrl = `https://wa.me/${data.phone ? data.phone.replace(/[^0-9]/g, "") : ""}?text=${encodeURIComponent(msg)}`;
    window.open(whatsappUrl, "_blank");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070B1A] text-orange-100 flex items-center justify-center p-4">
        <div className="flex flex-col items-center space-y-4">
          <Sparkles className="w-10 h-10 text-orange-400 animate-spin" />
          <p className="font-serif text-lg text-orange-300">Loading Sample Send-Off Invitation...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#070B1A] text-orange-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#111A33] border border-orange-500/30 p-8 rounded-3xl text-center space-y-4">
          <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-2xl font-serif text-orange-400">Invitation Not Found</h2>
          <p className="text-zinc-400 text-sm">{error || "This invitation link is invalid or has been removed."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070B1A] text-orange-50 font-sans selection:bg-orange-500 selection:text-black">
      {/* Print Hide Container */}
      <div className="print:hidden border-b border-orange-500/20 bg-[#111A33]/80 backdrop-blur-md sticky top-0 z-50 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <DatixLogoMark className="w-5 h-5" />
            <span className="font-serif font-bold text-orange-400 tracking-wider text-sm md:text-base">
              DATIX SOLUTION
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleDownloadPNG}
              className="flex items-center space-x-1 bg-orange-500 hover:bg-orange-400 text-black px-3 py-1.5 rounded-lg text-xs md:text-sm font-semibold transition"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Download</span>
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center space-x-1 bg-zinc-800 hover:bg-zinc-700 text-orange-300 border border-orange-500/30 px-3 py-1.5 rounded-lg text-xs md:text-sm font-semibold transition"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Print</span>
            </button>
            <button
              onClick={handleWhatsAppShare}
              className="flex items-center space-x-1 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs md:text-sm font-semibold transition"
            >
              <Share2 className="w-4 h-4" />
              <span className="hidden sm:inline">WhatsApp</span>
            </button>
          </div>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-10">
        {/* Revoked Status Warning */}
        {data.status === "REVOKED" && (
          <div className="bg-rose-950/80 border border-rose-500 text-rose-200 p-4 rounded-2xl flex items-center space-x-3 print:hidden">
            <AlertTriangle className="w-6 h-6 text-rose-400 flex-shrink-0" />
            <div>
              <h4 className="font-bold text-base">Invitation Revoked</h4>
              <p className="text-xs text-rose-300">This invitation has been cancelled by event administration.</p>
            </div>
          </div>
        )}

        {/* Card Display Area */}
        <div className="flex justify-center print:m-0 print:p-0">
          <InvitationCardRenderer data={data} scale={0.65} onCanvasReady={(c) => setRenderedCanvas(c)} />
        </div>

        {/* Dynamic Guest Details Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:hidden">
          <div className="bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl space-y-4">
            <h3 className="font-serif text-lg text-orange-400 border-b border-orange-500/20 pb-2 flex items-center space-x-2">
              <Shield className="w-5 h-5 text-orange-400" />
              <span>Invitation Summary</span>
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-400">Guest Name:</span>
                <span className="font-bold text-white">{data.guestName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Invitation Number:</span>
                <span className="font-mono text-orange-300">{data.invitationNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Invitation Type:</span>
                <span className="font-semibold text-orange-400">{data.invitationType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Allocated Seats:</span>
                <span className="font-bold text-white">{data.seats} Seats</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Category:</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-500/10 text-orange-300 border border-orange-500/30">
                  {data.category || "Guest"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Status:</span>
                <span
                  className={`font-semibold ${
                    data.status === "VALID"
                      ? "text-emerald-400"
                      : data.status === "CHECKED_IN"
                      ? "text-blue-400"
                      : "text-rose-400"
                  }`}
                >
                  {data.status === "CHECKED_IN" ? "CHECKED IN ✓" : data.status}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl space-y-4">
            <h3 className="font-serif text-lg text-orange-400 border-b border-orange-500/20 pb-2 flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-orange-400" />
              <span>Event Details</span>
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-start space-x-3">
                <Calendar className="w-4 h-4 text-orange-400 mt-1 flex-shrink-0" />
                <div>
                  <div className="text-zinc-400 text-xs">Date</div>
                  <div className="font-semibold text-white">{data.event.date}</div>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <Clock className="w-4 h-4 text-orange-400 mt-1 flex-shrink-0" />
                <div>
                  <div className="text-zinc-400 text-xs">Time</div>
                  <div className="font-semibold text-white">{data.event.time}</div>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <MapPin className="w-4 h-4 text-orange-400 mt-1 flex-shrink-0" />
                <div>
                  <div className="text-zinc-400 text-xs">Venue</div>
                  <div className="font-semibold text-white">{data.event.venue}</div>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <Phone className="w-4 h-4 text-orange-400 mt-1 flex-shrink-0" />
                <div>
                  <div className="text-zinc-400 text-xs">RSVP Contacts</div>
                  <div className="text-zinc-300">
                    {data.event.contact1} / {data.event.contact2}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer info for print and web */}
        <div className="text-center text-xs text-zinc-500 py-6 border-t border-orange-500/10 space-y-1">
          <p>© 2026 DATIX SOLUTION — DIGITAL INVITATION & QR VALIDATION MANAGEMENT SYSTEM</p>
          <p className="text-zinc-600">Please present this digital QR invitation at the entrance gate for check-in.</p>
        </div>
      </main>
    </div>
  );
}
