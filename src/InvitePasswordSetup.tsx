import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, LockKeyhole, ShieldCheck } from "lucide-react";
import { supabase } from "./AuthGate";

export default function InvitePasswordSetup() {
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const client = supabase;
    if (!client || new URLSearchParams(window.location.search).get("invite") !== "1") return;
    let alive = true;
    const revealIfSignedIn = async () => {
      const { data } = await client.auth.getSession();
      if (alive && data.session) setVisible(true);
    };
    void revealIfSignedIn();
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      if (alive && session) setVisible(true);
    });
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password.length < 8) return setError("Use at least 8 characters for your password.");
    if (password !== confirm) return setError("The passwords do not match.");
    const client = supabase;
    if (!client) return setError("Supabase is not connected.");
    setBusy(true);
    try {
      const { error: updateError } = await client.auth.updateUser({ password });
      if (updateError) throw updateError;
      window.history.replaceState({}, document.title, window.location.pathname);
      setReady(true);
      setPassword("");
      setConfirm("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not set your password. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!visible) return null;

  return (
    <div role="dialog" aria-modal="true" aria-label="Set your LEDGERLY password" style={{ position: "fixed", inset: 0, zIndex: 2000, display: "grid", placeItems: "center", padding: 18, background: "#07151dcc" }}>
      <section style={{ width: "min(420px,100%)", background: "#fff", color: "#203542", borderRadius: 18, padding: 24, boxShadow: "0 24px 80px #00111f66" }}>
        <div style={{ width: 42, height: 42, display: "grid", placeItems: "center", borderRadius: 12, background: "#eaf8f1", color: "#0b9b64" }}><ShieldCheck size={22} /></div>
        {ready ? (
          <>
            <h2 style={{ margin: "16px 0 7px", fontSize: 22 }}>Your password is ready</h2>
            <p style={{ color: "#71818a", fontSize: 13, lineHeight: 1.6 }}>Your personal LEDGERLY login has been set up. You can now continue to the business workspace you were invited to.</p>
            <button onClick={() => setVisible(false)} style={{ width: "100%", marginTop: 10, padding: 13, border: 0, borderRadius: 10, background: "#0b9b64", color: "#fff", fontWeight: 700 }}>Continue to workspace</button>
          </>
        ) : (
          <>
            <h2 style={{ margin: "16px 0 7px", fontSize: 22 }}>Create your employee password</h2>
            <p style={{ color: "#71818a", fontSize: 13, lineHeight: 1.6 }}>This is your own LEDGERLY account. Choose a password you will use whenever you log in. You do not need the business owner's password.</p>
            <form onSubmit={submit}>
              <label style={{ display: "block", marginTop: 13, fontSize: 12, fontWeight: 600 }}>New password
                <span style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6, padding: "0 11px", border: "1px solid #dfe7e9", borderRadius: 9 }}><LockKeyhole size={16} /><input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" style={{ width: "100%", padding: 12, border: 0, outline: 0 }} /></span>
              </label>
              <label style={{ display: "block", marginTop: 12, fontSize: 12, fontWeight: 600 }}>Confirm password
                <span style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6, padding: "0 11px", border: "1px solid #dfe7e9", borderRadius: 9 }}><LockKeyhole size={16} /><input type="password" autoComplete="new-password" minLength={8} required value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Enter it again" style={{ width: "100%", padding: 12, border: 0, outline: 0 }} /></span>
              </label>
              {error && <p role="alert" style={{ color: "#b42318", background: "#fff0ed", padding: 10, borderRadius: 8, fontSize: 12 }}>{error}</p>}
              <button type="submit" disabled={busy} style={{ width: "100%", marginTop: 16, padding: 13, border: 0, borderRadius: 10, background: "#0b9b64", color: "#fff", fontWeight: 700 }}>{busy ? "Saving password…" : "Set my password"}</button>
            </form>
            <p style={{ display: "flex", alignItems: "center", gap: 6, color: "#82909a", fontSize: 10, marginTop: 13 }}><CheckCircle2 size={13} /> Your login belongs to you, not the business owner.</p>
          </>
        )}
      </section>
    </div>
  );
}
