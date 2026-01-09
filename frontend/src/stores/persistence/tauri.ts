import type { StorageAdapter } from "./types";

/**
 * Tauri Store adapter for native desktop persistence
 * Uses Tauri's Store API for persistent storage
 */
export class TauriStorageAdapter implements StorageAdapter {
  private store: any = null;

  isAvailable(): boolean {
    try {
      // Check if we're running in Tauri environment
      return "__TAURI__" in window;
    } catch {
      return false;
    }
  }

  private async getStore() {
    if (this.store) return this.store;

    try {
      const { load } = await import("@tauri-apps/plugin-store");
      this.store = await load("settings.json", {
        defaults: {},
        autoSave: true,
      });
      return this.store;
    } catch (error) {
      console.error("Failed to load Tauri Store:", error);
      return null;
    }
  }

  async get<T = any>(key: string): Promise<T | null> {
    if (!this.isAvailable()) return null;

    try {
      const store = await this.getStore();
      if (!store) return null;

      const value = await store.get(key);
      return value !== undefined ? (value as T) : null;
    } catch (error) {
      console.error(`Failed to get item from Tauri Store: ${key}`, error);
      return null;
    }
  }

  async set<T = any>(key: string, value: T): Promise<void> {
    if (!this.isAvailable()) return;

    try {
      const store = await this.getStore();
      if (!store) return;

      await store.set(key, value);
      // autoSave is enabled, so no need to call save()
    } catch (error) {
      console.error(`Failed to set item in Tauri Store: ${key}`, error);
    }
  }

  async remove(key: string): Promise<void> {
    if (!this.isAvailable()) return;

    try {
      const store = await this.getStore();
      if (!store) return;

      await store.delete(key);
      // autoSave is enabled, so no need to call save()
    } catch (error) {
      console.error(`Failed to remove item from Tauri Store: ${key}`, error);
    }
  }
}
