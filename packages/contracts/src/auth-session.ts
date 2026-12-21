/** Desktop auth session snapshot — PKCE completion lands in Phase 2. */

export type AuthSessionPhase = 'none' | 'loading' | 'authenticated' | 'error';

export type AuthSessionSource = 'live' | 'mock';

export interface AuthUserSummary {
    /** Present only after real session binding (Phase 2) or dev mock. */
    email: string | null;
    displayName: string | null;
}

export interface AuthSession {
    schemaVersion: 1;
    source: AuthSessionSource;
    phase: AuthSessionPhase;
    user: AuthUserSummary | null;
    error: string | null;
    /** Browser sign-in opened; completes via `businesssuite://auth-callback` (dev web login today). */
    loginInProgress: boolean;
    updatedAt: number;
}