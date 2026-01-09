import type { StorageAdapter } from "./types";

/**
 * Supabase adapter for cloud persistence (future implementation)
 *
 * This is a placeholder stub for future Supabase integration.
 * To implement:
 * 1. Install @supabase/supabase-js
 * 2. Create a Supabase project and configure authentication
 * 3. Create a settings table in your database
 * 4. Implement the methods below to interact with Supabase
 *
 * Example table schema:
 * CREATE TABLE user_settings (
 *   user_id UUID REFERENCES auth.users PRIMARY KEY,
 *   key TEXT NOT NULL,
 *   value JSONB NOT NULL,
 *   updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
 * );
 */
export class SupabaseStorageAdapter implements StorageAdapter {
  constructor(_supabaseUrl?: string, _supabaseKey?: string) {
    // TODO: Initialize Supabase client when implemented
    // this._client = createClient(_supabaseUrl, _supabaseKey);
    // Note: _client and _userId will be needed when this is implemented
  }

  isAvailable(): boolean {
    // TODO: Check if Supabase is configured and user is authenticated
    return false;
  }

  async get<T = any>(_key: string): Promise<T | null> {
    if (!this.isAvailable()) return null;

    // TODO: Implement Supabase get
    // const { data, error } = await this._client
    //   .from('user_settings')
    //   .select('value')
    //   .eq('user_id', this._userId)
    //   .eq('key', _key)
    //   .single();
    //
    // if (error || !data) return null;
    // return data.value as T;

    console.warn("SupabaseStorageAdapter.get() not implemented");
    return null;
  }

  async set<T = any>(_key: string, _value: T): Promise<void> {
    if (!this.isAvailable()) return;

    // TODO: Implement Supabase set (upsert)
    // await this._client
    //   .from('user_settings')
    //   .upsert({
    //     user_id: this._userId,
    //     key: _key,
    //     value: _value,
    //     updated_at: new Date().toISOString()
    //   });

    console.warn("SupabaseStorageAdapter.set() not implemented");
  }

  async remove(_key: string): Promise<void> {
    if (!this.isAvailable()) return;

    // TODO: Implement Supabase delete
    // await this._client
    //   .from('user_settings')
    //   .delete()
    //   .eq('user_id', this._userId)
    //   .eq('key', _key);

    console.warn("SupabaseStorageAdapter.remove() not implemented");
  }
}