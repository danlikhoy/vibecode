import * as SecureStore from 'expo-secure-store';

export async function readSecret(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

export async function saveSecret(key: string, value: string): Promise<void> {
  try {
    if (!value) {
      await SecureStore.deleteItemAsync(key);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  } catch {
    // Native secure storage can reject oversized or locked writes. The UI keeps the draft.
  }
}
