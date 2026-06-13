import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Image as ImageIcon, Sparkles, BrainCircuit, ArrowRight } from "lucide-react";
import { streamImage } from "@/lib/streamImage";
import { addProject, updateProject } from "@/lib/projects-store";
import { COST_PER_THUMBNAIL, consumeCredits, getBalance, refundCredits } from "@/lib/credits-store";
import { CreditsBadge } from "@/components/CreditsBadge";
import { UpgradeModal } from "@/components/UpgradeModal";
import { PromptEnhancerModal } from "@/components/PromptEnhancerModal";
import { IntelligenceModal } from "@/components/IntelligenceModal";

const SET_PROMPT_EVT = "thumbero:set-prompt";
function scrollToGenerator() {
  const el = document.getElementById("generator");
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

const STYLES = ["Auto Detect","MrBeast","Tech","Finance","Business","Documentary","Gaming","Fitness","Travel","Food","Podcast","Education"];
const STYLE_KEYS = ["auto","mrbeast","tech","finance","business","documentary","gaming","fitness","travel","food","podcast","education"];
const RATIOS = [{ label: "YouTube Thumbnail", v: "youtube" }, { label: "Shorts Cover", v: "shorts" }, { label: "Instagram Post", v: "instagram" }];
const QUANTITIES = [1, 2, 4, 8];
const LOADING_MESSAGES = [
  "Analyzing prompt",
  "Understanding thumbnail intent",
  "Optimizing click through rate",
  "Creating layout",
  "Generating realistic visuals",
  "Applying professional color grading",
  "Finalizing thumbnail",
];

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen">
      <Nav />
      <Hero />
      <SocialProof />
      <Features />
      <DashboardPreview />
      <Testimonials />
      <Pricing />
      <FAQ />
      <Footer />
    </div>
  );
}

function Nav() {
  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/70 border-b border-border/50">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Logo className="w-7 h-7" />
          <span className="font-display font-bold text-lg tracking-tight">THUMBERO</span>
        </div>
        <nav className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
          <a href="#features" className="hover:text-foreground transition">Features</a>
          <a href="#pricing" className="hover:text-foreground transition">Pricing</a>
          <a href="#faq" className="hover:text-foreground transition">FAQ</a>
        </nav>
        <div className="flex items-center gap-3">
          <CreditsBadge onClick={() => { window.location.hash = "pricing"; }} />
          <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground transition">Projects</Link>
          <Link to="/dashboard" className="bg-gradient-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:opacity-90 transition">
            Get started
          </Link>
        </div>
      </div>
    </header>
  );
}

function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`${className} relative rounded-lg bg-gradient-primary grid place-items-center`}>
      <div className="absolute inset-0.5 rounded-md bg-background grid place-items-center">
        <div className="w-2.5 h-2.5 rounded-sm bg-gradient-primary" />
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="relative pt-20 pb-12 px-6">
      <div className="max-w-5xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 text-xs font-medium text-muted-foreground mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          Trusted by 100,000+ Creators
        </div>
        <h1 className="font-display font-black text-5xl md:text-7xl lg:text-8xl leading-[0.95] tracking-tight mb-6">
          The Shortcut To
          <br />
          <span className="text-gradient">Millions Of Views</span>
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-12">
          Generate viral AI-powered YouTube thumbnails in seconds.
        </p>
        <div id="generator" className="scroll-mt-20"><Generator /></div>
      </div>
    </section>
  );
}

function Generator() {
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("auto");
  const [ratio, setRatio] = useState("youtube");
  const [qty, setQty] = useState(4);
  const [enhance, setEnhance] = useState(true);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [msgIdx, setMsgIdx] = useState(0);
  const [results, setResults] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState<{ open: boolean; needed: number; available: number }>({ open: false, needed: 0, available: 0 });

  useEffect(() => {
    const onSet = (e: Event) => {
      const ce = e as CustomEvent<string>;
      if (typeof ce.detail === "string") setPrompt(ce.detail);
    };
    window.addEventListener(SET_PROMPT_EVT, onSet);
    return () => window.removeEventListener(SET_PROMPT_EVT, onSet);
  }, []);

  async function generate() {
    if (!prompt.trim() || loading) return;

    const cost = qty * COST_PER_THUMBNAIL;
    const available = getBalance();
    if (available < cost) {
      setUpgrade({ open: true, needed: cost, available });
      return;
    }
    // Deduct upfront; refund per failed image below.
    if (!consumeCredits(cost)) {
      setUpgrade({ open: true, needed: cost, available: getBalance() });
      return;
    }

    setError(null);
    setLoading(true);
    setProgress(5);
    setMsgIdx(0);
    setResults([]);
    const msgTimer = setInterval(() => setMsgIdx((i) => (i + 1) % LOADING_MESSAGES.length), 1500);
    const progTimer = setInterval(() => setProgress((p) => (p < 90 ? p + 2 : p)), 500);
    const slots: string[] = Array(qty).fill("");
    const projectIds = Array.from({ length: qty }).map(() =>
      addProject({ prompt, style, aspectRatio: ratio, status: "generating" }).id,
    );
    let failures = 0;
    try {
      await Promise.all(
        Array.from({ length: qty }).map((_, i) =>
          streamImage("/api/generate", { prompt, style, aspectRatio: ratio, enhance }, (dataUrl, isFinal) => {
            slots[i] = dataUrl;
            setResults([...slots]);
            updateProject(projectIds[i], { dataUrl, status: isFinal ? "done" : "generating" });
          }).catch((e) => {
            const msg = e instanceof Error ? e.message : "Generation failed";
            updateProject(projectIds[i], { status: "error", error: msg });
            failures += 1;
            throw e;
          }),
        ),
      );
      setProgress(100);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed");
    } finally {
      if (failures > 0) refundCredits(failures * COST_PER_THUMBNAIL);
      clearInterval(msgTimer);
      clearInterval(progTimer);
      setTimeout(() => setLoading(false), 400);
    }
  }

  if (loading) {
    return (
      <div className="glass rounded-3xl p-12 text-left max-w-3xl mx-auto">
        <div className="flex flex-col items-center gap-8">
          <div className="relative animate-float">
            <div className="absolute inset-0 animate-spin-slow rounded-2xl bg-gradient-primary blur-2xl opacity-50" />
            <div className="relative animate-pulse-glow rounded-2xl">
              <Logo className="w-20 h-20" />
            </div>
          </div>
          <div className="text-center">
            <div className="font-display font-bold text-2xl mb-2">{LOADING_MESSAGES[msgIdx]}<LoadingDots /></div>
            <div className="text-sm text-muted-foreground">Thumbero AI is crafting your thumbnail</div>
          </div>
          <div className="w-full max-w-md">
            <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
              <div className="h-full bg-gradient-primary transition-all duration-300" style={{ width: `${progress}%` }} />
            </div>
            <div className="text-xs text-muted-foreground mt-2 text-center">{progress}%</div>
          </div>
          {results.some(Boolean) && (
            <div className="grid grid-cols-2 gap-3 w-full">
              {results.map((src, i) => src && <img key={i} src={src} alt="" className="rounded-lg w-full" />)}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (results.length && results.every(Boolean)) {
    return <Results results={results} onNew={() => setResults([])} prompt={prompt} />;
  }

  return (
    <div className="glass rounded-3xl p-6 md:p-8 text-left max-w-3xl mx-auto glow-neon">
      <textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="MrBeast shocked face, stacks of money, red arrows, dramatic lighting, viral YouTube thumbnail"
        className="w-full bg-transparent text-base resize-none outline-none placeholder:text-muted-foreground/70 min-h-[120px] font-medium"
      />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
        <Select label="Style" value={style} onChange={setStyle} options={STYLES.map((s, i) => ({ label: s, value: STYLE_KEYS[i] }))} />
        <Select label="Aspect Ratio" value={ratio} onChange={setRatio} options={RATIOS.map((r) => ({ label: r.label, value: r.v }))} />
        <Select label="Quantity" value={String(qty)} onChange={(v) => setQty(Number(v))} options={QUANTITIES.map((q) => ({ label: `${q} Thumbnail${q > 1 ? "s" : ""}`, value: String(q) }))} />
        <button className="glass rounded-xl px-4 py-2.5 text-xs text-muted-foreground hover:text-foreground transition text-left flex flex-col gap-1">
          <span className="opacity-60">Reference</span>
          <span className="font-semibold">Upload Image</span>
        </button>
      </div>
      <div className="flex items-center justify-between mt-6 pt-6 border-t border-border/40">
        <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
          <span className={`relative w-9 h-5 rounded-full transition ${enhance ? "bg-primary" : "bg-secondary"}`}>
            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-background transition-transform ${enhance ? "translate-x-[1.125rem]" : "translate-x-0.5"}`} />
          </span>
          <input type="checkbox" checked={enhance} onChange={(e) => setEnhance(e.target.checked)} className="sr-only" />
          AI Enhance Prompt
        </label>
        <button
          onClick={generate}
          disabled={!prompt.trim()}
          className="bg-gradient-primary text-primary-foreground font-bold px-6 py-3 rounded-xl hover:scale-[1.02] active:scale-[0.98] transition disabled:opacity-40 disabled:hover:scale-100 glow-neon"
        >
          Generate · {qty * COST_PER_THUMBNAIL} credit{qty * COST_PER_THUMBNAIL > 1 ? "s" : ""}
        </button>
      </div>
      {error && <div className="mt-4 text-sm text-destructive">{error}</div>}
      <UpgradeModal
        open={upgrade.open}
        onClose={() => setUpgrade((u) => ({ ...u, open: false }))}
        needed={upgrade.needed}
        available={upgrade.available}
      />
    </div>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { label: string; value: string }[] }) {
  return (
    <label className="glass rounded-xl px-4 py-2.5 text-xs flex flex-col gap-1 cursor-pointer hover:border-primary/30 transition">
      <span className="opacity-60 text-muted-foreground">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="bg-transparent outline-none font-semibold text-sm text-foreground cursor-pointer">
        {options.map((o) => <option key={o.value} value={o.value} className="bg-card">{o.label}</option>)}
      </select>
    </label>
  );
}

function LoadingDots() {
  return (
    <span className="inline-flex">
      <span className="animate-pulse">.</span>
      <span className="animate-pulse" style={{ animationDelay: "0.2s" }}>.</span>
      <span className="animate-pulse" style={{ animationDelay: "0.4s" }}>.</span>
    </span>
  );
}

function Results({ results, onNew, prompt }: { results: string[]; onNew: () => void; prompt: string }) {
  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-display font-bold text-2xl">Your Thumbnails</h3>
        <button onClick={onNew} className="glass rounded-lg px-4 py-2 text-sm font-semibold hover:border-primary/40 transition">New Generation</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {results.map((src, i) => (
          <div key={i} className="group relative glass rounded-2xl overflow-hidden hover:glow-neon transition-all">
            <img src={src} alt={`Thumbnail ${i + 1}`} className="w-full transition-transform duration-500 group-hover:scale-105" />
            <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/90 to-transparent opacity-0 group-hover:opacity-100 transition">
              <div className="flex flex-wrap gap-2">
                <a href={src} download={`thumbero-${i + 1}.png`} className="bg-gradient-primary text-primary-foreground px-3 py-1.5 rounded-lg text-xs font-semibold">Download</a>
                <button className="glass px-3 py-1.5 rounded-lg text-xs font-semibold">Edit</button>
                <button className="glass px-3 py-1.5 rounded-lg text-xs font-semibold">Upscale</button>
                <button onClick={() => navigator.clipboard.writeText(prompt)} className="glass px-3 py-1.5 rounded-lg text-xs font-semibold">Copy Prompt</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SocialProof() {
  const stats = [
    { value: "4.2M+", label: "Thumbnails Generated" },
    { value: "500K+", label: "Active Creators" },
    { value: "98%", label: "Satisfaction Rate" },
  ];
  return (
    <section className="py-20 px-6">
      <div className="max-w-5xl mx-auto grid grid-cols-3 gap-6">
        {stats.map((s) => (
          <div key={s.label} className="text-center">
            <div className="font-display font-black text-4xl md:text-5xl text-gradient">{s.value}</div>
            <div className="text-sm text-muted-foreground mt-2">{s.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Features() {
  const [enhancerOpen, setEnhancerOpen] = useState(false);
  const [brainOpen, setBrainOpen] = useState(false);

  const hero = [
    {
      t: "AI Thumbnail Generator",
      d: "Generate publish-ready, photorealistic thumbnails from a single prompt.",
      Icon: ImageIcon,
      cta: "Open generator",
      onClick: scrollToGenerator,
    },
    {
      t: "AI Prompt Enhancer",
      d: "Rewrites your idea into a viral CTR-tuned brief using Gemini.",
      Icon: Sparkles,
      cta: "Enhance a prompt",
      onClick: () => setEnhancerOpen(true),
    },
    {
      t: "Thumbnail Intelligence Engine",
      d: "Detects your niche and reveals the winning visual playbook.",
      Icon: BrainCircuit,
      cta: "Analyze my niche",
      onClick: () => setBrainOpen(true),
    },
  ];
  const more = [
    { t: "HD Upscaler", d: "Crisp 4K output ready for YouTube, Shorts and Instagram." },
    { t: "Background Removal", d: "One-click clean cutouts for any subject." },
    { t: "Face Enhancement", d: "Realistic faces with perfect skin and eyes." },
    { t: "CTR Optimization", d: "Composition and contrast tuned for clicks." },
    { t: "Thumbnail Scoring", d: "Predicts performance before you publish." },
  ];

  return (
    <section id="features" className="py-24 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <div className="text-xs font-semibold tracking-widest text-primary uppercase mb-3">Features</div>
          <h2 className="font-display font-black text-4xl md:text-6xl tracking-tight">Built like a studio.<br />Run by AI.</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-5">
          {hero.map((f) => (
            <button
              key={f.t}
              onClick={f.onClick}
              className="group text-left glass rounded-2xl p-7 hover:border-primary/50 hover:glow-neon transition-all duration-300 cursor-pointer hover:-translate-y-1"
            >
              <div className="relative w-14 h-14 rounded-2xl bg-gradient-primary grid place-items-center mb-5 group-hover:scale-110 transition-transform duration-300 shadow-[0_0_30px_rgba(120,255,160,0.35)]">
                <f.Icon className="w-7 h-7 text-primary-foreground" strokeWidth={2.2} />
              </div>
              <h3 className="font-display font-bold text-lg mb-2">{f.t}</h3>
              <p className="text-sm text-muted-foreground mb-5">{f.d}</p>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary group-hover:gap-2.5 transition-all">
                {f.cta} <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {more.map((f) => (
            <div key={f.t} className="glass rounded-2xl p-5 hover:border-primary/30 transition">
              <div className="w-8 h-8 rounded-lg bg-gradient-primary/80 mb-3" />
              <h3 className="font-display font-bold text-sm mb-1">{f.t}</h3>
              <p className="text-xs text-muted-foreground">{f.d}</p>
            </div>
          ))}
        </div>
      </div>
      <PromptEnhancerModal
        open={enhancerOpen}
        onClose={() => setEnhancerOpen(false)}
        onUse={(p) => {
          window.dispatchEvent(new CustomEvent(SET_PROMPT_EVT, { detail: p }));
          setTimeout(scrollToGenerator, 50);
        }}
      />
      <IntelligenceModal open={brainOpen} onClose={() => setBrainOpen(false)} />
    </section>
  );
}

function DashboardPreview() {
  return (
    <section className="py-24 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <div className="text-xs font-semibold tracking-widest text-primary uppercase mb-3">Dashboard</div>
          <h2 className="font-display font-black text-4xl md:text-6xl tracking-tight">Your creator command center.</h2>
        </div>
        <div className="glass rounded-3xl p-2 glow-neon">
          <div className="rounded-2xl bg-background/80 p-6 grid grid-cols-12 gap-4 min-h-[480px]">
            <div className="col-span-3 space-y-2">
              {["Projects", "Analytics", "Credits", "Recent", "Profile"].map((i, k) => (
                <div key={i} className={`px-3 py-2 rounded-lg text-sm font-medium ${k === 0 ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/50 cursor-pointer"}`}>{i}</div>
              ))}
            </div>
            <div className="col-span-9 space-y-4">
              <div className="grid grid-cols-3 gap-4">
                {[{ k: "Thumbnails", v: "248" }, { k: "Avg CTR", v: "12.4%" }, { k: "Credits", v: "1,420" }].map((s) => (
                  <div key={s.k} className="glass rounded-xl p-4">
                    <div className="text-xs text-muted-foreground">{s.k}</div>
                    <div className="font-display font-black text-2xl mt-1">{s.v}</div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="aspect-video rounded-xl bg-gradient-to-br from-secondary to-card border border-border/40" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Testimonials() {
  const items = [
    { n: "Alex Carter", r: "Tech Creator · 2.4M subs", q: "My CTR jumped from 6% to 14% in two weeks. Thumbero replaced my entire design workflow." },
    { n: "Priya Shah", r: "Finance YouTuber · 800K subs", q: "I generate 8 variants in under a minute. The intelligence engine knows my niche better than my editor." },
    { n: "Marcus Lee", r: "Gaming · 1.1M subs", q: "Looks like a Photoshop pro made it. Wild quality for the speed." },
  ];
  return (
    <section className="py-24 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <div className="text-xs font-semibold tracking-widest text-primary uppercase mb-3">Creators</div>
          <h2 className="font-display font-black text-4xl md:text-6xl tracking-tight">Loved by top YouTubers.</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {items.map((i) => (
            <div key={i.n} className="glass rounded-2xl p-6">
              <p className="text-foreground/90 leading-relaxed mb-6">"{i.q}"</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-primary" />
                <div>
                  <div className="font-semibold text-sm">{i.n}</div>
                  <div className="text-xs text-muted-foreground">{i.r}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  const [yearly, setYearly] = useState(false);
  const plans = [
    { n: "Starter", p: yearly ? 15 : 19, f: ["100 thumbnails / month", "All styles", "HD download", "Email support"] },
    { n: "Pro", p: yearly ? 39 : 49, f: ["Unlimited thumbnails", "4K upscaler", "Background removal", "Priority support", "CTR scoring"], featured: true },
    { n: "Agency", p: yearly ? 119 : 149, f: ["Everything in Pro", "10 team seats", "API access", "Brand kits", "Dedicated manager"] },
  ];
  return (
    <section id="pricing" className="py-24 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <div className="text-xs font-semibold tracking-widest text-primary uppercase mb-3">Pricing</div>
          <h2 className="font-display font-black text-4xl md:text-6xl tracking-tight mb-8">Simple, scalable plans.</h2>
          <div className="inline-flex glass rounded-full p-1 text-sm">
            <button onClick={() => setYearly(false)} className={`px-4 py-1.5 rounded-full font-semibold ${!yearly ? "bg-gradient-primary text-primary-foreground" : "text-muted-foreground"}`}>Monthly</button>
            <button onClick={() => setYearly(true)} className={`px-4 py-1.5 rounded-full font-semibold ${yearly ? "bg-gradient-primary text-primary-foreground" : "text-muted-foreground"}`}>Yearly</button>
          </div>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {plans.map((p) => (
            <div key={p.n} className={`glass rounded-2xl p-8 ${p.featured ? "border-primary/40 glow-neon" : ""}`}>
              {p.featured && <div className="text-xs font-bold text-primary mb-3 tracking-widest">MOST POPULAR</div>}
              <div className="font-display font-bold text-lg">{p.n}</div>
              <div className="mt-4 mb-6">
                <span className="font-display font-black text-5xl">${p.p}</span>
                <span className="text-muted-foreground text-sm">/mo</span>
              </div>
              <button className={`w-full py-3 rounded-xl font-semibold mb-6 ${p.featured ? "bg-gradient-primary text-primary-foreground" : "glass hover:border-primary/40"}`}>Start free trial</button>
              <ul className="space-y-3 text-sm">
                {p.f.map((x) => (
                  <li key={x} className="flex items-start gap-2 text-muted-foreground">
                    <span className="text-primary mt-0.5">→</span>{x}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FAQ() {
  const items = [
    { q: "How realistic are the thumbnails?", a: "Thumbero generates photorealistic, DSLR-grade thumbnails with professional color grading — not AI art or illustration." },
    { q: "Can I use them commercially?", a: "Yes. Every thumbnail you generate is yours to use on YouTube, social media or anywhere else." },
    { q: "Which formats are supported?", a: "YouTube 16:9, Shorts 9:16 and Instagram 1:1, all rendered in HD with optional 4K upscaling." },
    { q: "Do I need design skills?", a: "No. The Thumbnail Intelligence Engine detects your niche and builds the winning composition for you." },
    { q: "Is there a free trial?", a: "Yes — all plans include a free trial. No credit card required to start." },
  ];
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="py-24 px-6">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <div className="text-xs font-semibold tracking-widest text-primary uppercase mb-3">FAQ</div>
          <h2 className="font-display font-black text-4xl md:text-6xl tracking-tight">Questions, answered.</h2>
        </div>
        <div className="space-y-3">
          {items.map((it, i) => (
            <div key={it.q} className="glass rounded-xl overflow-hidden">
              <button onClick={() => setOpen(open === i ? null : i)} className="w-full flex items-center justify-between p-5 text-left font-semibold">
                {it.q}
                <span className={`transition-transform text-primary ${open === i ? "rotate-45" : ""}`}>+</span>
              </button>
              <div className={`grid transition-all duration-300 ${open === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <div className="overflow-hidden">
                  <div className="px-5 pb-5 text-sm text-muted-foreground">{it.a}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border/40 py-12 px-6 mt-12">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2">
          <Logo className="w-6 h-6" />
          <span className="font-display font-bold tracking-tight">THUMBERO</span>
          <span className="text-xs text-muted-foreground ml-2">© 2026</span>
        </div>
        <div className="flex gap-6 text-sm text-muted-foreground">
          <a href="#" className="hover:text-foreground">Privacy</a>
          <a href="#" className="hover:text-foreground">Terms</a>
          <a href="#" className="hover:text-foreground">Contact</a>
        </div>
      </div>
    </footer>
  );
}
