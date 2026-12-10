import { useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "./lib/supabase";
import WorkspacePage from "./WorkspacePages";
import ChatPage from "./ChatPage";
import FinancePage from "./FinancePage";
import OrdersInventoryPage from "./OrdersInventoryPage";
import LegalPage, { type LegalPageId } from "./LegalPages";
import AuthPage from "./AuthPage";
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, Boxes,
  Calculator, ChartNoAxesCombined, ChevronDown, CircleHelp,
  LayoutDashboard, Menu, MessageCircle, Package, Plus, Search, Settings,
  ShoppingBag, Sparkles, Sun, Moon, Truck, X, SlidersHorizontal, LogIn, LogOut,
  List, Grid2X2, Minus, Trash2, ShoppingCart, CheckCircle2
} from "lucide-react";

type Section = "Panel" | "Catálogo" | "Pedidos" | "Inventario" | "Finanzas" | "Calculadoras" | "Chat";
type Lot = {
  id: string; name: string; category: string; group: string; quality: string;
  price: number; minimum: number; stock: number; image: string; tag: string;
  tiers: { min: number; price: number }[];
};
const sections: { label: Section; icon: typeof LayoutDashboard }[] = [
  { label: "Panel", icon: LayoutDashboard }, { label: "Catálogo", icon: ShoppingBag },
  { label: "Pedidos", icon: Package }, { label: "Inventario", icon: Boxes },
  { label: "Finanzas", icon: ChartNoAxesCombined }, { label: "Calculadoras", icon: Calculator },
  { label: "Chat", icon: MessageCircle },
];

// Productos, precios y stock completamente ficticios para maquetar. Se sustituirán por los datos reales.
const demoLots: Lot[] = [
  { id: "VT-014", name: "Vintage mix", category: "Selección mixta · Calidad A/B", group: "Mixto", quality: "A/B", price: 18, minimum: 1, stock: 35, image: import.meta.env.BASE_URL + "vinteg-demo-placeholder.svg", tag: "Más vendido", tiers: [{min:1,price:18},{min:5,price:17.5},{min:10,price:17},{min:15,price:16.5}] },
  { id: "VT-021", name: "Sportswear retro", category: "Sudaderas y camisetas deportivas", group: "Deportivo", quality: "A/B", price: 19.5, minimum: 2, stock: 22, image: import.meta.env.BASE_URL + "vinteg-demo-placeholder.svg", tag: "Nuevo", tiers: [{min:2,price:19.5},{min:5,price:19}] },
  { id: "VT-008", name: "Denim selection", category: "Vaqueros · Diferentes cortes", group: "Denim", quality: "A", price: 17, minimum: 3, stock: 40, image: import.meta.env.BASE_URL + "vinteg-demo-placeholder.svg", tag: "Stock limitado", tiers: [{min:3,price:17},{min:10,price:16.5}] },
  { id: "VT-033", name: "Knitwear vintage", category: "Jerséis y punto", group: "Mixto", quality: "A/B", price: 16.5, minimum: 2, stock: 18, image: import.meta.env.BASE_URL + "vinteg-demo-placeholder.svg", tag: "Selección", tiers: [{min:2,price:16.5},{min:8,price:16}] },
  { id: "VT-040", name: "Outdoor & utility", category: "Chaquetas y prendas outdoor", group: "Outdoor", quality: "B", price: 20, minimum: 2, stock: 16, image: import.meta.env.BASE_URL + "vinteg-demo-placeholder.svg", tag: "Edición", tiers: [{min:2,price:20},{min:6,price:19}] },
  { id: "VT-052", name: "Shirts selection", category: "Camisas vintage variadas", group: "Mixto", quality: "A/B", price: 15.5, minimum: 1, stock: 28, image: import.meta.env.BASE_URL + "vinteg-demo-placeholder.svg", tag: "Precio especial", tiers: [{min:1,price:15.5},{min:10,price:15}] },
];
type CartLine = { lot: Lot; kg: number };
const euro = (n: number) => n.toLocaleString("es-ES", { style: "currency", currency: "EUR" });
const unitPrice = (lot: Lot, kg: number) => [...lot.tiers].sort((a,b)=>b.min-a.min).find(t=>kg>=t.min)?.price ?? lot.price;

function App() {
  const [active, setActive] = useState<Section>("Catálogo");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [legalPage, setLegalPage] = useState<LegalPageId | null>(null);
  const [lots, setLots] = useState<Lot[]>(demoLots);
  const [liveCatalog, setLiveCatalog] = useState(false);
  const [catalogHasDemo, setCatalogHasDemo] = useState(false);
  const [catalogMessage, setCatalogMessage] = useState("");
  const [dark, setDark] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [notice, setNotice] = useState(false);
  const [category, setCategory] = useState("Todos");
  const [view, setView] = useState<"grid"|"list">("grid");
  const [cartOpen, setCartOpen] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [orderPreview, setOrderPreview] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [mobileFilter, setMobileFilter] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      const email = data.session?.user.email ?? null;
      setUserEmail(email);
      setActive(email ? "Panel" : "Catálogo");
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      const email = session?.user.email ?? null;
      setUserEmail(email);
      if (event === "SIGNED_IN" && email) { setShowLogin(false); setActive("Panel"); }
      if (event === "SIGNED_OUT") { setShowLogin(false); setActive("Catálogo"); }
    });
    return () => { alive = false; authListener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let cancelled = false;
    const loadLots = async () => {
      const { data, error } = await client
        .from("lots")
        .select("id,sku,name,description,category,quality,image_paths,base_price_per_kg,minimum_kg,stock_kg,is_demo,lot_price_tiers(min_kg,price_per_kg)")
        .eq("is_active", true)
        .order("created_at", { ascending: false });
      if (cancelled) return;
      if (error) {
        setCatalogMessage("No se pudo cargar el catálogo real. Se muestran datos de ejemplo.");
        return;
      }
      if (!data || data.length === 0) {
        setCatalogMessage("Todavía no hay lotes publicados. Se muestran productos de ejemplo.");
        return;
      }
      const mapped: Lot[] = data.map((row: any) => {
        const imagePath = Array.isArray(row.image_paths) ? row.image_paths[0] : "";
        const image = imagePath
          ? (imagePath.startsWith("http") ? imagePath : client.storage.from("lot-images").getPublicUrl(imagePath).data.publicUrl)
          : demoLots[0].image;
        return {
          id: row.id,
          name: row.name,
          category: row.description || row.category,
          group: row.category,
          quality: row.quality || "Por especificar",
          price: Number(row.base_price_per_kg),
          minimum: Number(row.minimum_kg),
          stock: Number(row.stock_kg),
          image,
          tag: row.is_demo ? "Ejemplo" : "Disponible",
          tiers: (row.lot_price_tiers || []).map((tier: any) => ({ min: Number(tier.min_kg), price: Number(tier.price_per_kg) })),
        };
      });
      setLots(mapped);
      setLiveCatalog(true);
      setCatalogHasDemo(mapped.some((row: any) => row.is_demo));
      setCatalogMessage("");
    };
    void loadLots();
    return () => { cancelled = true; };
  }, []);

  const go = (section: Section) => {
    if (section !== "Catálogo" && !userEmail) { setShowLogin(true); setMobileMenu(false); return; }
    setShowLogin(false); setActive(section); setLegalPage(null); setMobileMenu(false); setCartOpen(false);
  };
  const filteredLots = useMemo(() => lots.filter(lot =>
    (category === "Todos" || lot.group === category) &&
    (lot.name + " " + lot.category + " " + lot.id).toLowerCase().includes(query.toLowerCase())
  ), [category, query]);
  const cartCount = cart.reduce((sum,line)=>sum+line.kg,0);
  const cartTotal = cart.reduce((sum,line)=>sum+line.kg*unitPrice(line.lot,line.kg),0);
  const addLot = (lot: Lot) => {
    setCart(current => {
      const found = current.find(line=>line.lot.id===lot.id);
      if (found) return current.map(line=>line.lot.id===lot.id?{...line,kg:Math.min(line.kg+1,lot.stock)}:line);
      return [...current,{lot,kg:lot.minimum}];
    });
    setCartOpen(true);
  };
  const updateKg = (id:string,kg:number) => setCart(current=>current.map(line=>line.lot.id===id?{...line,kg:Math.max(line.lot.minimum,Math.min(kg,line.lot.stock))}:line));
  const removeLine = (id:string) => setCart(current=>current.filter(line=>line.lot.id!==id));

  return (
    <div className={dark ? "app dark" : "app"}>
      <aside className={mobileMenu ? "sidebar open" : "sidebar"}>
        <div className="brand"><div className="brand-mark">V</div><span>vinteg<span className="brand-dot">.</span></span></div>
        <div className="workspace-label">ESPACIO RESELLER</div>
        <nav className="nav-list">{sections.map(({label,icon:Icon})=><button key={label} className={active===label?"nav-item active":"nav-item"} onClick={()=>go(label)}><Icon size={18}/><span>{label}</span>{label==="Pedidos"&&<span className="nav-count">2</span>}</button>)}</nav>
        <div className="sidebar-bottom">
          <button className="nav-item"><CircleHelp size={18}/><span>Centro de ayuda</span></button>
          <button className="nav-item"><Settings size={18}/><span>Configuración</span></button>
          <div className="profile-card"><div className="avatar">IV</div><div className="profile-copy"><strong>Mi tienda</strong><span>Cuenta reseller · demo</span></div><ChevronDown size={16} className="muted-icon"/></div>
        </div>
      </aside>
      {mobileMenu&&<button className="scrim" aria-label="Cerrar menú" onClick={()=>setMobileMenu(false)}/>}
      <main className="main">
        <header className="topbar">
          <button className="icon-button mobile-only" aria-label="Abrir menú" onClick={()=>setMobileMenu(true)}><Menu size={20}/></button>
          <div className="breadcrumb"><span>Vinteg</span><span className="slash">/</span><strong>{legalPage ? "Información legal" : active}</strong></div>
          <div className="top-actions">
            <label className="searchbox"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar lotes..."/></label>
            <button className="icon-button" aria-label="Cambiar tema" onClick={()=>setDark(!dark)}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
            <div className="notification-wrap"><button className="icon-button notification-button" aria-label="Notificaciones" onClick={()=>setNotice(!notice)}><Bell size={18}/><i/></button>{notice&&<div className="notification-pop"><strong>Notificaciones de ejemplo</strong><p>Los avisos reales se activarán al conectar tu cuenta.</p></div>}</div>
            <button className="icon-button cart-top" aria-label="Abrir carrito" onClick={()=>setCartOpen(true)}><ShoppingCart size={18}/>{cart.length>0&&<i/>}</button>
            {userEmail ? <button className="button auth-top-button" onClick={() => void supabase?.auth.signOut()} title={userEmail}><LogOut size={15}/> Salir</button> : <button className="button button-dark auth-top-button" onClick={() => setShowLogin(true)}><LogIn size={15}/> Iniciar sesión</button>}
          </div>
        </header>
        <div className="content">
          {showLogin ? <AuthPage onSuccess={() => { setShowLogin(false); setActive("Panel"); setLegalPage(null); }} onCancel={() => { setShowLogin(false); setActive("Catálogo"); }} /> : legalPage ? <LegalPage page={legalPage} onNavigate={setLegalPage} onBack={()=>setLegalPage(null)} /> : active==="Catálogo" ? (
            <>
              <section className="catalog-intro"><div><div className="eyebrow">STOCK PARA TU NEGOCIO</div><h1>Catálogo<span>.</span></h1><p>Explora los lotes disponibles y prepara tu solicitud de compra.</p></div><button className="button button-dark" onClick={()=>setCartOpen(true)}><ShoppingBag size={17}/> Carrito ({cart.length})</button></section>
              <div className="sample-banner"><Sparkles size={16}/><span>{liveCatalog ? (catalogHasDemo ? "Catálogo conectado. Incluye lotes ficticios de demostración que podrás editar." : "Catálogo conectado: los lotes y tarifas proceden de Supabase.") : (catalogMessage || "Catálogo de demostración: nombres, fotos, precios y existencias son ficticios.")}</span></div>
              <section className="catalog-toolbar">
                <div className="category-pills">{["Todos","Mixto","Deportivo","Denim","Outdoor"].map(c=><button key={c} className={category===c?"filter-pill selected":"filter-pill"} onClick={()=>setCategory(c)}>{c}</button>)}</div>
                <div className="view-actions"><button className="filter-toggle" onClick={()=>setMobileFilter(!mobileFilter)}><SlidersHorizontal size={16}/> Filtros</button><button className={view==="grid"?"view-button active":"view-button"} aria-label="Vista de cuadrícula" onClick={()=>setView("grid")}><Grid2X2 size={17}/></button><button className={view==="list"?"view-button active":"view-button"} aria-label="Vista de lista" onClick={()=>setView("list")}><List size={17}/></button></div>
              </section>
              {mobileFilter&&<div className="mobile-filter-panel"><span>Filtrar por categoría</span>{["Todos","Mixto","Deportivo","Denim","Outdoor"].map(c=><button key={c} onClick={()=>{setCategory(c);setMobileFilter(false)}}>{c}</button>)}</div>}
              <div className="results-row"><span>{filteredLots.length} lotes de ejemplo</span><span>Precios configurados por lote</span></div>
              <section className={view==="grid"?"catalog-grid":"catalog-list"}>
                {filteredLots.map(lot=><LotCard key={lot.id} lot={lot} onAdd={()=>addLot(lot)} list={view==="list"}/>)}
                {filteredLots.length===0&&<div className="empty-state">No encontramos lotes con esa búsqueda.</div>}
              </section>
            </>
          ) : active==="Panel" ? (
            <>
              <section className="welcome-row"><div><div className="eyebrow"><Sparkles size={13}/> TU ESPACIO DE TRABAJO</div><h1>Buenos días<span>.</span></h1><p>Controla tus compras y mantén tu negocio al día.</p></div><button className="button button-dark" onClick={()=>go("Catálogo")}><Plus size={17}/> Explorar lotes</button></section>
              <section className="metrics-grid"><Metric icon={<ShoppingBag size={18}/>} label="Pedidos activos" value="2" delta="Datos de muestra" tone="neutral"/><Metric icon={<Boxes size={18}/>} label="Kilos en inventario" value="25,5 kg" delta="Datos de muestra" tone="neutral"/><Metric icon={<ArrowUpRight size={18}/>} label="Ingresos registrados" value="640,00 €" delta="Datos de muestra" tone="up"/><Metric icon={<Activity size={18}/>} label="Beneficio neto" value="185,00 €" delta="Datos de muestra" tone="up"/></section>
              <section className="section-heading"><div><div className="eyebrow">DESCUBRE STOCK</div><h2>Lotes disponibles</h2><p>Encuentra el próximo lote para tu tienda.</p></div><button className="text-link" onClick={()=>go("Catálogo")}>Ver catálogo completo <ArrowRight size={16}/></button></section>
              <section className="lots-grid">{lots.slice(0,3).map(lot=><LotCard key={lot.id} lot={lot} onAdd={()=>addLot(lot)}/>)}</section>
              <section className="lower-grid"><article className="panel-card"><div className="card-heading"><div><h3>Pedidos por llegar</h3><p>Compras que todavía están en camino.</p></div><button className="icon-button" onClick={()=>go("Pedidos")}><ArrowRight size={17}/></button></div><div className="order-line"><div className="order-icon"><Truck size={18}/></div><div className="order-copy"><strong>Pedido de demostración</strong><span>El seguimiento se activará al conectar Supabase.</span></div><span className="status status-wait">Ejemplo</span></div></article><article className="panel-card"><div className="card-heading"><div><h3>Objetivo mensual</h3><p>Tu progreso de ventas.</p></div><span className="goal-month">DEMO</span></div><div className="goal-value"><strong>640 €</strong><span>de 1.000 €</span></div><div className="progress-track"><div className="progress-fill"/></div><div className="goal-foot"><span>Datos ilustrativos</span><span>Se configurará después</span></div></article></section>
            </>
          ) : active==="Finanzas" ? (
            <FinancePage/>
          ) : active==="Pedidos" || active==="Inventario" ? (
            <OrdersInventoryPage initialView={active==="Pedidos"?"orders":"inventory"}/>
          ) : active==="Calculadoras" ? (
            <WorkspacePage page="Calculadoras"/>
          ) : active==="Chat" ? (
            <ChatPage/>
          ) : (
            <section className="placeholder-page"><div className="eyebrow">ESPACIO RESELLER</div><h1>{active}<span>.</span></h1><p>Esta sección se conectará a Supabase en una fase posterior. La estructura de producto y sus permisos ya están definidos.</p><button className="button button-dark" onClick={()=>go("Catálogo")}>Volver al catálogo <ArrowRight size={16}/></button></section>
          )}
          <footer className="footer-note legal-footer"><span>Vinteg · Tu negocio vintage, mejor organizado.</span><nav aria-label="Información legal">{[{id:"aviso",label:"Aviso legal"},{id:"privacidad",label:"Privacidad"},{id:"cookies",label:"Cookies"},{id:"condiciones",label:"Condiciones"},{id:"devoluciones",label:"Envíos y devoluciones"},{id:"contacto",label:"Contacto"}].map(item=><button key={item.id} onClick={()=>setLegalPage(item.id as LegalPageId)}>{item.label}</button>)}</nav></footer>
        </div>
        {cart.length>0&&<button className="cart-float" onClick={()=>setCartOpen(true)}><ShoppingBag size={17}/> Ver carrito <b>{cartCount} kg</b></button>}
      </main>
      <nav className="mobile-nav">{sections.slice(0,5).map(({label,icon:Icon})=><button key={label} className={active===label?"mobile-nav-item active":"mobile-nav-item"} onClick={()=>go(label)}><Icon size={19}/><span>{label}</span></button>)}<button className="mobile-nav-item" onClick={()=>go("Chat")}><MessageCircle size={19}/><span>Chat</span></button></nav>
      {cartOpen&&<div className="drawer-backdrop" onClick={()=>setCartOpen(false)}><aside className="cart-drawer" onClick={e=>e.stopPropagation()}>
        <div className="drawer-head"><div><div className="eyebrow">TU SELECCIÓN</div><h2>Carrito</h2></div><button className="icon-button" onClick={()=>{setCartOpen(false);setCheckout(false)}} aria-label="Cerrar carrito"><X size={18}/></button></div>
        {orderPreview ? <div className="order-preview"><CheckCircle2 size={34}/><h3>Solicitud recibida</h3><p>Esta es una previsualización; no se ha registrado ningún pedido real.</p><button className="button button-dark" onClick={()=>{setOrderPreview(false);setCheckout(false);setCartOpen(false)}}>Entendido</button></div> : checkout ? <>
          <p className="drawer-note">Completa tus datos para enviar la solicitud. No se realizará ningún pago online.</p>
          <div className="checkout-form"><label>Nombre y apellidos<input value={customerName} onChange={e=>setCustomerName(e.target.value)} placeholder="Tu nombre"/></label><label>Correo electrónico<input type="email" value={customerEmail} onChange={e=>setCustomerEmail(e.target.value)} placeholder="nombre@correo.com"/></label><label>Teléfono<input value={customerPhone} onChange={e=>setCustomerPhone(e.target.value)} placeholder="Teléfono de contacto"/></label><label>Dirección de envío<textarea value={customerAddress} onChange={e=>setCustomerAddress(e.target.value)} placeholder="Dirección, localidad y código postal"/></label></div>
          <div className="drawer-total"><span>Total estimado de lotes</span><strong>{euro(cartTotal)}</strong><small>El envío se calculará manualmente por Vinteg. No se cobrará ahora.</small></div>
          <p className="drawer-note">Las solicitudes reales están desactivadas mientras se termina de proteger el formulario y revisar las condiciones de compra.</p>
          <button className="button button-dark drawer-cta" disabled={true}>Solicitudes reales próximamente <ArrowRight size={16}/></button>
          <button className="back-link" onClick={()=>setCheckout(false)}>Volver al carrito</button>
        </> : <>
          {cart.length===0?<div className="empty-state">Tu carrito está vacío.</div>:<div className="cart-lines">{cart.map(line=><div className="cart-line" key={line.lot.id}><img src={line.lot.image} alt=""/><div className="cart-line-info"><strong>{line.lot.name}</strong><span>{euro(unitPrice(line.lot,line.kg))} / kg</span><div className="quantity-control"><button aria-label="Quitar un kilo" onClick={()=>updateKg(line.lot.id,line.kg-1)} disabled={line.kg<=line.lot.minimum}><Minus size={13}/></button><b>{line.kg} kg</b><button aria-label="Añadir un kilo" onClick={()=>updateKg(line.lot.id,line.kg+1)} disabled={line.kg>=line.lot.stock}><Plus size={13}/></button></div></div><div className="cart-line-end"><strong>{euro(line.kg*unitPrice(line.lot,line.kg))}</strong><button className="remove-line" aria-label="Eliminar lote" onClick={()=>removeLine(line.lot.id)}><Trash2 size={15}/></button></div></div>)}</div>}
          {cart.length>0&&<><div className="drawer-total"><span>Subtotal de lotes</span><strong>{euro(cartTotal)}</strong><small>Descuentos calculados individualmente para cada lote. Envío pendiente de cálculo manual.</small></div><button className="button button-dark drawer-cta" onClick={()=>setCheckout(true)}>Continuar solicitud <ArrowRight size={16}/></button></>}
          <button className="back-link" onClick={()=>{setCartOpen(false);go("Catálogo")}}>Seguir explorando</button>
        </>}
        <div className="drawer-demo-note">La solicitud no implica pago online. El envío se confirma manualmente por Vinteg.</div>
      </aside></div>}
    </div>
  );
}

function LotCard({lot,onAdd,list=false}:{lot:Lot;onAdd:()=>void;list?:boolean}) {
  return <article className={list?"lot-card lot-row":"lot-card"}>
    <div className="lot-image"><img src={lot.image} alt={"Imagen ilustrativa de "+lot.name}/><span className="lot-tag">{lot.tag}</span></div>
    <div className="lot-info"><div className="lot-meta"><span>{lot.id}</span><span>·</span><span>{lot.group}</span><span>·</span><span>Calidad {lot.quality}</span></div><h3>{lot.name}</h3><p>{lot.category}</p><div className="lot-details"><span>Mínimo: {lot.minimum} kg</span><span>Stock demo: {lot.stock} kg</span></div><div className="lot-footer"><div><strong>{euro(lot.price)}</strong><span>/ kg desde</span></div><button className="add-button" onClick={onAdd}><Plus size={16}/><span>Añadir al carrito</span></button></div></div>
  </article>;
}
function Metric({icon,label,value,delta,tone}:{icon:ReactNode;label:string;value:string;delta:string;tone:"neutral"|"up"}) {
  return <article className="metric-card"><div className="metric-top"><span className="metric-icon">{icon}</span><span className={tone==="up"?"metric-trend positive":"metric-trend"}>{tone==="up"?<ArrowUpRight size={14}/>:<ArrowDownRight size={14}/>} {delta}</span></div><span className="metric-label">{label}</span><strong className="metric-value">{value}</strong></article>;
}
export default App;