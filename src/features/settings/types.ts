export interface UserProfile {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    avatar?: string;
    plan: 'starter' | 'pro' | 'studio';
    role: 'user' | 'admin';
    createdAt: string;
    /**
     * Whether this account has a password the person chose. False for an account
     * created by Google/GitHub, whose password was generated and never shown - the
     * settings card uses it to ask for the confirmation that account can finish.
     */
    hasPassword?: boolean;
    /**
     * Whether the provider proved identity recently enough for the typed-address
     * deletion to be accepted. False until the person makes that round-trip.
     */
    canConfirmDeletionWithAddress?: boolean;
    /** Provider ids the account signs in with, e.g. ['google']. */
    signInProviders?: string[];
}

export interface UpdateProfileDTO {
    firstName?: string;
    lastName?: string;
    email?: string;
}

/** GET/PATCH /users/profile/preferences/brand. null = not set. */
export interface BrandPreference {
    name: string | null;
    primaryColor: string | null;
    logoUrl: string | null;
}

/** GET/POST/DELETE /users/profile/preferences/channel. null = nothing linked. */
export interface LinkedChannel {
    url: string;
    fetchedAt: string;
    profile: { name: string; topics: string[]; avatarUrl: string | null; dominantColor: string | null };
}

/** GET/PUT /users/profile/preferences/channel/narration. Both fields optional; unset means "use the default". */
export interface ChannelNarrationSettings {
    speed?: number;
    voiceId?: string;
}

/** GET/PATCH /users/profile/preferences/style. `presets` is the server's list of valid ids. */
export interface VideoStylePreference {
    stylePreset: string | null;
    presets: string[];
}
