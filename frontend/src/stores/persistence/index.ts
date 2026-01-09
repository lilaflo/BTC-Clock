import type { PiniaPluginContext } from "pinia";
import type { StorageAdapter, PersistenceOptions } from "./types";
import { SessionStorageAdapter } from "./session";
import { TauriStorageAdapter } from "./tauri";

/**
 * Auto-detect the best storage adapter for the current environment
 */
function detectAdapter(): StorageAdapter {
  // Try Tauri first (desktop app)
  const tauriAdapter = new TauriStorageAdapter();
  if (tauriAdapter.isAvailable()) {
    console.debug("Using TauriStorageAdapter for persistence");
    return tauriAdapter;
  }

  // Fallback to sessionStorage (browser)
  const sessionAdapter = new SessionStorageAdapter();
  if (sessionAdapter.isAvailable()) {
    console.debug("Using SessionStorageAdapter for persistence");
    return sessionAdapter;
  }

  // No storage available
  console.warn("No storage adapter available - persistence disabled");
  return new NoopAdapter();
}

/**
 * No-op adapter when no storage is available
 */
class NoopAdapter implements StorageAdapter {
  isAvailable() {
    return false;
  }
  async get() {
    return null;
  }
  async set() {}
  async remove() {}
}

/**
 * Create a Pinia persistence plugin
 *
 * @param options Persistence options
 * @returns Pinia plugin function
 *
 * @example
 * ```ts
 * export const useSettingsStore = defineStore('settings', {
 *   state: () => ({ ... }),
 *   persist: {
 *     key: 'btc-clock-settings'
 *   }
 * });
 * ```
 */
export function createPersistencePlugin() {
  return (context: PiniaPluginContext) => {
    const { store, options } = context;

    // Only apply to stores with persist option
    if (!options.persist) return;

    const persistOptions: PersistenceOptions =
      typeof options.persist === "boolean" ? {} : options.persist;

    const adapter =
      persistOptions.adapter ||
      detectAdapter();
    const key = persistOptions.key || `pinia-${store.$id}`;

    // Restore state from storage
    adapter.get(key).then((savedState) => {
      if (savedState) {
        store.$patch(savedState);
        console.debug(`Restored state for store: ${store.$id}`);
      }
    });

    // Subscribe to state changes and persist
    store.$subscribe(
      (_mutation, state) => {
        adapter.set(key, state);
      },
      { detached: true }
    );
  };
}

// Export adapters for manual use
export { SessionStorageAdapter, TauriStorageAdapter };
export type { StorageAdapter, PersistenceOptions } from "./types";
