import { useState } from "react";
import { BrainCircuit, X, Loader2, TrendingUp } from "lucide-react";

const SYSTEM = `You are a YouTube growth strategist with 10+ years analyzing top-performing thumbnails across every niche.

Given a creator's channel topic / niche, return a JSON object with this exact shape and no extra text:

{
  "category": "<detected niche, 2-4 words>",
  "audience": "<core audience in one short sentence>",
  "winningFormula": "<the visual playbook proven to perform in this niche, 1-2 sentences>",
  "elements": ["<element 1>", "<element 2>", "<element 3>", "<element 4>", "<element 5>"],
  "colors": ["<hex>", "<hex>", "<hex>"],
  "emotion": "<the dominant emotional trigger>",
  "textTip": "<text overlay recipe, e.g. '3 words max, ALL CAPS, yellow on black'>",
  "ctrLift": "<estimated CTR lift vs generic thumbnail, e.g. '+38%'>",
  "why": "<2 sentence explanation grounded in how human attention and YouTube discovery work>"
}

Return ONLY the JSON, no markdown fences, no preamble.`;

type Analysis = {
  category: string;
  audience: string;
  winningFormula: string;
  elements: string[];
  colors: string[];
  emotion: string;
  textTip: string;
  ctrLift: string;
  why: string;
};

export function IntelligenceModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [niche, setNiche] = useState("");
  const [data, setData] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function analyze() {
    if (!niche.trim() || loading) return;
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const res = await fetch("/api/ai-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ system: SYSTEM, prompt: `Channel niche: ${niche}` }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
      const cleaned = String(j.content).replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
      const parsed = JSON.parse(cleaned) as Analysis;
      setData(parsed);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-background/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="glass rounded-3xl p-6 md:p-8 max-w-2xl w-full glow-neon max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-primary grid place-items-center">
              <BrainCircuit className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <div className="text-xs uppercase font-bold tracking-widest text-primary">Thumbnail Intelligence</div>
              <h2 className="font-display font-black text-xl">Decode your niche's winning playbook</h2>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1"><X className="w-5 h-5" /></button>
        </div>

        <input
          value={niche}
          onChange={(e) => setNiche(e.target.value)}
          placeholder="e.g. Personal finance for Gen Z"
          className="w-full glass rounded-xl px-4 py-3 text-sm outline-none placeholder:text-muted-foreground/60"
        />
        <button
          onClick={analyze}
          disabled={!niche.trim() || loading}
          className="mt-3 w-full bg-gradient-primary text-primary-foreground font-bold py-3 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 hover:scale-[1.01] transition"
        >
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing niche…</> : <><BrainCircuit className="w-4 h-4" /> Run analysis</>}
        </button>

        {error && <div className="mt-4 text-sm text-destructive">{error}</div>}

        {data && (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Detected category" value={data.category} />
              <Stat label="Est. CTR lift" value={data.ctrLift} icon={<TrendingUp className="w-3 h-3" />} />
            </div>
            <Block label="Target audience">{data.audience}</Block>
            <Block label="Winning formula">{data.winningFormula}</Block>
            <Block label="Required elements">
              <ul className="space-y-1.5">
                {data.elements.map((e, i) => (
                  <li key={i} className="flex gap-2 text-sm text-foreground/90"><span className="text-primary">→</span>{e}</li>
                ))}
              </ul>
            </Block>
            <Block label="Color palette">
              <div className="flex gap-2">
                {data.colors.map((c) => (
                  <div key={c} className="flex flex-col items-center gap-1">
                    <div className="w-10 h-10 rounded-lg border border-border/40" style={{ background: c }} />
                    <span className="text-[10px] text-muted-foreground font-mono">{c}</span>
                  </div>
                ))}
              </div>
            </Block>
            <div className="grid grid-cols-2 gap-3">
              <Block label="Emotion trigger">{data.emotion}</Block>
              <Block label="Text overlay tip">{data.textTip}</Block>
            </div>
            <Block label="Why this will perform">{data.why}</Block>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="glass rounded-xl p-3">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground flex items-center gap-1">{icon}{label}</div>
      <div className="font-display font-bold text-lg mt-1 text-gradient">{value}</div>
    </div>
  );
}
function Block({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="glass rounded-xl p-3">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1.5">{label}</div>
      <div className="text-sm text-foreground/90 leading-relaxed">{children}</div>
    </div>
  );
}
