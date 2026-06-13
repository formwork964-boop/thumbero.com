// Persistent local store for generated thumbnails.
// Browser-only — guard against SSR.

export type ProjectStatus = "pending" | "generating" | "done" | "error";

export type Project = {
  id: string;
  prompt: string;
  style: string;
  aspectRatio: string;
  status: ProjectStatus;
  dataUrl?: string;
  error?: string;
  createdAt: number;
  updatedAt: number;
};

const KEY = "thumbero.projects.v1";
const EVT = "thumbero:projects";

function isBrowser() {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

let cache: Project[] = [];
let cacheLoaded = false;

function readFromStorage(): Project[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as Project[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function loadProjects(): Project[] {
  if (!cacheLoaded) {
    cache = readFromStorage();
    cacheLoaded = true;
  }
  return cache;
}

function saveAll(list: Project[]) {
  cache = list.slice(0, 200);
  cacheLoaded = true;
  if (!isBrowser()) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 200)));
    window.dispatchEvent(new CustomEvent(EVT));
  } catch (e) {
    console.warn("[projects] save failed", e);
  }
}

export function subscribeProjects(cb: () => void): () => void {
  if (!isBrowser()) return () => {};
  const handler = () => {
    cache = readFromStorage();
    cacheLoaded = true;
    cb();
  };
  window.addEventListener(EVT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(EVT, handler);
    window.removeEventListener("storage", handler);
  };
}

export function addProject(p: Omit<Project, "id" | "createdAt" | "updatedAt" | "status"> & { status?: ProjectStatus }): Project {
  const now = Date.now();
  const project: Project = {
    id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now,
    updatedAt: now,
    status: p.status ?? "pending",
    prompt: p.prompt,
    style: p.style,
    aspectRatio: p.aspectRatio,
    dataUrl: p.dataUrl,
    error: p.error,
  };
  const list = [project, ...loadProjects()];
  saveAll(list);
  return project;
}

export function updateProject(id: string, patch: Partial<Project>) {
  const list = loadProjects().map((p) => (p.id === id ? { ...p, ...patch, updatedAt: Date.now() } : p));
  saveAll(list);
}

export function deleteProject(id: string) {
  saveAll(loadProjects().filter((p) => p.id !== id));
}
