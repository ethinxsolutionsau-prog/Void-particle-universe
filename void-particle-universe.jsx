import { useState, useEffect, useRef, useCallback } from "react";

const N = 300;
const MAX_SPD = 12;
const FADE = 0.13;

const MODES = [
  { name: "ATTRACT", icon: "◎", color: "#00eeff", base: 185 },
  { name: "VORTEX",  icon: "❋", color: "#cc00ff", base: 270 },
  { name: "REPEL",   icon: "◉", color: "#ffaa00", base: 35  },
  { name: "PULSE",   icon: "✦", color: "#ff2266", base: 340 },
];

export default function Void() {
  const cvRef  = useRef(null);
  const S      = useRef({ ps: [], touch: null, mode: 0, f: 0 });
  const rafRef = useRef(null);

  const [uiMode, setUiMode] = useState(0);
  const [energy, setEnergy] = useState("0.0");
  const [live,   setLive  ] = useState(false);

  useEffect(() => {
    const cv  = cvRef.current;
    const ctx = cv.getContext("2d", { alpha: false });

    const setup = () => {
      cv.width  = window.innerWidth;
      cv.height = window.innerHeight;

      ctx.fillStyle = "#000008";
      ctx.fillRect(0, 0, cv.width, cv.height);

      for (let i = 0; i < 220; i++) {
        ctx.beginPath();
        ctx.arc(
          Math.random() * cv.width,
          Math.random() * cv.height,
          Math.random() * 0.9,
          0, Math.PI * 2
        );
        ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.45 + 0.1})`;
        ctx.fill();
      }

      S.current.ps = Array.from({ length: N }, () => ({
        x:  Math.random() * cv.width,
        y:  Math.random() * cv.height,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        sz: Math.random() * 1.4 + 0.7,
      }));
    };

    setup();
    window.addEventListener("resize", setup);

    const tick = () => {
      rafRef.current = requestAnimationFrame(tick);
      const { ps, touch, mode, f } = S.current;
      S.current.f++;
      const W = cv.width, H = cv.height;
      const M = MODES[mode];

      // ── smear (trail effect) ──────────────────────────────────────
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(0,0,8,${FADE})`;
      ctx.fillRect(0, 0, W, H);

      // refresh stars occasionally so they don't smear away
      if (f % 160 === 0) {
        for (let i = 0; i < 18; i++) {
          ctx.beginPath();
          ctx.arc(Math.random()*W, Math.random()*H, Math.random()*0.8, 0, Math.PI*2);
          ctx.fillStyle = `rgba(255,255,255,${Math.random()*0.3+0.1})`;
          ctx.fill();
        }
      }

      // ── particles (additive / screen blending) ────────────────────
      ctx.globalCompositeOperation = "screen";
      let E = 0;

      for (const p of ps) {
        if (touch) {
          const dx = touch.x - p.x;
          const dy = touch.y - p.y;
          const d  = Math.sqrt(dx*dx + dy*dy) || 1;

          if (mode === 0 && d < 280) {                          // ATTRACT
            const ff = (1 - d/280) * 0.55;
            p.vx += dx/d * ff;  p.vy += dy/d * ff;
          } else if (mode === 1 && d < 320) {                   // VORTEX
            const ff = (1 - d/320) * 0.75;
            p.vx += -dy/d * ff + dx/d * ff * 0.09;
            p.vy +=  dx/d * ff + dy/d * ff * 0.09;
          } else if (mode === 2 && d < 230) {                   // REPEL
            const ff = (1 - d/230) * 1.65;
            p.vx -= dx/d * ff;  p.vy -= dy/d * ff;
          } else if (mode === 3) {                              // PULSE
            const wave = (f % 100) / 100 * 370;
            const dd = Math.abs(d - wave);
            if (dd < 28) {
              const ff = (1 - dd/28) * 2.6;
              p.vx += dx/d * ff;  p.vy += dy/d * ff;
            }
          }
        }

        p.vx *= 0.989;  p.vy *= 0.989;

        const spd = Math.sqrt(p.vx*p.vx + p.vy*p.vy);
        if (spd > MAX_SPD) { p.vx = p.vx/spd*MAX_SPD;  p.vy = p.vy/spd*MAX_SPD; }
        E += spd;

        p.x = ((p.x + p.vx) + W) % W;
        p.y = ((p.y + p.vy) + H) % H;

        const t   = Math.min(spd / MAX_SPD, 1);
        const hue = M.base + t * 55;
        const lit = 55  + t * 35;
        const r   = p.sz + t * 2.8;

        // outer glow (large, soft)
        ctx.globalAlpha = 0.11 + t * 0.26;
        ctx.fillStyle   = `hsl(${hue},100%,${lit}%)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 7, 0, Math.PI * 2);
        ctx.fill();

        // hot core
        ctx.globalAlpha = 0.65 + t * 0.35;
        ctx.fillStyle   = `hsl(${hue},100%,${lit + 22}%)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // ── touch indicator ───────────────────────────────────────────
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;

      if (touch) {
        const pulse = 0.5 + Math.sin(f * 0.1) * 0.5;
        ctx.strokeStyle = M.color;
        ctx.lineWidth   = 1;

        for (let i = 0; i < 3; i++) {
          const rad = 24 + i*18 + pulse*7;
          ctx.globalAlpha = (0.65 - i*0.2) * pulse;
          ctx.beginPath();
          ctx.arc(touch.x, touch.y, rad, 0, Math.PI*2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle   = M.color;
        ctx.beginPath();
        ctx.arc(touch.x, touch.y, 3.5, 0, Math.PI*2);
        ctx.fill();
      }

      if (f % 8 === 0) setEnergy((E / N).toFixed(1));
    };

    tick();
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", setup);
    };
  }, []);

  const getXY = (e) => {
    const r = cvRef.current.getBoundingClientRect();
    return { x: e.touches[0].clientX - r.left, y: e.touches[0].clientY - r.top };
  };

  const onTS = useCallback((e) => { e.preventDefault(); setLive(true);  S.current.touch = getXY(e); }, []);
  const onTM = useCallback((e) => { e.preventDefault(); S.current.touch = getXY(e); }, []);
  const onTE = useCallback((e) => { e.preventDefault(); setLive(false); S.current.touch = null; }, []);
  const onMM = useCallback((e) => {
    setLive(true);
    const r = cvRef.current.getBoundingClientRect();
    S.current.touch = { x: e.clientX - r.left, y: e.clientY - r.top };
  }, []);
  const onML = useCallback(() => { setLive(false); S.current.touch = null; }, []);

  const pickMode = (i) => {
    S.current.mode = i;
    setUiMode(i);
    // shockwave from center on mode switch
    const W = cvRef.current.width  / 2;
    const H = cvRef.current.height / 2;
    S.current.ps.forEach(p => {
      const dx = p.x - W, dy = p.y - H;
      const d  = Math.sqrt(dx*dx + dy*dy) || 1;
      p.vx += dx/d * 5;
      p.vy += dy/d * 5;
    });
  };

  const M = MODES[uiMode];

  return (
    <div style={{ position:"fixed", inset:0, overflow:"hidden", background:"#000008", userSelect:"none" }}>
      <canvas
        ref={cvRef}
        style={{ display:"block", touchAction:"none", cursor:"none" }}
        onTouchStart={onTS} onTouchMove={onTM} onTouchEnd={onTE}
        onMouseMove={onMM} onMouseLeave={onML}
      />

      {/* ── Header HUD ─────────────────────────────────────────── */}
      <div style={{ position:"absolute", top:0, left:0, right:0, padding:"22px 26px", display:"flex", justifyContent:"space-between", alignItems:"flex-start", pointerEvents:"none" }}>
        <div>
          <div style={{
            fontFamily:"'Courier New',monospace",
            color: M.color,
            fontSize: 24,
            fontWeight: 900,
            letterSpacing: "0.45em",
            textShadow: `0 0 30px ${M.color}, 0 0 60px ${M.color}55`,
            transition: "color 0.4s, text-shadow 0.4s",
          }}>VOID</div>
          <div style={{ fontFamily:"'Courier New',monospace", color:"rgba(255,255,255,0.2)", fontSize:8, letterSpacing:"0.3em", marginTop:4 }}>
            PARTICLE UNIVERSE
          </div>
        </div>
        <div style={{ textAlign:"right" }}>
          <div style={{
            fontFamily:"'Courier New',monospace",
            color: M.color,
            fontSize: 12,
            letterSpacing: "0.1em",
            textShadow: `0 0 12px ${M.color}99`,
            transition: "color 0.4s",
          }}>⚡ {energy}</div>
          <div style={{ fontFamily:"'Courier New',monospace", color:"rgba(255,255,255,0.18)", fontSize:8, letterSpacing:"0.1em", marginTop:4 }}>
            {N} BODIES
          </div>
        </div>
      </div>

      {/* ── Centre hint ─────────────────────────────────────────── */}
      {!live && (
        <div style={{
          position:"absolute", top:"50%", left:"50%",
          transform:"translate(-50%,-50%)",
          fontFamily:"'Courier New',monospace",
          color:"rgba(255,255,255,0.13)",
          fontSize:11,
          letterSpacing:"0.38em",
          textAlign:"center",
          pointerEvents:"none",
          whiteSpace:"nowrap",
          animation:"breathe 3s ease-in-out infinite",
        }}>
          TOUCH TO BEND SPACE
        </div>
      )}

      {/* ── Mode dock ───────────────────────────────────────────── */}
      <div style={{
        position:"absolute", bottom:52, left:"50%", transform:"translateX(-50%)",
        display:"flex", gap:8, padding:"10px 14px",
        background:"rgba(0,0,14,0.78)",
        backdropFilter:"blur(20px)", WebkitBackdropFilter:"blur(20px)",
        borderRadius:60,
        border:"1px solid rgba(255,255,255,0.07)",
        boxShadow:"0 8px 32px rgba(0,0,0,0.6)",
      }}>
        {MODES.map((m, i) => (
          <button
            key={m.name}
            onClick={() => pickMode(i)}
            style={{
              width:60, height:60,
              borderRadius:"50%",
              border:`1.5px solid ${uiMode===i ? m.color : "rgba(255,255,255,0.12)"}`,
              background: uiMode===i ? `${m.color}18` : "transparent",
              color: uiMode===i ? m.color : "rgba(255,255,255,0.28)",
              cursor:"pointer",
              display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:3,
              transition:"all 0.28s cubic-bezier(0.4,0,0.2,1)",
              boxShadow: uiMode===i ? `0 0 28px ${m.color}38, inset 0 0 16px ${m.color}12` : "none",
              WebkitTapHighlightColor:"transparent",
              fontFamily:"'Courier New',monospace",
              outline:"none",
            }}
          >
            <span style={{ fontSize:20, lineHeight:1 }}>{m.icon}</span>
            <span style={{ fontSize:"7px", letterSpacing:"0.04em" }}>{m.name}</span>
          </button>
        ))}
      </div>

      <style>{`
        @keyframes breathe {
          0%,100% { opacity:.35; }
          50%      { opacity:.85; }
        }
      `}</style>
    </div>
  );
}
