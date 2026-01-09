import "pinia";
import type { PersistenceOptions } from "./types";

declare module "pinia" {
  export interface DefineStoreOptionsBase<S, Store> {
    /**
     * Persistence configuration for this store
     */
    persist?: boolean | PersistenceOptions;
  }
}
