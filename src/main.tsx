import React, { Component, type ReactNode } from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";

type BoundaryState = { error: Error | null };

class AppErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error("Vinteg no pudo renderizar la aplicación:", error);
  }

  render() {
    if (this.state.error) {
      return (
        <main style={{ minHeight: "100vh", padding: "48px 24px", background: "#f7f5ef", color: "#20201d", fontFamily: "Arial, sans-serif" }}>
          <div style={{ maxWidth: 620, margin: "8vh auto" }}>
            <p style={{ color: "#9a7620", fontWeight: 700, letterSpacing: 2, fontSize: 12 }}>VINTEG</p>
            <h1 style={{ fontSize: 30 }}>No se ha podido iniciar la aplicación.</h1>
            <p>La página sí se ha cargado, pero ha ocurrido un error al mostrar Vinteg. Este mensaje ayuda a localizarlo:</p>
            <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", padding: 16, background: "#fffefa", border: "1px solid #e9e6dd", borderRadius: 8 }}>{this.state.error.message}</pre>
            <p style={{ color: "#666", fontSize: 14 }}>Vuelve a cargar la página. Si el error continúa, copia el texto anterior.</p>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

const root = document.getElementById("root");
if (!root) {
  throw new Error("No se encontró el elemento #root en index.html.");
}

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>,
);

window.dispatchEvent(new Event("viteg-app-started"));
