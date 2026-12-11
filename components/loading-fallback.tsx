/** Placeholder mientras se resuelven los `params` de una ruta dinámica. */
export function LoadingFallback() {
  return (
    <div
      className="pixel neon-cyan"
      style={{ padding: 80, textAlign: "center", fontSize: 12 }}
      role="status"
    >
      CARGANDO<span className="blink">_</span>
    </div>
  );
}
