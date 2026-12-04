import React, { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@supabase/supabase-js";
import type { Session } from "@supabase/supabase-js";
import {
  ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck
} from "lucide-react";
import "./auth.css";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      }
    })
  : null;

type Mode = "signin" | "signup" | "forgot" | "update";

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>("signin");
  const [isRecovery, setIsRecovery] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === "PASSWORD_RECOVERY") {
        setIsRecovery(true);
        setMode("update");
        setMessage("Choose a new password for your KONTROL account.");
        setError("");
      } else if (event === "SIGNED_OUT") {
        setIsRecovery(false);
        setMode("signin");
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!supabase) return;

    if ((mode === "signup" || mode === "update") && password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }

    if ((mode === "signup" || mode === "update") && password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setBusy(true);

    try {
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: window.location.origin
          }
        });

        if (authError) throw authError;

        if (data.session) {
          setMessage("Your account is ready. Welcome to KONTROL.");
        } else {
          setMessage("We’ve sent a confirmation link to your email. Open it to verify your address, then return here to sign in.");
        }
      } else if (mode === "signin") {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });
        if (authError) throw authError;
      } else if (mode === "forgot") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          { redirectTo: window.location.origin }
        );
        if (authError) throw authError;
        setMessage("If an account exists for that email, a password-reset link has been sent.");
      } else {
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;

        setIsRecovery(false);
        setMode("signin");
        setPassword("");
        setConfirmPassword("");
        setMessage("Your password has been updated. You can now sign in.");
        await supabase.auth.signOut();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="auth-loading">
        <div className="auth-loader-3d" aria-hidden="true">
          <span className="auth-cube-face front" />
          <span className="auth-cube-face back" />
          <span className="auth-cube-face right" />
          <span className="auth-cube-face left" />
          <span className="auth-cube-face top" />
          <span className="auth-cube-face bottom" />
        </div>
        <span>Preparing your workspace…</span>
      </div>
    );
  }

  if (!supabase) {
    return (
      <div className="auth-config">
        <div className="auth-config-card">
          <BrandMark />
          <h1>Connect KONTROL to its database</h1>
          <p>Add the two public Supabase environment variables to your Vercel project, then redeploy.</p>
          <code>VITE_SUPABASE_URL</code>
          <code>VITE_SUPABASE_ANON_KEY</code>
          <small>Use the project URL and publishable/anon key from KONTROL’s Supabase API settings. Never use a service-role key in the browser.</small>
        </div>
      </div>
    );
  }

  if (session && !isRecovery) {
    return (
      <>
        {children}
        <button className="auth-signout" onClick={() => supabase.auth.signOut()}>
          Sign out
        </button>
      </>
    );
  }

  const title =
    mode === "signup" ? "Create your account" :
    mode === "forgot" ? "Reset your password" :
    mode === "update" ? "Choose a new password" :
    "Welcome back";

  const subtitle =
    mode === "signup" ? "Start bringing your business into focus." :
    mode === "forgot" ? "We’ll email you a secure reset link." :
    mode === "update" ? "Choose a strong password for your account." :
    "Sign in to see how your business is doing.";

  return (
    <main className="auth-page">
      <section className="auth-visual">
        {/* 3D Animated Ambient Scene */}
        <div className="auth-3d-scene" aria-hidden="true">
          <div className="auth-3d-grid" />
          <div className="auth-orb auth-orb-1" />
          <div className="auth-orb auth-orb-2" />
          <div className="auth-orbit-ring ring-1" />
          <div className="auth-orbit-ring ring-2" />
          <div className="auth-prism-stage">
            <div className="auth-prism">
              <span className="prism-face pf-front" />
              <span className="prism-face pf-back" />
              <span className="prism-face pf-right" />
              <span className="prism-face pf-left" />
              <span className="prism-face pf-top" />
              <span className="prism-face pf-bottom" />
            </div>
          </div>
        </div>

        <div className="auth-visual-top">
          <BrandMark />
          <span className="auth-secure"><ShieldCheck size={15} /> PRIVATE BUSINESS WORKSPACE</span>
        </div>

        <div className="auth-visual-copy">
          <span className="auth-kicker">CLARITY FOR EVERY BUSINESS</span>
          <h1>Know your numbers.<br /><em>Own your next move.</em></h1>
          <p>One clear place to track money, manage daily operations and make confident business decisions.</p>

          <div className="auth-preview-perspective">
            <div className="auth-preview">
              <div className="preview-head">
                <span>YOUR BUSINESS AT A GLANCE</span>
                <i>YOUR WORKSPACE</i>
              </div>
              <div className="preview-metrics">
                <div className="preview-metric-tile">
                  <small>MONEY IN</small>
                  <b>Clear records</b>
                  <span>Every payment accounted for</span>
                </div>
                <div className="preview-metric-tile">
                  <small>MONEY OUT</small>
                  <b>Under control</b>
                  <span>Know where costs go</span>
                </div>
              </div>
              <div className="preview-line">
                {Array.from({ length: 10 }, (_, i) => <span key={i} />)}
              </div>
              <div className="preview-foot">
                <span><i className="preview-dot" /> Your records stay yours</span>
                <span>TRACK · MANAGE · GROW</span>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-visual-bottom">
          <span>Built for the way business really works.</span>
          <span>KONTROL © 2026</span>
        </div>
      </section>

      <section className="auth-form-side">
        <div className="auth-form-bg-glow" aria-hidden="true" />
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><BrandMark /></div>

          <div className="auth-form-heading">
            <span className="auth-kicker">YOUR BUSINESS, IN FOCUS</span>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>

          <form onSubmit={submit} className="auth-form">
            {mode === "signup" && (
              <label>
                Your name
                <div className="auth-input">
                  <input
                    autoComplete="name"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    placeholder="Your full name"
                    required
                  />
                </div>
              </label>
            )}

            {mode !== "update" && (
              <label>
                Email address
                <div className="auth-input">
                  <Mail size={17} />
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </label>
            )}

            {mode !== "forgot" && (
              <label>
                Password
                <div className="auth-input">
                  <LockKeyhole size={17} />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder={mode === "signin" ? "Enter your password" : "At least 8 characters"}
                    minLength={8}
                    required
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label="Toggle password visibility">
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </label>
            )}

            {(mode === "signup" || mode === "update") && (
              <label>
                Confirm password
                <div className="auth-input">
                  <LockKeyhole size={17} />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Enter your password again"
                    minLength={8}
                    required
                  />
                </div>
              </label>
            )}

            {mode === "signin" && (
              <button
                type="button"
                className="auth-forgot"
                onClick={() => { setMode("forgot"); setError(""); setMessage(""); }}
              >
                Forgot password?
              </button>
            )}

            {error && <div className="auth-alert error">{error}</div>}
            {message && <div className="auth-alert success"><CheckCircle2 size={17} />{message}</div>}

            <button className="auth-submit" type="submit" disabled={busy}>
              {busy ? "Please wait…" :
                mode === "signup" ? "Create account" :
                mode === "forgot" ? "Send reset link" :
                mode === "update" ? "Update password" : "Sign in"}
              <ArrowRight size={17} />
            </button>
          </form>

          <div className="auth-switch">
            {mode === "signin" ? (
              <>New to KONTROL? <button onClick={() => { setMode("signup"); setError(""); setMessage(""); }}>Create an account</button></>
            ) : mode === "signup" ? (
              <>Already have an account? <button onClick={() => { setMode("signin"); setError(""); setMessage(""); }}>Sign in</button></>
            ) : (
              <button onClick={() => { setMode("signin"); setError(""); setMessage(""); }}>Back to sign in</button>
            )}
          </div>

          <p className="auth-legal"><ShieldCheck size={14} /> Your business information is protected by account-level access controls.</p>
        </div>
      </section>
    </main>
  );
}

function BrandMark() {
  return (
    <div className="auth-brand">
      <img src="/brand/kontrol-mark.svg" alt="" />
      <span>KONTROL</span>
    </div>
  );
}
