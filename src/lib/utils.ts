import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function daysUntilDeadline(deadlineIso?: string | null): number | null {
  if (!deadlineIso) return null;
  const target = new Date(deadlineIso).getTime();
  if (Number.isNaN(target)) return null;
  const now = Date.now();
  return Math.ceil((target - now) / (1000 * 60 * 60 * 24));
}

export function formatDeadline(deadlineIso?: string | null): string {
  if (!deadlineIso) return 'Rolling / No fixed deadline';
  const date = new Date(deadlineIso);
  if (Number.isNaN(date.getTime())) return deadlineIso;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function normalizeSkill(skill: string): string {
  return skill
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9+.#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}
