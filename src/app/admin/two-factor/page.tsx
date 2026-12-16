"use client";

import React, { useState, useEffect } from "react";
import QRCode from "qrcode";
import { ShieldCheck, ShieldOff, KeyRound, AlertCircle, Eye, EyeOff } from "lucide-react";

export default function TwoFactorPage() {
  const [loading, setLoading] = useState(true);
  const [enabled, setEnabled] = useState(false);

  const [setupSecret, setSetupSecret] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [confirmCode, setConfirmCode] = useState("");
  const [starting, setStarting] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const [disablePassword, setDisablePassword] = useState("");
  const [showDisablePassword, setShowDisablePassword] = useState(false);
  const [disabling, setDisabling] = useState(false);

  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/2fa/status");
      const data = await res.json();
      setEnabled(!!data.enabled);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const startSetup = async () => {
    setMessage(null);
    setStarting(true);
    try {
      const res = await fetch("/api/auth/2fa/setup", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Failed to start setup." });
        return;
      }
      setSetupSecret(data.secret);
      const dataUrl = await QRCode.toDataURL(data.otpauthUrl, {
        width: 240,
        margin: 2,
        color: { dark: "#050B0B", light: "#FFFFFF" },
      });
      setQrDataUrl(dataUrl);
    } catch (err) {
      console.error(err);
      setMessage({ type: "error", text: "Failed to start setup." });
    } finally {
      setStarting(false);
    }
  };

  const confirmEnable = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setConfirming(true);
    try {
      const res = await fetch("/api/auth/2fa/enable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: confirmCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Incorrect code." });
        return;
      }
      setMessage({ type: "success", text: "Two-factor authentication is now enabled." });
      setSetupSecret(null);
      setQrDataUrl(null);
      setConfirmCode("");
      setEnabled(true);
    } catch (err) {
      console.error(err);
      setMessage({ type: "error", text: "Failed to enable two-factor auth." });
    } finally {
      setConfirming(false);
    }
  };

  const disable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setDisabling(true);
    try {
      const res = await fetch("/api/auth/2fa/disable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: disablePassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Failed to disable two-factor auth." });
        return;
      }
      setMessage({ type: "success", text: "Two-factor authentication has been disabled." });
      setEnabled(false);
      setDisablePassword("");
    } catch (err) {
      console.error(err);
      setMessage({ type: "error", text: "Failed to disable two-factor auth." });
    } finally {
      setDisabling(false);
    }
  };

  return (
    <div className="space-y-6 font-sans max-w-2xl">
      <div className="bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl">
        <h1 className="text-2xl font-serif font-bold text-orange-400 flex items-center space-x-2">
          <ShieldCheck className="w-6 h-6 text-orange-400" />
          <span>Two-Factor Authentication</span>
        </h1>
        <p className="text-xs text-zinc-400 font-mono mt-1">
          Require a rotating code from an authenticator app in addition to your password.
        </p>
      </div>

      {message && (
        <div
          className={`text-xs p-3 rounded-xl flex items-center space-x-2 border ${
            message.type === "error"
              ? "bg-rose-950/80 border-rose-500 text-rose-200"
              : "bg-emerald-950/60 border-emerald-500/40 text-emerald-200"
          }`}
        >
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{message.text}</span>
        </div>
      )}

      {loading ? (
        <div className="text-orange-400 text-sm">Loading...</div>
      ) : enabled ? (
        <div className="bg-[#111A33] border border-emerald-500/30 rounded-3xl p-6 space-y-4">
          <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
            <ShieldCheck className="w-5 h-5" />
            <span>Two-factor authentication is enabled on this account.</span>
          </div>

          <form onSubmit={disable2FA} className="space-y-3 pt-2 border-t border-orange-500/10">
            <label className="text-xs text-zinc-400 font-semibold flex items-center space-x-1">
              <ShieldOff className="w-3.5 h-3.5 text-rose-400" />
              <span>Confirm password to disable</span>
            </label>
            <div className="relative">
              <input
                type={showDisablePassword ? "text" : "password"}
                required
                value={disablePassword}
                onChange={(e) => setDisablePassword(e.target.value)}
                placeholder="Current password"
                className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 pr-10 text-xs"
              />
              <button
                type="button"
                onClick={() => setShowDisablePassword((v) => !v)}
                aria-label={showDisablePassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-zinc-500 hover:text-orange-400"
              >
                {showDisablePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button
              type="submit"
              disabled={disabling}
              className="bg-rose-950 hover:bg-rose-900 border border-rose-500/40 text-rose-200 font-bold px-4 py-2.5 rounded-xl text-xs disabled:opacity-50"
            >
              {disabling ? "Disabling..." : "Disable Two-Factor Auth"}
            </button>
          </form>
        </div>
      ) : setupSecret && qrDataUrl ? (
        <div className="bg-[#111A33] border border-orange-500/30 rounded-3xl p-6 space-y-4">
          <p className="text-xs text-zinc-400">
            Scan this QR code with your authenticator app (Google Authenticator, Authy, 1Password, ...),
            then enter the 6-digit code it shows to confirm.
          </p>
          <div className="flex justify-center">
            <img src={qrDataUrl} alt="2FA QR code" className="rounded-xl border border-orange-500/20" />
          </div>
          <div className="text-center text-[11px] text-zinc-500 font-mono break-all">
            Manual entry key: {setupSecret}
          </div>

          <form onSubmit={confirmEnable} className="space-y-3 pt-2 border-t border-orange-500/10">
            <label className="text-xs text-zinc-400 font-semibold flex items-center space-x-1">
              <KeyRound className="w-3.5 h-3.5 text-orange-400" />
              <span>Enter code to confirm</span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              required
              maxLength={6}
              value={confirmCode}
              onChange={(e) => setConfirmCode(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              className="w-full bg-zinc-950 border border-orange-500/30 rounded-xl px-4 py-3 text-lg tracking-[0.5em] text-center text-white placeholder-zinc-600 focus:outline-none focus:border-orange-400 font-mono"
            />
            <div className="flex space-x-2">
              <button
                type="submit"
                disabled={confirming}
                className="flex-1 bg-orange-500 hover:bg-orange-400 text-black font-bold py-2.5 rounded-xl text-xs disabled:opacity-50"
              >
                {confirming ? "Confirming..." : "Confirm & Enable"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSetupSecret(null);
                  setQrDataUrl(null);
                  setConfirmCode("");
                }}
                className="bg-zinc-800 text-zinc-300 px-4 py-2.5 rounded-xl text-xs"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="bg-[#111A33] border border-orange-500/20 rounded-3xl p-6 space-y-3">
          <p className="text-xs text-zinc-400">
            Two-factor authentication is currently off for this account. Turning it on requires a
            code from your phone in addition to your password at every sign-in.
          </p>
          <button
            onClick={startSetup}
            disabled={starting}
            className="bg-orange-500 hover:bg-orange-400 text-black font-bold px-4 py-2.5 rounded-xl text-xs disabled:opacity-50"
          >
            {starting ? "Starting..." : "Set Up Two-Factor Auth"}
          </button>
        </div>
      )}
    </div>
  );
}
