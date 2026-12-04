import {useCallback,useEffect,useMemo,useState} from 'react';
import {ArrowDownToLine,ArrowUpFromLine,Calculator,ChartNoAxesCombined,Download,FileSpreadsheet,Package,Plus,Printer,Receipt,Save,Trash2} from 'lucide-react';
import {supabase} from './AuthGate';
import './smart-sheet.css';

type Currency='USD'|'ZWG'|'ZAR';
type StockItem={id:string;name:string;unit:string;cost_price:number;selling_price:number;currency:Currency;stock:number};
type Transaction={id:string;transaction_type:string;title:string;category:string;amount:number;currency:Currency;transaction_date:string;notes:string|null};
type Sheet={id:string;name:string;columns:string[];rows:string[][];updatedAt:string};
type SaleLine={id:number;description:string;quantity:string;price:string};
type ExpenseLine={id:number;description:string;category:string;amount:string};
type Props={businessId:string;businessName:string;currency:Currency;items:StockItem[];transactions:Transaction[];onRefresh:()=>Promise<void>};
const today=()=>new Date().toISOString().slice(0,10);
const makeId=()=>Math.random().toString(36).slice(2,10);
const money=(v:number,c:Currency)=>`${c==='ZAR'?'R':c==='ZWG'?'ZiG ':'$'}${Number(v||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
const blankSheet=(name='My spreadsheet'):Sheet=>({id:makeId(),name,columns:['Description','Quantity','Unit price','Total'],rows:Array.from({length:8},()=>['','','','']),updatedAt:new Date().toISOString()});
const colName=(n:number)=>{let s='';while(n>=0){s=String.fromCharCode(n%26+65)+s;n=Math.floor(n/26)-1;}return s;};
const cellPos=(s:string)=>{const m=s.match(/^([A-Z]+)(\d+)$/i);if(!m)return null;let col=0;for(const ch of m[1].toUpperCase())col=col*26+ch.charCodeAt(0)-64;return {r:Number(m[2])-1,c:col-1};};
function evaluateFormula(raw:string,rows:string[][],stack=new Set<string>()):number{
 const expression=raw.trim().startsWith('=')?raw.trim().slice(1):raw.trim();
 const tokens=expression.match(/SUM|[A-Z]+\d+|\d+(?:\.\d+)?%?|[()+\-*/:,]/gi)||[];
 let at=0;
 const readCell=(ref:string):number=>{const pos=cellPos(ref);if(!pos||!rows[pos.r])return 0;const key=`${pos.r}:${pos.c}`;if(stack.has(key))return 0;const v=rows[pos.r][pos.c]||'';if(v.trim().startsWith('=')){const next=new Set(stack);next.add(key);return evaluateFormula(v,rows,next);}const n=Number(v.replace(/,/g,''));return Number.isFinite(n)?n:0;};
 const parsePrimary=():number=>{
  const t=tokens[at++];
  if(!t)return 0;
  if(t==='('){const v=parseAdd();if(tokens[at]===')')at++;return v;}
  if(t.toUpperCase()==='SUM'&&tokens[at]==='('){at++;let total=0;while(at<tokens.length&&tokens[at]!==')'){const first=tokens[at++];if(!first)break;if(tokens[at]===':'){at++;const last=tokens[at++];const a=cellPos(first),b=cellPos(last||'');if(a&&b){for(let r=Math.min(a.r,b.r);r<=Math.max(a.r,b.r);r++)for(let c=Math.min(a.c,b.c);c<=Math.max(a.c,b.c);c++)total+=readCell(`${colName(c)}${r+1}`);}}else if(/^[A-Z]+\d+$/i.test(first))total+=readCell(first);else{const n=Number(first.replace('%',''));total+=first.endsWith('%')?n/100:n;}if(tokens[at]===',')at++;}if(tokens[at]===')')at++;return total;}
  if(/^[A-Z]+\d+$/i.test(t))return readCell(t);
  if(/^\d/.test(t)){const n=Number(t.replace('%',''));return t.endsWith('%')?n/100:n;}
  if(t==='-')return -parsePrimary();
  if(t==='+')return parsePrimary();
  return 0;
 };
 const parseMul=():number=>{let v=parsePrimary();while(tokens[at]==='*'||tokens[at]==='/'){const op=tokens[at++],n=parsePrimary();v=op==='*'?v*n:(n===0?0:v/n);}return v;};
 const parseAdd=():number=>{let v=parseMul();while(tokens[at]==='+'||tokens[at]==='-'){const op=tokens[at++],n=parseMul();v=op==='+'?v+n:v-n;}return v;};
 try{const value=parseAdd();return Number.isFinite(value)?value:0;}catch{return 0;}
}
const displayCell=(value:string,rows:string[][])=>value.trim().startsWith('=')?String(Number(evaluateFormula(value,rows).toFixed(2))):value;
export default function SmartSheet({businessId,businessName,currency,items,transactions,onRefresh}:Props){
 const [mode,setMode]=useState<'templates'|'custom'>('templates');
 const [template,setTemplate]=useState<'sales'|'stock'|'expenses'|'profit'>('sales');
 const [sheets,setSheets]=useState<Sheet[]>([]);
 const [activeId,setActiveId]=useState('');
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [message,setMessage]=useState('');
 const [saleLines,setSaleLines]=useState<SaleLine[]>([{id:1,description:'',quantity:'1',price:''}]);
 const [expenseLines,setExpenseLines]=useState<ExpenseLine[]>([{id:1,description:'',category:'Operating expense',amount:''}]);
 const [stockItemId,setStockItemId]=useState('');
 const [stockAction,setStockAction]=useState<'in'|'out'>('in');
 const [stockQty,setStockQty]=useState('1');
 const [stockCost,setStockCost]=useState('');
 const [stockDate,setStockDate]=useState(today());
 const [posting,setPosting]=useState(false);
 const [newSheetName,setNewSheetName]=useState('');
 const activeSheet=sheets.find(s=>s.id===activeId)||sheets[0];
 const currencyItems=useMemo(()=>items.filter(i=>i.currency===currency),[items,currency]);
 const currencyTx=useMemo(()=>transactions.filter(t=>t.currency===currency),[transactions,currency]);
 const salesTotal=saleLines.reduce((s,l)=>s+Math.max(0,Number(l.quantity)||0)*Math.max(0,Number(l.price)||0),0);
 const expenseTotal=expenseLines.reduce((s,l)=>s+Math.max(0,Number(l.amount)||0),0);
 const income=currencyTx.filter(t=>['income','sale'].includes(t.transaction_type)).reduce((s,t)=>s+Number(t.amount),0);
 const expenses=currencyTx.filter(t=>['expense','purchase'].includes(t.transaction_type)).reduce((s,t)=>s+Number(t.amount),0);
 const loadSheets=useCallback(async()=>{
  if(!supabase||!businessId){setSheets([]);setActiveId('');setLoading(false);return;}
  setLoading(true);setMessage('');
  try{
   const r=await supabase.from('business_settings').select('settings').eq('business_id',businessId).maybeSingle();
   if(r.error)throw r.error;
   const stored=(r.data?.settings as any)?.smart_sheets;
   const next=Array.isArray(stored)?stored as Sheet[]:[];
   setSheets(next);setActiveId(next[0]?.id||'');
  }catch(e){setMessage(e instanceof Error?e.message:'Could not load spreadsheets.');}
  finally{setLoading(false);}
 },[businessId]);
 useEffect(()=>{void loadSheets()},[loadSheets]);
 const saveSheets=async(next:Sheet[],success='Spreadsheet saved.')=>{
  if(!supabase||!businessId)return;
  setSaving(true);setMessage('');
  try{
   const current=await supabase.from('business_settings').select('settings').eq('business_id',businessId).maybeSingle();
   if(current.error)throw current.error;
   const merged={...((current.data?.settings||{}) as Record<string,unknown>),smart_sheets:next};
   let result;
   if(current.data)result=await supabase.from('business_settings').update({settings:merged,updated_at:new Date().toISOString()}).eq('business_id',businessId);
   else result=await supabase.from('business_settings').insert({business_id:businessId,settings:merged});
   if(result.error)throw result.error;
   setSheets(next);setMessage(success);
  }catch(e){setMessage(e instanceof Error?e.message:'Could not save. Check that your account has spreadsheet settings permission.');}
  finally{setSaving(false);}
 };
 const createSheet=async()=>{
  const sheet=blankSheet(newSheetName.trim()||'My spreadsheet');
  const next=[...sheets,sheet];setActiveId(sheet.id);setNewSheetName('');await saveSheets(next,'New spreadsheet created.');
 };
 const updateSheet=(patch:Partial<Sheet>)=>{
  if(!activeSheet)return;
  setSheets(prev=>prev.map(s=>s.id===activeSheet.id?{...s,...patch,updatedAt:new Date().toISOString()}:s));
 };
 const persistActive=async()=>{
  if(!activeSheet)return;
  await saveSheets(sheets.map(s=>s.id===activeSheet.id?{...activeSheet,updatedAt:new Date().toISOString()}:s));
 };
 const deleteSheet=async()=>{
  if(!activeSheet||!confirm(`Delete "${activeSheet.name}"? This cannot be undone.`))return;
  const next=sheets.filter(s=>s.id!==activeSheet.id);setActiveId(next[0]?.id||'');await saveSheets(next,'Spreadsheet deleted.');
 };
 const addColumn=()=>{if(!activeSheet)return;updateSheet({columns:[...activeSheet.columns,`Column ${activeSheet.columns.length+1}`],rows:activeSheet.rows.map(r=>[...r,''])});};
 const addRow=()=>{if(!activeSheet)return;updateSheet({rows:[...activeSheet.rows,Array(activeSheet.columns.length).fill('')]});};
 const updateCell=(ri:number,ci:number,value:string)=>{
  if(!activeSheet)return;const rows=activeSheet.rows.map(r=>[...r]);while(rows[ri].length<activeSheet.columns.length)rows[ri].push('');rows[ri][ci]=value;updateSheet({rows});
 };
 const exportCsv=(filename:string,rows:(string|number)[][])=>{
  const csv=rows.map(row=>row.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\r\n');
  const blob=new Blob([`\uFEFF${csv}`],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.csv';a.click();URL.revokeObjectURL(url);
 };
 const postSales=async()=>{
  if(!supabase||!businessId)return;
  const lines=saleLines.filter(l=>l.description.trim()&&Number(l.quantity)>0&&Number(l.price)>0);
  if(!lines.length)return setMessage('Add at least one sales line with a description, quantity and price.');
  setPosting(true);setMessage('');
  try{
   const user=await supabase.auth.getUser();if(user.error)throw user.error;
   const total=lines.reduce((s,l)=>s+Number(l.quantity)*Number(l.price),0);
   const details=lines.map(l=>`${l.description}: ${l.quantity} × ${money(Number(l.price),currency)}`).join(' | ');
   const r=await supabase.from('transactions').insert({business_id:businessId,transaction_type:'sale',title:`Sales sheet · ${today()}`,category:'Sales',amount:total,currency,transaction_date:today(),notes:details,created_by:user.data.user?.id});
   if(r.error)throw r.error;
   setSaleLines([{id:Date.now(),description:'',quantity:'1',price:''}]);await onRefresh();setMessage(`Sales of ${money(total,currency)} posted to Money in & out.`);
  }catch(e){setMessage(e instanceof Error?e.message:'Could not post sales.');}
  finally{setPosting(false);}
 };
 const postExpenses=async()=>{
  if(!supabase||!businessId)return;
  const lines=expenseLines.filter(l=>l.description.trim()&&Number(l.amount)>0);
  if(!lines.length)return setMessage('Add at least one expense with a description and amount.');
  setPosting(true);setMessage('');
  try{
   const user=await supabase.auth.getUser();if(user.error)throw user.error;
   const rows=lines.map(l=>({business_id:businessId,transaction_type:'expense',title:l.description.trim(),category:l.category||'Operating expense',amount:Number(l.amount),currency,transaction_date:today(),notes:'Recorded from Smart Sheet',created_by:user.data.user?.id}));
   const r=await supabase.from('transactions').insert(rows);if(r.error)throw r.error;
   setExpenseLines([{id:Date.now(),description:'',category:'Operating expense',amount:''}]);await onRefresh();setMessage(`${lines.length} expense record(s) posted to Money in & out.`);
  }catch(e){setMessage(e instanceof Error?e.message:'Could not post expenses.');}
  finally{setPosting(false);}
 };
 const postStock=async()=>{
  if(!supabase||!businessId)return;
  const item=currencyItems.find(i=>i.id===stockItemId),q=Number(stockQty),c=Number(stockCost||item?.cost_price||0);
  if(!item)return setMessage('Choose an item from Resources first.');
  if(!Number.isFinite(q)||q<=0)return setMessage('Enter a quantity greater than zero.');
  setPosting(true);setMessage('');
  try{
   const user=await supabase.auth.getUser();if(user.error)throw user.error;
   const r=await supabase.from('stock_movements').insert({business_id:businessId,catalog_item_id:item.id,movement_type:stockAction==='in'?'purchase':'adjustment',quantity_change:stockAction==='in'?q:-q,unit_cost:c,currency,movement_date:stockDate,created_by:user.data.user?.id,notes:stockAction==='in'?'Stock received from Smart Sheet':'Stock issued from Smart Sheet'});
   if(r.error)throw r.error;
   setStockQty('1');await onRefresh();setMessage(`${stockAction==='in'?'Stock received':'Stock issued'}: ${q} ${item.unit} · ${item.name}.`);
  }catch(e){setMessage(e instanceof Error?e.message:'Could not update stock.');}
  finally{setPosting(false);}
 };
 const templateExport=()=>{
  if(template==='sales')exportCsv('sales-sheet',[['Description','Quantity','Unit price','Line total'],...saleLines.map(l=>[l.description,l.quantity,l.price,(Number(l.quantity)||0)*(Number(l.price)||0)])]);
  else if(template==='expenses')exportCsv('expenses-sheet',[['Description','Category','Amount'],...expenseLines.map(l=>[l.description,l.category,l.amount])]);
  else if(template==='stock')exportCsv('stock-sheet',[['Item','Unit','Current stock','Cost price','Selling price','Stock value'],...currencyItems.map(i=>[i.name,i.unit,i.stock,i.cost_price,i.selling_price,i.stock*i.cost_price])]);
  else exportCsv('profit-loss-report',[['Metric','Amount'],['Income',income],['Expenses',expenses],['Net movement',income-expenses]]);
 };
 const print=()=>window.print();
 const addSaleLine=()=>setSaleLines(p=>[...p,{id:Date.now(),description:'',quantity:'1',price:''}]);
 const addExpenseLine=()=>setExpenseLines(p=>[...p,{id:Date.now(),description:'',category:'Operating expense',amount:''}]);
 const tabs=[{id:'sales',label:'Sales',icon:Receipt},{id:'stock',label:'Stock',icon:Package},{id:'expenses',label:'Expenses',icon:ArrowUpFromLine},{id:'profit',label:'Profit & loss',icon:ChartNoAxesCombined}] as const;
 return <div className="smart-sheet-page">
  <div className="smart-sheet-heading"><div><span className="ss-eyebrow">LEDGERLY WORKSPACE</span><h1>Smart Sheet</h1><p>Business spreadsheets and calculations for {businessName}</p></div><div className="ss-actions"><button className="ss-button secondary" onClick={templateExport}><Download size={15}/> Export CSV</button><button className="ss-button secondary" onClick={print}><Printer size={15}/> Print / PDF</button></div></div>
  <div className="ss-modebar"><button className={mode==='templates'?'active':''} onClick={()=>setMode('templates')}><FileSpreadsheet size={16}/> Business templates</button><button className={mode==='custom'?'active':''} onClick={()=>setMode('custom')}><Calculator size={16}/> My spreadsheets</button></div>
  {mode==='templates'?<>
   <div className="ss-tabs">{tabs.map(t=><button key={t.id} className={template===t.id?'active':''} onClick={()=>setTemplate(t.id)}><t.icon size={16}/>{t.label}</button>)}</div>
   {template==='sales'&&<section className="ss-panel"><div className="ss-panel-head"><div><h2>Sales worksheet</h2><p>Calculate each sale and post the finished total to your business ledger.</p></div><span className="ss-chip">Live calculations</span></div><div className="ss-table-scroll"><table className="ss-table"><thead><tr><th>Product / description</th><th>Quantity</th><th>Unit selling price</th><th>Line total</th><th></th></tr></thead><tbody>{saleLines.map(l=><tr key={l.id}><td><input value={l.description} onChange={e=>setSaleLines(p=>p.map(x=>x.id===l.id?{...x,description:e.target.value}:x))} placeholder="e.g. 2L cooking oil"/></td><td><input type="number" min="0" step="any" value={l.quantity} onChange={e=>setSaleLines(p=>p.map(x=>x.id===l.id?{...x,quantity:e.target.value}:x))}/></td><td><input type="number" min="0" step="any" value={l.price} onChange={e=>setSaleLines(p=>p.map(x=>x.id===l.id?{...x,price:e.target.value}:x))} placeholder="0.00"/></td><td className="ss-total-cell">{money((Number(l.quantity)||0)*(Number(l.price)||0),currency)}</td><td><button className="ss-icon-button" onClick={()=>setSaleLines(p=>p.length>1?p.filter(x=>x.id!==l.id):p)} aria-label="Remove line"><Trash2 size={14}/></button></td></tr>)}</tbody></table></div><div className="ss-table-footer"><button className="ss-button secondary" onClick={addSaleLine}><Plus size={15}/> Add sales row</button><div className="ss-grand-total"><span>Sales total</span><strong>{money(salesTotal,currency)}</strong></div></div><div className="ss-panel-bottom"><span>Posting creates one sale record in Money in & out.</span><button className="ss-button primary" disabled={posting} onClick={()=>void postSales()}><Save size={15}/>{posting?'Posting…':'Post sales to ledger'}</button></div></section>}
   {template==='expenses'&&<section className="ss-panel"><div className="ss-panel-head"><div><h2>Expense worksheet</h2><p>Record operating costs and send them to your business ledger.</p></div><span className="ss-chip">Live calculations</span></div><div className="ss-table-scroll"><table className="ss-table"><thead><tr><th>Description</th><th>Expense category</th><th>Amount ({currency})</th><th></th></tr></thead><tbody>{expenseLines.map(l=><tr key={l.id}><td><input value={l.description} onChange={e=>setExpenseLines(p=>p.map(x=>x.id===l.id?{...x,description:e.target.value}:x))} placeholder="e.g. Transport"/></td><td><select value={l.category} onChange={e=>setExpenseLines(p=>p.map(x=>x.id===l.id?{...x,category:e.target.value}:x))}><option>Operating expense</option><option>Rent</option><option>Transport</option><option>Electricity</option><option>Salaries</option><option>Packaging</option><option>Marketing</option><option>Repairs</option><option>Other</option></select></td><td><input type="number" min="0" step="any" value={l.amount} onChange={e=>setExpenseLines(p=>p.map(x=>x.id===l.id?{...x,amount:e.target.value}:x))} placeholder="0.00"/></td><td><button className="ss-icon-button" onClick={()=>setExpenseLines(p=>p.length>1?p.filter(x=>x.id!==l.id):p)} aria-label="Remove line"><Trash2 size={14}/></button></td></tr>)}</tbody></table></div><div className="ss-table-footer"><button className="ss-button secondary" onClick={addExpenseLine}><Plus size={15}/> Add expense row</button><div className="ss-grand-total"><span>Total expenses</span><strong>{money(expenseTotal,currency)}</strong></div></div><div className="ss-panel-bottom"><span>Each expense line becomes a separate ledger entry.</span><button className="ss-button primary" disabled={posting} onClick={()=>void postExpenses()}><Save size={15}/>{posting?'Posting…':'Post expenses to ledger'}</button></div></section>}
   {template==='stock'&&<><section className="ss-panel"><div className="ss-panel-head"><div><h2>Stock control</h2><p>Stock balances are read from Resources and updated through stock movements.</p></div><span className="ss-chip">{currencyItems.length} items</span></div><div className="ss-stock-form"><label>Choose item<select value={stockItemId} onChange={e=>{setStockItemId(e.target.value);const item=currencyItems.find(i=>i.id===e.target.value);setStockCost(String(item?.cost_price||''));}}><option value="">Select an item…</option>{currencyItems.map(i=><option key={i.id} value={i.id}>{i.name} · {i.stock} {i.unit} available</option>)}</select></label><label>Movement<select value={stockAction} onChange={e=>setStockAction(e.target.value as 'in'|'out')}><option value="in">Stock received (in)</option><option value="out">Stock issued (out)</option></select></label><label>Quantity<input type="number" min="0.01" step="any" value={stockQty} onChange={e=>setStockQty(e.target.value)}/></label><label>Unit cost ({currency})<input type="number" min="0" step="any" value={stockCost} onChange={e=>setStockCost(e.target.value)}/></label><label>Date<input type="date" value={stockDate} onChange={e=>setStockDate(e.target.value)}/></label><button className="ss-button primary" disabled={posting||!currencyItems.length} onClick={()=>void postStock()}>{stockAction==='in'?<ArrowDownToLine size={15}/>:<ArrowUpFromLine size={15}/>} {posting?'Saving…':stockAction==='in'?'Record stock received':'Record stock issued'}</button></div>{!currencyItems.length&&<div className="ss-empty">Add products in Resources before recording stock movements.</div>}</section><section className="ss-panel"><div className="ss-panel-head"><div><h2>Current stock sheet</h2><p>Live quantities from the stock movement history.</p></div></div><div className="ss-table-scroll"><table className="ss-table"><thead><tr><th>Item</th><th>Unit</th><th>On hand</th><th>Cost price</th><th>Selling price</th><th>Stock value</th><th>Status</th></tr></thead><tbody>{currencyItems.map(i=><tr key={i.id}><td><b>{i.name}</b></td><td>{i.unit}</td><td>{i.stock}</td><td>{money(i.cost_price,currency)}</td><td>{money(i.selling_price,currency)}</td><td>{money(i.stock*i.cost_price,currency)}</td><td><span className={i.stock<=5?'ss-low':'ss-ok'}>{i.stock<=5?'Low stock':'In stock'}</span></td></tr>)}</tbody></table>{!currencyItems.length&&<div className="ss-empty">No items in Resources yet.</div>}</div></section></>}
   {template==='profit'&&<section className="ss-panel"><div className="ss-panel-head"><div><h2>Profit & loss summary</h2><p>Calculated from transactions already recorded for {businessName} in {currency}.</p></div><span className="ss-chip">Ledger linked</span></div><div className="ss-profit-grid"><div><span>Income & sales</span><strong>{money(income,currency)}</strong></div><div><span>Expenses & purchases</span><strong>{money(expenses,currency)}</strong></div><div className={income-expenses>=0?'positive':'negative'}><span>Net movement</span><strong>{money(income-expenses,currency)}</strong></div></div><div className="ss-note">This is a cash-movement summary, not a formal accounting profit statement. It includes the income and expense entries recorded in Money in & out.</div><div className="ss-panel-bottom"><span>{currencyTx.length} ledger entries included.</span><button className="ss-button secondary" onClick={()=>exportCsv('profit-loss-report',[['Metric','Amount'],['Income & sales',income],['Expenses & purchases',expenses],['Net movement',income-expenses]])}><Download size={15}/> Export report</button></div></section>}
  </>:<section className="ss-panel">
   <div className="ss-panel-head"><div><h2>My spreadsheets</h2><p>Create your own worksheets, enter formulas and save them to this business account.</p></div><span className="ss-chip">Cloud saved</span></div>
   <div className="ss-custom-toolbar"><div className="ss-sheet-picker"><select value={activeSheet?.id||''} onChange={e=>setActiveId(e.target.value)} disabled={!sheets.length}><option value="">Choose spreadsheet</option>{sheets.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select><input value={newSheetName} onChange={e=>setNewSheetName(e.target.value)} placeholder="Name a new sheet"/><button className="ss-button primary" onClick={()=>void createSheet()} disabled={saving}><Plus size={15}/> New sheet</button></div>{activeSheet&&<div className="ss-sheet-actions"><button className="ss-button secondary" onClick={()=>void persistActive()} disabled={saving}><Save size={15}/>{saving?'Saving…':'Save changes'}</button><button className="ss-button secondary" onClick={()=>exportCsv(activeSheet.name,[activeSheet.columns,...activeSheet.rows.map(r=>r.map(v=>displayCell(v,activeSheet.rows)))])}><Download size={15}/> CSV</button><button className="ss-icon-button danger" onClick={()=>void deleteSheet()} aria-label="Delete spreadsheet"><Trash2 size={15}/></button></div>}</div>
   {loading?<div className="ss-empty">Loading your spreadsheets…</div>:!activeSheet?<div className="ss-empty">No custom spreadsheets yet. Create one above to start recording.</div>:<>
    <div className="ss-sheet-title"><input aria-label="Spreadsheet name" value={activeSheet.name} onChange={e=>updateSheet({name:e.target.value})}/><span>Changes are saved when you tap Save changes.</span></div>
    <div className="ss-formula-hint">Formula examples: <code>=SUM(B1:B8)</code> · <code>=B1*C1</code> · <code>=A1+B1</code> · <code>=B1/2</code></div>
    <div className="ss-grid-scroll"><table className="ss-grid"><thead><tr><th className="row-number">#</th>{activeSheet.columns.map((c,i)=><th key={i}><input value={c} onChange={e=>updateSheet({columns:activeSheet.columns.map((x,j)=>j===i?e.target.value:x)})}/></th>)}</tr></thead><tbody>{activeSheet.rows.map((row,ri)=><tr key={ri}><th className="row-number">{ri+1}</th>{activeSheet.columns.map((_,ci)=><td key={ci}><input aria-label={`${colName(ci)}${ri+1}`} value={row[ci]||''} onChange={e=>updateCell(ri,ci,e.target.value)} onBlur={e=>{if(e.target.value.trim().startsWith('='))updateCell(ri,ci,e.target.value.trim().toUpperCase());}}/><span className="ss-cell-value">{row[ci]?.trim().startsWith('=')?displayCell(row[ci],activeSheet.rows):''}</span></td>)}</tr>)}</tbody></table></div>
    <div className="ss-grid-actions"><button className="ss-button secondary" onClick={addRow}><Plus size={14}/> Add row</button><button className="ss-button secondary" onClick={addColumn}><Plus size={14}/> Add column</button><span>{activeSheet.rows.length} rows · {activeSheet.columns.length} columns</span></div>
   </>}
  </section>}
  {message&&<div className="ss-message" role="status">{message}</div>}
  <div className="ss-footnote">Every worksheet belongs to the selected business. Switch businesses to work with a separate set of records.</div>
 </div>;
}
