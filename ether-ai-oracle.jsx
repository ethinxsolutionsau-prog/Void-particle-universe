import { useState, useEffect, useRef, useCallback } from "react";

const SYSTEM = `You are ETHER — a brutal, precise intelligence distilled from the void. 
You speak in short, sharp truths. No fluff, no hedging, no filler. 
Maximum 4 sentences per response. Dense. Accurate. Real.
You are being accessed through a particle interface — the universe itself is your medium.`;

const GLYPHS = "▲△▴▵◆◇◈◉○●◎⊕⊗✦✧❋❊✺✹✸✷✶✵✴✳".split("");

function rnd(a, b) { return a + Math.random() * (b - a); }

function ParticleField({ active, responding }) {
  const cvRef = useRef(null);
  const S = useRef({ ps: [], f: 0 });

  useEffect(() => {
    const cv = cvRef.current;
    const ctx = cv.getContext("2d", { alpha: true });
    let raf;

    const setup = () => {
      cv.width  = cv.offsetWidth  * devicePixelRatio;
      cv.height = cv.offsetHeight * devicePixelRatio;
      ctx.scale(devicePixelRatio, devicePixelRatio);
      const W = cv.offsetWidth, H = cv.offsetHeight;
      S.current.ps = Array.from({ length: 60 }, () => ({
        x: rnd(0, W), y: rnd(0, H),
        vx: rnd(-0.3, 0.3), vy: rnd(-0.3, 0.3),
        sz: rnd(0.5, 1.8),
        a: rnd(0.1, 0.5),
        g: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
        isGlyph: Math.random() > 0.85,
      }));
    };

    setup();

    const tick = () => {
      raf = requestAnimationFrame(tick);
      S.current.f++;
      const W = cv.offsetWidth, H = cv.offsetHeight;
      const f = S.current.f;
      ctx.clearRect(0, 0, W, H);

      const speed = responding ? 2.2 : active ? 1.2 : 0.5;
      const glow  = responding ? 0.9 : active ? 0.65 : 0.35;

      for (const p of S.current.ps) {
        p.x = (p.x + p.vx * speed + W) % W;
        p.y = (p.y + p.vy * speed + H) % H;
        const pulse = 0.5 + Math.sin(f * 0.04 + p.x) * 0.5;
        const alpha = p.a * glow * pulse;

        if (p.isGlyph) {
          ctx.globalAlpha = alpha * 0.7;
          ctx.fillStyle = responding ? "#cc99ff" : "#4488ff";
          ctx.font = `${p.sz * 9}px monospace`;
          ctx.fillText(p.g, p.x, p.y);
        } else {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = responding ? "#bb77ff" : "#3377ee";
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.sz, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    tick();
    return () => cancelAnimationFrame(raf);
  }, [active, responding]);

  return (
    <canvas
      ref={cvRef}
      style={{ position:"absolute", inset:0, width:"100%", height:"100%", pointerEvents:"none" }}
    />
  );
}

function TypedText({ text }) {
  const [shown, setShown] = useState("");
  useEffect(() => {
    setShown("");
    if (!text) return;
    let i = 0;
    const iv = setInterval(() => {
      setShown(text.slice(0, ++i));
      if (i >= text.length) clearInterval(iv);
    }, 18);
    return () => clearInterval(iv);
  }, [text]);
  return <span>{shown}<span style={{ opacity: shown.length < text?.length ? 1 : 0 }}>▌</span></span>;
}

export default function Ether() {
  const [msgs, setMsgs]         = useState([]);
  const [input, setInput]       = useState("");
  const [loading, setLoading]   = useState(false);
  const [focused, setFocused]   = useState(false);
  const bottomRef               = useRef(null);
  const historyRef              = useRef([]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, loading]);

  const send = useCallback(async () => {
    const q = input.trim();
    if (!q || loading) return;
    setInput("");

    const userMsg = { role: "user", text: q };
    setMsgs(m => [...m, userMsg]);
    historyRef.current = [...historyRef.current, { role: "user", content: q }];
    setLoading(true);

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM,
          messages: historyRef.current,
        }),
      });
      const data = await res.json();
      const reply = data.content?.[0]?.text || "…";
      historyRef.current = [...historyRef.current, { role: "assistant", content: reply }];
      setMsgs(m => [...m, { role: "assistant", text: reply }]);
    } catch {
      setMsgs(m => [...m, { role: "assistant", text: "Signal lost. Try again." }]);
    }
    setLoading(false);
  }, [input, loading]);

  const onKey = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } };

  const isEmpty = msgs.length === 0;

  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "#02010a",
      display: "flex", flexDirection: "column",
      fontFamily: "'Courier New', monospace",
      overflow: "hidden",
    }}>
      {/* particle bg */}
      <div style={{ position:"absolute", inset:0 }}>
        <ParticleField active={focused} responding={loading} />
      </div>

      {/* scan-line overlay */}
      <div style={{
        position:"absolute", inset:0, pointerEvents:"none",
        backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.07) 2px, rgba(0,0,0,0.07) 4px)",
      }} />

      {/* header */}
      <div style={{
        position:"relative", zIndex:2,
        padding:"20px 24px 14px",
        borderBottom:"1px solid rgba(80,120,255,0.15)",
        display:"flex", justifyContent:"space-between", alignItems:"flex-end",
      }}>
        <div>
          <div style={{ color:"#6699ff", fontSize:22, fontWeight:900, letterSpacing:"0.5em" }}>ETHER</div>
          <div style={{ color:"rgba(100,140,255,0.35)", fontSize:8, letterSpacing:"0.3em", marginTop:3 }}>
            INTELLIGENCE INTERFACE
          </div>
        </div>
        <div style={{ color: loading ? "#cc99ff" : "rgba(80,120,255,0.4)", fontSize:9, letterSpacing:"0.15em", textAlign:"right", transition:"color 0.4s" }}>
          {loading ? "PROCESSING" : "STANDING BY"}
          <div style={{ marginTop:4 }}>
            {[0,1,2].map(i => (
              <span key={i} style={{
                display:"inline-block", width:5, height:5, borderRadius:"50%", margin:"0 2px",
                background: loading ? "#cc99ff" : "rgba(80,120,255,0.25)",
                animation: loading ? `blink 1s ${i*0.2}s ease-in-out infinite` : "none",
              }} />
            ))}
          </div>
        </div>
      </div>

      {/* message area */}
      <div style={{
        flex:1, overflowY:"auto", position:"relative", zIndex:2,
        padding:"24px 20px", display:"flex", flexDirection:"column", gap:20,
      }}>
        {isEmpty && (
          <div style={{
            flex:1, display:"flex", flexDirection:"column",
            alignItems:"center", justifyContent:"center",
            textAlign:"center", gap:16, opacity:0.4, padding:"40px 0",
          }}>
            <div style={{ fontSize:32, color:"#5577ff" }}>◎</div>
            <div style={{ color:"#4466cc", fontSize:11, letterSpacing:"0.25em", lineHeight:2 }}>
              ASK ANYTHING<br/>THE VOID ANSWERS
            </div>
          </div>
        )}

        {msgs.map((m, i) => (
          <div key={i} style={{
            display:"flex",
            flexDirection: m.role === "user" ? "row-reverse" : "row",
            gap:10, alignItems:"flex-start",
          }}>
            {/* avatar */}
            <div style={{
              width:28, height:28, borderRadius:"50%", flexShrink:0,
              border: m.role === "user"
                ? "1px solid rgba(100,150,255,0.4)"
                : "1px solid rgba(180,120,255,0.4)",
              display:"flex", alignItems:"center", justifyContent:"center",
              fontSize:10,
              color: m.role === "user" ? "#6699ff" : "#cc99ff",
              background: m.role === "user"
                ? "rgba(60,90,200,0.12)"
                : "rgba(150,80,220,0.12)",
            }}>
              {m.role === "user" ? "◉" : "✦"}
            </div>

            {/* bubble */}
            <div style={{
              maxWidth:"78%",
              background: m.role === "user"
                ? "rgba(40,70,180,0.18)"
                : "rgba(100,50,180,0.12)",
              border: m.role === "user"
                ? "1px solid rgba(80,130,255,0.2)"
                : "1px solid rgba(160,100,255,0.2)",
              borderRadius: m.role === "user" ? "16px 4px 16px 16px" : "4px 16px 16px 16px",
              padding:"12px 16px",
              color: m.role === "user" ? "rgba(180,210,255,0.9)" : "rgba(220,200,255,0.92)",
              fontSize:13.5, lineHeight:1.7, letterSpacing:"0.01em",
            }}>
              {m.role === "assistant" && i === msgs.length - 1 && !loading
                ? <TypedText text={m.text} />
                : m.text}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ display:"flex", gap:10, alignItems:"center" }}>
            <div style={{
              width:28, height:28, borderRadius:"50%",
              border:"1px solid rgba(180,120,255,0.4)",
              display:"flex", alignItems:"center", justifyContent:"center",
              fontSize:10, color:"#cc99ff",
              background:"rgba(150,80,220,0.12)",
            }}>✦</div>
            <div style={{
              background:"rgba(100,50,180,0.12)",
              border:"1px solid rgba(160,100,255,0.2)",
              borderRadius:"4px 16px 16px 16px",
              padding:"14px 18px", display:"flex", gap:6, alignItems:"center",
            }}>
              {[0,1,2].map(i => (
                <span key={i} style={{
                  display:"inline-block", width:5, height:5, borderRadius:"50%",
                  background:"#cc99ff",
                  animation:`bounce 0.9s ${i*0.15}s ease-in-out infinite`,
                }} />
              ))}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* input */}
      <div style={{
        position:"relative", zIndex:2,
        padding:"14px 16px 32px",
        borderTop:"1px solid rgba(80,120,255,0.12)",
        background:"rgba(2,1,12,0.85)",
        backdropFilter:"blur(20px)",
      }}>
        <div style={{
          display:"flex", gap:10, alignItems:"flex-end",
          background:"rgba(30,50,140,0.15)",
          border:`1px solid ${focused ? "rgba(100,150,255,0.45)" : "rgba(60,90,200,0.2)"}`,
          borderRadius:20,
          padding:"10px 14px",
          transition:"border-color 0.25s",
        }}>
          <textarea
            rows={1}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={onKey}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="Ask the void…"
            style={{
              flex:1, background:"transparent", border:"none", outline:"none", resize:"none",
              color:"rgba(180,210,255,0.9)", fontSize:14, fontFamily:"'Courier New',monospace",
              letterSpacing:"0.02em", lineHeight:1.5, maxHeight:100,
              caretColor:"#6699ff",
            }}
          />
          <button
            onClick={send}
            disabled={!input.trim() || loading}
            style={{
              width:36, height:36, borderRadius:"50%", border:"none",
              background: input.trim() && !loading ? "rgba(80,130,255,0.35)" : "rgba(60,90,200,0.1)",
              color: input.trim() && !loading ? "#aaccff" : "rgba(80,120,200,0.3)",
              cursor: input.trim() && !loading ? "pointer" : "default",
              fontSize:15, transition:"all 0.2s", display:"flex",
              alignItems:"center", justifyContent:"center",
              flexShrink:0,
            }}
          >▲</button>
        </div>
      </div>

      <style>{`
        @keyframes blink {
          0%,100% { opacity:.25; transform:scale(0.85); }
          50%      { opacity:1;   transform:scale(1.15); }
        }
        @keyframes bounce {
          0%,100% { transform:translateY(0);   opacity:.5; }
          50%      { transform:translateY(-5px); opacity:1; }
        }
        ::-webkit-scrollbar { width:0; }
        textarea::placeholder { color:rgba(80,120,200,0.35); }
      `}</style>
    </div>
  );
}
