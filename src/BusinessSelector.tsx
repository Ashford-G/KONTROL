import { useEffect, useState, type FormEvent } from "react";
import { ChevronDown, Plus, X, BriefcaseBusiness, Check } from "lucide-react";
import { supabase } from "./AuthGate";

type Business = {
  id: string;
  name: string;
  business_type: string;
  currency: string;
};

type Props = {
  businessName: string;
  businessType: string;
  currency: string;
  onSelect: (business: Business) => void;
};

const businessTypes = [
  "Retail & shop", "Restaurant / food service", "Salon / barber",
  "Wholesale / distribution", "Trades & repair", "Professional services",
  "Freelancer / consultant", "Agriculture / farming", "Manufacturing",
  "Transport / logistics", "Other business"
];

export default function BusinessSelector({
  businessName, businessType, currency, onSelect
}: Props) {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [activeId, setActiveId] = useState(localStorage.getItem("ledgerly.activeBusinessId") || "");
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState("Retail & shop");
  const [newCurrency, setNewCurrency] = useState(currency || "USD");
  const [error, setError] = useState("");

  async function loadBusinesses() {
    if (!supabase) {
      setError("LEDGERLY is not connected to Supabase. Check the Vercel environment variables.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    const { data, error: loadError } = await supabase
      .from("businesses")
      .select("id, name, business_type, currency")
      .order("created_at", { ascending: true });

    if (loadError) {
      setError(loadError.message);
      setLoading(false);
      return;
    }

    const rows = (data || []) as Business[];
    setBusinesses(rows);
    const stored = rows.find(item => item.id === activeId);
    const chosen = stored || rows[0];

    if (chosen) {
      setActiveId(chosen.id);
      localStorage.setItem("ledgerly.activeBusinessId", chosen.id);
      onSelect(chosen);
      setCreating(false);
    } else {
      setCreating(true);
    }
    setLoading(false);
  }

  useEffect(() => { void loadBusinesses(); }, []);

  function choose(business: Business) {
    setActiveId(business.id);
    localStorage.setItem("ledgerly.activeBusinessId", business.id);
    onSelect(business);
    setOpen(false);
  }

  async function createBusiness(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !name.trim()) return;
    setSaving(true);
    setError("");

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      setError(userError?.message || "Please sign in again.");
      setSaving(false);
      return;
    }

    const { data, error: insertError } = await supabase
      .from("businesses")
      .insert({
        owner_id: userData.user.id,
        name: name.trim(),
        business_type: type,
        currency: newCurrency,
        country_code: "ZW",
        timezone: "Africa/Harare"
      })
      .select("id, name, business_type, currency")
      .single();

    if (insertError) {
      setError(insertError.message);
      setSaving(false);
      return;
    }

    const created = data as Business;
    setBusinesses(current => [...current, created]);
    choose(created);
    setName("");
    setCreating(false);
    setSaving(false);
  }

  return (
    <div style={{ position: "relative", margin: "12px 14px 18px" }}>
      <button
        type="button"
        onClick={() => { if (businesses.length) setOpen(value => !value); }}
        disabled={loading || businesses.length === 0}
        aria-label="Select business"
        style={{
          display: "flex", alignItems: "center", gap: 10, width: "100%",
          padding: "11px 10px", border: "1px solid rgba(255,255,255,.12)",
          borderRadius: 12, background: "rgba(255,255,255,.055)",
          color: "inherit", textAlign: "left", cursor: "pointer"
        }}
      >
        <span style={{
          width: 34, height: 34, borderRadius: 10, display: "grid",
          placeItems: "center", flexShrink: 0, background: "rgba(31,190,128,.16)",
          color: "#35d49a"
        }}><BriefcaseBusiness size={17} /></span>
        <span style={{ minWidth: 0, flex: 1 }}>
          <strong style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13 }}>
            {loading ? "Loading businesses…" : businessName}
          </strong>
          <small style={{ display: "block", opacity: .68, fontSize: 11, marginTop: 3 }}>
            {loading ? "Please wait" : businessType}
          </small>
        </span>
        <ChevronDown size={15} />
      </button>

      {open && (
        <div style={{
          position: "absolute", zIndex: 50, top: "calc(100% + 8px)", left: 0,
          right: 0, padding: 7, borderRadius: 12, background: "#142a2a",
          border: "1px solid rgba(255,255,255,.14)", boxShadow: "0 16px 40px rgba(0,0,0,.3)"
        }}>
          {businesses.map(business => (
            <button key={business.id} type="button" onClick={() => choose(business)}
              style={{
                display: "flex", width: "100%", alignItems: "center", gap: 8,
                padding: "10px", border: 0, borderRadius: 8,
                background: business.id === activeId ? "rgba(31,190,128,.15)" : "transparent",
                color: "white", textAlign: "left", cursor: "pointer"
              }}>
              <span style={{ flex: 1 }}>
                <strong style={{ display: "block", fontSize: 12 }}>{business.name}</strong>
                <small style={{ opacity: .65, fontSize: 10 }}>{business.business_type} · {business.currency}</small>
              </span>
              {business.id === activeId && <Check size={15} color="#35d49a" />}
            </button>
          ))}
          <button type="button" onClick={() => { setOpen(false); setCreating(true); }}
            style={{
              display: "flex", alignItems: "center", gap: 8, width: "100%",
              padding: "10px", marginTop: 4, border: 0, borderTop: "1px solid rgba(255,255,255,.12)",
              background: "transparent", color: "#54dca9", textAlign: "left", cursor: "pointer"
            }}>
            <Plus size={15} /> Add another business
          </button>
        </div>
      )}

      {error && (
        <p role="alert" style={{ color: "#ffb5a9", fontSize: 11, margin: "8px 2px" }}>{error}</p>
      )}

      {creating && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 1000, display: "grid",
          placeItems: "center", padding: 18, background: "rgba(4,14,16,.72)"
        }}>
          <form onSubmit={createBusiness} style={{
            width: "min(440px, 100%)", padding: 24, borderRadius: 18,
            background: "#fff", color: "#172a2b", boxShadow: "0 24px 80px rgba(0,0,0,.35)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <div>
                <span style={{ fontSize: 10, letterSpacing: 1.5, color: "#169b6a", fontWeight: 700 }}>NEW WORKSPACE</span>
                <h2 style={{ margin: "5px 0 0", fontSize: 22 }}>Create a business</h2>
              </div>
              {businesses.length > 0 && <button type="button" onClick={() => setCreating(false)} aria-label="Close" style={{ border: 0, background: "transparent", cursor: "pointer" }}><X size={20}/></button>}
            </div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 12 }}>
              Business name
              <input autoFocus required value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Greenfield Stores"
                style={{ display: "block", boxSizing: "border-box", width: "100%", padding: 12, marginTop: 6, border: "1px solid #d9e2e2", borderRadius: 9, font: "inherit" }} />
            </label>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 12 }}>
              Business type
              <select value={type} onChange={e => setType(e.target.value)}
                style={{ display: "block", boxSizing: "border-box", width: "100%", padding: 12, marginTop: 6, border: "1px solid #d9e2e2", borderRadius: 9, background: "#fff", font: "inherit" }}>
                {businessTypes.map(item => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 16 }}>
              Main currency
              <select value={newCurrency} onChange={e => setNewCurrency(e.target.value)}
                style={{ display: "block", boxSizing: "border-box", width: "100%", padding: 12, marginTop: 6, border: "1px solid #d9e2e2", borderRadius: 9, background: "#fff", font: "inherit" }}>
                <option value="USD">USD · US Dollar</option>
                <option value="ZWG">ZiG · Zimbabwe Gold</option>
                <option value="ZAR">ZAR · South African Rand</option>
              </select>
            </label>
            {error && <p role="alert" style={{ color: "#b42318", fontSize: 12 }}>{error}</p>}
            <button type="submit" disabled={saving || !name.trim()} style={{
              width: "100%", padding: 13, border: 0, borderRadius: 10,
              background: "#109b69", color: "#fff", fontWeight: 700,
              cursor: saving ? "wait" : "pointer", opacity: saving ? .7 : 1
            }}>{saving ? "Creating…" : "Create business"}</button>
            {businesses.length === 0 && <p style={{ color: "#687777", fontSize: 11, textAlign: "center", margin: "12px 0 0" }}>Create your first business workspace to continue.</p>}
          </form>
        </div>
      )}
    </div>
  );
}
