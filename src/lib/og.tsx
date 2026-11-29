// Gabarit commun des images de partage (Open Graph) : 1200×630, couleurs de la marque.
const C = { green: "#223820", sun: "#d9a21b", clay: "#c8553d", leaf: "#3f6535", paper: "#f6f4ee" };

export const OG_SIZE = { width: 1200, height: 630 };

export function OgCard({ eyebrow, title, footer }: { eyebrow: string; title: string; footer?: string }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.green, color: "white", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", height: 14 }}>
        <div style={{ flex: 1, background: C.leaf }} />
        <div style={{ flex: 1, background: C.sun }} />
        <div style={{ flex: 1, background: C.clay }} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "64px 80px", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <LogoMark size={72} />
          <div style={{ display: "flex", fontSize: 44, fontWeight: 700, letterSpacing: 6 }}>
            ZAO<span style={{ color: C.sun }}>KI</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 30, color: C.sun, fontWeight: 600, textTransform: "uppercase", letterSpacing: 2 }}>{eyebrow}</div>
          <div style={{ fontSize: title.length > 60 ? 56 : 68, fontWeight: 700, lineHeight: 1.1, marginTop: 16 }}>{title}</div>
        </div>
        <div style={{ fontSize: 28, color: "rgba(255,255,255,0.7)" }}>{footer ?? "Emplois et stages au Congo-Brazzaville"}</div>
      </div>
    </div>
  );
}

/** Monogramme ZAOKI (même dessin que components/logo.tsx), pour les images générées. */
export function LogoMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      <rect width="40" height="40" rx="10" fill="#33532c" />
      <path d="M11 11h18" stroke="white" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M11 29h18" stroke="white" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M28.5 11.5 11.5 28.5" stroke={C.sun} strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="32" cy="32" r="2.2" fill={C.clay} />
    </svg>
  );
}
