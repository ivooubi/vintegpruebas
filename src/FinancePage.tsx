import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowDownToLine, CircleAlert, LoaderCircle, Pencil, Plus, Trash2, Wallet, X } from "lucide-react";
import { supabase } from "./lib/supabase";
import type { User } from "@supabase/supabase-js";

type Transaction = {
  id: string;
  user_id: string;
  type: "income" | "expense";
  category: string;
  description: string | null;
  amount: number;
  payment_status: "paid" | "pending" | "void";
  occurred_on: string;
  created_at: string;
  inventory_item_id: string | null;
  inventory_item_cost_id: string | null;
};
type Goal = { id: string; user_id: string; month: string; target_sales: number; target_profit: number };
const currency = (value: number) => value.toLocaleString("es-ES", { style: "currency", currency: "EUR" });
const isoToday = () => {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
};
const monthIso = (d: Date) => [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),"01"].join("-");
const csvCell = (value: unknown) => '"' + String(value ?? "").replace(/"/g,'""') + '"';

export default function FinancePage() {
  const [user,setUser] = useState<User|null>(null);
  const [checking,setChecking] = useState(true);
  const [rows,setRows] = useState<Transaction[]>([]);
  const [loading,setLoading] = useState(false);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [period,setPeriod] = useState("month");
  const [kind,setKind] = useState<"income"|"expense">("income");
  const [category,setCategory] = useState("Venta de prendas");
  const [description,setDescription] = useState("");
  const [amount,setAmount] = useState("");
  const [editingId,setEditingId] = useState<string|null>(null);
  const [paymentStatus,setPaymentStatus] = useState<"paid"|"pending"|"void">("paid");
  const [date,setDate] = useState(isoToday());
  const [targetSales,setTargetSales] = useState("1000");
  const [targetProfit,setTargetProfit] = useState("300");
  const [goalMonth,setGoalMonth] = useState(monthIso(new Date()));

  useEffect(()=>{
    if(!supabase){setChecking(false);return;}
    let active=true;
    void supabase.auth.getSession().then(({data})=>{
      if(active){setUser(data.session?.user??null);setChecking(false);}
    });
    const {data:listener}=supabase.auth.onAuthStateChange((_event,session)=>setUser(session?.user??null));
    return ()=>{active=false;listener.subscription.unsubscribe();};
  },[]);

  const rangeStart = useMemo(()=>{
    const now=new Date();
    if(period==="month") return monthIso(now);
    if(period==="quarter") return monthIso(new Date(now.getFullYear(),now.getMonth()-2,1));
    if(period==="year") return String(now.getFullYear())+"-01-01";
    return null;
  },[period]);

  const loadData = async (uid:string) => {
    if(!supabase)return;
    setLoading(true);setError("");
    const query=supabase.from("financial_transactions")
      .select("id,user_id,type,category,description,amount,payment_status,occurred_on,created_at,inventory_item_id,inventory_item_cost_id")
      .eq("user_id",uid).order("occurred_on",{ascending:false}).limit(1000);
    const [txResult,goalResult]=await Promise.all([
      query,
      supabase.from("monthly_goals").select("id,user_id,month,target_sales,target_profit")
        .eq("user_id",uid).eq("month",goalMonth).maybeSingle()
    ]);
    if(txResult.error)setError("No se pudieron cargar los movimientos. "+txResult.error.message);
    else setRows((txResult.data??[]) as Transaction[]);
    if(goalResult.error)setError(current=>current||"No se pudo cargar el objetivo mensual.");
    else {
      const g=goalResult.data as Goal|null;
      setTargetSales(g?String(g.target_sales):"1000");
      setTargetProfit(g?String(g.target_profit):"300");
    }
    setLoading(false);
  };

  useEffect(()=>{if(user)void loadData(user.id);else{setRows([]);setEditingId(null);}},[user?.id,goalMonth]);

  const filteredRows=useMemo(()=>rangeStart?rows.filter(r=>r.occurred_on>=rangeStart):rows,[rows,rangeStart]);
  const totals=useMemo(()=>{
    const paidIncome=filteredRows.filter(r=>r.type==="income"&&r.payment_status==="paid").reduce((n,r)=>n+Number(r.amount),0);
    const paidExpense=filteredRows.filter(r=>r.type==="expense"&&r.payment_status==="paid").reduce((n,r)=>n+Number(r.amount),0);
    const pending=filteredRows.filter(r=>r.type==="income"&&r.payment_status==="pending").reduce((n,r)=>n+Number(r.amount),0);
    const totalIncome=filteredRows.filter(r=>r.type==="income"&&r.payment_status!=="void").reduce((n,r)=>n+Number(r.amount),0);
    return {paidIncome,paidExpense,profit:paidIncome-paidExpense,pending,totalIncome};
  },[filteredRows]);

  const chart=useMemo(()=>{
    const now=new Date();
    return Array.from({length:6},(_,i)=>{
      const d=new Date(now.getFullYear(),now.getMonth()-(5-i),1);
      const key=monthIso(d);
      const label=d.toLocaleDateString("es-ES",{month:"short"});
      const monthRows=rows.filter(r=>r.occurred_on.slice(0,7)===key.slice(0,7)&&r.payment_status==="paid");
      return {key,label,income:monthRows.filter(r=>r.type==="income").reduce((n,r)=>n+Number(r.amount),0),expense:monthRows.filter(r=>r.type==="expense").reduce((n,r)=>n+Number(r.amount),0)};
    });
  },[rows]);
  const chartMax=Math.max(1,...chart.flatMap(x=>[x.income,x.expense]));
  const monthIncome=rows.filter(r=>r.type==="income"&&r.payment_status==="paid"&&r.occurred_on.slice(0,7)===goalMonth.slice(0,7)).reduce((n,r)=>n+Number(r.amount),0);
  const monthExpense=rows.filter(r=>r.type==="expense"&&r.payment_status==="paid"&&r.occurred_on.slice(0,7)===goalMonth.slice(0,7)).reduce((n,r)=>n+Number(r.amount),0);
  const monthProfit=monthIncome-monthExpense;
  const pct=(value:number,target:number)=>target>0?Math.min(1,Math.max(0,value/target)):0;

  const saveTransaction=async(e:FormEvent)=>{
    e.preventDefault();
    if(!supabase||!user||saving)return;
    const value=Number(amount);
    if(!Number.isFinite(value)||value<=0){setError("Introduce un importe mayor que cero.");return;}
    setSaving(true);setError("");setNotice("");
    const payload={user_id:user.id,type:kind,category,description:description.trim()||null,amount:value,payment_status:paymentStatus,occurred_on:date};
    const result=editingId
      ? await supabase.from("financial_transactions").update(payload).eq("id",editingId).eq("user_id",user.id).select("id,user_id,type,category,description,amount,payment_status,occurred_on,created_at,inventory_item_id,inventory_item_cost_id").single()
      : await supabase.from("financial_transactions").insert(payload).select("id,user_id,type,category,description,amount,payment_status,occurred_on,created_at,inventory_item_id,inventory_item_cost_id").single();
    setSaving(false);
    if(result.error||!result.data){setError("No se pudo guardar el movimiento. "+(result.error?.message??""));return;}
    const saved=result.data as Transaction;
    setRows(current=>[saved,...current.filter(r=>r.id!==saved.id)].sort((a,b)=>b.occurred_on.localeCompare(a.occurred_on)));
    setAmount("");setDescription("");setEditingId(null);setNotice(editingId?"Movimiento actualizado.":"Movimiento guardado.");
  };

  const removeTransaction=async(id:string)=>{
    if(!supabase||!user)return;
    setError("");setNotice("");
    const {error:deleteError}=await supabase.from("financial_transactions").delete().eq("id",id).eq("user_id",user.id);
    if(deleteError){setError("No se pudo eliminar el movimiento.");return;}
    setRows(current=>current.filter(r=>r.id!==id));if(editingId===id)setEditingId(null);setNotice("Movimiento eliminado.");
  };

  const saveGoal=async(e:FormEvent)=>{
    e.preventDefault();
    if(!supabase||!user)return;
    const sales=Number(targetSales),profit=Number(targetProfit);
    if(!Number.isFinite(sales)||!Number.isFinite(profit)||sales<0||profit<0){setError("Los objetivos no pueden ser negativos.");return;}
    setSaving(true);setError("");setNotice("");
    const {error:goalError}=await supabase.from("monthly_goals")
      .upsert({user_id:user.id,month:goalMonth,target_sales:sales,target_profit:profit},{onConflict:"user_id,month"});
    setSaving(false);
    if(goalError){setError("No se pudo guardar el objetivo mensual.");return;}
    setNotice("Objetivos actualizados.");
  };

  const startEditing=(r:Transaction)=>{setEditingId(r.id);setKind(r.type);setCategory(r.category);setDescription(r.description??"");setAmount(String(r.amount));setPaymentStatus(r.payment_status);setDate(r.occurred_on);setError("");setNotice("");};

  const exportCsv=()=>{
    const lines=[
      ["Fecha","Tipo","Categoría","Descripción","Importe","Estado de cobro","Origen"],
      ...filteredRows.map(r=>[r.occurred_on,r.type==="income"?"Ingreso":"Gasto",r.category,r.description??"",Number(r.amount).toFixed(2),r.payment_status==="paid"?"Cobrado/pagado":r.payment_status==="pending"?"Pendiente":"Anulado",r.inventory_item_id?"Inventario · venta":r.inventory_item_cost_id?"Inventario · coste":"Manual"])
    ];
    const csv="\uFEFF"+lines.map(line=>line.map(csvCell).join(";")).join("\r\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download="vinteg-finanzas-"+isoToday()+".csv";a.click();URL.revokeObjectURL(url);
  };

  if(!supabase)return <section className="workspace-page"><div className="finance-empty"><Wallet size={28}/><h2>Finanzas</h2><p>La conexión con la base de datos no está configurada.</p></div></section>;
  if(checking)return <section className="workspace-page"><div className="finance-empty"><LoaderCircle className="finance-spin" size={25}/><p>Comprobando sesión…</p></div></section>;
  if(!user)return <section className="workspace-page"><div className="finance-empty"><Wallet size={28}/><h2>Tu espacio financiero</h2><p>Inicia sesión desde la sección Chat para registrar y consultar tus datos privados.</p></div></section>;

  return <section className="workspace-page finance-page">
    <div className="workspace-page-head"><div><div className="eyebrow">ESPACIO RESELLER · PRIVADO</div><h1>Finanzas<span>.</span></h1><p>Registra movimientos y consulta los resultados de tu actividad.</p></div><button className="button button-dark" onClick={exportCsv} disabled={!rows.length}><ArrowDownToLine size={16}/> Exportar CSV</button></div>
    <div className="finance-toolbar"><label>Periodo<select value={period} onChange={e=>setPeriod(e.target.value)}><option value="month">Este mes</option><option value="quarter">Últimos 3 meses</option><option value="year">Este año</option><option value="all">Todo el historial</option></select></label><span>{loading?<><LoaderCircle className="finance-spin" size={14}/> Actualizando…</>:filteredRows.length+" movimientos"}</span></div>
    {error&&<div className="finance-alert" role="alert"><CircleAlert size={16}/>{error}</div>}
    {notice&&<div className="finance-notice" role="status">{notice}</div>}
    <div className="workspace-stat-row finance-stats">
      <article><span>Ingresos cobrados</span><strong>{currency(totals.paidIncome)}</strong><small>Movimientos marcados como cobrados</small></article>
      <article><span>Gastos y coste vendido</span><strong>{currency(totals.paidExpense)}</strong><small>Gastos pagados + coste asignado a prendas vendidas</small></article>
      <article><span>Beneficio neto</span><strong className={totals.profit<0?"finance-negative":""}>{currency(totals.profit)}</strong><small>Ingresos cobrados menos gastos y coste de mercancía vendida</small></article>
      <article><span>Pendiente de cobrar</span><strong>{currency(totals.pending)}</strong><small>Ingresos todavía no cobrados</small></article>
    </div>
    <div className="finance-layout">
      <div className="finance-main">
        <section className="workspace-panel"><div className="workspace-panel-head"><div><h2>Evolución de los últimos 6 meses</h2><p>Solo movimientos cobrados o pagados.</p></div></div>
          <div className="finance-chart">{chart.map(m=><div className="finance-chart-month" key={m.key}><div className="finance-chart-bars"><i title={"Ingresos "+currency(m.income)} style={{height:(m.income/chartMax*100)+"%"}}/><i title={"Gastos "+currency(m.expense)} style={{height:(m.expense/chartMax*100)+"%"}}/></div><span>{m.label}</span></div>)}</div>
          <div className="chart-legend"><span><i/> Ingresos</span><span><i/> Gastos</span></div>
        </section>
        <section className="workspace-panel"><div className="workspace-panel-head"><div><h2>Movimientos</h2><p>Los registros se guardan en tu cuenta.</p></div></div>
          {loading?<div className="finance-empty"><LoaderCircle className="finance-spin" size={22}/></div>:filteredRows.length===0?<div className="finance-empty"><Wallet size={24}/><strong>Aún no hay movimientos</strong><p>Añade un ingreso o un gasto para empezar a ver tus resultados.</p></div>:<div className="finance-table-wrap"><table className="workspace-table finance-table"><thead><tr><th>Fecha</th><th>Movimiento</th><th>Estado</th><th>Importe</th><th></th></tr></thead><tbody>{filteredRows.map(r=><tr key={r.id}><td>{new Date(r.occurred_on+"T12:00:00").toLocaleDateString("es-ES")}</td><td><strong>{r.description||r.category}</strong><small className="finance-category">{r.category}</small>{r.inventory_item_id&&<small className="finance-auto-source">Venta automática · Inventario</small>}{r.inventory_item_cost_id&&<small className="finance-auto-source">Coste asignado · Inventario</small>}</td><td><span className={"finance-status "+r.payment_status}>{r.inventory_item_cost_id?"Coste asignado":r.payment_status==="paid"?(r.type==="income"?"Cobrado":"Pagado"):r.payment_status==="pending"?"Pendiente":"Anulado"}</span></td><td className={r.type==="income"?"finance-income":"finance-expense"}>{r.type==="income"?"+":"−"}{currency(Number(r.amount))}</td><td>{r.inventory_item_id||r.inventory_item_cost_id?<span className="finance-auto-lock">Gestionar desde Inventario</span>:<div className="finance-row-actions"><button className="finance-delete" title="Editar movimiento" aria-label="Editar movimiento" onClick={()=>startEditing(r)}><Pencil size={14}/></button><button className="finance-delete" title="Eliminar movimiento" aria-label="Eliminar movimiento" onClick={()=>void removeTransaction(r.id)}><Trash2 size={15}/></button></div>}</td></tr>)}</tbody></table></div>}
        </section>
      </div>
      <div className="finance-side">
        <section className="workspace-panel"><div className="workspace-panel-head"><div><h2>{editingId?"Editar movimiento":"Nuevo movimiento"}</h2><p>Registra ingresos y gastos manualmente.</p></div><span className="finance-add-icon"><Plus size={16}/></span></div>
          <form className="finance-form" onSubmit={saveTransaction}>
            <label>Tipo<select value={kind} onChange={e=>{const next=e.target.value as "income"|"expense";setKind(next);setCategory(next==="income"?"Venta de prendas":"Compra de mercancía");}}><option value="income">Ingreso</option><option value="expense">Gasto</option></select></label>
            <label>Categoría<select value={category} onChange={e=>setCategory(e.target.value)}>{(kind==="income"?["Venta de prendas","Venta de lotes","Envío cobrado","Otros ingresos"]:["Compra de mercancía","Envíos","Packaging","Comisiones","Otros gastos"]).map(x=><option key={x}>{x}</option>)}</select></label>
            <label>Descripción<input value={description} onChange={e=>setDescription(e.target.value)} maxLength={120} placeholder="Ej. Venta de sudadera"/></label>
            <label>Importe (€)<input type="number" min="0.01" step="0.01" required value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0,00"/></label>
            <label>Fecha<input type="date" required value={date} onChange={e=>setDate(e.target.value)}/></label>
            <label>Estado<select value={paymentStatus} onChange={e=>setPaymentStatus(e.target.value as "paid"|"pending"|"void")}><option value="paid">{kind==="income"?"Cobrado":"Pagado"}</option><option value="pending">{kind==="income"?"Pendiente de cobro":"Pendiente de pago"}</option>{editingId&&<option value="void">Anulado</option>}</select></label>
            <button className="button button-dark finance-save" disabled={saving}>{saving?<LoaderCircle className="finance-spin" size={16}/>:<Plus size={16}/>} {editingId?"Guardar cambios":"Guardar movimiento"}</button>{editingId&&<button type="button" className="button finance-cancel" onClick={()=>{setEditingId(null);setAmount("");setDescription("");}}>Cancelar edición <X size={14}/></button>}
          </form>
        </section>
        <section className="workspace-panel"><div className="workspace-panel-head"><div><h2>Objetivos mensuales</h2><p>Define metas de ventas y beneficio.</p></div></div>
          <form className="finance-form" onSubmit={saveGoal}>
            <label>Mes<input type="month" value={goalMonth.slice(0,7)} onChange={e=>setGoalMonth(e.target.value+"-01")}/></label>
            <label>Objetivo de ventas (€)<input type="number" min="0" step="0.01" value={targetSales} onChange={e=>setTargetSales(e.target.value)}/></label>
            <label>Objetivo de beneficio (€)<input type="number" min="0" step="0.01" value={targetProfit} onChange={e=>setTargetProfit(e.target.value)}/></label>
            <button className="button finance-save" disabled={saving}>Guardar objetivos</button>
          </form>
          <div className="finance-goal-progress"><div><span>Ventas cobradas</span><strong>{currency(monthIncome)} / {currency(Number(targetSales)||0)}</strong></div><div className="goal-progress"><span style={{width:pct(monthIncome,Number(targetSales))*100+"%"}}/></div><div><span>Beneficio neto</span><strong>{currency(monthProfit)} / {currency(Number(targetProfit)||0)}</strong></div><div className="goal-progress"><span style={{width:pct(monthProfit,Number(targetProfit))*100+"%"}}/></div><small>El progreso se calcula con movimientos cobrados/pagados del mes seleccionado.</small></div>
        </section>
      </div>
    </div>
    <p className="finance-disclaimer">El coste de mercancía vendida se reconoce cuando marcas la prenda como vendida y se calcula con el coste de compra más el envío asignado por peso. No representa un nuevo pago en esa fecha. Conserva tus justificantes y revisa tus registros.</p>
  </section>;
}
