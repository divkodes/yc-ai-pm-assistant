/**
 * Chrome Storage Service
 *
 * This service manages all persistent data using Chrome's Storage API.
 * We use three different storage types strategically:
 *
 * 1. SESSION STORAGE (chrome.storage.session)
 *    - API Key: Cleared when browser closes for security
 *    - User must re-enter key each session (security feature)
 *
 * 2. LOCAL STORAGE (chrome.storage.local)
 *    - Resume data: Persists across sessions, stays on device
 *    - Company cache: 24-hour TTL to avoid re-scraping
 *    - Generated messages: History of last 50 messages
 *
 * 3. SYNC STORAGE (chrome.storage.sync)
 *    - User preferences: Synced across Chrome instances
 *    - Settings follow user to different devices
 *
 * Privacy: All data stays in Chrome's sandboxed storage.
 * Nothing is sent externally except to Gemini API during generation.
 */

import type { ResumeData, UserPreferences, CompanyData, GeneratedMessage } from '../types';

class StorageService {
  // API Key - stored in session storage (cleared on browser restart)
  async setApiKey(key: string): Promise<void> {
    await chrome.storage.session.set({ apiKey: key });
  }

  async getApiKey(): Promise<string | null> {
    const result = await chrome.storage.session.get('apiKey');
    return (result.apiKey as string) || null;
  }

  async clearApiKey(): Promise<void> {
    await chrome.storage.session.remove('apiKey');
  }

  // Resume - stored in local storage
  async setResume(resumeText: string, structured: ResumeData): Promise<void> {
    await chrome.storage.local.set({
      resumeText,
      resumeStructured: structured,
    });
  }

  async getResume(): Promise<{ text: string; structured: ResumeData } | null> {
    const result = await chrome.storage.local.get(['resumeText', 'resumeStructured']);
    if (!result.resumeText || !result.resumeStructured) {
      return null;
    }
    return {
      text: result.resumeText as string,
      structured: result.resumeStructured as ResumeData,
    };
  }

  async clearResume(): Promise<void> {
    await chrome.storage.local.remove(['resumeText', 'resumeStructured']);
  }

  // Preferences - stored in sync storage
  async setPreferences(prefs: UserPreferences): Promise<void> {
    await chrome.storage.sync.set({ preferences: prefs });
  }

  async getPreferences(): Promise<UserPreferences> {
    const result = await chrome.storage.sync.get('preferences');
    return (result.preferences as UserPreferences) || {
      defaultTone: 'professional',
      messageLength: 'medium',
      highlightedSkills: [],
      focusAreas: [],
      targetJobTitle: 'Product Manager',
    };
  }

  // Company cache - stored in local storage
  async getCachedCompany(slug: string): Promise<CompanyData | null> {
    const result = await chrome.storage.local.get('companyCache');
    const cache = (result.companyCache || {}) as Record<string, { data: CompanyData; expiresAt: number }>;
    const cached = cache[slug];

    if (!cached || Date.now() > cached.expiresAt) {
      return null;
    }

    return cached.data;
  }

  async cacheCompany(slug: string, data: CompanyData): Promise<void> {
    const result = await chrome.storage.local.get('companyCache');
    const cache = (result.companyCache || {}) as Record<string, { data: CompanyData; scrapedAt: number; expiresAt: number }>;

    cache[slug] = {
      data,
      scrapedAt: Date.now(),
      expiresAt: Date.now() + (24 * 60 * 60 * 1000), // 24 hours
    };

    await chrome.storage.local.set({ companyCache: cache });
  }

  // Generated messages history
  async saveGeneratedMessage(message: GeneratedMessage): Promise<void> {
    const result = await chrome.storage.local.get('generatedMessages');
    const messages = (result.generatedMessages || []) as GeneratedMessage[];

    // Keep last 50 messages
    messages.unshift(message);
    if (messages.length > 50) {
      messages.pop();
    }

    await chrome.storage.local.set({ generatedMessages: messages });
  }

  async getGeneratedMessages(): Promise<GeneratedMessage[]> {
    const result = await chrome.storage.local.get('generatedMessages');
    return (result.generatedMessages || []) as GeneratedMessage[];
  }

  // Check if extension is configured
  async isConfigured(): Promise<{ hasApiKey: boolean; hasResume: boolean }> {
    const apiKey = await this.getApiKey();
    const resume = await this.getResume();

    return {
      hasApiKey: !!apiKey,
      hasResume: !!resume,
    };
  }
}

export const storage = new StorageService();
