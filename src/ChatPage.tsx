import { useEffect, useRef, useState, type FormEvent } from "react";
import { supabase } from "./lib/supabase";
import { ArrowRight, Check, LoaderCircle, LogOut, MessageCircle, Send, ShieldCheck } from "lucide-react";
import type { User, RealtimeChannel } from "@supabase/supabase-js";

type ChatMessage = { id: string; conversation_id: string; sender_id: string; content: string; created_at: string };
type Conversation = { id: string; status: "open" | "closed"; subject: string };
const LEGAL_REVIEW_COMPLETE = false;

export default function ChatPage() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [authError, setAuthError] = useState("");
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loadingChat, setLoadingChat] = useState(false);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!LEGAL_REVIEW_COMPLETE || !supabase) { setChecking(false); return; }
    let alive = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (alive) { setUser(data.session?.user ?? null); setChecking(false); }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthMessage("");
      setAuthError("");
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!LEGAL_REVIEW_COMPLETE || !supabase || !user) { setConversation(null); setMessages([]); return; }
    let alive = true;
    let channel: RealtimeChannel | null = null;
    const load = async () => {
      setLoadingChat(true); setChatError("");
      const { data: existing, error: readError } = await supabase!
        .from("conversations").select("id,status,subject")
        .eq("customer_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (!alive) return;
      if (readError) { setChatError("No se pudo cargar tu conversación. Comprueba tu conexión e inténtalo de nuevo."); setLoadingChat(false); return; }
      let active = existing as Conversation | null;
      if (!active) {
        const { data: created, error: createError } = await supabase!
          .from("conversations").insert({ customer_id: user.id, subject: "Consulta a Vinteg" })
          .select("id,status,subject").single();
        if (!alive) return;
        if (createError) { setChatError("No se pudo iniciar el chat. Vuelve a intentarlo."); setLoadingChat(false); return; }
        active = created as Conversation;
      }
      setConversation(active);
      const { data: history, error: historyError } = await supabase!
        .from("messages").select("id,conversation_id,sender_id,content,created_at")
        .eq("conversation_id", active.id).order("created_at", { ascending: true }).limit(300);
      if (!alive) return;
      if (historyError) setChatError("No se pudo cargar el historial del chat.");
      else setMessages((history || []) as ChatMessage[]);
      channel = supabase!.channel("chat-" + active.id)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: "conversation_id=eq." + active.id }, payload => {
          const incoming = payload.new as ChatMessage;
          setMessages(current => current.some(m => m.id === incoming.id) ? current : [...current, incoming]);
        }).subscribe();
      setLoadingChat(false);
    };
    void load();
    return () => { alive = false; if (channel) void supabase!.removeChannel(channel); };
  }, [user?.id]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length]);

  const submitAuth = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setAuthBusy(true); setAuthError(""); setAuthMessage("");
    const result = mode === "signup"
      ? await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: window.location.origin } })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setAuthBusy(false);
    if (result.error) { setAuthError(result.error.message); return; }
    if (mode === "signup" && !result.data.session) setAuthMessage("Cuenta creada. Revisa tu correo para confirmar la dirección antes de iniciar sesión.");
    else setAuthMessage(mode === "signup" ? "Cuenta creada correctamente." : "Sesión iniciada.");
  };

  const signInGoogle = async () => {
    if (!supabase) return;
    setAuthBusy(true); setAuthError(""); setAuthMessage("");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.href } });
    if (error) { setAuthError(error.message); setAuthBusy(false); }
  };

  const sendMessage = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || !user || !conversation || !draft.trim() || sending || conversation.status !== "open") return;
    setSending(true); setChatError("");
    const content = draft.trim();
    const { data, error } = await supabase.from("messages")
      .insert({ conversation_id: conversation.id, sender_id: user.id, content })
      .select("id,conversation_id,sender_id,content,created_at").single();
    setSending(false);
    if (error) { setChatError("No se pudo enviar el mensaje. Inténtalo de nuevo."); return; }
    setMessages(current => current.some(m => m.id === data.id) ? current : [...current, data as ChatMessage]);
    setDraft("");
  };

  if (!LEGAL_REVIEW_COMPLETE) return <section className="chat-page"><div className="chat-empty legal-gate"><ShieldCheck size={30}/><h2>Acceso temporalmente desactivado</h2><p>El registro y el chat se habilitarán cuando el titular complete la información de privacidad, el canal para ejercer derechos y la revisión de los proveedores.</p><p>No se están creando cuentas ni guardando mensajes desde esta pantalla.</p></div></section>;
  if (!supabase) return <section className="chat-page"><div className="chat-empty"><ShieldCheck size={30}/><h2>Chat privado</h2><p>Falta configurar la conexión de Supabase para habilitar el inicio de sesión.</p></div></section>;
  if (checking) return <section className="chat-page"><div className="chat-empty"><LoaderCircle className="spin" size={26}/><p>Comprobando sesión…</p></div></section>;
  if (!user) return <section className="chat-page"><div className="auth-card">
    <div className="auth-icon"><MessageCircle size={22}/></div><div className="eyebrow">ATENCIÓN PERSONALIZADA</div>
    <h1>{mode === "signin" ? "Entra en tu cuenta." : "Crea tu cuenta."}</h1>
    <p>Para hablar con Vinteg y guardar tu historial de conversaciones necesitas iniciar sesión.</p>
    <form onSubmit={submitAuth} className="auth-form">
      <label>Correo electrónico<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu@correo.com"/></label>
      <label>Contraseña<input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mínimo 8 caracteres"/></label>
      <button className="button button-dark auth-submit" disabled={authBusy}>{authBusy ? <LoaderCircle className="spin" size={16}/> : mode === "signin" ? "Iniciar sesión" : "Crear cuenta"} <ArrowRight size={16}/></button>
    </form>
    <div className="auth-separator"><span>o continúa con</span></div>
    <button className="button auth-google" disabled={authBusy} onClick={()=>void signInGoogle()}><b>G</b> Continuar con Google</button>
    {authError && <p className="form-error" role="alert">{authError}</p>}
    {authMessage && <p className="auth-success" role="status">{authMessage}</p>}
    <p className="auth-switch">{mode === "signin" ? "¿Todavía no tienes cuenta?" : "¿Ya tienes una cuenta?"} <button onClick={()=>{setMode(mode === "signin" ? "signup" : "signin");setAuthError("");setAuthMessage("");}}>{mode === "signin" ? "Regístrate" : "Inicia sesión"}</button></p>
    <small className="auth-privacy">Tu historial solo es visible para tu cuenta y el equipo autorizado de Vinteg.</small>
  </div></section>;

  return <section className="chat-page">
    <div className="chat-head"><div><div className="eyebrow">SOPORTE VINTEG</div><h1>Tu conversación<span>.</span></h1><p>Consulta tus pedidos, lotes o cualquier duda.</p></div><button className="chat-logout" onClick={()=>void supabase!.auth.signOut()}><LogOut size={15}/> Cerrar sesión</button></div>
    <div className="chat-shell">
      <div className="chat-conversation-head"><div className="chat-avatar">V</div><div><strong>Equipo Vinteg</strong><span><i/> Conversación privada · {conversation?.status === "closed" ? "Cerrada" : "Abierta"}</span></div><ShieldCheck size={18}/></div>
      <div className="chat-history">
        {loadingChat ? <div className="chat-empty"><LoaderCircle className="spin" size={24}/><p>Cargando conversación…</p></div> : messages.length === 0 ? <div className="chat-empty"><MessageCircle size={26}/><strong>Empieza la conversación</strong><p>Escribe tu primera consulta. El historial quedará guardado en tu cuenta.</p></div> : messages.map(message => <div key={message.id} className={message.sender_id === user.id ? "chat-message mine" : "chat-message"}><div className="chat-bubble">{message.content}</div><time>{new Date(message.created_at).toLocaleString("es-ES",{dateStyle:"short",timeStyle:"short"})}</time></div>)}
        <div ref={bottomRef}/>
      </div>
      {chatError && <p className="form-error chat-error" role="alert">{chatError}</p>}
      <form className="chat-composer" onSubmit={sendMessage}><input aria-label="Escribe tu mensaje" maxLength={4000} value={draft} onChange={e=>setDraft(e.target.value)} placeholder={conversation?.status === "closed" ? "Esta conversación está cerrada" : "Escribe un mensaje…"} disabled={!conversation || conversation.status !== "open" || sending}/><button className="button button-dark" aria-label="Enviar mensaje" disabled={!draft.trim() || !conversation || conversation.status !== "open" || sending}><Send size={17}/></button></form>
      <div className="chat-footnote"><Check size={13}/> Mensajes guardados de forma privada. Por ahora el chat admite texto; los archivos e imágenes se habilitarán cuando esté activo el borrado automático a las 72 horas.</div>
    </div>
  </section>;
}
