import { MediaSource, Submission } from '../../types/index.js';
import { getSupabaseAdmin } from '../../lib/supabase.js';
import { logger } from '../../lib/logger.js';

export interface SocialMediaPost {
  externalId: string;
  provider: MediaSource;
  text?: string;
  mediaUrls: string[];
  authorName?: string;
  authorAvatar?: string;
  publishedAt: string;
  metadata?: Record<string, unknown>;
}

export interface SocialProvider {
  readonly name: MediaSource;
  readonly displayName: string;
  isConfigured(eventId: string): Promise<boolean>;
  fetchPosts(eventId: string, since?: Date): Promise<SocialMediaPost[]>;
  normalizePost(raw: unknown): SocialMediaPost;
  validateConfig(config: Record<string, unknown>): { valid: boolean; errors: string[] };
}

export abstract class BaseSocialProvider implements SocialProvider {
  abstract readonly name: MediaSource;
  abstract readonly displayName: string;

  async isConfigured(eventId: string): Promise<boolean> {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from('social_providers')
      .select('is_enabled, config')
      .eq('event_id', eventId)
      .eq('provider', this.name)
      .single();
    return !!data?.is_enabled;
  }

  abstract fetchPosts(eventId: string, since?: Date): Promise<SocialMediaPost[]>;
  abstract normalizePost(raw: unknown): SocialMediaPost;

  validateConfig(_config: Record<string, unknown>): { valid: boolean; errors: string[] } {
    return { valid: false, errors: ['Provider not yet implemented'] };
  }

  protected async getProviderConfig(eventId: string): Promise<Record<string, unknown>> {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from('social_providers')
      .select('config')
      .eq('event_id', eventId)
      .eq('provider', this.name)
      .single();
    return (data?.config as Record<string, unknown>) || {};
  }
}

class InstagramProvider extends BaseSocialProvider {
  readonly name = 'instagram' as MediaSource;
  readonly displayName = 'Instagram';

  async fetchPosts(_eventId: string, _since?: Date): Promise<SocialMediaPost[]> {
    logger.info('Instagram integration not yet implemented');
    return [];
  }

  normalizePost(raw: unknown): SocialMediaPost {
    return raw as SocialMediaPost;
  }

  validateConfig(config: Record<string, unknown>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    if (!config.accessToken) errors.push('Instagram access token required');
    if (!config.hashtag && !config.accountId) errors.push('Hashtag or account ID required');
    return { valid: errors.length === 0, errors };
  }
}

class FacebookProvider extends BaseSocialProvider {
  readonly name = 'facebook' as MediaSource;
  readonly displayName = 'Facebook';

  async fetchPosts(): Promise<SocialMediaPost[]> {
    return [];
  }

  normalizePost(raw: unknown): SocialMediaPost {
    return raw as SocialMediaPost;
  }
}

class TikTokProvider extends BaseSocialProvider {
  readonly name = 'tiktok' as MediaSource;
  readonly displayName = 'TikTok';

  async fetchPosts(): Promise<SocialMediaPost[]> {
    return [];
  }

  normalizePost(raw: unknown): SocialMediaPost {
    return raw as SocialMediaPost;
  }
}

class TwitterProvider extends BaseSocialProvider {
  readonly name = 'twitter' as MediaSource;
  readonly displayName = 'X (Twitter)';

  async fetchPosts(): Promise<SocialMediaPost[]> {
    return [];
  }

  normalizePost(raw: unknown): SocialMediaPost {
    return raw as SocialMediaPost;
  }
}

class LinkedInProvider extends BaseSocialProvider {
  readonly name = 'linkedin' as MediaSource;
  readonly displayName = 'LinkedIn';

  async fetchPosts(): Promise<SocialMediaPost[]> {
    return [];
  }

  normalizePost(raw: unknown): SocialMediaPost {
    return raw as SocialMediaPost;
  }
}

export class SocialProviderRegistry {
  private providers: Map<MediaSource, SocialProvider> = new Map();

  constructor() {
    this.register(new InstagramProvider());
    this.register(new FacebookProvider());
    this.register(new TikTokProvider());
    this.register(new TwitterProvider());
    this.register(new LinkedInProvider());
  }

  register(provider: SocialProvider): void {
    this.providers.set(provider.name, provider);
  }

  get(name: MediaSource): SocialProvider | undefined {
    return this.providers.get(name);
  }

  getAll(): SocialProvider[] {
    return Array.from(this.providers.values());
  }

  async syncEvent(eventId: string): Promise<Submission[]> {
    const results: Submission[] = [];
    for (const provider of this.providers.values()) {
      if (await provider.isConfigured(eventId)) {
        const posts = await provider.fetchPosts(eventId);
        logger.info(`Synced ${posts.length} posts from ${provider.displayName}`, { eventId });
      }
    }
    return results;
  }
}

export const socialProviderRegistry = new SocialProviderRegistry();
