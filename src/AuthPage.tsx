import { useState, type FormEvent } from "react";
import { ArrowRight, KeyRound, LoaderCircle, ShieldCheck } from "lucide-react";
import { supabase } from "./lib/supabase";

type Props = { onSuccess: () => void; onCancel: () => void };

function friendlyError(message: string) {
  const value = message.toLowerCase();
  if (value.includes("invalid login credentials")) return "El correo o la contraseña no son correctos.";
  if (value.includes("email not confirmed")) return "Confirma tu correo electrónico antes de iniciar sesión.";
  if (value.includes("too many requests")) return "Has realizado demasiados intentos. Espera un poco y vuelve a probar.";
  if (value.includes("network")) return "No se pudo conectar. Comprueba tu conexión e inténtalo de nuevo.";
  return "No se ha podido iniciar sesión. Revisa los datos e inténtalo de nuevo.";
}

export default function AuthPage({ onSuccess, onCancel }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || busy) return;
    setBusy(true);
    setError("");
    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (authError || !data.session) {
      setError(friendlyError(authError?.message ?? ""));
      return;
    }
    onSuccess();
  };

  return <section className="chat-page auth-page">
    <div className="auth-card">
      <div className="auth-icon"><KeyRound size={22}/></div>
      <div className="eyebrow">ESPACIO PRIVADO RESELLER</div>
      <h1>Inicia sesión<span>.</span></h1>
      <p>Accede a tus pedidos, inventario, finanzas y herramientas de Vinteg.</p>
      {!supabase ? <p className="form-error" role="alert">La conexión de autenticación todavía no está configurada.</p> : <>
        <form onSubmit={submit} className="auth-form">
          <label>Correo electrónico<input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} placeholder="tu@correo.com"/></label>
          <label>Contraseña<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} placeholder="Tu contraseña"/></label>
          <button className="button button-dark auth-submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16}/> : "Entrar"} <ArrowRight size={16}/></button>
        </form>
        {error && <p className="form-error" role="alert">{error}</p>}
      </>}
      <div className="auth-privacy"><ShieldCheck size={14}/> Acceso protegido. Cada reseller solo puede consultar sus propios datos.</div>
      <p className="auth-switch">¿Aún no tienes acceso? Solicítalo al equipo responsable de Vinteg.</p>
      <button className="back-link auth-back" onClick={onCancel}>Volver al catálogo</button>
    </div>
  </section>;
}
