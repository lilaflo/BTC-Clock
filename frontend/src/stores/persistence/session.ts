import type { StorageAdapter } from "./types";

/**
 * SessionStorage adapter for browser environments
 * Uses sessionStorage as fallback when Tauri is not available
 */
export class SessionStorageAdapter implements StorageAdapter {
  isAvailable(): boolean {
    try {
      return typeof sessionStorage !== "undefined";
    } catch {
      return false;
    }
  }

  async get<T = any>(key: string): Promise<T | null> {
    if (!this.isAvailable()) return null;

    try {
      const item = sessionStorage.getItem(key);
      if (item === null) return null;
      return JSON.parse(item) as T;
    } catch (error) {
      console.error(`Failed to get item from sessionStorage: ${key}`, error);
      return null;
    }
  }

  async set<T = any>(key: string, value: T): Promise<void> {
    if (!this.isAvailable()) return;

    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Failed to set item in sessionStorage: ${key}`, error);
    }
  }

  async remove(key: string): Promise<void> {
    if (!this.isAvailable()) return;

    try {
      sessionStorage.removeItem(key);
    } catch (error) {
      console.error(`Failed to remove item from sessionStorage: ${key}`, error);
    }
  }
}
