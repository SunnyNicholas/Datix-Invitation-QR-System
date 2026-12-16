"use client";

import React, { useState, useEffect } from "react";
import { UserCheck, Plus, Shield, Pencil, Eye, EyeOff } from "lucide-react";

export default function StaffPage() {
  const [staffList, setStaffList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState("CHECK_IN_STAFF");
  const [phone, setPhone] = useState("");

  const [editingStaff, setEditingStaff] = useState<any | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editRole, setEditRole] = useState("CHECK_IN_STAFF");
  const [editStatus, setEditStatus] = useState("ACTIVE");
  const [editNewPassword, setEditNewPassword] = useState("");
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const fetchStaff = async () => {
    try {
      const res = await fetch("/api/staff");
      const json = await res.json();
      if (res.ok && json.staff) setStaffList(json.staff);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => setIsAdmin(data?.user?.role === "ADMIN"))
      .catch(() => {});
  }, []);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, username, password, role, phone }),
      });
      if (res.ok) {
        setModalOpen(false);
        setName("");
        setUsername("");
        setPassword("");
        fetchStaff();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openEdit = (s: any) => {
    setEditingStaff(s);
    setEditName(s.name);
    setEditPhone(s.phone || "");
    setEditRole(s.role);
    setEditStatus(s.status);
    setEditNewPassword("");
    setEditError(null);
  };

  const handleUpdateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    setEditSaving(true);
    setEditError(null);
    try {
      const res = await fetch(`/api/staff/${editingStaff.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          phone: editPhone,
          role: editRole,
          status: editStatus,
          newPassword: editNewPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || "Failed to update staff member.");
        return;
      }
      setEditingStaff(null);
      fetchStaff();
    } catch (err) {
      console.error(err);
      setEditError("Failed to update staff member.");
    } finally {
      setEditSaving(false);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#111A33] border border-orange-500/20 p-6 rounded-3xl">
        <div>
          <h1 className="text-2xl font-serif font-bold text-orange-400 flex items-center space-x-2">
            <UserCheck className="w-6 h-6 text-orange-400" />
            <span>Check-in Staff & Roles</span>
          </h1>
          <p className="text-xs text-zinc-400 font-mono mt-1">
            Create and assign entrance staff accounts for scanning QR invitations.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center space-x-2 bg-orange-500 hover:bg-orange-400 text-black px-4 py-2.5 rounded-xl font-bold text-xs transition shadow-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Add Staff Member</span>
          </button>
        )}
      </div>

      <div className="bg-[#111A33] border border-orange-500/20 rounded-3xl overflow-hidden shadow-2xl">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-zinc-950 border-b border-orange-500/20 text-zinc-400 font-mono uppercase">
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Username</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Phone</th>
              <th className="py-3 px-4">Entrance Gate</th>
              <th className="py-3 px-4">Status</th>
              {isAdmin && <th className="py-3 px-4"></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-orange-500/10 text-zinc-200">
            {loading ? (
              <tr>
                <td colSpan={isAdmin ? 7 : 6} className="py-8 text-center text-orange-400">Loading staff...</td>
              </tr>
            ) : (
              staffList.map((s) => (
                <tr key={s.id} className="hover:bg-zinc-900/60 transition">
                  <td className="py-3 px-4 font-bold text-white">{s.name}</td>
                  <td className="py-3 px-4 font-mono text-orange-300">{s.username}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-500/10 text-orange-300 border border-orange-500/20">
                      {s.role}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-zinc-400">{s.phone || "—"}</td>
                  <td className="py-3 px-4 text-zinc-300">{s.entranceName || "Main Entrance"}</td>
                  <td className="py-3 px-4">
                    <span className={`font-bold ${s.status === "ACTIVE" ? "text-emerald-400" : "text-zinc-500"}`}>
                      ● {s.status}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="py-3 px-4">
                      <button
                        onClick={() => openEdit(s)}
                        className="flex items-center space-x-1 text-orange-400 hover:text-orange-300 text-[11px] font-semibold"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#111A33] border border-orange-500/40 rounded-3xl p-6 max-w-md w-full space-y-4">
            <h3 className="font-serif font-bold text-orange-400 text-lg">Create Staff Account</h3>
            <form onSubmit={handleCreateStaff} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
              />
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 pr-10 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-zinc-500 hover:text-orange-400"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <input
                type="text"
                placeholder="Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full bg-zinc-950 border border-orange-500/30 text-orange-300 rounded-xl p-3 text-xs"
              >
                <option value="CHECK_IN_STAFF">CHECK_IN_STAFF</option>
                <option value="ADMIN">ADMIN</option>
                <option value="VIEWER">VIEWER</option>
              </select>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="bg-zinc-800 text-zinc-300 px-4 py-2 rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-orange-500 text-black font-bold px-4 py-2 rounded-xl text-xs"
                >
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingStaff && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#111A33] border border-orange-500/40 rounded-3xl p-6 max-w-md w-full space-y-4">
            <h3 className="font-serif font-bold text-orange-400 text-lg">
              Edit {editingStaff.username}
            </h3>

            {editError && (
              <div className="bg-rose-950/80 border border-rose-500 text-rose-200 text-xs p-3 rounded-xl font-medium">
                {editError}
              </div>
            )}

            <form onSubmit={handleUpdateStaff} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Full Name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
              />
              <input
                type="text"
                placeholder="Phone"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 text-xs"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                  className="w-full bg-zinc-950 border border-orange-500/30 text-orange-300 rounded-xl p-3 text-xs"
                >
                  <option value="CHECK_IN_STAFF">CHECK_IN_STAFF</option>
                  <option value="ADMIN">ADMIN</option>
                  <option value="VIEWER">VIEWER</option>
                </select>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full bg-zinc-950 border border-orange-500/30 text-orange-300 rounded-xl p-3 text-xs"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>
              <div className="relative">
                <input
                  type={showEditPassword ? "text" : "password"}
                  placeholder="Reset Password (leave blank to keep current)"
                  value={editNewPassword}
                  onChange={(e) => setEditNewPassword(e.target.value)}
                  className="w-full bg-zinc-950 border border-orange-500/30 text-white rounded-xl p-3 pr-10 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowEditPassword((v) => !v)}
                  aria-label={showEditPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-zinc-500 hover:text-orange-400"
                >
                  {showEditPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[10px] text-zinc-500">
                Resetting the password forces this account to set a new one on next login.
              </p>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
                  className="bg-zinc-800 text-zinc-300 px-4 py-2 rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="bg-orange-500 text-black font-bold px-4 py-2 rounded-xl text-xs disabled:opacity-50"
                >
                  {editSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
