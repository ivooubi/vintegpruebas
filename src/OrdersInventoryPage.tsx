import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Boxes, CircleAlert, LoaderCircle, Package, Plus, Search, Truck, X } from "lucide-react";
import { supabase } from "./lib/supabase";
import type { User } from "@supabase/supabase-js";

type View = "orders" | "inventory";
type OrderLine = { id:string; lot_name_snapshot:string; sku_snapshot:string; quantity_kg:number; price_per_kg:number; line_total:number };
type Order = { id:string; order_number:string; status:string; subtotal:number; shipping_cost:number|null; total:number; created_at:string; order_items:OrderLine[] };
type Batch = { id:string; user_id:string; source_order_item_id:string|null; source_order_number:string|null; lot_name:string; total_kg:number; remaining_kg:number; total_cost:number; allocation_method:"average"|"manual"; created_at:string };
type Item = { id:string; user_id:string; batch_id:string|null; name:string; category:string|null; brand:string|null; size:string|null; condition:string|null; cost:number; asking_price:number|null; sold_price:number|null; status:"available"|"reserved"|"sold"|"removed"; sold_at:string|null; created_at:string };
const money=(n:number)=>Number(n||0).toLocaleString("es-ES",{style:"currency",currency:"EUR"});
const dateLabel=(value:string)=>new Date(value).toLocaleDateString("es-ES",{day:"2-digit",month:"short",year:"numeric"});
const orderStatus:Record<string,string>={request_received:"Solicitud recibida",pending_confirmation:"Pendiente de confirmar",accepted:"Aceptado",preparing:"Preparando",shipped:"Enviado",delivered:"Entregado",rejected:"Rechazado",cancelled:"Cancelado"};
const itemStatus:Record<string,string>={available:"Disponible",reserved:"Reservada",sold:"Vendida",removed:"Retirada"};

export default function OrdersInventoryPage({initialView}:{initialView:View}) {
  const [view,setView]=useState<View>(initialView);
  const [user,setUser]=useState<User|null>(null);
  const [checking,setChecking]=useState(true);
  const [loading,setLoading]=useState(false);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [orders,setOrders]=useState<Order[]>([]);
  const [batches,setBatches]=useState<Batch[]>([]);
  const [items,setItems]=useState<Item[]>([]);
  const [search,setSearch]=useState("");
  const [showForm,setShowForm]=useState(false);
  const [batchId,setBatchId]=useState("");
  const [name,setName]=useState("");
  const [category,setCategory]=useState("");
  const [brand,setBrand]=useState("");
  const [size,setSize]=useState("");
  const [condition,setCondition]=useState("Muy buen estado");
  const [cost,setCost]=useState("");
  const [askingPrice,setAskingPrice]=useState("");
  const [estimatedPieces,setEstimatedPieces]=useState("");
  const [editingId,setEditingId]=useState<string|null>(null);
  const [editStatus,setEditStatus]=useState<Item["status"]>("available");
  const [soldPrice,setSoldPrice]=useState("");

  useEffect(()=>{setView(initialView);setSearch("");},[initialView]);

  useEffect(()=>{
    if(!supabase){setChecking(false);return;}
    let active=true;
    void supabase.auth.getSession().then(({data})=>{if(active){setUser(data.session?.user??null);setChecking(false);}});
    const {data:listener}=supabase.auth.onAuthStateChange((_event,session)=>setUser(session?.user??null));
    return ()=>{active=false;listener.subscription.unsubscribe();};
  },[]);

  const loadData=async(uid:string)=>{
    if(!supabase)return;
    setLoading(true);setError("");
    const [orderResult,batchResult,itemResult]=await Promise.all([
      supabase.from("orders").select("id,order_number,status,subtotal,shipping_cost,total,created_at,order_items(id,lot_name_snapshot,sku_snapshot,quantity_kg,price_per_kg,line_total)").eq("customer_id",uid).order("created_at",{ascending:false}).limit(100),
      supabase.from("inventory_batches").select("id,user_id,source_order_item_id,source_order_number,lot_name,total_kg,remaining_kg,total_cost,allocation_method,created_at").eq("user_id",uid).order("created_at",{ascending:false}).limit(200),
      supabase.from("inventory_items").select("id,user_id,batch_id,name,category,brand,size,condition,cost,asking_price,sold_price,status,sold_at,created_at").eq("user_id",uid).order("created_at",{ascending:false}).limit(500)
    ]);
    if(orderResult.error)setError("No se pudieron cargar los pedidos. "+orderResult.error.message);
    else setOrders((orderResult.data??[]) as unknown as Order[]);
    if(batchResult.error)setError(current=>current||"No se pudo cargar el inventario de lotes. "+batchResult.error.message);
    else setBatches((batchResult.data??[]) as Batch[]);
    if(itemResult.error)setError(current=>current||"No se pudieron cargar las prendas. "+itemResult.error.message);
    else setItems((itemResult.data??[]) as Item[]);
    setLoading(false);
  };

  useEffect(()=>{if(user)void loadData(user.id);else{setOrders([]);setBatches([]);setItems([]);}},[user?.id]);

  const incomingOrders=useMemo(()=>orders.filter(o=>!["delivered","rejected","cancelled"].includes(o.status)),[orders]);
  const incomingKg=incomingOrders.reduce((sum,o)=>sum+(o.order_items??[]).reduce((n,line)=>n+Number(line.quantity_kg),0),0);
  const totalKg=batches.reduce((n,b)=>n+Number(b.total_kg),0);
  const availableItems=items.filter(i=>i.status==="available").length;
  const filteredOrders=orders.filter(o=>(o.order_number+" "+o.status+" "+(o.order_items??[]).map(x=>x.lot_name_snapshot).join(" ")).toLowerCase().includes(search.toLowerCase()));
  const filteredBatches=batches.filter(b=>(b.lot_name+" "+(b.source_order_number??"")).toLowerCase().includes(search.toLowerCase()));
  const filteredItems=items.filter(i=>(i.name+" "+(i.category??"")+" "+(i.brand??"")+" "+itemStatus[i.status]).toLowerCase().includes(search.toLowerCase()));

  const selectedBatch=batches.find(b=>b.id===batchId);
  const averageCost=selectedBatch&&Number(estimatedPieces)>0?Number(selectedBatch.total_cost)/Number(estimatedPieces):null;
  const useAverageCost=()=>{if(averageCost!==null)setCost(averageCost.toFixed(2));};

  const addItem=async(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault();if(!supabase||!user)return;
    const value=Number(cost),asking=askingPrice.trim()===""?null:Number(askingPrice);
    if(!name.trim()||!Number.isFinite(value)||value<0||(asking!==null&&(!Number.isFinite(asking)||asking<0))){setError("Revisa el nombre y los importes de la prenda.");return;}
    setSaving(true);setError("");setNotice("");
    const {error:insertError}=await supabase.from("inventory_items").insert({
      user_id:user.id,batch_id:batchId||null,name:name.trim(),category:category.trim()||null,brand:brand.trim()||null,
      size:size.trim()||null,condition:condition.trim()||null,cost:value,asking_price:asking,status:"available"
    });
    setSaving(false);
    if(insertError){setError("No se pudo guardar la prenda. "+insertError.message);return;}
    setName("");setCategory("");setBrand("");setSize("");setCost("");setAskingPrice("");setEstimatedPieces("");setBatchId("");setShowForm(false);
    setNotice("Prenda añadida al inventario.");await loadData(user.id);
  };

  const startEdit=(item:Item)=>{setEditingId(item.id);setEditStatus(item.status);setSoldPrice(item.sold_price===null?"":String(item.sold_price));};
  const saveItem=async(item:Item)=>{
    if(!supabase||!user)return;
    const sale=editStatus==="sold"?Number(soldPrice):null;
    if(editStatus==="sold"&&(!soldPrice.trim()||!Number.isFinite(sale)||sale!<=0)){setError("Introduce un precio de venta mayor que cero.");return;}
    setSaving(true);setError("");setNotice("");
    const {error:updateError}=await supabase.from("inventory_items").update({
      status:editStatus,sold_price:sale,sold_at:editStatus==="sold"?(item.sold_at??new Date().toISOString()):null
    }).eq("id",item.id).eq("user_id",user.id);
    setSaving(false);
    if(updateError){setError("No se pudo actualizar la prenda. "+updateError.message);return;}
    setEditingId(null);setNotice("Estado de la prenda actualizado.");await loadData(user.id);
  };

  if(checking)return <section className="workspace-page"><div className="finance-empty"><LoaderCircle className="finance-spin" size={25}/><p>Comprobando sesión…</p></div></section>;
  if(!user)return <section className="workspace-page"><div className="finance-empty"><Boxes size={28}/><h2>Pedidos e inventario privados</h2><p>Inicia sesión desde la sección Chat para consultar tus pedidos y guardar tus prendas.</p></div></section>;

  return <section className="workspace-page oi-page">
    <div className="workspace-page-head"><div><div className="eyebrow">ESPACIO RESELLER · PRIVADO</div><h1>{view==="orders"?"Pedidos":"Inventario"}<span>.</span></h1><p>{view==="orders"?"Consulta el estado de tus compras y los lotes que están por llegar.":"Controla tus lotes recibidos y desglosa las prendas individuales."}</p></div>
      {view==="inventory"&&<button className="button button-dark" onClick={()=>setShowForm(v=>!v)}><Plus size={16}/> Añadir prenda</button>}
    </div>
    <div className="workspace-tabs oi-tabs">
      <button className={view==="orders"?"selected":""} onClick={()=>{setView("orders");setSearch("");setError("");}}><Truck size={14}/> Pedidos</button>
      <button className={view==="inventory"?"selected":""} onClick={()=>{setView("inventory");setSearch("");setError("");}}><Boxes size={14}/> Inventario</button>
    </div>
    {error&&<div className="finance-alert" role="alert"><CircleAlert size={16}/>{error}</div>}
    {notice&&<div className="finance-notice" role="status">{notice}</div>}
    {view==="orders"?<>
      <div className="workspace-stat-row">
        <article><span>Pedidos por llegar</span><strong>{incomingOrders.length}</strong><small>Solicitudes y envíos pendientes</small></article>
        <article><span>Kilos solicitados en pedidos abiertos</span><strong>{incomingKg.toLocaleString("es-ES",{maximumFractionDigits:2})} kg</strong><small>Según tus pedidos pendientes</small></article>
        <article><span>Pedidos recibidos</span><strong>{orders.filter(o=>o.status==="delivered").length}</strong><small>Los lotes recibidos pasan al inventario</small></article>
      </div>
      <div className="workspace-toolbar"><label className="workspace-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por número, lote o estado"/></label><span>{loading?"Actualizando…":filteredOrders.length+" pedidos"}</span></div>
      <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Pedido</th><th>Fecha</th><th>Lotes</th><th>Total</th><th>Estado</th></tr></thead><tbody>
        {filteredOrders.map(order=><tr key={order.id}><td><strong>{order.order_number}</strong></td><td>{dateLabel(order.created_at)}</td><td>{(order.order_items??[]).map(line=><div key={line.id}>{line.lot_name_snapshot} · {Number(line.quantity_kg)} kg</div>)}</td><td>{money(Number(order.total??order.subtotal))}</td><td><span className="workspace-status">{orderStatus[order.status]??order.status}</span></td></tr>)}
      </tbody></table>{!filteredOrders.length&&<div className="oi-empty"><Package size={22}/><strong>{orders.length?"No hay pedidos que coincidan.":"Todavía no tienes pedidos."}</strong><p>Cuando se registre una compra con tu cuenta, aparecerá aquí. Al marcarla como entregada, el lote se incorporará al inventario.</p></div>}</div>
    </>:<>
      <div className="workspace-stat-row">
        <article><span>Lotes recibidos</span><strong>{batches.length}</strong><small>Compras marcadas como entregadas</small></article>
        <article><span>Kilos comprados</span><strong>{totalKg.toLocaleString("es-ES",{maximumFractionDigits:2})} kg</strong><small>Sin desglosar</small></article>
        <article><span>Prendas disponibles</span><strong>{availableItems}</strong><small>Prendas individuales registradas</small></article>
      </div>
      <div className="workspace-toolbar"><label className="workspace-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar lotes o prendas"/></label><span>{loading?"Actualizando…":filteredBatches.length+" lotes · "+filteredItems.length+" prendas"}</span></div>
      {showForm&&<section className="workspace-panel oi-form-panel"><div className="workspace-panel-head"><div><h2>Nueva prenda</h2><p>Registra una prenda individual dentro de un lote o de forma independiente.</p></div><button className="finance-delete" onClick={()=>setShowForm(false)} aria-label="Cerrar formulario"><X size={16}/></button></div>
        <form className="oi-form" onSubmit={addItem}>
          <label>Lote de origen<select value={batchId} onChange={e=>setBatchId(e.target.value)}><option value="">Sin lote asociado</option>{batches.map(b=><option key={b.id} value={b.id}>{b.lot_name} · {b.source_order_number??"Lote manual"}</option>)}</select></label>
          {batchId&&<div className="oi-average"><label>Prendas aprovechables estimadas del lote<input type="number" min="1" step="1" value={estimatedPieces} onChange={e=>setEstimatedPieces(e.target.value)} placeholder="Ej. 25"/></label><div><span>Coste medio calculado</span><strong>{averageCost===null?"—":money(averageCost)}</strong><button type="button" className="workspace-text-btn" disabled={averageCost===null} onClick={useAverageCost}>Usar coste medio</button></div></div>}
          <label>Nombre de la prenda<input required value={name} onChange={e=>setName(e.target.value)} placeholder="Ej. Sudadera deportiva"/></label>
          <label>Categoría<input value={category} onChange={e=>setCategory(e.target.value)} placeholder="Sudadera, pantalón…"/></label>
          <label>Marca<input value={brand} onChange={e=>setBrand(e.target.value)} placeholder="Marca"/></label>
          <label>Talla<input value={size} onChange={e=>setSize(e.target.value)} placeholder="M, L, 42…"/></label>
          <label>Estado<select value={condition} onChange={e=>setCondition(e.target.value)}><option>Nuevo con etiquetas</option><option>Muy buen estado</option><option>Buen estado</option><option>Con defectos</option></select></label>
          <label>Coste de adquisición (€)<input required type="number" min="0" step="0.01" value={cost} onChange={e=>setCost(e.target.value)} placeholder="0,00"/></label>
          <label>Precio de venta previsto (€)<input type="number" min="0" step="0.01" value={askingPrice} onChange={e=>setAskingPrice(e.target.value)} placeholder="Opcional"/></label>
          <button className="button button-dark" disabled={saving}>{saving?<LoaderCircle className="finance-spin" size={15}/>:<Plus size={15}/>} Guardar prenda</button>
        </form>
      </section>}
      <section className="workspace-panel oi-section"><div className="workspace-panel-head"><div><h2>Lotes recibidos</h2><p>Se crean automáticamente cuando un pedido pasa a entregado.</p></div></div>
        {filteredBatches.length? <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Lote</th><th>Pedido</th><th>Kilos</th><th>Coste total</th><th>Kilos del lote</th></tr></thead><tbody>{filteredBatches.map(b=><tr key={b.id}><td><strong>{b.lot_name}</strong></td><td>{b.source_order_number??"—"}</td><td>{Number(b.total_kg).toLocaleString("es-ES",{maximumFractionDigits:2})} kg</td><td>{money(Number(b.total_cost))}</td><td>{Number(b.total_kg).toLocaleString("es-ES",{maximumFractionDigits:2})} kg</td></tr>)}</tbody></table></div>:<div className="oi-empty"><Boxes size={22}/><strong>Tu inventario de lotes está vacío.</strong><p>Cuando un pedido se marque como entregado, el sistema creará aquí el lote recibido.</p></div>}
      </section>
      <section className="workspace-panel oi-section"><div className="workspace-panel-head"><div><h2>Prendas individuales</h2><p>Desglosa tus lotes y controla el estado de cada prenda.</p></div></div>
        {filteredItems.length?<div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Prenda</th><th>Marca / talla</th><th>Lote</th><th>Coste</th><th>Precio venta</th><th>Estado</th><th></th></tr></thead><tbody>{filteredItems.map(item=><tr key={item.id}>
          <td><strong>{item.name}</strong><small className="oi-muted">{item.category??"Sin categoría"} · {item.condition??"Estado sin indicar"}</small></td>
          <td>{[item.brand,item.size].filter(Boolean).join(" / ")||"—"}</td>
          <td>{batches.find(b=>b.id===item.batch_id)?.lot_name??"Sin lote"}</td>
          <td>{money(Number(item.cost))}</td>
          <td>{item.status==="sold"?money(Number(item.sold_price)):item.asking_price===null?"—":money(Number(item.asking_price))}</td>
          <td>{editingId===item.id?<div className="oi-edit"><select value={editStatus} onChange={e=>setEditStatus(e.target.value as Item["status"])}><option value="available">Disponible</option><option value="reserved">Reservada</option><option value="sold">Vendida</option><option value="removed">Retirada</option></select>{editStatus==="sold"&&<input type="number" min="0" step="0.01" placeholder="Precio cobrado" value={soldPrice} onChange={e=>setSoldPrice(e.target.value)}/>}</div>:<span className="workspace-status">{itemStatus[item.status]}</span>}</td>
          <td>{editingId===item.id?<div className="oi-actions"><button className="workspace-text-btn" onClick={()=>void saveItem(item)} disabled={saving}>Guardar</button><button className="workspace-text-btn" onClick={()=>setEditingId(null)}>Cancelar</button></div>:<button className="workspace-text-btn" onClick={()=>startEdit(item)}>Editar</button>}</td>
        </tr>)}</tbody></table></div>:<div className="oi-empty"><Package size={22}/><strong>Aún no has añadido prendas.</strong><p>Puedes registrar cada artículo individualmente y asignarle un coste de compra y un precio de venta previsto.</p></div>}
      </section>
      <p className="finance-disclaimer">El coste de cada prenda se introduce manualmente o se puede calcular repartiendo el coste del lote entre las prendas aprovechables estimadas. Las ventas todavía no generan movimientos financieros automáticos.</p>
    </>}
  </section>;
}
