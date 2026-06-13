import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  type Project,
  addProject,
  deleteProject,
  loadProjects,
  subscribeProjects,
  updateProject,
} from "@/lib/projects-store";
import { streamImage } from "@/lib/streamImage";
import { COST_PER_THUMBNAIL, consumeCredits, getBalance, refundCredits } from "@/lib/credits-store";
import { CreditsBadge } from "@/components/CreditsBadge";
import { UpgradeModal } from "@/components/UpgradeModal";

export const Route = createFileRoute("/dashboard")({
  component: Dashboard,
  head: () => ({
    meta: [
      { title: "Projects — Thumbero" },
      { name: "description", content: "All your generated thumbnails in one place. Regenerate, edit, and reuse prompts." },
    ],
  }),
});

function useProjects(): Project[] {
  return useSyncExternalStore(subscribeProjects, loadProjects, () => [] as Project[]);
}

function Dashboard() {
  const projects = useProjects();
  const [toast, setToast] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState<{ open: boolean; needed: number; available: number }>({ open: false, needed: 0, available: 0 });

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2000);
    return () => clearTimeout(t);
  }, [toast]);

  function requireCredits(n: number): boolean {
    const available = getBalance();
    if (available < n) {
      setUpgrade({ open: true, needed: n, available });
      return false;
    }
    return consumeCredits(n);
  }

  async function regenerate(p: Project) {
    if (!requireCredits(COST_PER_THUMBNAIL)) return;
    updateProject(p.id, { status: "generating", error: undefined });
    try {
      await streamImage(
        "/api/generate",
        { prompt: p.prompt, style: p.style, aspectRatio: p.aspectRatio },
        (dataUrl, isFinal) => {
          updateProject(p.id, { dataUrl, status: isFinal ? "done" : "generating" });
        },
      );
    } catch (e) {
      refundCredits(COST_PER_THUMBNAIL);
      const msg = e instanceof Error ? e.message : "Generation failed";
      updateProject(p.id, { status: "error", error: msg });
      setToast(msg);
    }
  }

  function copyPrompt(prompt: string) {
    navigator.clipboard.writeText(prompt).then(
      () => setToast("Prompt copied"),
      () => setToast("Could not copy prompt"),
    );
  }

  function newFromPrompt(p: Project) {
    if (!requireCredits(COST_PER_THUMBNAIL)) return;
    const fresh = addProject({
      prompt: p.prompt,
      style: p.style,
      aspectRatio: p.aspectRatio,
      status: "generating",
    });
    streamImage(
      "/api/generate",
      { prompt: p.prompt, style: p.style, aspectRatio: p.aspectRatio },
      (dataUrl, isFinal) => {
        updateProject(fresh.id, { dataUrl, status: isFinal ? "done" : "generating" });
      },
    ).catch((e) => {
      refundCredits(COST_PER_THUMBNAIL);
      const msg = e instanceof Error ? e.message : "Generation failed";
      updateProject(fresh.id, { status: "error", error: msg });
      setToast(msg);
    });
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/70 border-b border-border/50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="font-display font-bold text-lg tracking-tight">THUMBERO</Link>
          <nav className="flex items-center gap-4 text-sm">
            <CreditsBadge />
            <Link to="/" className="text-muted-foreground hover:text-foreground transition">Generate</Link>
            <Link to="/dashboard" className="text-foreground font-semibold">Projects</Link>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex items-end justify-between mb-10">
          <div>
            <h1 className="font-display font-black text-4xl md:text-5xl tracking-tight">Your Projects</h1>
            <p className="text-muted-foreground mt-2">
              {projects.length === 0 ? "No thumbnails yet. Generate your first one." : `${projects.length} thumbnail${projects.length === 1 ? "" : "s"}`}
            </p>
          </div>
          <Link
            to="/"
            className="bg-gradient-primary text-primary-foreground font-bold px-5 py-3 rounded-xl hover:scale-[1.02] transition"
          >
            New Thumbnail
          </Link>
        </div>

        {projects.length === 0 ? (
          <div className="glass rounded-3xl p-16 text-center">
            <div className="font-display font-bold text-xl mb-2">Nothing here yet</div>
            <p className="text-muted-foreground mb-6">Head to the generator to create your first thumbnail.</p>
            <Link to="/" className="bg-gradient-primary text-primary-foreground font-bold px-5 py-3 rounded-xl inline-block">
              Open Generator
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                onRegenerate={() => regenerate(p)}
                onDuplicate={() => newFromPrompt(p)}
                onCopy={() => copyPrompt(p.prompt)}
                onDelete={() => deleteProject(p.id)}
              />
            ))}
          </div>
        )}
      </main>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 glass rounded-xl px-5 py-3 text-sm font-medium shadow-2xl z-50">
          {toast}
        </div>
      )}
      <UpgradeModal
        open={upgrade.open}
        onClose={() => setUpgrade((u) => ({ ...u, open: false }))}
        needed={upgrade.needed}
        available={upgrade.available}
      />
    </div>
  );
}

function StatusPill({ status }: { status: Project["status"] }) {
  const map: Record<Project["status"], { label: string; cls: string }> = {
    pending: { label: "Pending", cls: "bg-secondary text-muted-foreground" },
    generating: { label: "Generating", cls: "bg-primary/20 text-primary animate-pulse" },
    done: { label: "Ready", cls: "bg-emerald-500/20 text-emerald-300" },
    error: { label: "Failed", cls: "bg-destructive/20 text-destructive" },
  };
  const s = map[status];
  return <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md ${s.cls}`}>{s.label}</span>;
}

function ProjectCard({
  project,
  onRegenerate,
  onDuplicate,
  onCopy,
  onDelete,
}: {
  project: Project;
  onRegenerate: () => void;
  onDuplicate: () => void;
  onCopy: () => void;
  onDelete: () => void;
}) {
  const isGenerating = project.status === "generating" || project.status === "pending";
  return (
    <div className="glass rounded-2xl overflow-hidden flex flex-col">
      <div className="relative aspect-video bg-secondary/30">
        {project.dataUrl ? (
          <img
            src={project.dataUrl}
            alt={project.prompt}
            className={`w-full h-full object-cover transition-[filter] duration-500 ${
              project.status === "done" ? "filter-none" : "blur-md"
            }`}
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">
            {project.status === "error" ? "No image" : "Working…"}
          </div>
        )}
        {isGenerating && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-primary animate-pulse" />
        )}
        <div className="absolute top-3 left-3"><StatusPill status={project.status} /></div>
      </div>
      <div className="p-4 flex flex-col gap-3 flex-1">
        <p className="text-sm text-foreground line-clamp-2">{project.prompt}</p>
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="uppercase">{project.style}</span>
          <span>·</span>
          <span className="uppercase">{project.aspectRatio}</span>
          <span>·</span>
          <span>{new Date(project.createdAt).toLocaleDateString()}</span>
        </div>
        {project.error && <p className="text-xs text-destructive">{project.error}</p>}
        <div className="flex flex-wrap gap-1.5 mt-auto pt-2">
          <button
            disabled={isGenerating}
            onClick={onRegenerate}
            className="text-xs font-semibold bg-gradient-primary text-primary-foreground px-3 py-1.5 rounded-lg disabled:opacity-50"
          >
            Regenerate
          </button>
          <button onClick={onDuplicate} className="text-xs font-semibold glass px-3 py-1.5 rounded-lg">
            Edit & New
          </button>
          <button onClick={onCopy} className="text-xs font-semibold glass px-3 py-1.5 rounded-lg">
            Copy Prompt
          </button>
          {project.dataUrl && (
            <a
              href={project.dataUrl}
              download={`thumbero-${project.id}.png`}
              className="text-xs font-semibold glass px-3 py-1.5 rounded-lg"
            >
              Download
            </a>
          )}
          <button
            onClick={onDelete}
            className="text-xs font-semibold glass px-3 py-1.5 rounded-lg text-destructive ml-auto"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
