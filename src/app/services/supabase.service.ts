import { Injectable, signal, computed, OnDestroy } from '@angular/core';
import { createClient, SupabaseClient, AuthError, PostgrestError } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';
import { Subscription } from 'rxjs';

// Temporary preview restriction: only these emails can sign in to the live portal.
// Set to null when ready to open owner logins to all residents.
export const RESTRICTED_LOGIN_EMAILS: string[] | null = [
  'tillurdizzy@gmail.com',
  'katlife@aol.com',
];

@Injectable({
  providedIn: 'root',
})
export class SupabaseService implements OnDestroy {
  client: SupabaseClient;
  private userSignal = signal<any>(null);
  user = computed(() => this.userSignal());
  private authStateSubscription: Subscription | null = null;

  isAllowedLoginEmail(email: string | null | undefined): boolean {
    if (!RESTRICTED_LOGIN_EMAILS || RESTRICTED_LOGIN_EMAILS.length === 0) return true;
    const normalized = (email || '').trim().toLowerCase();
    return RESTRICTED_LOGIN_EMAILS.some((allowed) => allowed.toLowerCase() === normalized);
  }

  constructor() {
    this.client = createClient(environment.supabaseUrl, environment.supabaseKey);

    // Initialize user state lazily with enhanced error handling
    this.client.auth.getUser().then(({ data }) => {
      if (data?.user && !this.isAllowedLoginEmail(data.user.email)) {
        this.client.auth.signOut().catch(() => {});
        this.userSignal.set(null);
      } else {
        this.userSignal.set(data?.user || null);
      }
    }).catch((err: any) => {
      if (err && typeof err === 'object' && 'message' in err && 
          (err.message.includes('LockManager') || err.message.includes('storage'))) {
        console.warn('Suppressed LockManager/storage error on getUser:', err.message);
      } else {
        console.warn('Initial getUser failed:', err?.message || err);
      }
      this.userSignal.set(null);
    });

    // Handle auth state changes with proper subscription
    this.authStateSubscription = (this.client.auth.onAuthStateChange((event, session) => {
      try {
        if (session?.user && !this.isAllowedLoginEmail(session.user.email)) {
          this.client.auth.signOut().catch(() => {});
          this.userSignal.set(null);
        } else if (session) {
          this.userSignal.set(session.user);
        } else {
          this.userSignal.set(null);
        }
      } catch (err: any) {
        if (err && typeof err === 'object' && 'message' in err && 
            (err.message.includes('LockManager') || err.message.includes('storage'))) {
          console.warn('Suppressed LockManager/storage error on auth state change:', err.message);
        } else {
          console.warn('Auth state change error:', err?.message || err);
        }
      }
    }).data.subscription) as unknown as Subscription; // Safe type conversion via unknown
  }

  ngOnDestroy() {
    // Cleanup subscription on service destruction
    if (this.authStateSubscription) {
      this.authStateSubscription.unsubscribe();
    }
  }

  async getUser() {
    try {
      const { data, error } = await this.client.auth.getUser();
      if (error) {
        console.error('Error getting user:', (error as AuthError).message);
        throw error;
      }
      if (data?.user && !this.isAllowedLoginEmail(data.user.email)) {
        await this.client.auth.signOut().catch(() => {});
        this.userSignal.set(null);
        return { data: { user: null }, error: null } as { data: any; error: AuthError | null };
      }
      this.userSignal.set(data?.user || null);
      return { data, error } as { data: any; error: AuthError | null };
    } catch (err: any) {
      if (err && typeof err === 'object' && 'message' in err) {
        console.warn('Caught error in getUser:', err.message);
      } else {
        console.warn('Caught error in getUser:', err);
      }
      throw err;
    }
  }

  async signInWithPassword(credentials: { email: string; password: string }) {
    if (!this.isAllowedLoginEmail(credentials.email)) {
      return { data: { user: null, session: null }, error: null, demoOnly: true } as {
        data: any;
        error: AuthError | null;
        demoOnly?: boolean;
      };
    }

    try {
      const { data, error } = await this.client.auth.signInWithPassword(credentials);
      if (error) {
        console.error('Error signing in:', (error as AuthError).message);
        throw error;
      }
      if (data?.user && !this.isAllowedLoginEmail(data.user.email)) {
        await this.client.auth.signOut().catch(() => {});
        this.userSignal.set(null);
        return { data: { user: null, session: null }, error: null, demoOnly: true };
      }
      return { data, error, demoOnly: false } as { data: any; error: AuthError | null; demoOnly?: boolean };
    } catch (err: any) {
      if (err && typeof err === 'object' && 'message' in err) {
        console.warn('Caught error in signInWithPassword:', err.message);
      } else {
        console.warn('Caught error in signInWithPassword:', err);
      }
      throw err;
    }
  }

  async resetPasswordForEmail(email: string) {
    if (!this.isAllowedLoginEmail(email)) {
      return { error: null, demoOnly: true } as { error: AuthError | null; demoOnly?: boolean };
    }

    const redirectTo = `${window.location.origin}/password-reset`;
    console.log('Redirect URL for reset:', redirectTo);
    try {
      const { error } = await this.client.auth.resetPasswordForEmail(email, {
        redirectTo,
      });
      if (error) {
        console.error('Error resetting password:', (error as AuthError).message);
        throw error;
      }
      return { error } as { error: AuthError | null };
    } catch (err: any) {
      if (err && typeof err === 'object' && 'message' in err) {
        console.warn('Caught error in resetPasswordForEmail:', err.message);
      } else {
        console.warn('Caught error in resetPasswordForEmail:', err);
      }
      throw err;
    }
  }

  async signOut() {
    try {
      const { error } = await this.client.auth.signOut();
      if (error) {
        console.error('Error signing out:', (error as AuthError).message);
        throw error;
      }
      this.userSignal.set(null);
    } catch (err: any) {
      if (err && typeof err === 'object' && 'message' in err) {
        console.warn('Caught error in signOut:', err.message);
      } else {
        console.warn('Caught error in signOut:', err);
      }
      throw err;
    }
  }

  async isAdmin(): Promise<boolean> {
    try {
      const { data: user } = await this.getUser();
      if (!user?.user) return false;
      const { data, error } = await this.client
        .from('owners')
        .select('is_admin')
        .eq('uuid', user.user.id)
        .single();
      if (error) {
        console.error('Error checking admin status:', (error as PostgrestError).message);
        return false;
      }
      return data?.is_admin || false;
    } catch {
      return false;
    }
  }

  async uploadFile(bucket: string, fileName: string, file: File) {
    try {
      const { data, error } = await this.client.storage
        .from(bucket)
        .upload(fileName, file, { upsert: true });
      if (error) throw error;
      return { data: this.client.storage.from(bucket).getPublicUrl(fileName).data.publicUrl, error: null } as { data: string; error: PostgrestError | null };
    } catch (err: any) {
      if (err && typeof err === 'object' && 'message' in err) {
        console.warn('Caught error in uploadFile:', err.message);
      } else {
        console.warn('Caught error in uploadFile:', err);
      }
      throw err;
    }
  }

  async updatePdfPath(table: string, fileName: string) {
    try {
      const { error } = await this.client
        .from(table)
        .upsert({ pdf_path: fileName }, { onConflict: 'pdf_path' });
      if (error) throw error;
    } catch (err: any) {
      if (err && typeof err === 'object' && 'message' in err) {
        console.warn('Caught error in updatePdfPath:', err.message);
      } else {
        console.warn('Caught error in updatePdfPath:', err);
      }
      throw err;
    }
  }

  async updateUser(updates: { password: string }) {
    try {
      console.log('Calling updateUser with updates:', updates);
      const { data, error } = await this.client.auth.updateUser(updates);
      console.log('Update User Response:', { data, error });
      if (error) {
        console.error('Error updating user:', (error as AuthError).message);
        throw error;
      }
      return { data, error } as { data: any; error: AuthError | null };
    } catch (err: any) {
      if (err && typeof err === 'object' && 'message' in err) {
        console.warn('Caught error in updateUser:', err.message);
      } else {
        console.warn('Caught error in updateUser:', err);
      }
      throw err;
    }
  }
}