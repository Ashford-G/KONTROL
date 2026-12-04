import { useEffect, useState, type CSSProperties } from "react";
import { supabase } from "./AuthGate";

type Usage = {
  plan: string; status: string; end: string | null;
  resources: number; debtors: number; creditors: number;
  workers: number; pending: number;
};
const LIMITS = { resources: 15, debtors: 7, creditors: 7, workers: 3 };
const styles: Record<string, CSSProperties> = {
  overlay: { position:"fixed", inset:0, zIndex:1500, background:"#06131dcc",
    display:"grid", placeItems:"center", padding:14, overflowY:"auto" },
  modal: { width:"min(620px,100%)", maxHeight:"92vh", overflowY:"auto",
    background:"#fff", color:"#203542", borderRadius:18, padding:22,
    boxShadow:"0 24px 80px #00111f66" },
  close: { border:"1px solid #e4ebed", background:"#fff", borderRadius:8,
    padding:"7px 10px", cursor:"pointer" },
  card: { border:"1px solid #e7edef", borderRadius:12, padding:14 },
};

export default function SubscriptionManagementBridge() {
  const [open,setOpen] = useState(false);
  const [businessId,setBusinessId] = useState("");
  const [usage,setUsage] = useState<Usage|null>(null);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");

  useEffect(() => {
    const install = () => {
      const settings = Array.from(document.querySelectorAll<HTMLButtonElement>(".nav-link"))
        .find(node => node.textContent?.trim() === "Settings");
      if (settings && !document.getElementById("kontrol-subscription-nav")) {
        const button = document.createElement("button");
        button.id = "kontrol-subscription-nav";
        button.className = "nav-link";
        button.type = "button";
        button.innerHTML = '<span style="font-size:15px;font-weight:800;width:18px;text-align:center">$</span><span>Plan & billing</span>';
        button.addEventListener("click", () => {
          setBusinessId(localStorage.getItem("ledgerly.activeBusinessId") || "");
          setOpen(true);
        });
        settings.after(button);
      }
    };
    install();
    const observer = new MutationObserver(install);
    observer.observe(document.body,{subtree:true,childList:true});
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open || !businessId || !supabase) return;
    let alive = true;
    const load = async () => {
      setLoading(true); setError("");
      try {
        const [s,r,d,c,m,i] = await Promise.all([
          supabase!.from("business_subscriptions").select("plan,status,current_period_end").eq("business_id",businessId).maybeSingle(),
          supabase!.from("catalog_items").select("id",{count:"exact",head:true}).eq("business_id",businessId).eq("active",true),
          supabase!.from("business_balances").select("id",{count:"exact",head:true}).eq("business_id",businessId).eq("direction","they_owe_us"),
          supabase!.from("business_balances").select("id",{count:"exact",head:true}).eq("business_id",businessId).eq("direction","we_owe_them"),
          supabase!.from("business_members").select("id",{count:"exact",head:true}).eq("business_id",businessId).eq("status","active").neq("role","owner"),
          supabase!.from("business_invitations").select("id",{count:"exact",head:true}).eq("business_id",businessId).eq("status","pending").gt("expires_at",new Date().toISOString())
        ]);
        for (const result of [s,r,d,c,m,i]) if (result.error) throw result.error;
        if (alive) setUsage({
          plan:s.data?.plan || "free", status:s.data?.status || "active",
          end:s.data?.current_period_end || null, resources:r.count || 0,
          debtors:d.count || 0, creditors:c.count || 0,
          workers:m.count || 0, pending:i.count || 0
        });
      } catch (cause) {
        if (alive) setError(cause instanceof Error ? cause.message : "Could not load subscription details.");
      } finally { if (alive) setLoading(false); }
    };
    void load();
    return () => { alive = false; };
  },[open,businessId]);

  if (!open) return null;
  const pro = usage?.plan === "pro" && usage.status === "active" &&
    (!usage.end || new Date(usage.end) > new Date());
  const row = (label:string,value:number,limit:number) => (
    <div key={label} style={{display:"flex",justifyContent:"space-between",gap:10,
      padding:"10px 0",borderBottom:"1px solid #edf1f2",fontSize:13}}>
      <span>{label}</span><b>{value} / {pro ? "Unlimited" : limit}</b>
    </div>
  );

  return <div style={styles.overlay} onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false);}}>
    <section role="dialog" aria-modal="true" aria-label="KONTROL plan and billing" style={styles.modal}>
      <header style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"flex-start"}}>
        <div><span style={{fontSize:10,fontWeight:800,color:"#0b9b64",letterSpacing:1}}>KONTROL ACCOUNT</span>
          <h2 style={{margin:"5px 0",fontSize:23}}>Plan & billing</h2>
          <p style={{margin:0,color:"#778791",fontSize:12}}>Your subscription and usage belong to this business workspace.</p>
        </div>
        <button style={styles.close} onClick={()=>setOpen(false)}>Close</button>
      </header>
      {loading ? <p style={{padding:18,color:"#71818a"}}>Checking your plan…</p> :
       error ? <p role="alert" style={{padding:12,background:"#fff0ed",color:"#a22",borderRadius:9}}>{error}</p> :
       usage && <>
        <div style={{...styles.card,marginTop:18,background:pro?"#effaf4":"#f7fafb",borderColor:pro?"#ccebd9":"#e7edef"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12}}>
            <div><small style={{color:"#71818a",fontWeight:700}}>CURRENT PLAN</small>
              <h3 style={{margin:"4px 0",fontSize:22}}>{pro?"KONTROL Pro":"KONTROL Free"}</h3>
              <p style={{margin:0,color:"#71818a",fontSize:12}}>{pro?"Pro access is active for this business.":"Free forever. Upgrade only when your business needs more room."}</p>
            </div>
            <strong style={{fontSize:22}}>{pro?"$3":"$0"}<small style={{fontSize:11,color:"#71818a"}}>/month</small></strong>
          </div>
          {usage.end && <p style={{fontSize:11,color:"#71818a",marginBottom:0}}>Current period ends {new Date(usage.end).toLocaleDateString()}.</p>}
        </div>
        <div style={{...styles.card,marginTop:12}}>
          <h3 style={{margin:"0 0 4px",fontSize:14}}>Your usage</h3>
          {row("Active resources",usage.resources,LIMITS.resources)}
          {row("Debtor records",usage.debtors,LIMITS.debtors)}
          {row("Creditor records",usage.creditors,LIMITS.creditors)}
          {row("Invited workers",usage.workers+usage.pending,LIMITS.workers)}
          <p style={{fontSize:10,color:"#81909a",lineHeight:1.5,marginBottom:0}}>The business owner is not counted as a worker. Pending invitations reserve a worker seat. Archived resources do not use a resource slot.</p>
        </div>
        <div style={{...styles.card,marginTop:12}}>
          <h3 style={{margin:"0 0 7px",fontSize:14}}>KONTROL Pro · $3 per month</h3>
          <p style={{margin:"0 0 10px",fontSize:12,color:"#71818a",lineHeight:1.6}}>More room for your business: unlimited resources, debtors, creditors and invited workers. AI-powered reports and loss-alert analysis are planned for a future release and are not available yet.</p>
          {pro ? <p style={{fontSize:12,color:"#08794e",margin:0}}>Your business is subscribed to Pro.</p> : <>
            <button disabled style={{width:"100%",padding:12,border:0,borderRadius:9,background:"#dce5e7",color:"#52656d",fontWeight:700}}>Online payments not connected yet</button>
            <p style={{fontSize:10,color:"#81909a",lineHeight:1.5,marginBottom:0}}>A Zimbabwe-supported payment provider must be connected and verified before KONTROL can collect subscriptions. No payment will be taken until that is ready.</p>
          </>}
        </div>
       </>}
    </section>
  </div>;
}
