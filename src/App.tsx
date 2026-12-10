import { useState } from "react";
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, Boxes,
  Calculator, ChartNoAxesCombined, ChevronDown, CircleHelp, Clock3,
  Command, CreditCard, LayoutDashboard, LogOut, Menu, MessageCircle,
  Package, Plus, Search, Settings, ShoppingBag, Sparkles, Sun, Moon,
  Truck, X
} from "lucide-react";

type Section = "Panel" | "Catálogo" | "Pedidos" | "Inventario" | "Finanzas" | "Calculadoras" | "Chat";
const sections: { label: Section; icon: typeof LayoutDashboard }[] = [
  { label: "Panel", icon: LayoutDashboard },
  { label: "Catálogo", icon: ShoppingBag },
  { label: "Pedidos", icon: Package },
  { label: "Inventario", icon: Boxes },
  { label: "Finanzas", icon: ChartNoAxesCombined },
  { label: "Calculadoras", icon: Calculator },
  { label: "Chat", icon: MessageCircle },
];

const lots = [
  { id: "VT-014", name: "Vintage mix", category: "Selección mixta · Calidad A/B", price: "18,00 €", unit: "/ kg", image: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=85", tag: "Más vendido" },
  { id: "VT-021", name: "Sportswear retro", category: "Deportivo · Sudaderas y camisetas", price: "19,50 €", unit: "/ kg", image: "https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=900&q=85", tag: "Nuevo" },
  { id: "VT-008", name: "Denim selection", category: "Vaqueros · Diferentes cortes", price: "17,00 €", unit: "/ kg", image: "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=85", tag: "Stock limitado" },
];

function App() {
  const [active, setActive] = useState<Section>("Panel");
  const [dark, setDark] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState(0);
  const [notice, setNotice] = useState(false);

  const go = (section: Section) => {
    setActive(section);
    setMobileMenu(false);
  };

  return (
    <div className={dark ? "app dark" : "app"}>
      <aside className={mobileMenu ? "sidebar open" : "sidebar"}>
        <div className="brand"><div className="brand-mark">V</div><span>vinteg<span className="brand-dot">.</span></span></div>
        <div className="workspace-label">ESPACIO RESELLER</div>
        <nav className="nav-list">
          {sections.map(({ label, icon: Icon }) => (
            <button key={label} className={active === label ? "nav-item active" : "nav-item"} onClick={() => go(label)}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
              {label === "Pedidos" && <span className="nav-count">2</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-item"><CircleHelp size={18} /><span>Centro de ayuda</span></button>
          <button className="nav-item"><Settings size={18} /><span>Configuración</span></button>
          <div className="profile-card">
            <div className="avatar">IV</div>
            <div className="profile-copy"><strong>Mi tienda</strong><span>Cuenta reseller</span></div>
            <ChevronDown size={16} className="muted-icon" />
          </div>
        </div>
      </aside>

      {mobileMenu && <button className="scrim" aria-label="Cerrar menú" onClick={() => setMobileMenu(false)} />}
      <main className="main">
        <header className="topbar">
          <button className="icon-button mobile-only" aria-label="Abrir menú" onClick={() => setMobileMenu(true)}><Menu size={20} /></button>
          <div className="breadcrumb"><span>Vinteg</span><span className="slash">/</span><strong>{active}</strong></div>
          <div className="top-actions">
            <label className="searchbox"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar en Vinteg..." /></label>
            <button className="icon-button" aria-label="Cambiar tema" onClick={() => setDark(!dark)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
            <div className="notification-wrap">
              <button className="icon-button notification-button" aria-label="Notificaciones" onClick={() => setNotice(!notice)}><Bell size={18} /><i /></button>
              {notice && <div className="notification-pop"><strong>Notificaciones</strong><p>Tu pedido VT-102 está pendiente de confirmación.</p><p>Hay 2 lotes nuevos en el catálogo.</p></div>}
            </div>
            <div className="top-avatar">IV</div>
          </div>
        </header>

        <div className="content">
          <section className="welcome-row">
            <div><div className="eyebrow"><Sparkles size={13} /> TU ESPACIO DE TRABAJO</div><h1>Buenos días<span>.</span></h1><p>Controla tus compras y mantén tu negocio al día.</p></div>
            <button className="button button-dark" onClick={() => go("Catálogo")}><Plus size={17} /> Explorar lotes</button>
          </section>

          <section className="metrics-grid">
            <Metric icon={<ShoppingBag size={18}/>} label="Pedidos activos" value="2" delta="1 por confirmar" tone="neutral" />
            <Metric icon={<Boxes size={18}/>} label="Kilos en inventario" value="25,5 kg" delta="En 3 lotes" tone="neutral" />
            <Metric icon={<ArrowUpRight size={18}/>} label="Ingresos registrados" value="640,00 €" delta="Este mes" tone="up" />
            <Metric icon={<Activity size={18}/>} label="Beneficio neto" value="185,00 €" delta="Datos de ejemplo" tone="up" />
          </section>

          <section className="section-heading">
            <div><div className="eyebrow">DESCUBRE STOCK</div><h2>Lotes disponibles</h2><p>Encuentra el próximo lote para tu tienda.</p></div>
            <button className="text-link" onClick={() => go("Catálogo")}>Ver catálogo completo <ArrowRight size={16}/></button>
          </section>

          <section className="lots-grid">
            {lots.filter((lot) => (lot.name + lot.category).toLowerCase().includes(query.toLowerCase())).map((lot) => (
              <article className="lot-card" key={lot.id}>
                <div className="lot-image"><img src={lot.image} alt="" /><span className="lot-tag">{lot.tag}</span><button className="save-button" aria-label="Guardar lote">♡</button></div>
                <div className="lot-info"><div className="lot-meta"><span>{lot.id}</span><span>•</span><span>{lot.category.split(" · ")[0]}</span></div><h3>{lot.name}</h3><p>{lot.category}</p><div className="lot-footer"><div><strong>{lot.price}</strong><span>{lot.unit}</span></div><button className="add-button" onClick={() => setCart(cart + 1)}><Plus size={16}/><span>Añadir</span></button></div></div>
              </article>
            ))}
          </section>

          <section className="lower-grid">
            <article className="panel-card orders-card">
              <div className="card-heading"><div><h3>Pedidos por llegar</h3><p>Compras que todavía están en camino.</p></div><button className="icon-button" onClick={() => go("Pedidos")}><ArrowRight size={17}/></button></div>
              <div className="order-line"><div className="order-icon"><Truck size={18}/></div><div className="order-copy"><strong>Pedido #VT-102</strong><span>Vintage mix · 10 kg</span></div><span className="status status-wait">Por confirmar</span></div>
              <div className="order-line"><div className="order-icon"><Clock3 size={18}/></div><div className="order-copy"><strong>Pedido #VT-098</strong><span>Denim selection · 5 kg</span></div><span className="status status-transit">Enviado</span></div>
            </article>
            <article className="panel-card goal-card">
              <div className="card-heading"><div><h3>Objetivo mensual</h3><p>Tu progreso de ventas.</p></div><span className="goal-month">DICIEMBRE</span></div>
              <div className="goal-value"><strong>640 €</strong><span>de 1.000 €</span></div>
              <div className="progress-track"><div className="progress-fill" /></div>
              <div className="goal-foot"><span>64% completado</span><span>Faltan 360 €</span></div>
            </article>
          </section>
          <footer className="footer-note">Vinteg <span>·</span> Tu negocio vintage, mejor organizado.</footer>
        </div>
        {cart > 0 && <button className="cart-float" onClick={() => go("Catálogo")}><ShoppingBag size={17}/> Carrito <b>{cart}</b></button>}
      </main>
      <nav className="mobile-nav">
        {sections.slice(0, 5).map(({ label, icon: Icon }) => <button key={label} className={active === label ? "mobile-nav-item active" : "mobile-nav-item"} onClick={() => go(label)}><Icon size={19}/><span>{label}</span></button>)}
        <button className="mobile-nav-item" onClick={() => go("Chat")}><MessageCircle size={19}/><span>Chat</span></button>
      </nav>
    </div>
  );
}

function Metric({ icon, label, value, delta, tone }: { icon: React.ReactNode; label: string; value: string; delta: string; tone: "neutral" | "up" }) {
  return <article className="metric-card"><div className="metric-top"><span className="metric-icon">{icon}</span><span className={tone === "up" ? "metric-trend positive" : "metric-trend"}>{tone === "up" ? <ArrowUpRight size={14}/> : <ArrowDownRight size={14}/>} {delta}</span></div><span className="metric-label">{label}</span><strong className="metric-value">{value}</strong></article>;
}

export default App;