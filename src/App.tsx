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
const initialEntries: Entry[] = [
  {id:1,title:"Walk-in sales",category:"Sales",date:"Today, 10:42",amount:248.50,direction:"in",by:"You"},
  {id:2,title:"Stock purchase — cooking oil",category:"Stock purchase",date:"Today, 09:18",amount:86.00,direction:"out",by:"You"},
  {id:3,title:"Shop rent",category:"Rent",date:"Yesterday, 16:20",amount:120.00,direction:"out",by:"You"},
  {id:4,title:"Customer payment",category:"Debtors",date:"Yesterday, 13:05",amount:65.00,direction:"in",by:"Tariro"},
  {id:5,title:"Morning sales",category:"Sales",date:"Yesterday, 11:30",amount:192.00,direction:"in",by:"You"}
];
const chartData = [
  {day:"Mon",sales:320,expenses:180},{day:"Tue",sales:410,expenses:210},
  {day:"Wed",sales:360,expenses:155},{day:"Thu",sales:520,expenses:260},
  {day:"Fri",sales:460,expenses:220},{day:"Sat",sales:680,expenses:290},
  {day:"Sun",sales:540,expenses:230}
];
const inventory = [
  {name:"Cooking oil 2L",sku:"STK-001",stock:8,reorder:12,cost:2.8,price:3.5},
  {name:"Rice 10kg",sku:"STK-002",stock:24,reorder:10,cost:12,price:15},
  {name:"Bath soap",sku:"STK-003",stock:6,reorder:15,cost:.65,price:1},
  {name:"Sugar 2kg",sku:"STK-004",stock:31,reorder:12,cost:2.1,price:2.8}
];
const money = (n:number) => `$${n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}`;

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
    try { const saved=localStorage.getItem("ledgerly.entries"); return saved?JSON.parse(saved):initialEntries; } catch { return initialEntries; }
  });
  const [modal,setModal] = useState<"in"|"out"|"stock"|null>(null);
  const [notice,setNotice] = useState("");
  const [query,setQuery] = useState("");
  const [period,setPeriod] = useState("This week");
  const [newTitle,setNewTitle] = useState("");
  const [newAmount,setNewAmount] = useState("");
  const [newCategory,setNewCategory] = useState("Sales");
  const [currency,setCurrency] = useState("USD");
  const [showAlerts,setShowAlerts] = useState(false);
  const [trial,setTrial] = useState(true);
  const totals = useMemo(()=>{
    const income=entries.filter(e=>e.direction==="in").reduce((s,e)=>s+e.amount,0);
    const expense=entries.filter(e=>e.direction==="out").reduce((s,e)=>s+e.amount,0);
    return {income,expense,profit:income-expense};
  },[entries]);
  const nav = [
    {label:"WORKSPACE",items:[["Overview",LayoutDashboard],["Money in & out",ArrowUpRight],["Smart Sheet",FileSpreadsheet],["Inventory",Package],["Debtors & creditors",Users]]},
    {label:"INSIGHTS",items:[["Loss alerts",ShieldCheck],["Reports",ChartNoAxesCombined],["Daily report",MessageCircle]]},
    {label:"BUSINESS",items:[["Team",BriefcaseBusiness],["Settings",Settings]]}
  ] as const;
  const addEntry = () => {
    const amount=Number(newAmount);
    if(!newTitle.trim() || !Number.isFinite(amount) || amount<=0){setNotice("Enter a description and a valid amount.");return;}
    const item:Entry={id:Date.now(),title:newTitle.trim(),category:newCategory,date:"Just now",amount,direction:modal==="in"?"in":"out",by:"You"};
    const next=[item,...entries]; setEntries(next); localStorage.setItem("ledgerly.entries",JSON.stringify(next));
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
        <div className="business-avatar">G</div><div className="business-meta"><strong>Greenway Stores</strong><small>Retail business</small></div><ChevronDown size={15}/>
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
        <div className="trial-card"><div className="trial-top"><Sparkles size={15}/><span>PRO TRIAL</span><b>5 days left</b></div><p>Unlock your full business picture.</p><button onClick={()=>selectPage("Plans")}>Explore Pro <ChevronRight size={14}/></button></div>
        <div className="profile-row"><div className="profile-avatar">AG</div><div><strong>Ashford Grant</strong><small>Business owner</small></div><MoreHorizontal size={18}/></div>
      </div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <button className="mobile-menu icon-button" onClick={()=>setMobileNav(!mobileNav)} aria-label="Open navigation"><Menu size={20}/></button>
        <div className="crumb"><span>Greenway Stores</span><ChevronRight size={14}/><strong>{title}</strong></div>
        <div className="top-actions">
          <div className="sync-status"><span className="sync-dot"/><span>All changes saved</span></div>
          <button className="icon-button" onClick={()=>setShowAlerts(!showAlerts)} aria-label="Notifications"><Bell size={18}/><i/></button>
          <button className="currency-select" onClick={()=>setCurrency(currency==="USD"?"ZiG":"USD")}>{currency}<ChevronDown size={13}/></button>
          <div className="top-avatar">AG</div>
        </div>
      </header>

      {showAlerts&&<div className="notification-pop"><strong>Notifications</strong><p><AlertTriangle size={15}/> Cooking oil is below reorder level.</p><p><Check size={15}/> Your daily summary is ready to share.</p></div>}

      <div className="page-content">
        {page==="Overview"&&<>
          <div className="page-heading">
            <div><div className="eyebrow">TUESDAY, 1 DECEMBER 2026</div><h1>Good morning, Ashford <span>✦</span></h1><p>Here’s what’s happening with your business today.</p></div>
            <div className="heading-actions"><button className="button button-light" onClick={()=>setPage("Reports")}><CalendarDays size={16}/> This week <ChevronDown size={14}/></button><button className="button button-primary" onClick={()=>setModal("in")}><Plus size={17}/> Add entry</button></div>
          </div>
          <div className="stat-grid">
            <Stat icon={<Wallet/>} label="Money in" value={money(totals.income)} trend="+12.8%" positive note="vs last week"/>
            <Stat icon={<ReceiptText/>} label="Money out" value={money(totals.expense)} trend="+4.2%" positive={false} note="vs last week"/>
            <Stat icon={<ChartNoAxesCombined/>} label="Net profit" value={money(totals.profit)} trend="+18.6%" positive note="vs last week"/>
            <Stat icon={<BriefcaseBusiness/>} label="Cash position" value={money(1248.50)} trend="On track" positive note="last closing count"/>
          </div>
          <div className="overview-grid">
            <section className="panel performance-panel">
              <div className="panel-head"><div><h2>Business performance</h2><p>Income and expenses over the last 7 days</p></div><button className="select-small" onClick={()=>setPeriod(period==="This week"?"Last week":"This week")}>{period}<ChevronDown size={13}/></button></div>
              <div className="chart-legend"><span><i className="legend-income"/> Money in</span><span><i className="legend-expense"/> Money out</span></div>
              <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{top:8,right:8,left:-20,bottom:0}}><defs><linearGradient id="greenFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1dbb78" stopOpacity={.2}/><stop offset="100%" stopColor="#1dbb78" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#edf1f3" vertical={false}/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill:"#87939c",fontSize:11}}/><YAxis axisLine={false} tickLine={false} tick={{fill:"#87939c",fontSize:11}}/><Tooltip formatter={(v:any)=>money(Number(v))}/><Area type="monotone" dataKey="sales" name="Money in" stroke="#12a86b" strokeWidth={2.5} fill="url(#greenFill)"/><Area type="monotone" dataKey="expenses" name="Money out" stroke="#e7a34b" strokeWidth={2.2} fill="none"/></AreaChart></ResponsiveContainer></div>
              <div className="chart-foot"><div><small>Net profit this week</small><strong>{money(totals.profit)}</strong></div><span className="positive-pill"><TrendingUp size={13}/> 18.6%</span></div>
            </section>
            <section className="panel quick-panel">
              <div className="panel-head"><div><h2>Quick actions</h2><p>Keep your records up to date</p></div></div>
              <div className="quick-actions">
                <button onClick={()=>setModal("in")}><span className="quick-icon green"><ArrowDownLeft/></span><span><b>Record money in</b><small>Sales, payments, income</small></span><ChevronRight/></button>
                <button onClick={()=>setModal("out")}><span className="quick-icon amber"><ArrowUpRight/></span><span><b>Record money out</b><small>Expenses, purchases, costs</small></span><ChevronRight/></button>
                <button onClick={()=>setPage("Smart Sheet")}><span className="quick-icon blue"><FileSpreadsheet/></span><span><b>Open Smart Sheet</b><small>Stock, sales and profit</small></span><ChevronRight/></button>
                <button onClick={()=>setPage("Daily report")}><span className="quick-icon violet"><MessageCircle/></span><span><b>Share daily report</b><small>Send your business summary</small></span><ChevronRight/></button>
              </div>
            </section>
          </div>
          <div className="lower-grid">
            <section className="panel transactions-panel">
              <div className="panel-head"><div><h2>Recent activity</h2><p>Your latest recorded transactions</p></div><button className="text-button" onClick={()=>setPage("Money in & out")}>View all <ChevronRight size={14}/></button></div>
              <EntryTable entries={entries.slice(0,5)} />
            </section>
            <section className="panel alerts-panel">
              <div className="panel-head"><div><h2>Needs attention</h2><p>Things to look into today</p></div><span className="count-badge">2</span></div>
              <div className="alert-item"><span className="alert-icon orange"><Package size={17}/></span><div><b>Low stock warning</b><p>Cooking oil 2L is running low.</p><small>8 units remaining · Reorder at 12</small></div></div>
              <div className="alert-item"><span className="alert-icon red"><AlertTriangle size={17}/></span><div><b>Cash count difference</b><p>Yesterday’s closing count is short.</p><small>Difference: -$12.50 · Needs review</small></div></div>
              <button className="panel-link" onClick={()=>setPage("Loss alerts")}>Review all alerts <ChevronRight size={14}/></button>
            </section>
          </div>
          <div className="footnote"><ShieldCheck size={15}/> Your records are private to your business. Every entry is saved with its time and author.</div>
        </>}

        {page==="Money in & out"&&<><div className="page-heading"><div><div className="eyebrow">LEDGER</div><h1>Money in & out</h1><p>A clear record of every dollar moving through your business.</p></div><div className="heading-actions"><button className="button button-light" onClick={()=>setNotice("Export will be connected to your business data.")}><Download size={16}/> Export</button><button className="button button-primary" onClick={()=>setModal("in")}><Plus size={17}/> Add entry</button></div></div><div className="stat-grid compact"><Stat icon={<ArrowDownLeft/>} label="Total money in" value={money(totals.income)}/><Stat icon={<ArrowUpRight/>} label="Total money out" value={money(totals.expense)}/><Stat icon={<Wallet/>} label="Net movement" value={money(totals.profit)}/></div><section className="panel table-panel"><div className="table-toolbar"><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search transactions"/></div><button className="button button-light small"><Filter size={15}/> Filters</button></div><EntryTable entries={filtered} detailed/></section></>}

        {page==="Smart Sheet"&&<><div className="page-heading"><div><div className="eyebrow">PRO WORKSPACE</div><h1>Smart Sheet</h1><p>Your stock, sales and profit — calculated automatically.</p></div><div className="heading-actions"><button className="button button-light" onClick={()=>setNotice("Excel export is ready to connect to live records.")}><Download size={16}/> Export Excel</button><button className="button button-primary" onClick={()=>setModal("stock")}><Plus size={17}/> Add item</button></div></div><div className="sheet-summary"><div><small>Stock value</small><strong>$2,486.40</strong></div><div><small>Gross profit today</small><strong>$186.20</strong></div><div><small>Items tracked</small><strong>48</strong></div><div><small>Low stock</small><strong className="warning-text">2 items</strong></div></div><section className="panel table-panel"><div className="panel-head"><div><h2>Shop stock sheet</h2><p>Formula columns are locked. Update input fields to recalculate.</p></div><span className="pro-chip"><LockKeyhole size={12}/> PRO</span></div><div className="smart-table-wrap"><table className="smart-table"><thead><tr><th>Item</th><th>Opening</th><th>Stock in</th><th>Sold</th><th>Closing</th><th>Unit cost</th><th>Unit price</th><th>Sales</th><th>Gross profit</th><th>Stock value</th><th>Status</th></tr></thead><tbody>{inventory.map(item=><tr key={item.sku}><td><b>{item.name}</b><small>{item.sku}</small></td><td>12</td><td>4</td><td>8</td><td>{item.stock}</td><td>{money(item.cost)}</td><td>{money(item.price)}</td><td>{money(item.price*8)}</td><td className="green-text">{money((item.price-item.cost)*8)}</td><td>{money(item.stock*item.cost)}</td><td><span className={`stock-state ${item.stock<item.reorder?"low":"healthy"}`}>{item.stock<item.reorder?"Low stock":"Healthy"}</span></td></tr>)}</tbody></table></div></section><div className="footnote"><LockKeyhole size={14}/> Built-in formulas are protected. Every stock movement should retain its author and timestamp.</div></>}

        {page==="Inventory"&&<><div className="page-heading"><div><div className="eyebrow">STOCK CONTROL</div><h1>Inventory</h1><p>Know what you have, what is moving and what needs reordering.</p></div><button className="button button-primary" onClick={()=>setModal("stock")}><Plus size={17}/> Add stock movement</button></div><div className="stat-grid compact"><Stat icon={<Package/>} label="Items tracked" value="48"/><Stat icon={<CircleDollarSign/>} label="Total stock value" value="$2,486.40"/><Stat icon={<AlertTriangle/>} label="Need reorder" value="2 items" warning/></div><section className="panel table-panel"><div className="panel-head"><div><h2>Stock overview</h2><p>Current quantities against reorder levels</p></div></div><div className="inventory-list">{inventory.map(item=><div className="inventory-row" key={item.sku}><div className="product-mark"><ShoppingBag size={18}/></div><div className="product-name"><b>{item.name}</b><small>{item.sku}</small></div><div className="stock-meter"><div><b>{item.stock} units</b><small>Reorder at {item.reorder}</small></div><div className="meter-track"><i style={{width:`${Math.min(100,item.stock/item.reorder*100)}%`}} className={item.stock<item.reorder?"meter-low":""}/></div></div><span className={`stock-state ${item.stock<item.reorder?"low":"healthy"}`}>{item.stock<item.reorder?"Reorder":"In stock"}</span></div>)}</div></section></>}

        {page==="Loss alerts"&&<><div className="page-heading"><div><div className="eyebrow">PROTECTION & CONTROL</div><h1>Loss alerts</h1><p>Spot unusual activity and follow up before small leaks become big losses.</p></div><button className="button button-light" onClick={()=>setNotice("Alert settings opened in the next release.")}><SlidersHorizontal size={16}/> Alert rules</button></div><div className="alert-summary"><div><AlertTriangle/><strong>2</strong><span>Open alerts</span></div><div><Check/><strong>6</strong><span>Resolved this month</span></div><div><Activity/><strong>$42.50</strong><span>Potential variance</span></div></div><section className="panel alert-list-panel"><div className="panel-head"><div><h2>Open alerts</h2><p>Review and resolve each item</p></div></div><div className="alert-row"><span className="alert-icon orange"><Package/></span><div className="alert-copy"><b>Stock below reorder level</b><p>Cooking oil 2L · 8 units remaining, reorder level is 12.</p><small>Today at 09:00 · Inventory rule</small></div><button className="button button-light small" onClick={()=>setPage("Inventory")}>Review stock</button></div><div className="alert-row"><span className="alert-icon red"><Wallet/></span><div className="alert-copy"><b>Cash count difference</b><p>Expected $340.00, counted $327.50. Difference of -$12.50.</p><small>Yesterday at closing · Cash control</small></div><button className="button button-light small" onClick={()=>setNotice("Cash count detail will open when connected to the ledger.")}>Investigate</button></div></section></>}

        {page==="Debtors & creditors"&&<><div className="page-heading"><div><div className="eyebrow">PEOPLE & BALANCES</div><h1>Debtors & creditors</h1><p>Keep track of who owes your business and who your business owes.</p></div><button className="button button-primary" onClick={()=>setNotice("New balance form is ready for backend connection.")}><Plus size={17}/> Add balance</button></div><div className="stat-grid compact"><Stat icon={<Users/>} label="Customers owing" value="$485.00"/><Stat icon={<Truck/>} label="You owe suppliers" value="$210.00"/><Stat icon={<Clock3/>} label="Overdue balances" value="$125.00" warning/></div><section className="panel table-panel"><div className="panel-head"><div><h2>Outstanding balances</h2><p>Example records for the interface preview</p></div></div><div className="simple-table"><div className="simple-head"><span>Person / business</span><span>Type</span><span>Due date</span><span>Balance</span><span>Status</span></div>{[["Tendai Moyo","Customer","28 Nov 2026","$85.00","14 days overdue"],["Mupfumi Wholesale","Supplier","05 Dec 2026","$210.00","Upcoming"],["Rudo N.","Customer","30 Nov 2026","$40.00","7 days overdue"]].map(row=><div className="simple-row" key={row[0]}>{row.map((v,i)=><span key={i}>{v}</span>)}</div>)}</div></section></>}

        {page==="Daily report"&&<><div className="page-heading"><div><div className="eyebrow">OWNER SUMMARY</div><h1>Daily report</h1><p>A simple end-of-day picture you can share with your team or keep for yourself.</p></div><button className="button button-primary" onClick={()=>{const txt=`LEDGERLY — Greenway Stores\\nMoney in: ${money(totals.income)}\\nMoney out: ${money(totals.expense)}\\nNet movement: ${money(totals.profit)}\\nLow stock: Cooking oil 2L`;window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`,"_blank");}}><MessageCircle size={16}/> Share on WhatsApp</button></div><section className="report-card"><div className="report-brand"><Brand small/><span>DAILY BUSINESS SUMMARY</span></div><h2>Greenway Stores</h2><p className="report-date">Tuesday, 1 December 2026</p><div className="report-numbers"><div><small>Money in</small><b>{money(totals.income)}</b></div><div><small>Money out</small><b>{money(totals.expense)}</b></div><div><small>Net movement</small><b className="green-text">{money(totals.profit)}</b></div></div><div className="report-note"><AlertTriangle size={17}/><div><b>Needs attention</b><p>Cooking oil 2L is below its reorder level. Yesterday's cash count was short by $12.50.</p></div></div><p className="report-footer">Prepared with LEDGERLY · Track · Manage · Grow</p></section></>}

        {page==="Reports"&&<><div className="page-heading"><div><div className="eyebrow">BUSINESS INTELLIGENCE</div><h1>Reports</h1><p>Understand performance across days, weeks and months.</p></div><button className="button button-light" onClick={()=>setNotice("Your report export will be available when live data is connected.")}><Download size={16}/> Export report</button></div><div className="stat-grid compact"><Stat icon={<TrendingUp/>} label="Revenue this month" value="$8,420.00" trend="+9.4%" positive/><Stat icon={<TrendingDown/>} label="Expenses this month" value="$4,210.00"/><Stat icon={<ChartNoAxesCombined/>} label="Net profit" value="$4,210.00" trend="+14.2%" positive/></div><section className="panel performance-panel report-chart"><div className="panel-head"><div><h2>Income vs expenses</h2><p>Weekly business movement</p></div></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData}><CartesianGrid stroke="#edf1f3" vertical={false}/><XAxis dataKey="day" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false}/><Tooltip/><Bar dataKey="sales" fill="#17ad70" radius={[5,5,0,0]}/><Bar dataKey="expenses" fill="#efb35f" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></section></>}

        {(page==="Team"||page==="Settings"||page==="Plans")&&<><div className="page-heading"><div><div className="eyebrow">BUSINESS ADMINISTRATION</div><h1>{page==="Plans"?"Plans & billing":page}</h1><p>{page==="Team"?"Manage access for the people who help run your business.":page==="Plans"?"Choose the tools that help your business stay in control.":"Manage your business profile, preferences and records."}</p></div></div>{page==="Plans"?<div className="plans-grid"><div className="plan-card"><span>FREE FOREVER</span><h2>$0<small>/ month</small></h2><p>For keeping your basic books.</p><ul><li><Check/> Money in & out</li><li><Check/> Daily profit</li><li><Check/> 30 days of history</li></ul></div><div className="plan-card featured"><span>LEDGERLY PRO</span><h2>$2<small>/ month</small></h2><p>More control. Fewer surprises.</p><ul><li><Check/> Everything in Free</li><li><Check/> Smart Sheet & stock tracking</li><li><Check/> Loss alerts & debtors</li><li><Check/> WhatsApp reports & Excel export</li><li><Check/> Full history</li></ul><button className="button button-primary" onClick={()=>setNotice("Payment setup will be connected after the EcoCash gateway is selected.")}>Start Pro trial <ChevronRight size={15}/></button></div></div>:<section className="panel settings-panel"><div className="setting-row"><div className="setting-icon"><Users/></div><div><b>{page==="Team"?"Team members":"Business profile"}</b><p>{page==="Team"?"2 team members included. Owner, Manager and Staff roles.":"Greenway Stores · Retail · USD"}</p></div><button className="button button-light small" onClick={()=>setNotice("This section will be connected to account settings.")}>Manage</button></div><div className="setting-row"><div className="setting-icon"><ShieldCheck/></div><div><b>Record integrity</b><p>Entries should keep an author, timestamp and audit history.</p></div><span className="stock-state healthy">Enabled in design</span></div><div className="setting-row"><div className="setting-icon"><Activity/></div><div><b>Offline & sync</b><p>Record locally when offline and synchronise when connected.</p></div><span className="stock-state healthy">Prototype</span></div></section>}</>}
      </div>
      <footer className="app-footer"><span>© 2026 LEDGERLY</span><span>Track <i/> Manage <i/> Grow</span><a href="https://github.com/nextlevelbuilder/ui-ux-pro-max-skill" target="_blank" rel="noreferrer">Design system reference</a></footer>
    </main>

    {mobileNav&&<button className="mobile-scrim" onClick={()=>setMobileNav(false)} aria-label="Close navigation"/>}
    {modal&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(null)}}><div className="modal"><div className="modal-head"><div><span className="eyebrow">NEW RECORD</span><h2>{modal==="in"?"Record money in":modal==="out"?"Record money out":"Add stock movement"}</h2></div><button className="icon-button" onClick={()=>setModal(null)}><X size={19}/></button></div>{modal==="stock"?<><label>Item name<input placeholder="e.g. Cooking oil 2L" value={newTitle} onChange={e=>setNewTitle(e.target.value)}/></label><label>Quantity<input type="number" placeholder="0" value={newAmount} onChange={e=>setNewAmount(e.target.value)}/></label><p className="modal-hint">This preview records sample data locally. Live stock ledger and audit trail require the backend.</p><button className="button button-primary full" onClick={()=>{setNotice("Stock movement captured in this preview.");setModal(null);}}>Save stock movement</button></>:<><label>Description<input autoFocus placeholder={modal==="in"?"e.g. Cash sales":"e.g. Transport expense"} value={newTitle} onChange={e=>setNewTitle(e.target.value)}/></label><label>Amount ({currency})<input type="number" min="0" step="0.01" placeholder="0.00" value={newAmount} onChange={e=>setNewAmount(e.target.value)}/></label><label>Category<select value={newCategory} onChange={e=>setNewCategory(e.target.value)}>{(modal==="in"?["Sales","Customer payment","Other income"]:["Stock purchase","Rent","Transport","Wages","Utilities","Other expense"]).map(c=><option key={c}>{c}</option>)}</select></label><div className="modal-hint"><ShieldCheck size={15}/> Saved with the current device time and your account in the live version.</div><button className="button button-primary full" onClick={addEntry}>Save entry <ChevronRight size={16}/></button></>}</div></div>}
    {notice&&<div className="toast"><Check size={16}/>{notice}<button onClick={()=>setNotice("")}><X size={14}/></button></div>}
  </div>;
}
function Stat({icon,label,value,trend,positive,note,warning}:{icon:React.ReactNode;label:string;value:string;trend?:string;positive?:boolean;note?:string;warning?:boolean}) {
  return <div className="stat-card"><div className="stat-top"><span className="stat-icon">{icon}</span>{trend&&<span className={`trend ${positive?"trend-up":"trend-down"}`}>{positive?<TrendingUp size={12}/>:<TrendingDown size={12}/>} {trend}</span>}{warning&&<span className="trend trend-down">Attention</span>}</div><small>{label}</small><strong>{value}</strong>{note&&<span className="stat-note">{note}</span>}</div>;
}
function EntryTable({entries,detailed=false}:{entries:Entry[];detailed?:boolean}) {
  return <div className="entry-table-wrap"><table className="entry-table"><thead><tr><th>DESCRIPTION</th><th>CATEGORY</th><th>DATE</th>{detailed&&<th>RECORDED BY</th>}<th className="align-right">AMOUNT</th></tr></thead><tbody>{entries.map(e=><tr key={e.id}><td><span className={`entry-symbol ${e.direction}`} >{e.direction==="in"?<ArrowDownLeft size={15}/>:<ArrowUpRight size={15}/>}</span><b>{e.title}</b></td><td><span className="category-pill">{e.category}</span></td><td className="muted-cell">{e.date}</td>{detailed&&<td>{e.by}</td>}<td className={`align-right amount ${e.direction}`}>{e.direction==="in"?"+":"−"}{money(e.amount)}</td></tr>)}</tbody></table>{entries.length===0&&<div className="empty-state">No matching entries found.</div>}</div>;
}
export default App;