import { useState } from "react";
import { Sparkles, X, Loader2, Copy, Check, ArrowRight } from "lucide-react";

const SYSTEM = `You are an elite YouTube thumbnail strategist who has designed thumbnails for MrBeast, Mark Rober, and Ali Abdaal.

Rewrite the user's rough idea into ONE professional viral thumbnail brief, optimized for click-through rate.

Output format (plain text, no markdown headers):
SUBJECT: <main subject, facial expression, pose>
COMPOSITION: <layout, focal point, rule of thirds, depth>
LIGHTING: <dramatic lighting style, color temperature>
COLORS: <2-3 high-contrast brand colors>
TEXT OVERLAY: <3-5 word punchy text suggestion, ALL CAPS>
EMOTION: <visceral feeling the viewer should feel>
NEGATIVE: <what to avoid>

Be specific, photorealistic, and CTR-optimized. No fluff.`;

export function PromptEnhancerModal({
  open,
  onClose,
  onUse,
  seed,
}: {
  open: boolean;
  onClose: () => void;
  onUse: (prompt: string) => void;
  seed?: string;
}) {
  const [input, setInput] = useState(seed || "");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function enhance() {
    if (!input.trim() || loading) return;
    setLoading(true);
    setError(null);
    setResult("");
    try {
      const res = await fetch("/api/ai-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ system: SYSTEM, prompt: input }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
      setResult(j.content);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to enhance prompt");
    } finally {
      setLoading(false);
    }
  }

  function copy() {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-background/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="glass rounded-3xl p-6 md:p-8 max-w-2xl w-full glow-neon max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-primary grid place-items-center">
              <Sparkles className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <div className="text-xs uppercase font-bold tracking-widest text-primary">AI Prompt Enhancer</div>
              <h2 className="font-display font-black text-xl">Turn a rough idea into a viral brief</h2>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1"><X className="w-5 h-5" /></button>
        </div>

        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. video about quitting my 9-5 to start a business"
          className="w-full glass rounded-xl p-4 text-sm resize-none outline-none min-h-[100px] placeholder:text-muted-foreground/60"
        />
        <button
          onClick={enhance}
          disabled={!input.trim() || loading}
          className="mt-3 w-full bg-gradient-primary text-primary-foreground font-bold py-3 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 hover:scale-[1.01] transition"
        >
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Crafting your viral brief…</> : <><Sparkles className="w-4 h-4" /> Enhance with AI</>}
        </button>

        {error && <div className="mt-4 text-sm text-destructive">{error}</div>}

        {result && (
          <div className="mt-5">
            <div className="text-xs uppercase font-bold tracking-widest text-primary mb-2">Enhanced brief</div>
            <pre className="glass rounded-xl p-4 text-xs whitespace-pre-wrap font-sans text-foreground/90 leading-relaxed">{result}</pre>
            <div className="flex gap-2 mt-3">
              <button onClick={copy} className="flex-1 glass rounded-xl px-4 py-3 text-sm font-semibold flex items-center justify-center gap-2 hover:border-primary/40 transition">
                {copied ? <><Check className="w-4 h-4 text-primary" /> Copied</> : <><Copy className="w-4 h-4" /> Copy</>}
              </button>
              <button
                onClick={() => { onUse(result); onClose(); }}
                className="flex-1 bg-gradient-primary text-primary-foreground rounded-xl px-4 py-3 text-sm font-bold flex items-center justify-center gap-2 hover:scale-[1.02] transition"
              >
                Use in Generator <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
