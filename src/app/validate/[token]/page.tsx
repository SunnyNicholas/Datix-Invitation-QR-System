"use client";

import React, { useEffect, useState, use } from "react";
import { Sparkles, CheckCircle2, AlertTriangle, XCircle, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { DatixLogoMark } from "@/components/DatixLogo";

interface ValidationResult {
  status: "VALID" | "ALREADY_CHECKED_IN" | "REVOKED" | "EXPIRED" | "INVALID";
  message?: string;
  invitationId?: number;
  guestName?: string;
  invitationNumber?: string;
  invitationType?: string;
  seats?: number;
  category?: string;
  eventName?: string;
  eventDate?: string;
  venue?: string;
  checkedInAt?: string;
  entranceName?: string;
  staffName?: string;
}

export default function DirectValidatePage({ params }: { params: Promise<{ token: string }> }) {
  const resolvedParams = use(params);
  const [result, setResult] = useState<ValidationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkedInSuccess, setCheckedInSuccess] = useState(false);

  useEffect(() => {
    async function validateToken() {
      try {
        const res = await fetch(`/api/invitations/validate?token=${encodeURIComponent(resolvedParams.token)}`);
        const data = await res.json();
        setResult(data);
      } catch (err) {
        console.error("Token validation error:", err);
        setResult({
          status: "INVALID",
          message: "Failed to validate token.",
        });
      } finally {
        setLoading(false);
      }
    }

    validateToken();
  }, [resolvedParams.token]);

  const handleConfirmCheckIn = async () => {
    if (!result || !result.invitationId) return;

    setCheckingIn(true);
    try {
      const res = await fetch("/api/invitations/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invitationId: result.invitationId }),
      });

      const data = await res.json();
      if (data.status === "APPROVED") {
        setCheckedInSuccess(true);
      } else {
        setResult(data);
      }
    } catch (err) {
      console.error("Checkin error:", err);
    } finally {
      setCheckingIn(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070B1A] text-orange-100 flex items-center justify-center p-4">
        <div className="flex flex-col items-center space-y-4">
          <Sparkles className="w-10 h-10 text-orange-400 animate-spin" />
          <p className="font-serif text-lg text-orange-300">Validating Sample Send-Off QR Token...</p>
        </div>
      </div>
    );
  }

  if (checkedInSuccess) {
    return (
      <div className="min-h-screen bg-[#070B1A] text-orange-50 flex items-center justify-center p-4">
        <div className="bg-[#111A33] border-2 border-emerald-400 rounded-3xl p-8 max-w-sm w-full space-y-6 text-center shadow-2xl">
          <div className="w-20 h-20 bg-emerald-500/20 border-2 border-emerald-400 rounded-full flex items-center justify-center mx-auto text-emerald-400">
            <ShieldCheck className="w-12 h-12" />
          </div>
          <div>
            <h2 className="text-3xl font-serif font-extrabold text-emerald-400">ENTRY APPROVED</h2>
            <p className="text-zinc-300 text-xs mt-1 uppercase font-semibold">WELCOME — DATIX SOLUTION</p>
          </div>
          <div className="bg-zinc-900 border border-emerald-500/30 p-4 rounded-2xl">
            <div className="text-2xl font-bold text-white">{result?.guestName}</div>
            <div className="text-lg font-bold text-orange-400">{result?.seats} SEATS</div>
          </div>
          <Link
            href="/scanner"
            className="inline-block w-full bg-orange-500 hover:bg-orange-400 text-black py-3 rounded-xl font-bold text-sm transition"
          >
            RETURN TO SCANNER
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070B1A] text-orange-50 flex items-center justify-center p-4 font-sans">
      <div className="max-w-sm w-full bg-[#111A33] border border-orange-500/30 rounded-3xl p-6 shadow-2xl text-center space-y-5">
        <div className="flex items-center justify-center space-x-2 pb-2 border-b border-orange-500/20">
          <DatixLogoMark className="w-5 h-5" />
          <span className="font-serif font-bold text-orange-400 text-sm tracking-wider">DATIX SOLUTION VALIDATION</span>
        </div>

        {result?.status === "VALID" && (
          <>
            <div className="w-16 h-16 bg-emerald-500/20 border border-emerald-500 rounded-full flex items-center justify-center mx-auto text-emerald-400">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div>
              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-bold px-3 py-1 rounded-full uppercase">
                ✓ VALID INVITATION
              </span>
              <h2 className="text-2xl font-serif font-bold text-white mt-3">{result.guestName}</h2>
              <p className="text-xs font-mono text-orange-300 mt-1">{result.invitationNumber}</p>
            </div>
            <div className="bg-zinc-950 border border-orange-500/20 rounded-2xl p-4 space-y-2 text-xs text-left">
              <div className="flex justify-between">
                <span className="text-zinc-400">Invitation Type:</span>
                <span className="font-bold text-orange-400">{result.invitationType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Seats:</span>
                <span className="font-bold text-white text-sm">{result.seats} SEATS</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Category:</span>
                <span className="font-semibold text-emerald-300">{result.category}</span>
              </div>
            </div>
            <button
              onClick={handleConfirmCheckIn}
              disabled={checkingIn}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-3.5 rounded-xl font-bold text-sm shadow-lg transition"
            >
              {checkingIn ? "Processing..." : "CONFIRM CHECK-IN GUEST"}
            </button>
          </>
        )}

        {result?.status === "ALREADY_CHECKED_IN" && (
          <>
            <div className="w-16 h-16 bg-orange-500/20 border border-orange-500 rounded-full flex items-center justify-center mx-auto text-orange-400">
              <AlertTriangle className="w-10 h-10" />
            </div>
            <div>
              <span className="bg-orange-500/20 text-orange-300 border border-orange-500/40 text-xs font-bold px-3 py-1 rounded-full uppercase">
                ⚠ ALREADY CHECKED IN
              </span>
              <h2 className="text-2xl font-serif font-bold text-white mt-3">{result.guestName}</h2>
              <p className="text-xs text-zinc-400 mt-1">{result.invitationNumber}</p>
            </div>
            <div className="bg-zinc-950 border border-orange-500/20 rounded-2xl p-4 space-y-2 text-xs text-left text-zinc-300">
              <div className="flex justify-between">
                <span className="text-zinc-500">Seats:</span>
                <span className="font-bold text-white">{result.seats} Seats</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Checked-In At:</span>
                <span className="font-mono text-orange-300">
                  {result.checkedInAt ? new Date(result.checkedInAt).toLocaleString() : "Previously"}
                </span>
              </div>
            </div>
          </>
        )}

        {(result?.status === "REVOKED" || result?.status === "INVALID" || result?.status === "EXPIRED") && (
          <>
            <div className="w-16 h-16 bg-rose-500/20 border border-rose-500 rounded-full flex items-center justify-center mx-auto text-rose-500">
              <XCircle className="w-10 h-10" />
            </div>
            <div>
              <span className="bg-rose-500/20 text-rose-400 border border-rose-500/40 text-xs font-bold px-3 py-1 rounded-full uppercase">
                ✕ {result.status} INVITATION
              </span>
              <p className="text-sm text-zinc-300 mt-3 font-medium">
                {result.message || "This invitation token is not valid."}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
