import { useMemo, useState } from "react";
import { ArrowDownToLine, Boxes, Calculator, CheckCircle2, Euro, Package, Search, Truck } from "lucide-react";

type Page = "Pedidos" | "Inventario" | "Finanzas" | "Calculadoras";
const money = (n:number) => n.toLocaleString("es-ES",{style:"currency",currency:"EUR"});
const demoOrders = [
  {id:"VTG-26041",date:"08 dic 2026",name:"Vintage mix",kg:5,total:87.5,status:"Enviado",eta:"12–14 dic"},
  {id:"VTG-26038",date:"05 dic 2026",name:"Denim selection",kg:10,total:165,status:"Preparando pedido",eta:"Pendiente"},
  {id:"VTG-26032",date:"01 dic 2026",name:"Sportswear retro",kg:3,total:58.5,status:"Entregado",eta:"Entregado"},
];
const demoStock = [
  {id:"LOT-001",name:"Vintage mix",kind:"Lote",qty:"5 kg",cost:87.5,status:"Por llegar"},
  {id:"LOT-002",name:"Denim selection",kind:"Lote",qty:"10 kg",cost:165,status:"En inventario"},
  {id:"PRD-014",name:"Sudadera deportiva",kind:"Prenda",qty:"1 unidad",cost:4.8,status:"Disponible"},
  {id:"PRD-015",name:"Camisa estampada",kind:"Prenda",qty:"1 unidad",cost:3.2,status:"Disponible"},
];
export default function WorkspacePage({page}:{page:Page}) {
  const [search,setSearch]=useState("");
  const [period,setPeriod]=useState("Este mes");
  const [kg,setKg]=useState("5");
  const [price,setPrice]=useState("18");
  const [cost,setCost]=useState("6");
  const [target,setTarget]=useState("1000");
  const [unitCost,setUnitCost]=useState("5");
  const [totalGarments,setTotalGarments]=useState("25");
  const [desiredMargin,setDesiredMargin]=useState("50");
  const [discountKg,setDiscountKg]=useState("10");
  const [baseKgPrice,setBaseKgPrice]=useState("18");
  const [lotKg,setLotKg]=useState("10");
  const [purchaseKgCost,setPurchaseKgCost]=useState("17");
  const [garmentsPerKg,setGarmentsPerKg]=useState("2.5");
  const [averageSalePrice,setAverageSalePrice]=useState("18");
  const recommendedPrice=Number(desiredMargin)>=0&&Number(desiredMargin)<100?Number(unitCost)/(1-Number(desiredMargin)/100):0;
  const discountUnitPrice=Number(discountKg)>=15?16.5:Number(discountKg)>=10?17:Number(discountKg)>=5?17.5:Number(baseKgPrice);
  const lotPieces=Number(lotKg)*Number(garmentsPerKg);
  const lotRevenue=lotPieces*Number(averageSalePrice);
  const lotPurchaseCost=Number(lotKg)*Number(purchaseKgCost);
  const lotProfit=lotRevenue-lotPurchaseCost;

  const [stock,setStock]=useState(demoStock);
  const filteredOrders=useMemo(()=>demoOrders.filter(o=>(o.id+" "+o.name+" "+o.status).toLowerCase().includes(search.toLowerCase())),[search]);
  const filteredStock=useMemo(()=>stock.filter(o=>(o.id+" "+o.name+" "+o.status).toLowerCase().includes(search.toLowerCase())),[stock,search]);
  const margin=Number(price)-Number(cost);
  const breakEven=Number(cost)>0?Math.ceil(Number(target)/Number(cost)):0;
  const exportDemo=()=>window.alert("La exportación estará disponible al conectar los datos reales. Esta pantalla utiliza datos de demostración.");
  return <section className="workspace-page">
    <div className="workspace-page-head"><div><div className="eyebrow">ESPACIO RESELLER · DEMOSTRACIÓN</div><h1>{page}<span>.</span></h1><p>Información ilustrativa para probar la estructura. No son datos reales.</p></div>
      {(page==="Finanzas")&&<button className="button button-dark" onClick={exportDemo}><ArrowDownToLine size={16}/> Exportar informe</button>}
    </div>
    {page==="Pedidos"&&<>
      <div className="workspace-stat-row"><article><span>Pedidos activos</span><strong>2</strong><small>Datos de muestra</small></article><article><span>Pedidos por llegar</span><strong>2</strong><small>Datos de muestra</small></article><article><span>Kilos solicitados</span><strong>15 kg</strong><small>Datos de muestra</small></article></div>
      <div className="workspace-toolbar"><label className="workspace-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por pedido, lote o estado"/></label><span>Estados: solicitud recibida · pendiente · aceptado · preparando · enviado · entregado · rechazado · cancelado</span></div>
      <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Pedido</th><th>Fecha</th><th>Contenido</th><th>Total</th><th>Estado</th><th>Entrega estimada</th></tr></thead><tbody>{filteredOrders.map(o=><tr key={o.id}><td><strong>{o.id}</strong></td><td>{o.date}</td><td>{o.name} · {o.kg} kg</td><td>{money(o.total)}</td><td><span className="workspace-status">{o.status}</span></td><td>{o.eta}</td></tr>)}</tbody></table>{filteredOrders.length===0&&<p className="workspace-empty">No hay pedidos que coincidan con la búsqueda.</p>}</div>
      <div className="workspace-note"><Truck size={18}/><div><strong>Pedidos por llegar</strong><p>Los pedidos solicitados, aceptados o enviados permanecerán aquí hasta que se marquen como entregados. Al recibirlos, se propondrá incorporarlos automáticamente al inventario.</p></div></div>
    </>}
    {page==="Inventario"&&<>
      <div className="workspace-tabs"><span className="selected">Todos</span><span>Lotes</span><span>Prendas individuales</span><span>Pedidos por llegar</span></div>
      <div className="workspace-toolbar"><label className="workspace-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar en inventario"/></label><span>{filteredStock.length} elementos de muestra</span></div>
      <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Referencia</th><th>Producto</th><th>Tipo</th><th>Cantidad</th><th>Coste registrado</th><th>Estado</th><th></th></tr></thead><tbody>{filteredStock.map(item=><tr key={item.id}><td>{item.id}</td><td><strong>{item.name}</strong></td><td>{item.kind}</td><td>{item.qty}</td><td>{money(item.cost)}</td><td><span className="workspace-status">{item.status}</span></td><td><button className="workspace-text-btn" onClick={()=>setStock(old=>old.filter(x=>x.id!==item.id))}>Eliminar demo</button></td></tr>)}</tbody></table>{filteredStock.length===0&&<p className="workspace-empty">No hay elementos en esta vista. La eliminación solo afecta a esta demostración.</p>}</div>
      <div className="workspace-note"><Boxes size={18}/><div><strong>Reparto del coste del lote</strong><p>Al desglosar un lote podrás repartir el coste automáticamente entre todas las prendas o asignar el coste manualmente a cada una. Los cambios serán editables y no modificarán el pedido original.</p></div></div>
    </>}
    {page==="Finanzas"&&<>
      <div className="workspace-stat-row finance-stats"><article><span>Ingresos registrados</span><strong>640,00 €</strong><small>Ejemplo · mes actual</small></article><article><span>Gastos registrados</span><strong>455,00 €</strong><small>Ejemplo · mes actual</small></article><article><span>Beneficio neto</span><strong>185,00 €</strong><small>Ejemplo · mes actual</small></article><article><span>Pendiente de cobrar</span><strong>72,00 €</strong><small>Ejemplo</small></article></div>
      <div className="workspace-panel"><div className="workspace-panel-head"><div><h2>Evolución mensual</h2><p>Ingresos y gastos ilustrativos</p></div><select value={period} onChange={e=>setPeriod(e.target.value)}><option>Este mes</option><option>Últimos 3 meses</option><option>Este año</option></select></div><div className="demo-chart"><div className="chart-y"><span>800 €</span><span>600 €</span><span>400 €</span><span>200 €</span><span>0 €</span></div><div className="chart-bars">{[["Oct",52,30],["Nov",68,42],["Dic",80,48]].map(([m,a,b])=><div className="chart-month" key={String(m)}><div className="bar-pair"><i style={{height:Number(a)+"%"}}/><i style={{height:Number(b)+"%"}}/></div><span>{m}</span></div>)}</div></div><div className="chart-legend"><span><i/> Ingresos</span><span><i/> Gastos</span></div></div>
      <div className="workspace-panel goal-panel"><div><h2>Objetivo mensual</h2><p>Meta de ventas ilustrativa</p></div><label>Objetivo (€)<input type="number" min="0" value={target} onChange={e=>setTarget(e.target.value)}/></label><div className="goal-progress"><span style={{width:Math.min(100,Number(target)>0?640/Number(target)*100:0)+"%"}}/></div><small>640 € registrados de {money(Number(target)||0)} de objetivo.</small></div>
    </>}
    {page==="Calculadoras"&&<>
      <div className="calculator-grid">
        <article className="workspace-panel"><div className="calc-icon"><Calculator size={19}/></div><h2>Coste por prenda</h2><p>Divide el coste del lote entre las prendas aprovechables.</p><label>Coste total del lote (€)<input type="number" min="0" value={target} onChange={e=>setTarget(e.target.value)}/></label><label>Prendas aprovechables<input type="number" min="1" value={totalGarments} onChange={e=>setTotalGarments(e.target.value)}/></label><div className="calc-result"><span>Coste unitario</span><strong>{money(Number(totalGarments)>0?Number(target)/Number(totalGarments):0)}</strong><small>Sin gastos adicionales.</small></div></article>
        <article className="workspace-panel"><div className="calc-icon"><Euro size={19}/></div><h2>Precio de venta recomendado</h2><p>Precio necesario para conseguir el margen deseado.</p><label>Coste por prenda (€)<input type="number" min="0" value={unitCost} onChange={e=>setUnitCost(e.target.value)}/></label><label>Margen objetivo (%)<input type="number" min="0" max="99" value={desiredMargin} onChange={e=>setDesiredMargin(e.target.value)}/></label><div className="calc-result"><span>Precio recomendado</span><strong>{money(recommendedPrice)}</strong><small>Margen sobre el precio de venta.</small></div></article>
        <article className="workspace-panel"><div className="calc-icon"><CheckCircle2 size={19}/></div><h2>Beneficio y margen</h2><p>Compara el precio de venta con el coste unitario.</p><label>Precio de venta (€)<input type="number" min="0" value={price} onChange={e=>setPrice(e.target.value)}/></label><label>Coste por prenda (€)<input type="number" min="0" value={cost} onChange={e=>setCost(e.target.value)}/></label><div className="calc-result"><span>Beneficio por prenda</span><strong>{money(margin)}</strong><small>Margen: {Number(price)>0?(margin/Number(price)*100).toFixed(1):"0,0"}%</small></div></article>
        <article className="workspace-panel"><div className="calc-icon"><Package size={19}/></div><h2>Descuentos por kg</h2><p>Ejemplo de tramos. Cada lote tendrá sus propios precios.</p><label>Kilos a comprar<input type="number" min="1" value={discountKg} onChange={e=>setDiscountKg(e.target.value)}/></label><label>Precio base (€/kg)<input type="number" min="0" value={baseKgPrice} onChange={e=>setBaseKgPrice(e.target.value)}/></label><div className="calc-result"><span>Precio aplicado por kg</span><strong>{money(discountUnitPrice)}</strong><small>Total estimado: {money(Number(discountKg)*discountUnitPrice)}</small></div><div className="tier-example"><span>Tramos de ejemplo</span><strong>5 kg: 17,50 € · 10 kg: 17 € · 15 kg: 16,50 €</strong></div></article>
        <article className="workspace-panel"><div className="calc-icon"><Boxes size={19}/></div><h2>Rentabilidad de un lote</h2><p>Estima el beneficio bruto de vender las prendas recuperables.</p><label>Kilos comprados<input type="number" min="0" value={lotKg} onChange={e=>setLotKg(e.target.value)}/></label><label>Coste de compra (€/kg)<input type="number" min="0" value={purchaseKgCost} onChange={e=>setPurchaseKgCost(e.target.value)}/></label><label>Prendas aprovechables por kg<input type="number" min="0" step="0.1" value={garmentsPerKg} onChange={e=>setGarmentsPerKg(e.target.value)}/></label><label>Precio medio de venta (€)<input type="number" min="0" value={averageSalePrice} onChange={e=>setAverageSalePrice(e.target.value)}/></label><div className="calc-result"><span>Beneficio bruto estimado</span><strong>{money(lotProfit)}</strong><small>Ingresos {money(lotRevenue)} · Compra {money(lotPurchaseCost)}.</small></div></article>
        <article className="workspace-panel"><div className="calc-icon"><ArrowDownToLine size={19}/></div><h2>Punto de equilibrio</h2><p>Cuántas prendas necesitas vender para recuperar la inversión.</p><label>Inversión total (€)<input type="number" min="0" value={target} onChange={e=>setTarget(e.target.value)}/></label><label>Beneficio neto por prenda (€)<input type="number" min="0" value={cost} onChange={e=>setCost(e.target.value)}/></label><div className="calc-result"><span>Prendas necesarias</span><strong>{breakEven.toLocaleString("es-ES")}</strong><small>Redondeado hacia arriba.</small></div></article>
      </div>
      <p className="demo-caption">Cifras ilustrativas. Las calculadoras no guardan datos ni modifican pedidos o inventario.</p>
    </>}
  </section>;
}
