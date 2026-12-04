const STORAGE_KEY = "smart-route-history-v1";
const SETTINGS_KEY = "smart-route-settings-v1";

export function getHistory() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch { return []; }
}

export function saveHistoryItem(item) {
  const history = getHistory();
  history.unshift({ ...item, savedAt: new Date().toISOString() });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, 50)));
}

export function clearHistory() {
  localStorage.removeItem(STORAGE_KEY);
}

export function getSettings() {
  try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{"mode":"auto"}'); }
  catch { return { mode: "auto" }; }
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
