import { useMemo, useState } from "react";
import {
  Activity, AlertTriangle, ArrowDownLeft, ArrowUpRight, Bell, BookOpen,
  BriefcaseBusiness, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, Clock3, Download, FileSpreadsheet, Filter, Home, LayoutDashboard,
  Menu, MoreHorizontal, Package, Plus, Search, Settings, ShieldCheck, ShoppingBag,
  SlidersHorizontal, Sparkles, TrendingDown, TrendingUp, Users, Wallet, X,
  Banknote, ReceiptText, Truck, CircleDollarSign, ClipboardList, MessageCircle,
  LockKeyhole, ChartNoAxesCombined
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
  BarChart, Bar
} from "recharts";

type Entry = { id:number; title:string; category:string; date:string; amount:number; direction:"in"|"out"; by:string };
const initialEntries: Entry[] = [];
const inventory: {name:string; sku:string; stock:number; reorder:number; cost:number; price:number}[] = [];
const money = (n:number, currency="USD") => {
  const prefix = currency === "ZAR" ? "R" : currency === "ZWG" ? "ZiG " : "$";
  return `${prefix}${n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}`;
};

function Brand({small=false}:{small?:boolean}) {
  return <div className={`brand ${small?"brand-small":""}`}>
    <img src="/brand/ledgerly-mark.png" alt="LEDGERLY logo" />
    <span className="brand-word">LEDGER<span>LY</span></span>
  </div>;
}
function App() {
  const [page,setPage] = useState("Overview");
  const [mobileNav,setMobileNav] = useState(false);
  const [entries,setEntries] = useState<Entry[]>(() => {
    try { const saved=localStorage.getItem("ledgerly.entries.v2"); return saved?JSON.parse(saved):initialEntries; } catch { return initialEntries; }
  });
  const [modal,setModal] = useState<"in"|"out"|"stock"|null>(null);
  const [notice,setNotice] = useState("");
  const [query,setQuery] = useState("");
  const [period,setPeriod] = useState("This week");
  const [newTitle,setNewTitle] = useState("");
  const [newAmount,setNewAmount] = useState("");
  const [newCategory,setNewCategory] = useState("Sales");
  const [currency,setCurrency] = useState(()=>localStorage.getItem("ledgerly.currency") || "USD");
  const [inviteEmail,setInviteEmail] = useState("");
  const [teamMembers,setTeamMembers] = useState<{email:string;access:string[]}[]>([]);
  const [employeeAccess,setEmployeeAccess] = useState(["Money in & out"]);
  const formatMoney = (amount:number) => money(amount,currency);
  const [businessName,setBusinessName] = useState(()=>localStorage.getItem("ledgerly.businessName") || "Your business");
  const [businessType,setBusinessType] = useState(()=>localStorage.getItem("ledgerly.businessType") || "Not selected");
  const [showAlerts,setShowAlerts] = useState(false);
  const [trial,setTrial] = useState(true);
  const totals = useMemo(()=>{
    const income=entries.filter(e=>e.direction==="in").reduce((s,e)=>s+e.amount,0);
    const expense=entries.filter(e=>e.direction==="out").reduce((s,e)=>s+e.amount,0);
    return {income,expense,profit:income-expense};
  },[entries]);
  const chartData = useMemo(()=>{
    const grouped = new Map<string,{day:string;sales:number;expenses:number}>();
    [...entries].reverse().forEach(entry=>{
      const day = entry.date || "Recorded";
      const current = grouped.get(day) || {day,sales:0,expenses:0};
      if(entry.direction === "in") current.sales += entry.amount;
      else current.expenses += entry.amount;
      grouped.set(day,current);
    });
    return Array.from(grouped.values()).slice(-7);
  },[entries]);
  const nav = [
    {label:"WORKSPACE",items:[["Overview",LayoutDashboard],["Money in & out",ArrowUpRight],["Smart Sheet",FileSpreadsheet],["Resources",Package],["Debtors & creditors",Users]]},
    {label:"INSIGHTS",items:[["Loss alerts",ShieldCheck],["Reports",ChartNoAxesCombined],["Daily report",MessageCircle]]},
    {label:"BUSINESS",items:[["Team",BriefcaseBusiness],["Settings",Settings]]}
  ] as const;
  const addEntry = () => {
    const amount=Number(newAmount);
    if(!newTitle.trim() || !Number.isFinite(amount) || amount<=0){setNotice("Enter a description and a valid amount.");return;}
    const item:Entry={id:Date.now(),title:newTitle.trim(),category:newCategory,date:"Just now",amount,direction:modal==="in"?"in":"out",by:"You"};
    const next=[item,...entries]; setEntries(next); localStorage.setItem("ledgerly.entries.v2",JSON.stringify(next));
    setModal(null);setNewTitle("");setNewAmount("");setNotice("Entry saved to this device.");
    window.setTimeout(()=>setNotice(""),2800);
  };
  const filtered=entries.filter(e=>(e.title+" "+e.category).toLowerCase().includes(query.toLowerCase()));
  const selectPage=(name:string)=>{setPage(name);setMobileNav(false);};
  const title = page==="Money in & out"?"Money in & out":page;
  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?"sidebar-open":""}`}>
      <div className="sidebar-brand"><Brand /></div>
      <div className="business-switch">
        <div className="business-avatar">G</div><div className="business-meta"><strong>{businessName}</strong><small>{businessType}</small></div><ChevronDown size={15}/>
      </div>
      <div className="nav-scroll">
        {nav.map(group=><div className="nav-group" key={group.label}>
          <div className="nav-label">{group.label}</div>
          {group.items.map(([label,Icon])=><button key={label} onClick={()=>selectPage(label)} className={`nav-link ${page===label?"active":""}`}>
            <Icon size={18}/><span>{label}</span>{label==="Loss alerts"&&<i className="nav-dot"/>}
          </button>)}
        </div>)}
      </div>
      <div className="sidebar-bottom">
        <div className="trial-card"><div className="trial-top"><Sparkles size={15}/><span>PRO TRIAL</span><b>7-day trial</b></div><p>Unlock your full business picture.</p><button onClick={()=>selectPage("Plans")}>Explore Pro <ChevronRight size={14}/></button></div>
        <div className="profile-row"><div className="profile-avatar">BO</div><div><strong>Business owner</strong><small>Business owner</small></div><MoreHorizontal size={18}/></div>
      </div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <button className="mobile-menu icon-button" onClick={()=>setMobileNav(!mobileNav)} aria-label="Open navigation"><Menu size={20}/></button>
        <div className="crumb"><span>{businessName}</span><ChevronRight size={14}/><strong>{title}</strong></div>
        <div className="top-actions">
          <div className="sync-status"><span className="sync-dot"/><span>All changes saved</span></div>
          <button className="icon-button" onClick={()=>setShowAlerts(!showAlerts)} aria-label="Notifications"><Bell size={18}/><i/></button>
          <label className="currency-select" aria-label="Select currency"><select value={currency} onChange={e=>{setCurrency(e.target.value);localStorage.setItem("ledgerly.currency",e.target.value);}}><option value="USD">USD · US Dollar</option><option value="ZWG">ZiG · Zimbabwe Gold</option><option value="ZAR">ZAR · South African Rand</option></select><ChevronDown size={13}/></label>
          <div className="top-avatar">BO</div>
        </div>
      </header>

      {showAlerts&&<div className="notification-pop"><strong>Notifications</strong><p>No new notifications. Alerts will appear here when your own records need attention.</p></div>}

      <div className="page-content">
        {page==="Overview"&&<>
          <div className="page-heading">
            <div><div className="eyebrow">BUSINESS OVERVIEW</div><h1>Welcome back <span>✦</span></h1><p>Here’s what’s happening with your business today.</p></div>
            <div className="heading-actions"><button className="button button-light" onClick={()=>setPage("Reports")}><CalendarDays size={16}/> This week <ChevronDown size={14}/></button><button className="button button-primary" onClick={()=>setModal("in")}><Plus size={17}/> Add entry</button></div>
          </div>
          <div className="stat-grid">
            <Stat icon={<Wallet/>} label="Money in" value={formatMoney(totals.income)} note="Based on your records"/>
            <Stat icon={<ReceiptText/>} label="Money out" value={formatMoney(totals.expense)} note="Based on your records"/>
            <Stat icon={<ChartNoAxesCombined/>} label="Net profit" value={formatMoney(totals.profit)} note="Based on your records"/>
            <Stat icon={<BriefcaseBusiness/>} label="Cash position" value={formatMoney(0)} note="Add your opening balance"/>
          </div>
          <div className="overview-grid">
            <section className="panel performance-panel">
              <div className="panel-head"><div><h2>Business performance</h2><p>Income and expenses over the last 7 days</p></div><button className="select-small" onClick={()=>setPeriod(period==="This week"?"Last week":"This week")}>{period}<ChevronDown size={13}/></button></div>
              <div className="chart-legend"><span><i className="legend-income"/> Money in</span><span><i className="legend-expense"/> Money out</span></div>
              <div className="chart-wrap">{entries.length===0?<div className="empty-state">Your performance chart will appear after you record income and expenses.</div>:<ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{top:8,right:8,left:-20,bottom:0}}><defs><linearGradient id="greenFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1dbb78" stopOpacity={.2}/><stop offset="100%" stopColor="#1dbb78" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#edf1f3" vertical={false}/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill:"#87939c",fontSize:11}}/><YAxis axisLine={false} tickLine={false} tick={{fill:"#87939c",fontSize:11}}/><Tooltip formatter={(v:any)=>formatMoney(Number(v))}/><Area type="monotone" dataKey="sales" name="Money in" stroke="#12a86b" strokeWidth={2.5} fill="url(#greenFill)"/><Area type="monotone" dataKey="expenses" name="Money out" stroke="#e7a34b" strokeWidth={2.2} fill="none"/></AreaChart></ResponsiveContainer>}</div>
              <div className="chart-foot"><div><small>Net profit this week</small><strong>{formatMoney(totals.profit)}</strong></div><span className="positive-pill">Calculated from records</span></div>
            </section>
            <section className="panel quick-panel">
              <div className="panel-head"><div><h2>Quick actions</h2><p>Keep your records up to date</p></div></div>
              <div className="quick-actions">
                <button onClick={()=>setModal("in")}><span className="quick-icon green"><ArrowDownLeft/></span><span><b>Record money in</b><small>Sales, payments, income</small></span><ChevronRight/></button>
                <button onClick={()=>setModal("out")}><span className="quick-icon amber"><ArrowUpRight/></span><span><b>Record money out</b><small>Expenses, purchases, costs</small></span><ChevronRight/></button>
                <button onClick={()=>setPage("Smart Sheet")}><span className="quick-icon blue"><FileSpreadsheet/></span><span><b>Open Smart Sheet</b><small>Operations, costs and performance</small></span><ChevronRight/></button>
                <button onClick={()=>setPage("Daily report")}><span className="quick-icon violet"><MessageCircle/></span><span><b>Share daily report</b><small>Send your business summary</small></span><ChevronRight/></button>
              </div>
            </section>
          </div>
          <div className="lower-grid">
            <section className="panel transactions-panel">
              <div className="panel-head"><div><h2>Recent activity</h2><p>Your latest recorded transactions</p></div><button className="text-button" onClick={()=>setPage("Money in & out")}>View all <ChevronRight size={14}/></button></div>
              <EntryTable entries={entries.slice(0,5)} currency={currency} />
            </section>
            <section className="panel alerts-panel">
              <div className="panel-head"><div><h2>Needs attention</h2><p>Things to look into today</p></div><span className="count-badge">0</span></div>
              <div className="empty-state">No alerts yet. LEDGERLY will flag issues when your own records indicate something needs attention.</div>
              <button className="panel-link" onClick={()=>setPage("Loss alerts")}>Review all alerts <ChevronRight size={14}/></button>
            </section>
          </div>
          <div className="footnote"><ShieldCheck size={15}/> Your records are private to your business. Every entry is saved with its time and author.</div>
        </>}

        {page==="Money in & out"&&<><div className="page-heading"><div><div className="eyebrow">LEDGER</div><h1>Money in & out</h1><p>A clear record of every dollar moving through your business.</p></div><div className="heading-actions"><button className="button button-light" onClick={()=>setNotice("Export will be connected to your business data.")}><Download size={16}/> Export</button><button className="button button-primary" onClick={()=>setModal("in")}><Plus size={17}/> Add entry</button></div></div><div className="stat-grid compact"><Stat icon={<ArrowDownLeft/>} label="Total money in" value={formatMoney(totals.income)}/><Stat icon={<ArrowUpRight/>} label="Total money out" value={formatMoney(totals.expense)}/><Stat icon={<Wallet/>} label="Net movement" value={formatMoney(totals.profit)}/></div><section className="panel table-panel"><div className="table-toolbar"><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search transactions"/></div><button className="button button-light small"><Filter size={15}/> Filters</button></div><EntryTable entries={filtered} detailed currency={currency}/></section></>}

        {page==="Smart Sheet"&&<><div className="page-heading"><div><div className="eyebrow">PRO WORKSPACE</div><h1>Smart Sheet</h1><p>Optional stock and resource tracking for businesses that need it. Your core money records work for every business type.</p></div><div className="heading-actions"><button className="button button-light" onClick={()=>setNotice("Excel export is ready to connect to live records.")}><Download size={16}/> Export Excel</button><button className="button button-primary" onClick={()=>setModal("stock")}><Plus size={17}/> Add record</button></div></div><div className="sheet-summary"><div><small>Tracked value</small><strong>{formatMoney(0)}</strong></div><div><small>Gross profit today</small><strong>{formatMoney(0)}</strong></div><div><small>Items or resources tracked</small><strong>0</strong></div><div><small>Attention flags</small><strong>0</strong></div></div><section className="panel table-panel"><div className="panel-head"><div><h2>Stock & resource sheet</h2><p>For products, materials and supplies. Service businesses can use the core money ledger without this module.</p></div><span className="pro-chip"><LockKeyhole size={12}/> PRO</span></div><div className="smart-table-wrap">{inventory.length===0?<div className="empty-state">Your sheet is ready. Add your own products, materials, services or other business records to get started.</div>:<table className="smart-table"><thead><tr><th>Item</th><th>Opening</th><th>Stock in</th><th>Sold</th><th>Closing</th><th>Unit cost</th><th>Unit price</th><th>Sales</th><th>Gross profit</th><th>Tracked value</th><th>Status</th></tr></thead><tbody>{inventory.map(item=><tr key={item.sku}><td><b>{item.name}</b><small>{item.sku}</small></td><td>12</td><td>4</td><td>8</td><td>{item.stock}</td><td>{formatMoney(item.cost)}</td><td>{formatMoney(item.price)}</td><td>{formatMoney(item.price*8)}</td><td className="green-text">{formatMoney((item.price-item.cost)*8)}</td><td>{formatMoney(item.stock*item.cost)}</td><td><span className={`stock-state ${item.stock<item.reorder?"low":"healthy"}`}>{item.stock<item.reorder?"Low stock":"Healthy"}</span></td></tr>)}</tbody></table>}</div></section><div className="footnote"><LockKeyhole size={14}/> Built-in formulas are protected. Every stock movement should retain its author and timestamp.</div></>}

        {page==="Resources"&&<><div className="page-heading"><div><div className="eyebrow">BUSINESS RESOURCES</div><h1>Resources</h1><p>Track the materials, products, equipment or supplies relevant to your work.</p></div><button className="button button-primary" onClick={()=>setModal("stock")}><Plus size={17}/> Add inventory or resource movement</button></div><div className="stat-grid compact"><Stat icon={<Package/>} label="Items or resources tracked" value="0"/><Stat icon={<CircleDollarSign/>} label="Total tracked value" value={formatMoney(0)}/><Stat icon={<AlertTriangle/>} label="Need attention" value="0"/></div><section className="panel table-panel"><div className="panel-head"><div><h2>Tracked items and resources</h2><p>Current quantities against reorder levels</p></div></div><div className="inventory-list">{inventory.length===0?<div className="empty-state">No records yet. Add products, materials or supplies only if your business needs to track them.</div>:inventory.map(item=><div className="inventory-row" key={item.sku}><div className="product-mark"><ShoppingBag size={18}/></div><div className="product-name"><b>{item.name}</b><small>{item.sku}</small></div><div className="stock-meter"><div><b>{item.stock} units</b><small>Reorder at {item.reorder}</small></div><div className="meter-track"><i style={{width:`${Math.min(100,item.stock/item.reorder*100)}%`}} className={item.stock<item.reorder?"meter-low":""}/></div></div><span className={`stock-state ${item.stock<item.reorder?"low":"healthy"}`}>{item.stock<item.reorder?"Reorder":"In stock"}</span></div>)}</div></section></>}

        {page==="Loss alerts"&&<><div className="page-heading"><div><div className="eyebrow">PROTECTION & CONTROL</div><h1>Loss alerts</h1><p>Spot unusual activity and follow up before small leaks become big losses.</p></div><button className="button button-light" onClick={()=>setNotice("Alert settings opened in the next release.")}><SlidersHorizontal size={16}/> Alert rules</button></div><div className="alert-summary"><div><AlertTriangle/><strong>0</strong><span>Open alerts</span></div><div><Check/><strong>0</strong><span>Resolved this month</span></div><div><Activity/><strong>{formatMoney(0)}</strong><span>Potential variance</span></div></div><section className="panel alert-list-panel"><div className="panel-head"><div><h2>Open alerts</h2><p>Review and resolve each item</p></div></div><div className="empty-state">No open alerts. Alerts will appear here when your business records trigger them.</div></section></>}

        {page==="Debtors & creditors"&&<><div className="page-heading"><div><div className="eyebrow">PEOPLE & BALANCES</div><h1>Debtors & creditors</h1><p>Keep track of who owes your business and who your business owes.</p></div><button className="button button-primary" onClick={()=>setNotice("New balance form is ready for backend connection.")}><Plus size={17}/> Add balance</button></div><div className="stat-grid compact"><Stat icon={<Users/>} label="Customers owing" value={formatMoney(0)}/><Stat icon={<Truck/>} label="You owe suppliers" value={formatMoney(0)}/><Stat icon={<Clock3/>} label="Overdue balances" value={formatMoney(0)}/></div><section className="panel table-panel"><div className="panel-head"><div><h2>Outstanding balances</h2><p>Your outstanding balances</p></div></div><div className="simple-table"><div className="simple-head"><span>Person / business</span><span>Type</span><span>Due date</span><span>Balance</span><span>Status</span></div><div className="empty-state">No outstanding balances have been recorded.</div></div></section></>}

        {page==="Daily report"&&<><div className="page-heading"><div><div className="eyebrow">OWNER SUMMARY</div><h1>Daily report</h1><p>A simple end-of-day picture you can share with your team or keep for yourself.</p></div><button className="button button-primary" onClick={()=>{const txt=`LEDGERLY — Your business\\nMoney in: ${formatMoney(totals.income)}\\nMoney out: ${formatMoney(totals.expense)}\\nNet movement: ${formatMoney(totals.profit)}\\nLow stock / threshold alerts: see LEDGERLY`;window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`,"_blank");}}><MessageCircle size={16}/> Share on WhatsApp</button></div><section className="report-card"><div className="report-brand"><Brand small/><span>DAILY BUSINESS SUMMARY</span></div><h2>{businessName}</h2><p className="report-date">Your latest activity</p><div className="report-numbers"><div><small>Money in</small><b>{formatMoney(totals.income)}</b></div><div><small>Money out</small><b>{formatMoney(totals.expense)}</b></div><div><small>Net movement</small><b className="green-text">{formatMoney(totals.profit)}</b></div></div><p className="report-footer">Prepared with LEDGERLY · Track · Manage · Grow</p></section></>}

        {page==="Reports"&&<><div className="page-heading"><div><div className="eyebrow">BUSINESS INTELLIGENCE</div><h1>Reports</h1><p>Understand performance across days, weeks and months.</p></div><button className="button button-light" onClick={()=>setNotice("Your report export will be available when live data is connected.")}><Download size={16}/> Export report</button></div><div className="stat-grid compact"><Stat icon={<TrendingUp/>} label="Revenue this month" value={formatMoney(0)}/><Stat icon={<TrendingDown/>} label="Expenses this month" value={formatMoney(0)}/><Stat icon={<ChartNoAxesCombined/>} label="Net profit" value={formatMoney(0)} note="Based on your records"/></div><section className="panel performance-panel report-chart"><div className="panel-head"><div><h2>Income vs expenses</h2><p>Weekly business movement</p></div></div><div className="chart-wrap">{entries.length===0?<div className="empty-state">Reports will populate as you add your own transactions.</div>:<ResponsiveContainer width="100%" height="100%"><BarChart data={chartData}><CartesianGrid stroke="#edf1f3" vertical={false}/><XAxis dataKey="day" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false}/><Tooltip/><Bar dataKey="sales" fill="#17ad70" radius={[5,5,0,0]}/><Bar dataKey="expenses" fill="#efb35f" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer>}</div></section></>}

        {(page==="Team"||page==="Settings"||page==="Plans")&&<><div className="page-heading"><div><div className="eyebrow">BUSINESS ADMINISTRATION</div><h1>{page==="Plans"?"Plans & billing":page}</h1><p>{page==="Team"?"The account owner or manager controls business settings and employee access.":page==="Plans"?"Choose the tools that help your business stay in control.":"Manage your business profile, preferences and records."}</p></div></div>{page==="Plans"?<div className="plans-grid"><div className="plan-card"><span>FREE FOREVER</span><h2>$0<small>/ month</small></h2><p>For keeping your basic books.</p><ul><li><Check/> Money in & out</li><li><Check/> Daily profit</li><li><Check/> 30 days of history</li></ul></div><div className="plan-card featured"><span>LEDGERLY PRO</span><h2>$2<small>/ month</small></h2><p>More control. Fewer surprises.</p><ul><li><Check/> Everything in Free</li><li><Check/> Smart Sheet & stock tracking</li><li><Check/> Loss alerts & debtors</li><li><Check/> WhatsApp reports & Excel export</li><li><Check/> Full history</li></ul><button className="button button-primary" onClick={()=>setNotice("Payment setup will be connected after the EcoCash gateway is selected.")}>Start Pro trial <ChevronRight size={15}/></button></div></div>:<section className="panel settings-panel">{page==="Team"?<><div className="setting-row"><div className="setting-icon"><ShieldCheck/></div><div><b>Owner / manager authority</b><p>The person who creates the main business account keeps control of billing, business settings, team invitations, exports and employee permissions. Employees cannot change these controls.</p></div><span className="stock-state healthy">Full control</span></div><div className="setting-row"><div className="setting-icon"><Users/></div><div className="business-profile-fields"><b>Invite an employee</b><label>Employee email<input type="email" placeholder="employee@example.com" value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)}/></label><b>Allow employees to access</b>{["Money in & out","Smart Sheet","Resources","Debtors & creditors","Loss alerts","Reports","Daily report"].map(feature=><label className="permission-option" key={feature}><input type="checkbox" checked={employeeAccess.includes(feature)} onChange={e=>setEmployeeAccess(current=>e.target.checked?[...current,feature]:current.filter(item=>item!==feature))}/>{feature}</label>)}<small>Employees only receive the sections selected by the owner or manager. Team, Settings and Plans & billing remain manager-only.</small><button className="button button-primary small" onClick={()=>{if(!inviteEmail.trim()||!inviteEmail.includes("@")){setNotice("Enter a valid employee email address.");return;}setTeamMembers(current=>[...current,{email:inviteEmail.trim(),access:employeeAccess}]);setInviteEmail("");setNotice("Employee invitation prepared in this frontend preview. Email delivery requires backend setup.");}}>Invite employee <ChevronRight size={15}/></button></div></div><div className="setting-row"><div className="setting-icon"><Users/></div><div><b>Team members ({teamMembers.length})</b><p>{teamMembers.length?teamMembers.map(member=>`${member.email} · ${member.access.join(", ")}`).join(" | "):"No employees invited yet."}</p></div></div></>:<><div className="setting-row"><div className="setting-icon"><Users/></div><div><b>Business profile</b><p>{`${businessName} · ${businessType} · ${currency}`}</p></div><button className="button button-light small" onClick={()=>setNotice("This section will be connected to account settings.")}>Manage</button></div></>}{page==="Settings"&&<div className="setting-row business-profile-edit"><div className="setting-icon"><BriefcaseBusiness/></div><div className="business-profile-fields"><b>Business profile</b><label>Business name<input value={businessName} onChange={e=>setBusinessName(e.target.value)} onBlur={()=>localStorage.setItem("ledgerly.businessName",businessName)} /></label><label>Business type<select value={businessType} onChange={e=>{setBusinessType(e.target.value);localStorage.setItem("ledgerly.businessType",e.target.value);}}>{["Not selected","Retail & shop","Restaurant / food service","Salon / barber","Wholesale / distribution","Trades & repair","Professional services","Freelancer / consultant","Agriculture / farming","Manufacturing","Transport / logistics","Other business"].map(type=><option key={type}>{type}</option>)}</select></label><small>LEDGERLY is designed for different business models. Choose the closest fit; you can change it later.</small></div></div>}<div className="setting-row"><div className="setting-icon"><ShieldCheck/></div><div><b>Record integrity</b><p>Entries should keep an author, timestamp and audit history.</p></div><span className="stock-state healthy">Enabled in design</span></div><div className="setting-row"><div className="setting-icon"><Activity/></div><div><b>Offline & sync</b><p>Record locally when offline and synchronise when connected.</p></div><span className="stock-state healthy">Prototype</span></div></section>}</>}
      </div>
      <footer className="app-footer"><span>© 2026 LEDGERLY</span><span>Track <i/> Manage <i/> Grow</span><a href="https://github.com/nextlevelbuilder/ui-ux-pro-max-skill" target="_blank" rel="noreferrer">Design system reference</a></footer>
    </main>

    {mobileNav&&<button className="mobile-scrim" onClick={()=>setMobileNav(false)} aria-label="Close navigation"/>}
    {modal&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(null)}}><div className="modal"><div className="modal-head"><div><span className="eyebrow">NEW RECORD</span><h2>{modal==="in"?"Record money in":modal==="out"?"Record money out":"Add inventory or resource movement"}</h2></div><button className="icon-button" onClick={()=>setModal(null)}><X size={19}/></button></div>{modal==="stock"?<><label>Item name<input placeholder="e.g. Materials, equipment or product name" value={newTitle} onChange={e=>setNewTitle(e.target.value)}/></label><label>Quantity<input type="number" placeholder="0" value={newAmount} onChange={e=>setNewAmount(e.target.value)}/></label><p className="modal-hint">This is a frontend preview. Live records, permissions and audit history will be connected to the backend.</p><button className="button button-primary full" onClick={()=>{setNotice("Stock movement captured in this preview.");setModal(null);}}>Save stock movement</button></>:<><label>Description<input autoFocus placeholder={modal==="in"?"e.g. Cash sales":"e.g. Transport expense"} value={newTitle} onChange={e=>setNewTitle(e.target.value)}/></label><label>Amount ({currency})<input type="number" min="0" step="0.01" placeholder="0.00" value={newAmount} onChange={e=>setNewAmount(e.target.value)}/></label><label>Category<select value={newCategory} onChange={e=>setNewCategory(e.target.value)}>{(modal==="in"?["Sales","Customer payment","Other income"]:["Purchases","Rent","Transport","Wages","Utilities","Other expense"]).map(c=><option key={c}>{c}</option>)}</select></label><div className="modal-hint"><ShieldCheck size={15}/> Saved with the current device time and your account in the live version.</div><button className="button button-primary full" onClick={addEntry}>Save entry <ChevronRight size={16}/></button></>}</div></div>}
    {notice&&<div className="toast"><Check size={16}/>{notice}<button onClick={()=>setNotice("")}><X size={14}/></button></div>}
  </div>;
}
function Stat({icon,label,value,trend,positive,note,warning}:{icon:React.ReactNode;label:string;value:string;trend?:string;positive?:boolean;note?:string;warning?:boolean}) {
  return <div className="stat-card"><div className="stat-top"><span className="stat-icon">{icon}</span>{trend&&<span className={`trend ${positive?"trend-up":"trend-down"}`}>{positive?<TrendingUp size={12}/>:<TrendingDown size={12}/>} {trend}</span>}{warning&&<span className="trend trend-down">Attention</span>}</div><small>{label}</small><strong>{value}</strong>{note&&<span className="stat-note">{note}</span>}</div>;
}
function EntryTable({entries,detailed=false,currency="USD"}:{entries:Entry[];detailed?:boolean;currency?:string}) {
  return <div className="entry-table-wrap"><table className="entry-table"><thead><tr><th>DESCRIPTION</th><th>CATEGORY</th><th>DATE</th>{detailed&&<th>RECORDED BY</th>}<th className="align-right">AMOUNT</th></tr></thead><tbody>{entries.map(e=><tr key={e.id}><td><span className={`entry-symbol ${e.direction}`} >{e.direction==="in"?<ArrowDownLeft size={15}/>:<ArrowUpRight size={15}/>}</span><b>{e.title}</b></td><td><span className="category-pill">{e.category}</span></td><td className="muted-cell">{e.date}</td>{detailed&&<td>{e.by}</td>}<td className={`align-right amount ${e.direction}`}>{e.direction==="in"?"+":"−"}{money(e.amount,currency)}</td></tr>)}</tbody></table>{entries.length===0&&<div className="empty-state">No matching entries found.</div>}</div>;
}
export default App;