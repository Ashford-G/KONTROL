import { useEffect, useRef, useState, type FormEvent } from "react";
import { Mail, Shield, Users, X, Pencil, UserX, Check } from "lucide-react";
import { supabase } from "./AuthGate";

type Member = {
  id: string;
  user_id: string;
  role: string;
  status: string;
  email: string;
  full_name: string;
  permissions: string[];
};
type Invite = {
  id: string;
  invited_email: string;
  role: string;
  permission_keys: string[];
  status: string;
  expires_at: string;
};

const permissions = [
  ["manage_transactions", "Manage money records & Business Control"],
  ["manage_catalog", "Manage items and resources"],
  ["manage_stock", "Manage stock"],
  ["manage_balances", "Manage debtors and creditors"],
  ["manage_team", "Manage team"],
  ["view_reports", "View reports"],
] as const;

function TeamPanel({ businessId, onClose }: { businessId: string; onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("employee");
  const [selected, setSelected] = useState<string[]>([
    "manage_transactions", "manage_catalog", "manage_stock",
    "manage_balances", "view_reports",
  ]);
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [editing, setEditing] = useState<Member | null>(null);
  const [editPermissions, setEditPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function call(body: Record<string, unknown>) {
    if (!supabase) throw new Error("Supabase is not connected.");
    const { data, error } = await supabase.functions.invoke("team-invitations", { body });
    if (error) throw new Error(error.message || "Team request failed.");
    if (data?.error) throw new Error(data.error);
    return data;
  }

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const data = await call({ action: "list", business_id: businessId });
      setMembers(data.members || []);
      setInvites(data.invitations || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load team.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, [businessId]);

  async function invite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const data = await call({
        action: "invite",
        business_id: businessId,
        email: email.trim(),
        role,
        permissions: selected,
        redirect_to: `${window.location.origin}/?invite=1`,
      });
      setMessage(data.message || "Invitation saved.");
      setEmail("");
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send invitation.");
    } finally {
      setSaving(false);
    }
  }

  async function revoke(id: string) {
    setError("");
    setMessage("");
    try {
      await call({ action: "revoke", business_id: businessId, invitation_id: id });
      setMessage("Invitation revoked.");
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not revoke invitation.");
    }
  }

  function beginEdit(member: Member) {
    setEditing(member);
    setEditPermissions(member.permissions || []);
    setError("");
    setMessage("");
  }

  async function savePermissions() {
    if (!editing) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await call({
        action: "update_permissions",
        business_id: businessId,
        member_user_id: editing.user_id,
        permissions: editPermissions,
      });
      setMessage(`Access updated for ${editing.full_name || editing.email || "team member"}.`);
      setEditing(null);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update permissions.");
    } finally {
      setSaving(false);
    }
  }

  async function removeMember(member: Member) {
    const label = member.full_name || member.email || "this team member";
    if (!window.confirm(`Remove ${label} from this business? Their access will be revoked immediately. Their account and your business records will not be deleted.`)) return;
    setError("");
    setMessage("");
    try {
      await call({ action: "remove_member", business_id: businessId, member_user_id: member.user_id });
      setMessage(`${label} has been removed from this business.`);
      if (editing?.user_id === member.user_id) setEditing(null);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not remove team member.");
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Manage business team" style={{ position: "fixed", inset: 0, zIndex: 1200, background: "#03101f99", display: "grid", placeItems: "center", padding: 14, overflowY: "auto" }}>
      <section style={{ width: "min(760px,100%)", maxHeight: "92vh", overflowY: "auto", background: "#fff", color: "#203542", borderRadius: 16, padding: 22, boxShadow: "0 24px 80px #00111f55" }}>
        <header style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 16 }}>
          <div>
            <span style={{ color: "#0b9b64", fontSize: 10, fontWeight: 800 }}>BUSINESS WORKSPACE</span>
            <h2 style={{ margin: "5px 0", fontSize: 22 }}>Team & invitations</h2>
            <p style={{ margin: 0, color: "#82909a", fontSize: 12 }}>Each person uses their own KONTROL login. Their access applies only to this business.</p>
          </div>
          <button onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>

        {error && <p role="alert" style={{ padding: 10, background: "#fff0ed", color: "#a22", fontSize: 12 }}>{error}</p>}
        {message && <p role="status" style={{ padding: 10, background: "#eaf8f1", color: "#08794e", fontSize: 12 }}>{message}</p>}

        <form onSubmit={invite} style={{ border: "1px solid #e8eef0", borderRadius: 12, padding: 15, marginBottom: 18 }}>
          <h3 style={{ fontSize: 14, display: "flex", gap: 8, alignItems: "center" }}><Mail size={16} /> Invite a teammate</h3>
          <label style={{ display: "block", fontSize: 11, marginBottom: 10 }}>
            Employee email
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="employee@example.com" style={{ display: "block", boxSizing: "border-box", width: "100%", padding: 11, marginTop: 5, border: "1px solid #dfe7e9", borderRadius: 8 }} />
          </label>
          <label style={{ display: "block", fontSize: 11, marginBottom: 10 }}>
            Role
            <select value={role} onChange={e => setRole(e.target.value)} style={{ display: "block", width: "100%", padding: 11, marginTop: 5 }}>
              <option value="employee">Employee</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          <div style={{ fontSize: 11, marginBottom: 7 }}>Permissions for this business</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 6, marginBottom: 13 }}>
            {permissions.map(([key, label]) => (
              <label key={key} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11 }}>
                <input type="checkbox" checked={selected.includes(key)} onChange={() => setSelected(v => v.includes(key) ? v.filter(x => x !== key) : [...v, key])} />
                {label}
              </label>
            ))}
          </div>
          <button type="submit" disabled={saving || !email.trim()} style={{ border: 0, borderRadius: 8, background: "#0b9b64", color: "#fff", padding: "11px 15px", fontWeight: 700 }}>{saving ? "Sending…" : "Send invitation"}</button>
          <p style={{ fontSize: 10, color: "#87949c", lineHeight: 1.5 }}>New employees receive an email invitation and set their own password before entering the workspace. Existing KONTROL users sign in with their existing email and password. Invitations expire after 7 days.</p>
        </form>

        <h3 style={{ fontSize: 14, display: "flex", gap: 8, alignItems: "center" }}><Users size={16} /> Current members</h3>
        {loading ? <p style={{ fontSize: 12, color: "#87949c" }}>Loading team…</p> :
          members.length === 0 ? <p style={{ fontSize: 12, color: "#87949c" }}>No members found.</p> :
          members.map(m => (
            <div key={m.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: 11, borderBottom: "1px solid #edf1f2" }}>
              <div style={{ minWidth: 0 }}>
                <b style={{ fontSize: 12 }}>{m.full_name || m.email || "Team member"}</b>
                <small style={{ display: "block", color: "#87949c", fontSize: 10, overflowWrap: "anywhere" }}>{m.email} · {m.role} · {m.status}</small>
                {m.role !== "owner" && <small style={{ display: "block", color: "#667780", fontSize: 10, marginTop: 4 }}>Access: {(m.permissions || []).length ? permissions.filter(([key]) => (m.permissions || []).includes(key)).map(([, label]) => label).join(", ") : "View records only"}</small>}
              </div>
              {m.role === "owner" ?
                <span style={{ color: "#0b9b64", fontSize: 10, whiteSpace: "nowrap" }}><Shield size={13} /> Owner</span> :
                m.status === "active" ?
                  <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                    <button onClick={() => beginEdit(m)} title="Edit access" style={{ display: "inline-flex", alignItems: "center", gap: 4, border: "1px solid #dfe7e9", background: "#fff", borderRadius: 7, padding: "7px 9px", fontSize: 10 }}><Pencil size={13} /> Access</button>
                    <button onClick={() => void removeMember(m)} title="Remove member" style={{ display: "inline-flex", alignItems: "center", gap: 4, border: "1px solid #f1d9d5", color: "#b34d40", background: "#fff8f7", borderRadius: 7, padding: "7px 9px", fontSize: 10 }}><UserX size={13} /> Remove</button>
                  </div> : <small style={{ color: "#b34d40", fontSize: 10 }}>Suspended</small>}
            </div>
          ))}

        {editing && (
          <section style={{ border: "1px solid #dcebe4", borderRadius: 12, padding: 14, marginTop: 14, background: "#f8fcfa" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
              <div><b style={{ fontSize: 13 }}>Edit access</b><small style={{ display: "block", color: "#82909a", fontSize: 10 }}>{editing.full_name || editing.email}</small></div>
              <button onClick={() => setEditing(null)} aria-label="Close permissions"><X size={16} /></button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 8, margin: "13px 0" }}>
              {permissions.map(([key, label]) => (
                <label key={key} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11 }}>
                  <input type="checkbox" checked={editPermissions.includes(key)} onChange={() => setEditPermissions(v => v.includes(key) ? v.filter(x => x !== key) : [...v, key])} />
                  {label}
                </label>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => void savePermissions()} disabled={saving} style={{ display: "inline-flex", alignItems: "center", gap: 6, border: 0, borderRadius: 8, background: "#0b9b64", color: "#fff", padding: "9px 13px", fontWeight: 700, fontSize: 11 }}><Check size={14} /> {saving ? "Saving…" : "Save permissions"}</button>
              <button onClick={() => setEditing(null)} style={{ border: "1px solid #dfe7e9", borderRadius: 8, background: "#fff", padding: "9px 13px", fontSize: 11 }}>Cancel</button>
            </div>
          </section>
        )}

        <h3 style={{ fontSize: 14, marginTop: 18, display: "flex", gap: 8, alignItems: "center" }}><Mail size={16} /> Pending invitations</h3>
        {invites.filter(i => i.status === "pending").length === 0 ?
          <p style={{ fontSize: 12, color: "#87949c" }}>No pending invitations.</p> :
          invites.filter(i => i.status === "pending").map(i => (
            <div key={i.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: 11, border: "1px solid #edf1f2", borderRadius: 9, marginBottom: 7 }}>
              <div><b style={{ fontSize: 12 }}>{i.invited_email}</b><small style={{ display: "block", color: "#87949c", fontSize: 10 }}>{i.role} · expires {new Date(i.expires_at).toLocaleDateString()}</small></div>
              <button onClick={() => void revoke(i.id)} style={{ border: "1px solid #f1d9d5", color: "#b34d40", background: "#fff8f7", borderRadius: 7, padding: "7px 9px", fontSize: 10 }}>Revoke</button>
            </div>
          ))}
        <button onClick={() => void refresh()} style={{ marginTop: 12, padding: "9px 12px", border: "1px solid #e3eaec", borderRadius: 8, background: "#fff" }}>Refresh team</button>
      </section>
    </div>
  );
}

export function TeamManagementBridge() {
  const [open, setOpen] = useState(false);
  const [businessId, setBusinessId] = useState("");
  const activeRef = useRef(false);
  const dismissedRef = useRef(false);

  useEffect(() => {
    const check = () => {
      const active = Array.from(document.querySelectorAll(".nav-link.active")).some(n => n.textContent?.trim() === "Team");
      const id = localStorage.getItem("ledgerly.activeBusinessId") || "";
      setBusinessId(id);
      if (!active) {
        activeRef.current = false;
        dismissedRef.current = false;
        setOpen(false);
      } else if (!activeRef.current) {
        activeRef.current = true;
        dismissedRef.current = false;
        setOpen(!!id);
      } else if (!dismissedRef.current && id) {
        setOpen(true);
      }
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
    window.addEventListener("storage", check);
    return () => { observer.disconnect(); window.removeEventListener("storage", check); };
  }, []);

  if (!open || !businessId) return null;
  return <TeamPanel businessId={businessId} onClose={() => { dismissedRef.current = true; setOpen(false); }} />;
}
