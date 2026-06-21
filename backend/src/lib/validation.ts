import sanitizeHtml from 'sanitize-html';
import { ContentType } from '../types/index.js';

const ALLOWED_MIME_TYPES: Record<ContentType, string[]> = {
  text: ['text/plain'],
  image: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  video: ['video/mp4', 'video/webm', 'video/quicktime'],
  gif: ['image/gif'],
  audio: ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4'],
  document: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  mixed: ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'text/plain'],
};

const BLOCKED_EXTENSIONS = ['.exe', '.bat', '.cmd', '.sh', '.ps1', '.dll', '.scr', '.vbs', '.js', '.html', '.htm'];

export function sanitizeText(input: string): string {
  return sanitizeHtml(input, {
    allowedTags: [],
    allowedAttributes: {},
  }).trim();
}

export function validateFile(mimetype: string, originalname: string, maxSizeMb: number, fileSize: number): { valid: boolean; error?: string } {
  const ext = originalname.toLowerCase().slice(originalname.lastIndexOf('.'));
  if (BLOCKED_EXTENSIONS.includes(ext)) {
    return { valid: false, error: 'File type not allowed' };
  }

  if (fileSize > maxSizeMb * 1024 * 1024) {
    return { valid: false, error: `File exceeds maximum size of ${maxSizeMb}MB` };
  }

  const allAllowed = Object.values(ALLOWED_MIME_TYPES).flat();
  if (!allAllowed.includes(mimetype)) {
    return { valid: false, error: 'Unsupported file type' };
  }

  return { valid: true };
}

export function detectContentType(mimetype: string): ContentType {
  if (mimetype.startsWith('image/gif')) return 'gif';
  if (mimetype.startsWith('image/')) return 'image';
  if (mimetype.startsWith('video/')) return 'video';
  if (mimetype.startsWith('audio/')) return 'audio';
  if (mimetype.startsWith('application/pdf') || mimetype.includes('document')) return 'document';
  return 'text';
}

export function runModerationRules(
  text: string | undefined,
  rules: Record<string, unknown>
): { passed: boolean; violations: string[] } {
  const violations: string[] = [];
  const blockedWords = (rules.blockedWords as string[]) || [];
  const maxLength = (rules.maxTextLength as number) || 2000;

  if (text) {
    if (text.length > maxLength) {
      violations.push('Text exceeds maximum length');
    }
    const lowerText = text.toLowerCase();
    for (const word of blockedWords) {
      if (lowerText.includes(word.toLowerCase())) {
        violations.push(`Contains blocked word: ${word}`);
      }
    }
  }

  return { passed: violations.length === 0, violations };
}

// Placeholder for future AI moderation integration
export interface ModerationProvider {
  name: string;
  moderate(content: { text?: string; mediaUrls?: string[] }): Promise<{ passed: boolean; violations: string[]; score?: number }>;
}

export class RuleBasedModerationProvider implements ModerationProvider {
  name = 'rule-based';

  async moderate(content: { text?: string; mediaUrls?: string[] }, rules: Record<string, unknown> = {}): Promise<{ passed: boolean; violations: string[]; score?: number }> {
    const result = runModerationRules(content.text, rules);
    return { ...result, score: result.passed ? 1 : 0 };
  }
}

export const moderationProvider = new RuleBasedModerationProvider();
