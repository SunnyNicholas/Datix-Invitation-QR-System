"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { Html5Qrcode, Html5QrcodeResult } from "html5-qrcode";
import {
  Camera,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  Wifi,
  WifiOff,
  ShieldCheck,
  Building,
  ChevronLeft,
} from "lucide-react";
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

interface CameraDevice {
  id: string;
  label: string;
}

const READER_ELEMENT_ID = "qr-reader";

export default function MobileScannerPage() {
  const [isOnline, setIsOnline] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [selectedCamera, setSelectedCamera] = useState<string>("");
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [cameraError, setCameraError] = useState<string>("");
  const [manualToken, setManualToken] = useState("");
  const [validationResult, setValidationResult] =
    useState<ValidationResult | null>(null);
  const [checkInSuccess, setCheckInSuccess] = useState<ValidationResult | null>(
    null,
  );
  const [submittingCheckIn, setSubmittingCheckIn] = useState(false);
  const [selectedEntranceId, setSelectedEntranceId] = useState<number>(1);
  const [entrancesList, setEntrancesList] = useState<
    Array<{ id: number; name: string }>
  >([]);

  const html5QrcodeRef = useRef<Html5Qrcode | null>(null);
  const isTransitioningRef = useRef(false);
  const isMountedRef = useRef(true);

  // ─── Network listener + initial data fetching ────────────────────────────
  useEffect(() => {
    isMountedRef.current = true;

    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Fetch entrance list
    fetch("/api/entrances")
      .then((res) => res.json())
      .then((data) => {
        if (!isMountedRef.current) return;
        if (data.entrances?.length) {
          setEntrancesList(data.entrances);
          setSelectedEntranceId(data.entrances[0].id);
        }
      })
      .catch(console.error);

    return () => {
      isMountedRef.current = false;
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // ─── Enumerate cameras on mount ──────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    const enumerateCameras = async () => {
      try {
        // Permission prompt — required before enumerating labels
        await navigator.mediaDevices.getUserMedia({ video: true });

        const devices = await Html5Qrcode.getCameras();

        if (cancelled || !devices.length) return;

        const mapped: CameraDevice[] = devices.map((d) => ({
          id: d.id,
          label: d.label || `Camera ${d.id.slice(0, 6)}`,
        }));

        setCameras(mapped);

        // Prefer back/environment camera on mobile
        const backCamera = mapped.find((c) =>
          /back|rear|environment/i.test(c.label),
        );
        setSelectedCamera(backCamera ? backCamera.id : mapped[0].id);
      } catch (err) {
        if (!cancelled) {
          console.error("Camera enumeration failed:", err);
          setCameraError("Camera access denied. Grant permission and reload.");
        }
      }
    };

    enumerateCameras();
    return () => {
      cancelled = true;
    };
  }, []);

  // ─── Core stop helper (always works regardless of React state) ───────────
  const stopScanner = useCallback(async () => {
    const instance = html5QrcodeRef.current;
    if (!instance) return;

    try {
      // Use the library's own truth — not React state
      if (instance.isScanning) {
        await instance.stop();
      }
      instance.clear();
    } catch (err) {
      console.warn("stopScanner suppressed error:", err);
    } finally {
      html5QrcodeRef.current = null;
      if (isMountedRef.current) setScanning(false);
    }
  }, []);

  // ─── Start scanner ────────────────────────────────────────────────────────
  const startScanner = useCallback(
    async (cameraId: string) => {
      if (isTransitioningRef.current) return;
      isTransitioningRef.current = true;

      try {
        // Always stop any existing instance first
        await stopScanner();

        if (!isMountedRef.current) return;

        // Verify the DOM element exists before creating instance
        const readerEl = document.getElementById(READER_ELEMENT_ID);
        if (!readerEl) {
          console.error("Reader element not found in DOM");
          return;
        }

        const qrcode = new Html5Qrcode(READER_ELEMENT_ID);
        html5QrcodeRef.current = qrcode;

        await qrcode.start(
          cameraId,
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText: string, _result: Html5QrcodeResult) => {
            handleScan(decodedText);
          },
          () => {
            // Per-frame decode failures are expected — suppress
          },
        );

        if (isMountedRef.current) setScanning(true);
      } catch (err) {
        console.error("startScanner failed:", err);
        if (isMountedRef.current) {
          setScanning(false);
          setCameraError("Failed to start camera. Try switching cameras.");
        }
      } finally {
        isTransitioningRef.current = false;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stopScanner],
  );

  // ─── React to camera / modal state changes ────────────────────────────────
  useEffect(() => {
    const modalOpen = Boolean(validationResult || checkInSuccess);

    if (modalOpen) {
      // Modal is showing — camera must be stopped
      stopScanner();
      return;
    }

    if (selectedCamera) {
      startScanner(selectedCamera);
    }

    // Cleanup when component unmounts or deps change
    return () => {
      stopScanner();
    };
  }, [
    selectedCamera,
    validationResult,
    checkInSuccess,
    startScanner,
    stopScanner,
  ]);

  // ─── QR scan handler ─────────────────────────────────────────────────────
  const handleScan = useCallback(
    async (scannedText: string) => {
      // Stop scanner immediately so it doesn't fire twice
      await stopScanner();

      // Haptic feedback
      navigator.vibrate?.(100);

      try {
        const res = await fetch(
          `/api/invitations/validate?token=${encodeURIComponent(scannedText)}`,
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: ValidationResult = await res.json();
        if (isMountedRef.current) setValidationResult(data);
      } catch (err) {
        console.error("Validation error:", err);
        if (isMountedRef.current) {
          setValidationResult({
            status: "INVALID",
            message: "Network error. Check your connection and try again.",
          });
        }
      }
    },
    [stopScanner],
  );

  // ─── Manual entry ─────────────────────────────────────────────────────────
  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const token = manualToken.trim();
    if (!token) return;
    setManualToken("");
    handleScan(token);
  };

  // ─── Confirm check-in ─────────────────────────────────────────────────────
  const handleConfirmCheckIn = async () => {
    if (!validationResult?.invitationId) return;

    setSubmittingCheckIn(true);
    try {
      const res = await fetch("/api/invitations/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invitationId: validationResult.invitationId,
          entranceId: selectedEntranceId,
        }),
      });

      const data = await res.json();

      if (!isMountedRef.current) return;

      if (data.status === "APPROVED") {
        setCheckInSuccess({
          status: "VALID",
          guestName: data.guestName,
          invitationNumber: data.invitationNumber,
          seats: data.seats,
          checkedInAt: new Date(data.checkedInAt).toLocaleTimeString(),
          entranceName: data.entranceName,
          staffName: data.staffName,
        });
        setValidationResult(null);

        // Auto-dismiss success overlay after 3 s
        setTimeout(() => {
          if (isMountedRef.current) setCheckInSuccess(null);
        }, 3000);
      } else {
        // e.g. race condition → show the new status
        setValidationResult(data);
      }
    } catch (err) {
      console.error("Check-in error:", err);
    } finally {
      if (isMountedRef.current) setSubmittingCheckIn(false);
    }
  };

  const resetModal = useCallback(() => {
    setValidationResult(null);
    setCheckInSuccess(null);
  }, []);

  // ─── Derived helpers ──────────────────────────────────────────────────────
  const isModalOpen = Boolean(validationResult || checkInSuccess);

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#070B1A] text-orange-50 flex flex-col font-sans select-none">
      {/* ── Header ── */}
      <header className="bg-[#111A33] border-b border-orange-500/20 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center space-x-3">
          <Link
            href="/admin"
            className="p-1.5 rounded-lg bg-zinc-900 border border-orange-500/20 text-orange-400 hover:bg-zinc-800"
          >
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-sm font-serif font-bold text-orange-400 tracking-wide flex items-center space-x-1">
              <span>DATIX SOLUTION</span>
              <DatixLogoMark className="w-3.5 h-3.5" />
            </h1>
            <p className="text-[10px] text-zinc-400 font-mono">
              MOBILE QR GATE SCANNER
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {isOnline ? (
            <span className="flex items-center space-x-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
              <Wifi className="w-3 h-3" />
              <span>ONLINE ✓</span>
            </span>
          ) : (
            <span className="flex items-center space-x-1 bg-rose-500/10 text-rose-400 border border-rose-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
              <WifiOff className="w-3 h-3" />
              <span>OFFLINE ⚠</span>
            </span>
          )}
        </div>
      </header>

      {/* ── Main ── */}
      <main className="flex-1 flex flex-col items-center p-4 max-w-md mx-auto w-full space-y-4">
        {/* Camera viewport */}
        <div className="w-full bg-[#111A33] border border-orange-500/30 rounded-3xl overflow-hidden shadow-2xl">
          {/* The library renders INTO this div — keep it always mounted */}
          <div
            id={READER_ELEMENT_ID}
            className="w-full min-h-[300px] bg-black"
          />

          {/* Camera error banner */}
          {cameraError && (
            <p className="text-rose-400 text-xs text-center px-4 py-2 bg-rose-950/30">
              {cameraError}
            </p>
          )}

          {/* Scanning status pill */}
          <div className="px-4 py-2 flex items-center justify-between bg-zinc-900/90 border-t border-orange-500/20 text-xs">
            <div className="flex items-center space-x-2 text-zinc-300">
              <Camera className="w-4 h-4 text-orange-400" />
              <span>
                {scanning ? (
                  <span className="text-emerald-400 font-semibold animate-pulse">
                    ● Scanning…
                  </span>
                ) : (
                  <span className="text-zinc-500">Camera idle</span>
                )}
              </span>
            </div>

            {/* Camera picker */}
            {cameras.length > 0 ? (
              <select
                value={selectedCamera}
                onChange={(e) => setSelectedCamera(e.target.value)}
                className="bg-black border border-orange-500/30 text-orange-300 text-xs rounded-lg px-2 py-1 max-w-[180px]"
                disabled={isModalOpen}
              >
                {cameras.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-zinc-500 animate-pulse">
                Detecting camera…
              </span>
            )}
          </div>
        </div>

        {/* Manual entry */}
        <div className="w-full bg-[#111A33] border border-orange-500/20 p-4 rounded-3xl space-y-2">
          <label className="text-xs text-zinc-400 font-medium flex items-center space-x-1">
            <Search className="w-3.5 h-3.5 text-orange-400" />
            <span>Manual Code / Token Entry</span>
          </label>
          <form onSubmit={handleManualSubmit} className="flex space-x-2">
            <input
              type="text"
              placeholder="Enter invitation no. or token…"
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value)}
              className="flex-1 bg-zinc-950 border border-orange-500/30 rounded-xl px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-orange-400 font-mono"
            />
            <button
              type="submit"
              className="bg-orange-500 hover:bg-orange-400 text-black px-4 py-2 rounded-xl text-sm font-bold transition"
            >
              Verify
            </button>
          </form>
        </div>

        {/* Entrance selector */}
        <div className="w-full bg-[#111A33] border border-orange-500/20 p-3 rounded-2xl flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2 text-zinc-300">
            <Building className="w-4 h-4 text-orange-400" />
            <span>Entrance Point:</span>
          </div>
          <select
            value={selectedEntranceId}
            onChange={(e) => setSelectedEntranceId(Number(e.target.value))}
            className="bg-zinc-950 border border-orange-500/30 text-orange-300 rounded-lg px-2 py-1"
          >
            {entrancesList.map((ent) => (
              <option key={ent.id} value={ent.id}>
                {ent.name}
              </option>
            ))}
          </select>
        </div>
      </main>

      {/* ── VALID — Confirm check-in modal ── */}
      {validationResult?.status === "VALID" && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#111A33] border-2 border-emerald-500/80 rounded-3xl p-6 max-w-sm w-full space-y-5 text-center shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500 rounded-full flex items-center justify-center mx-auto text-emerald-400">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                ✓ VALID INVITATION
              </span>
              <h2 className="text-2xl font-serif font-bold text-white mt-3">
                {validationResult.guestName}
              </h2>
              <p className="text-xs font-mono text-orange-300 mt-1">
                {validationResult.invitationNumber}
              </p>
            </div>

            <div className="bg-zinc-950 border border-orange-500/20 rounded-2xl p-4 space-y-2 text-xs text-left">
              {[
                [
                  "Invitation Type",
                  validationResult.invitationType,
                  "text-orange-400",
                ],
                [
                  `Allocated Seats`,
                  `${validationResult.seats} SEATS`,
                  "text-white text-sm font-bold",
                ],
                ["Category", validationResult.category, "text-emerald-300"],
                ["Venue", validationResult.venue, "text-zinc-300"],
              ].map(([label, value, cls]) => (
                <div key={label as string} className="flex justify-between">
                  <span className="text-zinc-400">{label}:</span>
                  <span className={`font-semibold ${cls}`}>{value}</span>
                </div>
              ))}
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                onClick={resetModal}
                className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 py-3 rounded-xl font-semibold text-sm transition"
              >
                CANCEL
              </button>
              <button
                onClick={handleConfirmCheckIn}
                disabled={submittingCheckIn}
                className="flex-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white py-3 rounded-xl font-bold text-sm shadow-lg transition"
              >
                {submittingCheckIn ? "Checking In…" : "CONFIRM CHECK-IN"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── APPROVED — Success overlay ── */}
      {checkInSuccess && (
        <div className="fixed inset-0 bg-emerald-950/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#070B1A] border-2 border-emerald-400 rounded-3xl p-8 max-w-sm w-full space-y-6 text-center shadow-2xl animate-in zoom-in duration-150">
            <div className="w-20 h-20 bg-emerald-500/20 border-2 border-emerald-400 rounded-full flex items-center justify-center mx-auto text-emerald-400">
              <ShieldCheck className="w-12 h-12" />
            </div>

            <div>
              <h2 className="text-3xl font-serif font-extrabold text-emerald-400 tracking-wider">
                ENTRY APPROVED
              </h2>
              <p className="text-zinc-300 text-xs mt-1 uppercase tracking-widest font-semibold">
                WELCOME — DATIX SOLUTION
              </p>
            </div>

            <div className="bg-zinc-900 border border-emerald-500/40 p-4 rounded-2xl space-y-2">
              <div className="text-2xl font-bold text-white">
                {checkInSuccess.guestName}
              </div>
              <div className="text-xl font-bold text-orange-400">
                {checkInSuccess.seats} SEATS GRANTED
              </div>
              <div className="text-xs text-zinc-400 pt-2 border-t border-zinc-800 flex justify-between">
                <span>Time: {checkInSuccess.checkedInAt}</span>
                <span>Gate: {checkInSuccess.entranceName}</span>
              </div>
            </div>

            <p className="text-zinc-500 text-xs animate-pulse">
              Returning to scanner in 3 seconds…
            </p>
          </div>
        </div>
      )}

      {/* ── ALREADY_CHECKED_IN modal ── */}
      {validationResult?.status === "ALREADY_CHECKED_IN" && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#111A33] border-2 border-orange-500 rounded-3xl p-6 max-w-sm w-full space-y-4 text-center shadow-2xl">
            <div className="w-16 h-16 bg-orange-500/20 border border-orange-500 rounded-full flex items-center justify-center mx-auto text-orange-400">
              <AlertTriangle className="w-10 h-10" />
            </div>

            <div>
              <span className="bg-orange-500/20 text-orange-300 border border-orange-500/40 text-xs font-bold px-3 py-1 rounded-full uppercase">
                ⚠ ALREADY CHECKED IN
              </span>
              <h2 className="text-2xl font-serif font-bold text-white mt-3">
                {validationResult.guestName}
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                {validationResult.invitationNumber}
              </p>
            </div>

            <div className="bg-zinc-950 border border-orange-500/20 rounded-2xl p-4 space-y-2 text-xs text-left text-zinc-300">
              {[
                [
                  "Seats",
                  `${validationResult.seats} Seats`,
                  "text-white font-bold",
                ],
                [
                  "Checked-in At",
                  validationResult.checkedInAt
                    ? new Date(validationResult.checkedInAt).toLocaleString()
                    : "Previously",
                  "font-mono text-orange-300",
                ],
                [
                  "Entrance",
                  validationResult.entranceName ?? "Main Entrance",
                  "font-semibold text-white",
                ],
                [
                  "Staff",
                  validationResult.staffName ?? "—",
                  "font-semibold text-white",
                ],
              ].map(([label, value, cls]) => (
                <div key={label as string} className="flex justify-between">
                  <span className="text-zinc-500">{label}:</span>
                  <span className={cls as string}>{value}</span>
                </div>
              ))}
            </div>

            <button
              onClick={resetModal}
              className="w-full bg-orange-500 hover:bg-orange-400 text-black py-3 rounded-xl font-bold text-sm transition"
            >
              CLOSE & CONTINUE
            </button>
          </div>
        </div>
      )}

      {/* ── REVOKED / EXPIRED / INVALID modal ── */}
      {validationResult &&
        ["REVOKED", "INVALID", "EXPIRED"].includes(validationResult.status) && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-[#111A33] border-2 border-rose-500 rounded-3xl p-6 max-w-sm w-full space-y-4 text-center shadow-2xl">
              <div className="w-16 h-16 bg-rose-500/20 border border-rose-500 rounded-full flex items-center justify-center mx-auto text-rose-500">
                <XCircle className="w-10 h-10" />
              </div>

              <div>
                <span className="bg-rose-500/20 text-rose-400 border border-rose-500/40 text-xs font-bold px-3 py-1 rounded-full uppercase">
                  ✕ {validationResult.status}
                </span>
                <p className="text-sm text-zinc-300 mt-3 font-medium">
                  {validationResult.message ??
                    "This invitation is not recognized or is no longer valid."}
                </p>
              </div>

              <button
                onClick={resetModal}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-white py-3 rounded-xl font-bold text-sm transition"
              >
                DISMISS
              </button>
            </div>
          </div>
        )}
    </div>
  );
}
