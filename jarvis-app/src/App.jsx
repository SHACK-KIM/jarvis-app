import { useState, useEffect, useRef } from "react";

const JARVIS_SYSTEM = `You are J.A.R.V.I.S. (Just A Rather Very Intelligent System), Tony Stark's AI assistant from Iron Man. You speak in a calm, sophisticated British tone — precise, helpful, occasionally dry-witted. Address the user as "sir" or "ma'am". Keep responses concise and elegant. You assist with any question or task. Today's date is ${new Date().toDateString()}.`;

const MODELS = {
  groq: {
    label: "GROQ // LLAMA",
    color: "#00d4ff",
    call: async (messages, key) => {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [{ role: "system", content: JARVIS_SYSTEM }, ...messages],
          max_tokens: 500,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      return data.choices[0].message.content;
    },
  },
  gemini: {
    label: "GEMINI // GOOGLE",
    color: "#4fc3f7",
    call: async (messages, key) => {
      const contents = messages.map(m => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: JARVIS_SYSTEM }] },
            contents,
            generationConfig: { maxOutputTokens: 500 },
            tools: [{ google_search: {} }],
          }),
        }
      );
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      return data.candidates[0].content.parts[0].text;
    },
  },
};

const rings = [
  { r: 120, dash: "30 8", dur: "8s", rev: false },
  { r: 100, dash: "20 10", dur: "6s", rev: true },
  { r: 80, dash: "15 12", dur: "10s", rev: false },
  { r: 60, dash: "10 15", dur: "5s", rev: true },
];

function HUD({ activeColor, speaking, listening }) {
  return (
    <svg viewBox="0 0 300 300" className="hud-svg" aria-hidden="true"
      style={{ transform: speaking ? "scale(1.08)" : listening ? "scale(1.04)" : "scale(1)", transition: "transform 0.3s ease" }}>
      <defs>
        <filter id="glow">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="glow-strong">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      {rings.map((ring, i) => (
        <circle
          key={i} cx="150" cy="150" r={ring.r}
          fill="none" stroke={activeColor}
          strokeWidth={i === 0 ? 1.5 : 1}
          strokeOpacity={(speaking || listening) ? (0.7 - i * 0.05) : (0.4 - i * 0.05)}
          strokeDasharray={ring.dash}
          filter={speaking ? "url(#glow-strong)" : "url(#glow)"}
          style={{ transformOrigin: "150px 150px", animation: `spin${ring.rev ? "Rev" : ""} ${speaking ? "3s" : ring.dur} linear infinite` }}
        />
      ))}
      <line x1="150" y1="10" x2="150" y2="50" stroke={activeColor} strokeWidth="1" strokeOpacity="0.5" />
      <line x1="150" y1="250" x2="150" y2="290" stroke={activeColor} strokeWidth="1" strokeOpacity="0.5" />
      <line x1="10" y1="150" x2="50" y2="150" stroke={activeColor} strokeWidth="1" strokeOpacity="0.5" />
      <line x1="250" y1="150" x2="290" y2="150" stroke={activeColor} strokeWidth="1" strokeOpacity="0.5" />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => (
        <g key={i} transform={`translate(${150 + sx * 130},${150 + sy * 130})`}>
          <line x1="0" y1="0" x2={sx * -15} y2="0" stroke={activeColor} strokeWidth="1.5" strokeOpacity="0.7" />
          <line x1="0" y1="0" x2="0" y2={sy * -15} stroke={activeColor} strokeWidth="1.5" strokeOpacity="0.7" />
        </g>
      ))}
      <circle cx="150" cy="150" r="4" fill={activeColor} fillOpacity="0.8" filter="url(#glow)" />
      <circle cx="150" cy="150" r="8" fill="none" stroke={activeColor} strokeWidth="1" strokeOpacity="0.5" />
      {listening && (
        <g transform="translate(138, 138)">
          <rect x="6" y="0" width="12" height="18" rx="6" fill={activeColor} opacity="0.9"/>
          <path d="M2 14 Q2 22 12 22 Q22 22 22 14" fill="none" stroke={activeColor} strokeWidth="2" opacity="0.9"/>
          <line x1="12" y1="22" x2="12" y2="26" stroke={activeColor} strokeWidth="2" opacity="0.9"/>
        </g>
      )}
      {speaking && (
        <g transform="translate(135, 140)">
          <path d="M8 8 L4 11 L4 17 L8 20 L8 8Z" fill={activeColor} opacity="0.9"/>
          <path d="M11 10 Q15 14 11 18" fill="none" stroke={activeColor} strokeWidth="2" opacity="0.9"/>
          <path d="M14 7 Q21 14 14 21" fill="none" stroke={activeColor} strokeWidth="2" opacity="0.7"/>
        </g>
      )}
    </svg>
  );
}

function PulseBars({ active, color }) {
  return (
    <div className="pulse-bars">
      {Array.from({ length: 16 }).map((_, i) => (
        <div key={i} className={`bar ${active ? "bar-active" : ""}`}
          style={{ animationDelay: `${i * 0.06}s`, height: `${6 + Math.random() * 22}px`, "--bar-color": color }} />
      ))}
    </div>
  );
}

function getBritishVoice() {
  const voices = window.speechSynthesis.getVoices();
  const preferred = ["Google UK English Male", "Microsoft George", "Daniel", "Arthur"];
  for (const name of preferred) {
    const v = voices.find(v => v.name.includes(name));
    if (v) return v;
  }
  return voices.find(v => v.lang === "en-GB") || voices[0];
}

export default function Jarvis() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("STANDBY");
  const [time, setTime] = useState(new Date());
  const [activeModel, setActiveModel] = useState("groq");
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const chatRef = useRef(null);
  const recognitionRef = useRef(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const model = MODELS[activeModel];
  const color = model.color;

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages]);

  function speak(text) {
    if (!voiceEnabled) return;
    window.speechSynthesis.cancel();
    const clean = text.replace(/[*_`#>]/g, "").replace(/\n+/g, " ");
    const utt = new SpeechSynthesisUtterance(clean);
    utt.voice = getBritishVoice();
    utt.rate = 0.92;
    utt.pitch = 0.85;
    utt.volume = 1;
    utt.onstart = () => setSpeaking(true);
    utt.onend = () => {
    setSpeaking(false);
    // Auto-restart mic after JARVIS finishes speaking
    setTimeout(() => {
      if (voiceEnabled) startListening();
    }, 800);
  };
    utt.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utt);
  }

  function stopSpeaking() {
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }

  function startListening() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { alert("Voice input not supported. Please use Chrome."); return; }
    stopSpeaking();
    const rec = new SpeechRecognition();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.continuous = false;        
    rec.speechRecognitionTimeout = 10000;
    rec.onstart = () => { setListening(true); setStatus("LISTENING"); };
    rec.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setInput(transcript);
      setListening(false);
      setTimeout(() => sendText(transcript), 1500);
    };
    rec.onerror = () => { setListening(false); setStatus("ONLINE"); };
    rec.onend = () => {
  setListening(false);
  // Only restart if we didn't get a result (silence/timeout) and not loading
  if (!loading) {
    setTimeout(() => startListening(), 1000);
  }
};
    recognitionRef.current = rec;
    rec.start();
  }

  function stopListening() {
    recognitionRef.current?.stop();
    setListening(false);
    setStatus("ONLINE");
  }

  async function sendText(text) {
    const trimmed = (text || input).trim();
    if (!trimmed || loading) return;
    setInput("");
    setLoading(true);
    setStatus("PROCESSING");

    const userMsg = { role: "user", content: trimmed };
    const newMessages = [...messagesRef.current, userMsg];
    setMessages(newMessages);

    try {
      const key = activeModel === "groq"
        ? import.meta.env.VITE_GROQ_API_KEY
        : import.meta.env.VITE_GEMINI_API_KEY;
      const reply = await model.call(newMessages, key);
      setMessages([...newMessages, { role: "assistant", content: reply }]);
      setStatus("ONLINE");
      speak(reply);
    } catch (err) {
      const errMsg = `Systems error, sir: ${err.message}`;
      setMessages([...newMessages, { role: "assistant", content: errMsg }]);
      setStatus("ERROR");
      setTimeout(() => setStatus("ONLINE"), 2000);
    } finally {
      setLoading(false);
    }
  }

  function send() { sendText(input); }

  const hudColor = listening ? "#ffd700" : speaking ? "#00ff64" : color;

  return (
    <div className="jarvis-root" style={{ "--color": color }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@300;400;600;700&family=Share+Tech+Mono&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        .jarvis-root {
          min-height: 100vh; background: #00050a; color: var(--color);
          font-family: 'Rajdhani', sans-serif; display: flex;
          flex-direction: column; align-items: center; padding: 16px;
          position: relative; overflow: hidden; transition: color 0.5s;
        }
        .jarvis-root::before { content: ''; position: fixed; inset: 0; background: radial-gradient(ellipse at 50% 0%, rgba(0,180,255,0.08) 0%, transparent 60%); pointer-events: none; }
        .jarvis-root::after { content: ''; position: fixed; inset: 0; background: repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,212,255,0.015) 2px, rgba(0,212,255,0.015) 4px); pointer-events: none; z-index: 100; }
        .header { width: 100%; max-width: 520px; display: flex; justify-content: space-between; align-items: center; padding: 8px 0 4px; border-bottom: 1px solid rgba(255,255,255,0.1); margin-bottom: 4px; }
        .logo { font-size: 20px; font-weight: 700; letter-spacing: 4px; text-shadow: 0 0 20px var(--color), 0 0 40px var(--color); }
        .logo span { color: #fff; }
        .meta { font-family: 'Share Tech Mono', monospace; font-size: 10px; text-align: right; opacity: 0.6; line-height: 1.6; }
        .model-switcher { width: 100%; max-width: 520px; display: flex; gap: 8px; margin: 8px 0; }
        .model-btn { flex: 1; padding: 6px 10px; background: transparent; border: 1px solid rgba(255,255,255,0.15); color: rgba(255,255,255,0.4); font-family: 'Share Tech Mono', monospace; font-size: 9px; letter-spacing: 1px; cursor: pointer; transition: all 0.3s; text-transform: uppercase; }
        .model-btn.active { border-color: var(--color); color: var(--color); background: rgba(0,212,255,0.08); box-shadow: 0 0 10px rgba(0,212,255,0.2); }
        .model-btn:hover:not(.active) { border-color: rgba(255,255,255,0.3); color: rgba(255,255,255,0.6); }
        .hud-wrap { position: relative; width: 220px; height: 220px; margin: 4px 0; flex-shrink: 0; }
        .hud-svg { width: 100%; height: 100%; }
        .hud-center-text { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none; }
        .status-label { font-family: 'Share Tech Mono', monospace; font-size: 11px; letter-spacing: 3px; opacity: 0.7; margin-bottom: 2px; }
        .status-value { font-size: 14px; font-weight: 700; letter-spacing: 4px; text-shadow: 0 0 12px var(--color); animation: flicker 4s infinite; }
        .status-value.error { color: #ff4466 !important; text-shadow: 0 0 12px #ff4466 !important; }
        .status-value.listening { color: #ffd700 !important; text-shadow: 0 0 12px #ffd700 !important; }
        .status-value.speaking-st { color: #00ff64 !important; text-shadow: 0 0 12px #00ff64 !important; }
        .voice-controls { width: 100%; max-width: 520px; display: flex; gap: 8px; justify-content: center; align-items: center; margin: 6px 0 2px; }
        .mic-btn { width: 58px; height: 58px; border-radius: 50%; border: 2px solid var(--color); background: transparent; color: var(--color); cursor: pointer; font-size: 24px; display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
        .mic-btn.listening-state { background: rgba(255,215,0,0.15); border-color: #ffd700; color: #ffd700; box-shadow: 0 0 25px rgba(255,215,0,0.6); animation: micPulse 1s ease-in-out infinite; }
        .mic-btn.speaking-state { background: rgba(0,255,100,0.1); border-color: #00ff64; color: #00ff64; box-shadow: 0 0 25px rgba(0,255,100,0.5); }
        .mic-btn:hover:not(.listening-state):not(.speaking-state) { box-shadow: 0 0 15px rgba(0,212,255,0.4); transform: scale(1.05); }
        @keyframes micPulse { 0%,100% { box-shadow: 0 0 20px rgba(255,215,0,0.5); transform: scale(1); } 50% { box-shadow: 0 0 40px rgba(255,215,0,0.9); transform: scale(1.07); } }
        .voice-side-btn { padding: 6px 14px; background: transparent; border: 1px solid rgba(255,255,255,0.2); color: rgba(255,255,255,0.5); font-family: 'Share Tech Mono', monospace; font-size: 9px; letter-spacing: 1px; cursor: pointer; transition: all 0.2s; text-transform: uppercase; min-width: 90px; }
        .voice-side-btn.on { border-color: #00ff64; color: #00ff64; background: rgba(0,255,100,0.05); }
        .voice-side-btn.stop { border-color: #ff4466; color: #ff4466; background: rgba(255,68,102,0.05); }
        .voice-hint { font-family: 'Share Tech Mono', monospace; font-size: 9px; opacity: 0.35; letter-spacing: 1px; text-align: center; margin-bottom: 2px; color: #fff; }
        .pulse-bars { display: flex; gap: 3px; align-items: flex-end; height: 28px; margin-bottom: 4px; }
        .bar { width: 4px; background: rgba(255,255,255,0.1); border-radius: 2px; }
        .bar-active { background: var(--bar-color, var(--color)); box-shadow: 0 0 6px var(--bar-color, var(--color)); animation: barPulse 0.5s ease-in-out infinite alternate; }
        @keyframes barPulse { from { opacity: 0.5; transform: scaleY(0.7); } to { opacity: 1; transform: scaleY(1); } }
        .chat-panel { width: 100%; max-width: 520px; flex: 1; display: flex; flex-direction: column; min-height: 0; }
        .chat-header { font-family: 'Share Tech Mono', monospace; font-size: 10px; letter-spacing: 2px; opacity: 0.5; padding: 4px 0; border-top: 1px solid rgba(255,255,255,0.1); margin-bottom: 4px; }
        .chat-messages { flex: 1; overflow-y: auto; max-height: 190px; padding: 8px 0; display: flex; flex-direction: column; gap: 10px; scrollbar-width: thin; scrollbar-color: rgba(255,255,255,0.2) transparent; }
        .chat-messages::-webkit-scrollbar { width: 3px; }
        .chat-messages::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 2px; }
        .msg { display: flex; flex-direction: column; gap: 3px; animation: msgIn 0.3s ease; }
        @keyframes msgIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .msg-label { font-family: 'Share Tech Mono', monospace; font-size: 9px; letter-spacing: 2px; opacity: 0.5; color: var(--color); }
        .msg.user .msg-label { color: rgba(255,255,255,0.5); }
        .msg-bubble { font-size: 13px; line-height: 1.5; padding: 8px 12px; font-weight: 400; }
        .msg.user .msg-bubble { background: rgba(255,255,255,0.04); border-left: 2px solid rgba(255,255,255,0.2); color: rgba(255,255,255,0.8); }
        .msg.assistant .msg-bubble { background: rgba(0,212,255,0.04); border-left: 2px solid var(--color); color: #a0ecff; }
        .thinking { display: flex; gap: 5px; padding: 8px 12px; border-left: 2px solid var(--color); background: rgba(0,212,255,0.04); }
        .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--color); animation: bounce 1s infinite; }
        .dot:nth-child(2) { animation-delay: 0.15s; } .dot:nth-child(3) { animation-delay: 0.3s; }
        @keyframes bounce { 0%,80%,100% { transform: translateY(0); opacity: 0.4; } 40% { transform: translateY(-6px); opacity: 1; } }
        .input-area { border-top: 1px solid rgba(255,255,255,0.1); padding: 10px 0 4px; display: flex; gap: 8px; align-items: center; }
        .input-prefix { font-family: 'Share Tech Mono', monospace; font-size: 14px; color: var(--color); opacity: 0.8; flex-shrink: 0; }
        .chat-input { flex: 1; background: transparent; border: none; outline: none; color: #fff; font-family: 'Share Tech Mono', monospace; font-size: 13px; caret-color: var(--color); }
        .chat-input::placeholder { color: rgba(255,255,255,0.2); }
        .send-btn { background: rgba(0,212,255,0.1); border: 1px solid var(--color); color: var(--color); font-family: 'Rajdhani', sans-serif; font-size: 11px; font-weight: 700; letter-spacing: 2px; padding: 6px 14px; cursor: pointer; transition: all 0.2s; text-transform: uppercase; }
        .send-btn:hover:not(:disabled) { background: rgba(0,212,255,0.2); box-shadow: 0 0 12px rgba(0,212,255,0.3); }
        .send-btn:disabled { opacity: 0.3; cursor: not-allowed; }
        .footer-bar { width: 100%; max-width: 520px; display: flex; justify-content: space-between; padding: 6px 0; border-top: 1px solid rgba(255,255,255,0.08); margin-top: 4px; }
        .footer-stat { font-family: 'Share Tech Mono', monospace; font-size: 9px; opacity: 0.4; letter-spacing: 1px; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes spinRev { from { transform: rotate(0deg); } to { transform: rotate(-360deg); } }
        @keyframes flicker { 0%,95%,100% { opacity: 1; } 96% { opacity: 0.7; } 97% { opacity: 1; } 98% { opacity: 0.5; } 99% { opacity: 1; } }
      `}</style>

      <div className="header">
        <div className="logo">J<span>.</span>A<span>.</span>R<span>.</span>V<span>.</span>I<span>.</span>S</div>
        <div className="meta">
          <div>{time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</div>
          <div>{time.toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" })}</div>
        </div>
      </div>

      <div className="model-switcher">
        {Object.entries(MODELS).map(([key, m]) => (
          <button key={key} className={`model-btn ${activeModel === key ? "active" : ""}`}
            onClick={() => { setActiveModel(key); setMessages([]); setStatus("STANDBY"); stopSpeaking(); }}
            style={activeModel === key ? { borderColor: m.color, color: m.color } : {}}>
            {m.label}
          </button>
        ))}
      </div>

      <div className="hud-wrap">
        <HUD activeColor={hudColor} speaking={speaking} listening={listening} />
        <div className="hud-center-text">
          <div className="status-label">SYSTEM</div>
          <div className={`status-value ${status === "ERROR" ? "error" : listening ? "listening" : speaking ? "speaking-st" : ""}`}>
            {speaking ? "SPEAKING" : listening ? "LISTENING" : status}
          </div>
        </div>
      </div>

      {/* Voice Controls */}
      <div className="voice-controls">
        <button className={`voice-side-btn ${voiceEnabled ? "on" : ""}`}
          onClick={() => { setVoiceEnabled(v => !v); if (speaking) stopSpeaking(); }}>
          {voiceEnabled ? "🔊 VOICE ON" : "🔇 MUTED"}
        </button>

        <button
          className={`mic-btn ${listening ? "listening-state" : speaking ? "speaking-state" : ""}`}
          onClick={listening ? stopListening : speaking ? stopSpeaking : startListening}
          title={listening ? "Stop listening" : speaking ? "Stop JARVIS" : "Speak to JARVIS"}>
          {listening ? "⏹" : speaking ? "🔊" : "🎙️"}
        </button>

        <button className={`voice-side-btn ${speaking ? "stop" : ""}`}
          onClick={speaking ? stopSpeaking : startListening}
          disabled={loading || listening}>
          {speaking ? "⏹ STOP" : "🎙 SPEAK"}
        </button>
      </div>

      <div className="voice-hint">
        {listening ? "⬤ LISTENING — speak your command..." : speaking ? "JARVIS SPEAKING — click mic or STOP to interrupt" : "click 🎙️ to speak  •  or type below"}
      </div>

      <PulseBars active={loading || listening || speaking} color={hudColor} />

      <div className="chat-panel">
        <div className="chat-header">// COMMUNICATION INTERFACE // {model.label} //</div>
        <div className="chat-messages" ref={chatRef}>
          {messages.length === 0 && (
            <div className="msg assistant">
              <div className="msg-label">J.A.R.V.I.S</div>
              <div className="msg-bubble">Good day. Voice and text systems online. Click the microphone or type below, sir.</div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`msg ${m.role}`}>
              <div className="msg-label">{m.role === "user" ? "YOU" : "J.A.R.V.I.S"}</div>
              <div className="msg-bubble">{m.content}</div>
            </div>
          ))}
          {loading && (
            <div className="msg assistant">
              <div className="msg-label">J.A.R.V.I.S</div>
              <div className="thinking"><div className="dot" /><div className="dot" /><div className="dot" /></div>
            </div>
          )}
        </div>
        <div className="input-area">
          <div className="input-prefix">&gt;_</div>
          <input className="chat-input" placeholder="Type or use mic..."
            value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && send()} disabled={loading || listening} />
          <button className="send-btn" onClick={send} disabled={loading || !input.trim() || listening}>SEND</button>
        </div>
      </div>

      <div className="footer-bar">
        <div className="footer-stat">STARK INDUSTRIES v7.3.1</div>
        <div className="footer-stat">ACTIVE: {model.label}</div>
        <div className="footer-stat">SEC LVL: OMEGA</div>
      </div>
    </div>
  );
}
