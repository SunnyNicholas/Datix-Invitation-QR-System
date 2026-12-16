"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, User, ShieldCheck, AlertCircle, Eye, EyeOff, KeyRound } from "lucide-react";
import { DatixLogoMark } from "@/components/DatixLogo";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [awaiting2FA, setAwaiting2FA] = useState(false);
  const [totpCode, setTotpCode] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Please enter both username and password.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setError(data.error || "Login failed.");
      } else if (data.requires2FA) {
        setAwaiting2FA(true);
      } else {
        router.push("/admin");
      }
    } catch (err) {
      console.error("Login error:", err);
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totpCode.replace(/\s+/g, "").length !== 6) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: totpCode }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setError(data.error || "Verification failed.");
      } else {
        router.push("/admin");
      }
    } catch (err) {
      console.error("2FA verify error:", err);
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070B1A] text-orange-50 flex items-center justify-center p-4 font-sans select-none">
      <div className="max-w-md w-full bg-[#111A33] border border-orange-500/30 rounded-3xl p-8 shadow-2xl space-y-6 relative overflow-hidden">
        {/* Top Decorative Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-orange-500/10 border border-orange-500/30 text-orange-400 mb-2">
            <DatixLogoMark className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-serif font-bold text-orange-400 tracking-wider">
            DATIX SOLUTION
          </h1>
          <p className="text-xs text-zinc-400 font-mono tracking-widest uppercase">
            DIGITAL INVITATION & QR MANAGEMENT SYSTEM
          </p>
        </div>

        {error && (
          <div className="bg-rose-950/80 border border-rose-500 text-rose-200 text-xs p-3 rounded-xl flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!awaiting2FA ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs text-zinc-400 font-semibold flex items-center space-x-1">
                <User className="w-3.5 h-3.5 text-orange-400" />
                <span>Username</span>
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. admin or staff1"
                className="w-full bg-zinc-950 border border-orange-500/30 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-orange-400 font-sans"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-zinc-400 font-semibold flex items-center space-x-1">
                <Lock className="w-3.5 h-3.5 text-orange-400" />
                <span>Password</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-zinc-950 border border-orange-500/30 rounded-xl pl-4 pr-11 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-orange-400 font-sans"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-zinc-500 hover:text-orange-400"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-500 hover:bg-orange-400 text-black font-bold py-3.5 rounded-xl text-sm transition shadow-lg flex items-center justify-center space-x-2"
            >
              <ShieldCheck className="w-5 h-5" />
              <span>{loading ? "Authenticating..." : "Sign In to Admin Panel"}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify2FA} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs text-zinc-400 font-semibold flex items-center space-x-1">
                <KeyRound className="w-3.5 h-3.5 text-orange-400" />
                <span>Authenticator Code</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                autoFocus
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="w-full bg-zinc-950 border border-orange-500/30 rounded-xl px-4 py-3 text-lg tracking-[0.5em] text-center text-white placeholder-zinc-600 focus:outline-none focus:border-orange-400 font-mono"
              />
              <p className="text-[11px] text-zinc-500 pt-1">
                Enter the 6-digit code from your authenticator app.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-500 hover:bg-orange-400 text-black font-bold py-3.5 rounded-xl text-sm transition shadow-lg flex items-center justify-center space-x-2"
            >
              <ShieldCheck className="w-5 h-5" />
              <span>{loading ? "Verifying..." : "Verify & Continue"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAwaiting2FA(false);
                setTotpCode("");
                setError(null);
              }}
              className="w-full text-center text-xs text-zinc-500 hover:text-orange-400"
            >
              Back to sign in
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
