import { estimate } from "./pricing.mjs";
export const selectionStorageKey = "vp-project-selection";
export const selectionMaxAgeMs = 30 * 60 * 1000;
export function saveSelection(storage, value, now = Date.now()) {
  estimate(value);
  storage.setItem(
    selectionStorageKey,
    JSON.stringify({ version: 1, savedAt: now, selection: value }),
  );
}
export function consumeSelection(storage, now = Date.now()) {
  const raw = storage.getItem(selectionStorageKey);
  storage.removeItem(selectionStorageKey);
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (
      value.version !== 1 ||
      !Number.isFinite(value.savedAt) ||
      now - value.savedAt < 0 ||
      now - value.savedAt > selectionMaxAgeMs
    )
      return null;
    estimate(value.selection);
    return value.selection;
  } catch {
    return null;
  }
}
export function clearSelection(storage) {
  storage.removeItem(selectionStorageKey);
}
