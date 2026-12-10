import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Boxes, CircleAlert, LoaderCircle, Package, Plus, ShoppingBag, Wallet } from "lucide-react";
import { supabase } from "./lib/supabase";
import type { User } from "@supabase/supabase-js";

type Destination = "Catálogo" | "Compras e inventario" | "Ventas" | "Finanzas" | "Herramientas";
type Props = { onNavigate: (destination: Destination) => void };
type Transaction = { id:string; type:"income"|"expense"; category:string; description:string|null; amount:number; payment_status:"paid"|"pending"|"void"; occurred_on:string; inventory_item_id:string|null; inventory_item_cost_id:string|null };
type InventoryItem = { id:string; name:string; status:"available"|"reserved"|"sold"|"removed"; cost:number; sold_price:number|null; created_at:string };
type Batch = { id:string; total_kg:number; remaining_kg:number };
type Order = { id:string; status:string; created_at:string };
const money=(value:number)=>value.toLocaleString("es-ES",{style:"currency",currency:"EUR"});
const monthStart=(date:Date)=>date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-01";
const monthKey=(date:Date)=>date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0");

export default function DashboardPage({onNavigate}:Props) {
  const [user,setUser]=useState<User|null>(null);
  const [checking,setChecking]=useState(true);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [transactions,setTransactions]=useState<Transaction[]>([]);
  const [items,setItems]=useState<InventoryItem[]>([]);
  const [batches,setBatches]=useState<Batch[]>([]);
  const [orders,setOrders]=useState<Order[]>([]);

  useEffect(()=>{
    if(!supabase){setChecking(false);return;}
    let active=true;
    void supabase.auth.getSession().then(({data})=>{if(active){setUser(data.session?.user??null);setChecking(false);}});
    const {data:listener}=supabase.auth.onAuthStateChange((_event,session)=>setUser(session?.user??null));
    return ()=>{active=false;listener.subscription.unsubscribe();};
  },[]);

  useEffect(()=>{
    if(!supabase||!user)return;
    let active=true;
    const load=async()=>{
      setLoading(true);setError("");
      const [txResult,itemResult,batchResult,orderResult]=await Promise.all([
        supabase!.from("financial_transactions").select("id,type,category,description,amount,payment_status,occurred_on,inventory_item_id,inventory_item_cost_id").eq("user_id",user.id).order("occurred_on",{ascending:false}).limit(300),
        supabase!.from("inventory_items").select("id,name,status,cost,sold_price,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(500),
        supabase!.from("inventory_batches").select("id,total_kg,remaining_kg").eq("user_id",user.id).limit(200),
        supabase!.from("orders").select("id,status,created_at").eq("customer_id",user.id).order("created_at",{ascending:false}).limit(100)
      ]);
      if(!active)return;
      if(txResult.error||itemResult.error||batchResult.error||orderResult.error)setError("Algunos datos no se han podido actualizar. Comprueba tu conexión.");
      setTransactions((txResult.data??[]) as Transaction[]);
      setItems((itemResult.data??[]) as InventoryItem[]);
      setBatches((batchResult.data??[]) as Batch[]);
      setOrders((orderResult.data??[]) as Order[]);
      setLoading(false);
    };
    void load();
    return ()=>{active=false;};
  },[user?.id]);

  const now=new Date();
  const thisMonth=monthStart(now);
  const currentRows=transactions.filter(row=>row.occurred_on>=thisMonth);
  const income=currentRows.filter(row=>row.type==="income"&&row.payment_status==="paid").reduce((n,row)=>n+Number(row.amount),0);
  const expenses=currentRows.filter(row=>row.type==="expense"&&row.payment_status==="paid").reduce((n,row)=>n+Number(row.amount),0);
  const profit=income-expenses;
  const pending=currentRows.filter(row=>row.type==="income"&&row.payment_status==="pending").reduce((n,row)=>n+Number(row.amount),0);
  const availableItems=items.filter(item=>item.status==="available"||item.status==="reserved");
  const inventoryValue=availableItems.reduce((n,item)=>n+Number(item.cost),0);
  const soldItems=items.filter(item=>item.status==="sold");
  const activeOrders=orders.filter(order=>!["delivered","rejected","cancelled"].includes(order.status));
  const recent=transactions.slice(0,6);
  const chart=useMemo(()=>Array.from({length:6},(_,index)=>{
    const date=new Date(now.getFullYear(),now.getMonth()-(5-index),1);
    const key=monthKey(date);
    const rows=transactions.filter(row=>row.occurred_on.slice(0,7)===key&&row.payment_status==="paid");
    return {key,label:date.toLocaleDateString("es-ES",{month:"short"}),income:rows.filter(row=>row.type==="income").reduce((n,row)=>n+Number(row.amount),0),expenses:rows.filter(row=>row.type==="expense").reduce((n,row)=>n+Number(row.amount),0)};
  }),[transactions]);
  const chartMax=Math.max(1,...chart.flatMap(row=>[row.income,row.expenses]));
  const hasActivity=transactions.length>0||items.length>0||batches.length>0||orders.length>0;

  if(checking)return <section className="dashboard-page"><div className="dashboard-loading"><LoaderCircle size={24} className="finance-spin"/> Cargando tu negocio…</div></section>;
  if(!user)return <section className="dashboard-page"><div className="dashboard-empty"><Wallet size={28}/><h2>Tu negocio empieza aquí</h2><p>Inicia sesión para consultar tus compras, ventas e información financiera.</p></div></section>;

  return <section className="dashboard-page">
    <div className="dashboard-welcome">
      <div><div className="eyebrow">TU NEGOCIO, EN UN SOLO SITIO</div><h1>Todo bajo control<span>.</span></h1><p>Este es el resumen de tu actividad de este mes.</p></div>
      <button className="button button-dark" onClick={()=>onNavigate("Catálogo")}><ShoppingBag size={16}/> Explorar lotes</button>
    </div>
    {error&&<div className="finance-alert" role="alert"><CircleAlert size={16}/>{error}</div>}
    <div className="dashboard-period"><span>RESUMEN MENSUAL</span><span>{now.toLocaleDateString("es-ES",{month:"long",year:"numeric"})}</span>{loading&&<LoaderCircle size={14} className="finance-spin"/>}</div>
    <div className="dashboard-kpis">
      <article className="dashboard-kpi"><div className="dashboard-kpi-top"><span>Ingresos</span><span className="dashboard-kpi-icon"><ArrowUpRight size={17}/></span></div><strong>{money(income)}</strong><small>Dinero cobrado este mes</small></article>
      <article className="dashboard-kpi"><div className="dashboard-kpi-top"><span>Gastos</span><span className="dashboard-kpi-icon"><ArrowDownRight size={17}/></span></div><strong>{money(expenses)}</strong><small>Gastos pagados este mes</small></article>
      <article className="dashboard-kpi"><div className="dashboard-kpi-top"><span>Beneficio neto</span><span className="dashboard-kpi-icon"><Wallet size={17}/></span></div><strong className={profit<0?"finance-negative":""}>{money(profit)}</strong><small>Ingresos menos gastos pagados</small></article>
      <article className="dashboard-kpi"><div className="dashboard-kpi-top"><span>Coste de prendas sin vender</span><span className="dashboard-kpi-icon"><Boxes size={17}/></span></div><strong>{money(inventoryValue)}</strong><small>{availableItems.length} prendas disponibles o reservadas</small></article>
    </div>
    <div className="dashboard-main-grid">
      <section className="dashboard-panel dashboard-chart-panel">
        <div className="dashboard-panel-head"><div><h2>Tu evolución</h2><p>Ingresos y gastos de los últimos seis meses.</p></div><button className="text-link" onClick={()=>onNavigate("Finanzas")}>Ver finanzas <ArrowRight size={15}/></button></div>
        <div className="dashboard-chart">{chart.map(row=><div className="dashboard-chart-month" key={row.key}><div className="dashboard-chart-bars"><i className="income" style={{height:(row.income/chartMax*100)+"%"}}/><i className="expense" style={{height:(row.expenses/chartMax*100)+"%"}}/></div><span>{row.label}</span></div>)}</div>
        <div className="dashboard-chart-legend"><span><i className="income"/>Ingresos</span><span><i className="expense"/>Gastos</span></div>
      </section>
      <section className="dashboard-panel dashboard-activity-panel">
        <div className="dashboard-panel-head"><div><h2>Últimos movimientos</h2><p>La actividad reciente de tu negocio.</p></div><button className="text-link" onClick={()=>onNavigate("Finanzas")}>Ver todos <ArrowRight size={15}/></button></div>
        {recent.length?<div className="dashboard-activity-list">{recent.map(row=><div className="dashboard-activity-row" key={row.id}><span className={"dashboard-activity-icon "+row.type}>{row.type==="income"?<ArrowUpRight size={16}/>:<ArrowDownRight size={16}/>}</span><div className="dashboard-activity-copy"><strong>{row.description||row.category}</strong><small>{new Date(row.occurred_on+"T12:00:00").toLocaleDateString("es-ES")}</small></div><b className={row.type==="income"?"dashboard-income":"dashboard-expense"}>{row.type==="income"?"+":"−"}{money(Number(row.amount))}</b></div>)}</div>:<div className="dashboard-activity-empty"><Activity size={22}/><strong>Aún no hay movimientos</strong><span>Cuando registres una compra, gasto o venta, aparecerá aquí.</span></div>}
      </section>
    </div>
    <section className="dashboard-bottom-grid">
      <article className="dashboard-panel dashboard-summary-panel"><div className="dashboard-panel-head"><div><h2>Tu actividad</h2><p>Una vista rápida del estado de tu negocio.</p></div></div><div className="dashboard-summary-row"><span><Package size={16}/> Pedidos por llegar</span><strong>{activeOrders.length}</strong></div><div className="dashboard-summary-row"><span><Boxes size={16}/> Lotes en inventario</span><strong>{batches.length}</strong></div><div className="dashboard-summary-row"><span><ShoppingBag size={16}/> Prendas vendidas</span><strong>{soldItems.length}</strong></div>{pending>0&&<div className="dashboard-pending">Tienes {money(pending)} pendientes de cobro.</div>}</article>
      <article className="dashboard-panel dashboard-shortcuts"><div className="dashboard-panel-head"><div><h2>Accesos rápidos</h2><p>Ve directamente a lo que necesitas.</p></div></div><button onClick={()=>onNavigate("Compras e inventario")}><span><Boxes size={17}/></span><b>Gestionar compras e inventario</b><ArrowRight size={16}/></button><button onClick={()=>onNavigate("Ventas")}><span><ShoppingBag size={17}/></span><b>Registrar una venta</b><ArrowRight size={16}/></button><button onClick={()=>onNavigate("Finanzas")}><span><Wallet size={17}/></span><b>Revisar mis finanzas</b><ArrowRight size={16}/></button><button onClick={()=>onNavigate("Herramientas")}><span><Plus size={17}/></span><b>Abrir calculadoras</b><ArrowRight size={16}/></button></article>
    </section>
    {!hasActivity&&<div className="dashboard-first-step"><div><strong>Empieza registrando tu primera compra.</strong><p>Añade el lote y su coste. Después podrás desglosar prendas, registrar ventas y ver cómo evoluciona tu beneficio.</p></div><button className="button button-dark" onClick={()=>onNavigate("Compras e inventario")}>Añadir primera compra <ArrowRight size={15}/></button></div>}
  </section>;
}
