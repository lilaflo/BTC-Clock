/**
 * Storage adapter interface for different persistence backends
 */
export interface StorageAdapter {
  /**
   * Get a value from storage
   */
  get<T = any>(key: string): Promise<T | null>;

  /**
   * Set a value in storage
   */
  set<T = any>(key: string, value: T): Promise<void>;

  /**
   * Remove a value from storage
   */
  remove(key: string): Promise<void>;

  /**
   * Check if storage is available
   */
  isAvailable(): boolean;
}

/**
 * Persistence plugin options
 */
export interface PersistenceOptions {
  /**
   * Storage key prefix
   */
  key?: string;

  /**
   * Paths to persist (empty array = persist entire state)
   */
  paths?: string[];

  /**
   * Custom storage adapter (auto-detected if not provided)
   */
  adapter?: StorageAdapter;
}
