import type { Pin } from './types';

const STORAGE_KEY = 'tour_pins_v3';

export function loadPins(): Pin[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

export function savePins(pins: Pin[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(pins));
}

export function genId(): string {
  return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
}
