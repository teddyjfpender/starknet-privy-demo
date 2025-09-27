import { browser } from '$app/environment';
import { writable } from 'svelte/store';

export type ToastVariant = 'info' | 'success' | 'error';

export interface ToastMessage {
  id: string;
  message: string;
  title?: string;
  link?: { href: string; label: string };
  variant?: ToastVariant;
  timeout?: number;
}

const timers = new Map<string, ReturnType<typeof setTimeout>>();

function makeId() {
  if (browser && typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2, 10);
}

export const toastStore = writable<ToastMessage[]>([]);

export function pushToast(message: Omit<ToastMessage, 'id'> & { id?: string }) {
  const id = message.id ?? makeId();
  const toast: ToastMessage = { id, timeout: 6000, ...message };
  toastStore.update((current) => [...current.filter((t) => t.id !== id), toast]);
  if (toast.timeout && toast.timeout > 0) {
    if (timers.has(id)) clearTimeout(timers.get(id));
    timers.set(
      id,
      setTimeout(() => {
        dismissToast(id);
      }, toast.timeout)
    );
  }
  return id;
}

export function dismissToast(id: string) {
  if (timers.has(id)) {
    clearTimeout(timers.get(id));
    timers.delete(id);
  }
  toastStore.update((current) => current.filter((toast) => toast.id !== id));
}

export function clearToasts() {
  timers.forEach((timer) => clearTimeout(timer));
  timers.clear();
  toastStore.set([]);
}
