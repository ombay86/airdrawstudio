import { EventProject, EventConfig, Attendee, Prize, WinnerRecord } from './doorprize-types';
import { DEFAULT_ATTENDEES, DEFAULT_PRIZES, DEFAULT_EVENT_CONFIG } from './doorprize-defaults';

const STORAGE_KEY_PROJECTS = 'doorprize_projects_v2';
const STORAGE_KEY_ACTIVE_PROJECT_ID = 'doorprize_active_project_id_v2';

// Built-in initial default project
export const DEFAULT_PROJECT_ID = 'proj-kkb-bif-2026';

export const INITIAL_DEFAULT_PROJECT: EventProject = {
  id: DEFAULT_PROJECT_ID,
  name: 'KKB x BIF 2026 - Afternoon Tea',
  createdAt: '2026-10-09T08:00:00.000Z',
  updatedAt: new Date().toISOString(),
  config: DEFAULT_EVENT_CONFIG,
  attendees: DEFAULT_ATTENDEES,
  prizes: DEFAULT_PRIZES,
  winners: [],
};

export function loadAllProjects(): EventProject[] {
  if (typeof window === 'undefined') return [INITIAL_DEFAULT_PROJECT];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROJECTS);
    if (!raw) {
      // Seed default project
      saveAllProjects([INITIAL_DEFAULT_PROJECT]);
      return [INITIAL_DEFAULT_PROJECT];
    }
    const parsed: EventProject[] = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      saveAllProjects([INITIAL_DEFAULT_PROJECT]);
      return [INITIAL_DEFAULT_PROJECT];
    }
    return parsed;
  } catch {
    return [INITIAL_DEFAULT_PROJECT];
  }
}

export function saveAllProjects(projects: EventProject[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_PROJECTS, JSON.stringify(projects));
  } catch (err) {
    console.error('Failed to save projects to localStorage:', err);
  }
}

export function getActiveProjectId(): string {
  if (typeof window === 'undefined') return DEFAULT_PROJECT_ID;
  const stored = localStorage.getItem(STORAGE_KEY_ACTIVE_PROJECT_ID);
  if (stored) return stored;
  return DEFAULT_PROJECT_ID;
}

export function setActiveProjectId(id: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY_ACTIVE_PROJECT_ID, id);
}

export function getActiveProject(): EventProject {
  const projects = loadAllProjects();
  const activeId = getActiveProjectId();
  const found = projects.find((p) => p.id === activeId);
  if (found) return found;
  return projects[0] || INITIAL_DEFAULT_PROJECT;
}

export function saveActiveProject(project: EventProject): void {
  const projects = loadAllProjects();
  const idx = projects.findIndex((p) => p.id === project.id);
  const updatedProject = { ...project, updatedAt: new Date().toISOString() };

  if (idx >= 0) {
    projects[idx] = updatedProject;
  } else {
    projects.push(updatedProject);
  }

  saveAllProjects(projects);
  setActiveProjectId(project.id);
  scheduleCloudProjectSync(updatedProject, true);
}

// --- Cloud Database (Neon Postgres) Sync Helpers ---
let cloudSyncTimer: ReturnType<typeof setTimeout> | null = null;

export function scheduleCloudProjectSync(project: EventProject, setAsActive: boolean = true): void {
  if (typeof window === 'undefined') return;
  if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(() => {
    syncProjectToCloud(project, setAsActive).catch(() => {});
  }, 500);
}

export async function syncProjectToCloud(
  project: EventProject,
  setAsActive: boolean = true
): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project, setAsActive }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchProjectsFromCloud(): Promise<{
  cloudEnabled: boolean;
  projects: EventProject[];
  activeProjectId: string | null;
} | null> {
  if (typeof window === 'undefined') return null;
  try {
    const res = await fetch('/api/projects', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.cloudEnabled) return null;

    if (Array.isArray(data.projects) && data.projects.length > 0) {
      saveAllProjects(data.projects);
      if (data.activeProjectId) {
        setActiveProjectId(data.activeProjectId);
      }
    }

    return {
      cloudEnabled: true,
      projects: data.projects || [],
      activeProjectId: data.activeProjectId || null,
    };
  } catch {
    return null;
  }
}

export async function deleteProjectFromCloud(id: string): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await fetch(`/api/projects?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch {}
}

export function createNewProject(
  name: string,
  template: 'empty' | 'kkb-bif' = 'empty'
): EventProject {
  const projects = loadAllProjects();
  const newId = `proj-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

  let initialAttendees: Attendee[] = [];
  let initialPrizes: Prize[] = [];
  let initialConfig: EventConfig = {
    eventName: name.toUpperCase(),
    eventBadge: 'LIVE EVENT',
    eventSubtitle: 'Official Lucky Draw Arena',
    logoUrl: '',
    themeColor: 'blue',
    curtainColor: 'red',
  };

  if (template === 'kkb-bif') {
    initialAttendees = JSON.parse(JSON.stringify(DEFAULT_ATTENDEES));
    initialPrizes = JSON.parse(JSON.stringify(DEFAULT_PRIZES));
    initialConfig = JSON.parse(JSON.stringify(DEFAULT_EVENT_CONFIG));
    initialConfig.eventName = name;
  }

  const newProject: EventProject = {
    id: newId,
    name,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    config: initialConfig,
    attendees: initialAttendees,
    prizes: initialPrizes,
    winners: [],
  };

  projects.push(newProject);
  saveAllProjects(projects);
  setActiveProjectId(newId);
  syncProjectToCloud(newProject, true).catch(() => {});

  return newProject;
}

export function duplicateProject(sourceId: string, customName?: string): EventProject {
  const projects = loadAllProjects();
  const source = projects.find((p) => p.id === sourceId) || projects[0];

  const newId = `proj-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const clonedProject: EventProject = {
    ...JSON.parse(JSON.stringify(source)),
    id: newId,
    name: customName || `${source.name} (Salinan)`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    // reset winners status for clean duplicate
    winners: [],
    attendees: source.attendees.map((a) => ({
      ...a,
      isWinner: false,
      wonPrizeId: undefined,
      wonPrizeName: undefined,
      wonTimestamp: undefined,
    })),
    prizes: source.prizes.map((p) => ({
      ...p,
      remainingQty: p.totalQty,
    })),
  };

  projects.push(clonedProject);
  saveAllProjects(projects);
  setActiveProjectId(newId);
  syncProjectToCloud(clonedProject, true).catch(() => {});

  return clonedProject;
}

export function deleteProject(id: string): boolean {
  let projects = loadAllProjects();
  if (projects.length <= 1) {
    alert('Tidak dapat menghapus satu-satunya event/project yang tersisa!');
    return false;
  }

  projects = projects.filter((p) => p.id !== id);
  saveAllProjects(projects);

  const activeId = getActiveProjectId();
  if (activeId === id) {
    setActiveProjectId(projects[0].id);
  }
  deleteProjectFromCloud(id).catch(() => {});

  return true;
}

export function exportProjectToJson(project: EventProject): void {
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(project, null, 2));
  const downloadAnchor = document.createElement('a');
  const sanitizedName = project.name.replace(/[^a-zA-Z0-9_-]/g, '_');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `DOORPRIZE_PROJECT_${sanitizedName}_${new Date().toISOString().slice(0, 10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export async function importProjectFromJson(file: File): Promise<EventProject> {
  const text = await file.text();
  const parsed = JSON.parse(text) as EventProject;

  if (!parsed || !parsed.name || !Array.isArray(parsed.attendees) || !Array.isArray(parsed.prizes)) {
    throw new Error('Format file JSON project tidak valid.');
  }

  // Ensure new unique ID to avoid collision
  parsed.id = `proj-imported-${Date.now()}`;
  parsed.updatedAt = new Date().toISOString();

  const projects = loadAllProjects();
  projects.push(parsed);
  saveAllProjects(projects);
  setActiveProjectId(parsed.id);

  return parsed;
}
