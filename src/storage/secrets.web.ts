type WebStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

function browserStorage(): WebStorage | null {
  try {
    const storage = (globalThis as { localStorage?: WebStorage }).localStorage;
    return storage ?? null;
  } catch {
    return null;
  }
}

export async function readSecret(key: string): Promise<string | null> {
  return browserStorage()?.getItem(key) ?? null;
}

export async function saveSecret(key: string, value: string): Promise<void> {
  const storage = browserStorage();
  if (!storage) return;
  if (!value) storage.removeItem(key);
  else storage.setItem(key, value);
}
