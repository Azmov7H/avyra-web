import apiClient from '@/services/api-client';
import { ApiError } from '@/lib/api-error';
import { UserProfile, UpdateProfileDTO, VideoStylePreference, BrandPreference, LinkedChannel, ChannelNarrationSettings } from '../types';
import { ApiResponse } from '@/types';

class SettingsService {
    private readonly baseUrl = '/users';

    /**
     * Close the account (BFF route, not the API client: the route owns the cookie
     * clearing on success, and its refusals carry the code the card names).
     *
     * Which proof is sent depends on the account: the password for an account that
     * has one, the account's own address for an account created by Google/GitHub.
     */
    async deleteAccount(proof: { password?: string; email?: string }): Promise<void> {
        const response = await fetch('/api/auth/delete-account', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...proof, confirm: 'DELETE' }),
        });
        if (response.ok) return;

        const body = (await response.json().catch(() => null)) as
            | { error?: { code?: string; message?: string } }
            | null;
        throw new ApiError({
            code: body?.error?.code ?? 'DELETE_ACCOUNT_FAILED',
            message: body?.error?.message ?? 'The account could not be closed.',
            status: response.status,
        });
    }

    async getProfile(): Promise<UserProfile> {
        const response = await apiClient.get<ApiResponse<UserProfile>>(`${this.baseUrl}/profile`);
        return response.data.data;
    }

    async updateProfile(data: UpdateProfileDTO): Promise<UserProfile> {
        const response = await apiClient.patch<ApiResponse<UserProfile>>(`${this.baseUrl}/profile`, data);
        return response.data.data;
    }

    /** The user's video style preset (null = none chosen) and the presets the server offers. */
    async getVideoStyle(): Promise<VideoStylePreference> {
        const response = await apiClient.get<ApiResponse<VideoStylePreference>>(`${this.baseUrl}/profile/preferences/style`);
        return response.data.data;
    }

    async getBrand(): Promise<BrandPreference> {
        const response = await apiClient.get<ApiResponse<BrandPreference>>(`${this.baseUrl}/profile/preferences/brand`);
        return response.data.data;
    }

    async setBrand(brand: Partial<BrandPreference>): Promise<BrandPreference> {
        const response = await apiClient.patch<ApiResponse<BrandPreference>>(`${this.baseUrl}/profile/preferences/brand`, brand);
        return response.data.data;
    }

    async getChannel(): Promise<LinkedChannel | null> {
        const response = await apiClient.get<ApiResponse<LinkedChannel | null>>(`${this.baseUrl}/profile/preferences/channel`);
        return response.data.data;
    }

    async linkChannel(url: string): Promise<LinkedChannel> {
        const response = await apiClient.post<ApiResponse<LinkedChannel>>(`${this.baseUrl}/profile/preferences/channel`, { url });
        return response.data.data;
    }

    async unlinkChannel(): Promise<void> {
        await apiClient.delete(`${this.baseUrl}/profile/preferences/channel`);
    }

    async getChannelNarration(): Promise<ChannelNarrationSettings | null> {
        const response = await apiClient.get<ApiResponse<ChannelNarrationSettings | null>>(
            `${this.baseUrl}/profile/preferences/channel/narration`
        );
        return response.data.data;
    }

    async setChannelNarration(settings: ChannelNarrationSettings): Promise<ChannelNarrationSettings> {
        const response = await apiClient.put<ApiResponse<ChannelNarrationSettings>>(
            `${this.baseUrl}/profile/preferences/channel/narration`,
            settings
        );
        return response.data.data;
    }

    async setVideoStyle(stylePreset: string | null): Promise<VideoStylePreference> {
        const response = await apiClient.patch<ApiResponse<VideoStylePreference>>(`${this.baseUrl}/profile/preferences/style`, { stylePreset });
        return response.data.data;
    }
}

export const settingsService = new SettingsService();
