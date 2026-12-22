import { useEffect, useState, type FormEvent } from "react";
import { ChevronDown, Plus, X, BriefcaseBusiness, Check } from "lucide-react";
import { supabase } from "./AuthGate";
import { businessTypes, OTHER_BUSINESS_TYPE, MAX_BUSINESS_TYPE_LENGTH, resolveBusinessType } from "./businessType";

type Business = { id: string; name: string; business_type: string; currency: string };
type Props = { businessName: string; businessType: string; currency: string; onSelect: (business: Business) => void };
const fieldStyle = {display:"block",boxSizing:"border-box",width:"100%",padding:12,marginTop:6,border:"1px solid #d9e2e2",borderRadius:11,background:"#fff",color:"#172a2b",fontSize:14} as const;

export default function BusinessSelector({ businessName, businessType, currency, onSelect }: Props) {
  const [businesses,setBusinesses] = useState<Business[]>([]);
  const [activeId,setActiveId] = useState("");
  const [open,setOpen] = useState(false);
  const [creating,setCreating] = useState(false);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [name,setName] = useState("");
  const [type,setType] = useState("Retail & shop");
  const [customType,setCustomType] = useState("");
  const isOther = type === OTHER_BUSINESS_TYPE;
  const resolvedType = resolveBusinessType(type, customType);
  const [newCurrency,setNewCurrency] = useState(currency || "USD");
  const [error,setError] = useState("");

  async function remember(id:string) {
    if (!supabase) throw new Error("Supabase is not connected.");
    const {data:auth,error:authError} = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!auth.user) throw new Error("Please sign in again.");
    const {error:profileError} = await supabase.from("profiles").update({active_business_id:id}).eq("id",auth.user.id);
    if (profileError) throw profileError;
    localStorage.setItem("ledgerly.activeBusinessId",id);
  }

  async function loadBusinesses() {
    if (!supabase) { setError("Supabase is not connected. Check Vercel environment variables."); setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const {error:inviteError} = await supabase.functions.invoke("team-invitations",{body:{action:"accept"}});
      if (inviteError) throw inviteError;
      const {data,error:loadError} = await supabase.from("businesses").select("id,name,business_type,currency").order("created_at",{ascending:true});
      if (loadError) throw loadError;
      const rows = (data || []) as Business[];
      setBusinesses(rows);
      const {data:auth,error:authError} = await supabase.auth.getUser();
      if (authError) throw authError;
      let preferred = "";
      if (auth.user) {
        const {data:profile,error:profileError} = await supabase.from("profiles").select("active_business_id").eq("id",auth.user.id).maybeSingle();
        if (profileError) throw profileError;
        preferred = profile?.active_business_id || "";
      }
      const fallback = localStorage.getItem("ledgerly.activeBusinessId") || "";
      const chosen = rows.find(b=>b.id===preferred) || rows.find(b=>b.id===fallback) || rows[0];
      if (chosen) { setActiveId(chosen.id); await remember(chosen.id); onSelect(chosen); setCreating(false); }
      else { setActiveId(""); setCreating(true); }
    } catch(e) { setError(e instanceof Error ? e.message : "Unable to load business workspaces."); }
    finally { setLoading(false); }
  }
  useEffect(()=>{void loadBusinesses();},[]);

  async function choose(b:Business) {
    try { await remember(b.id); setActiveId(b.id); onSelect(b); setOpen(false); setError(""); }
    catch(e) { setError(e instanceof Error ? e.message : "Could not save selected workspace."); }
  }

  async function createBusiness(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!supabase || !name.trim()) return;
    if (resolvedType.error) { setError(resolvedType.error); return; }
    setSaving(true); setError("");
    try {
      const {data,error:createError} = await supabase.rpc("create_business",{p_name:name.trim(),p_business_type:resolvedType.value,p_currency:newCurrency}).single();
      if (createError) throw createError;
      const created = data as Business;
      setBusinesses(current=>[...current,created]); await choose(created); setName(""); setCustomType(""); setType("Retail & shop"); setCreating(false);
    } catch(e) { setError(e instanceof Error ? e.message : "Could not create business."); }
    finally { setSaving(false); }
  }

  return <div style={{position:"relative",margin:"12px 14px 18px"}}>
    <button type="button" onClick={()=>{if(businesses.length)setOpen(v=>!v);}} disabled={loading||!businesses.length}
      style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"11px 10px",border:"1px solid rgba(255,255,255,.12)",borderRadius:12,background:"rgba(255,255,255,.055)",color:"inherit",textAlign:"left",cursor:"pointer"}}>
      <span style={{width:34,height:34,borderRadius:10,display:"grid",placeItems:"center",background:"rgba(31,190,128,.16)",color:"#35d49a"}}><BriefcaseBusiness size={17}/></span>
      <span style={{minWidth:0,flex:1}}><strong style={{display:"block",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontSize:13}}>{loading?"Loading businesses…":businessName}</strong><small style={{display:"block",opacity:.68,fontSize:11,marginTop:3}}>{loading?"Please wait":businessType}</small></span><ChevronDown size={15}/>
    </button>
    {open&&<div style={{position:"absolute",zIndex:50,top:"calc(100% + 8px)",left:0,right:0,padding:7,borderRadius:12,background:"#142a2a",border:"1px solid rgba(255,255,255,.14)",boxShadow:"0 16px 40px rgba(0,0,0,.3)"}}>
      {businesses.map(b=><button key={b.id} type="button" onClick={()=>void choose(b)} style={{display:"flex",width:"100%",alignItems:"center",gap:8,padding:10,border:0,borderRadius:8,background:b.id===activeId?"rgba(31,190,128,.15)":"transparent",color:"white",textAlign:"left",cursor:"pointer"}}><span style={{flex:1}}><strong style={{display:"block",fontSize:12}}>{b.name}</strong><small style={{opacity:.65,fontSize:10}}>{b.business_type} · {b.currency}</small></span>{b.id===activeId&&<Check size={15} color="#35d49a"/>}</button>)}
      <button type="button" onClick={()=>{setOpen(false);setCreating(true);}} style={{display:"flex",alignItems:"center",gap:8,width:"100%",padding:10,marginTop:4,border:0,borderTop:"1px solid rgba(255,255,255,.12)",background:"transparent",color:"#54dca9",textAlign:"left"}}><Plus size={15}/> Add another business</button>
    </div>}
    {error&&<p role="alert" style={{color:"#ffb5a9",fontSize:11,margin:"8px 2px"}}>{error}</p>}
    {creating&&<div style={{position:"fixed",inset:0,zIndex:1000,display:"grid",placeItems:"center",padding:18,background:"rgba(4,14,16,.72)"}}>
      <form onSubmit={createBusiness} style={{width:"min(440px,100%)",padding:24,borderRadius:18,background:"#fff",color:"#172a2b"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}><div><span style={{fontSize:10,color:"#169b6a",fontWeight:700}}>NEW WORKSPACE</span><h2 style={{margin:"5px 0 0",fontSize:22}}>Create a business</h2></div>{businesses.length>0&&<button type="button" onClick={()=>setCreating(false)} aria-label="Close"><X size={20}/></button>}</div>
        <label style={{display:"block",fontSize:12,marginBottom:12}}>Business name<input autoFocus required value={name} onChange={e=>setName(e.target.value)} style={fieldStyle}/></label>
        <label style={{display:"block",fontSize:12,marginBottom:12}}>Business type<select value={type} onChange={e=>{setType(e.target.value);setError("");}} style={fieldStyle}>{businessTypes.map(v=><option key={v}>{v}</option>)}</select></label>
        {isOther&&<label style={{display:"block",fontSize:12,marginBottom:12}}>Type your business type<input autoFocus required maxLength={MAX_BUSINESS_TYPE_LENGTH} placeholder="e.g. Car wash, Bakery, Tailoring" value={customType} onChange={e=>{setCustomType(e.target.value);setError("");}} style={fieldStyle}/><small style={{display:"block",marginTop:5,color:"#7b8a94",fontSize:11}}>Not on the list? Write it in your own words.</small></label>}
        <label style={{display:"block",fontSize:12,marginBottom:16}}>Main currency<select value={newCurrency} onChange={e=>setNewCurrency(e.target.value)} style={fieldStyle}><option value="USD">USD · US Dollar</option><option value="ZWG">ZiG · Zimbabwe Gold</option><option value="ZAR">ZAR · South African Rand</option></select></label>
        {error&&<p role="alert" style={{color:"#b42318",fontSize:12}}>{error}</p>}
        <button type="submit" disabled={saving||!name.trim()||(isOther&&!customType.trim())} style={{width:"100%",padding:13,border:0,borderRadius:10,background:"#109b69",color:"#fff",fontWeight:700}}>{saving?"Creating…":"Create business"}</button>
      </form>
    </div>}
  </div>;
}
