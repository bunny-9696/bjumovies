/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MediaEntry, CategoryType } from '../types';

export const CATEGORIES: CategoryType[] = [
  'Movies',
  'Series',
  'Hollywood',
  'Bollywood',
  'Computer-Tech',
  'PC-Apps',
  'Android-Apps'
];

export const CATEGORY_DESCRIPTIONS: Record<CategoryType, string> = {
  'Movies': 'Feature-length cinematic sci-fi adventures and cyberpunk thrillers.',
  'Series': 'Multi-episode high-impact sagas exploring the cyberspace frontier.',
  'Hollywood': 'High-budget western cinematic masterpieces and futuristic action.',
  'Bollywood': 'Epic futuristic stories with rich culture, technological revolutions, and cyberpunk drama.',
  'Computer-Tech': 'Underground documentation, hacking lectures, and deep hardware architecture guides.',
  'PC-Apps': 'Powerful system utilities, secure terminal tools, and cyberpunk PC software.',
  'Android-Apps': 'Mobile neural interfaces, holographic sync apps, and neon mobile decrypters.'
};

const DEFAULT_MEDIA_ENTRIES: MediaEntry[] = [];

// Memory storage fallback for environments where localStorage is blocked (such as sandboxed cross-origin iframes)
const memoryStorage: Record<string, string> = {};

const safeStorage = {
  getItem(key: string): string | null {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return localStorage.getItem(key);
      }
    } catch (e) {
      console.warn("Storage warning: Access to localStorage is blocked. Falling back to memory storage.", e);
    }
    return memoryStorage[key] || null;
  },
  setItem(key: string, value: string): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(key, value);
        return;
      }
    } catch (e) {
      console.warn("Storage warning: Access to localStorage is blocked. Falling back to memory storage.", e);
    }
    memoryStorage[key] = value;
  }
};

// Helper to load/save custom entries in localStorage
export function getMediaEntries(): MediaEntry[] {
  const stored = safeStorage.getItem('bju_verse_media');
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      console.error(e);
    }
  }
  // If not set, initialize with default
  safeStorage.setItem('bju_verse_media', JSON.stringify(DEFAULT_MEDIA_ENTRIES));
  return DEFAULT_MEDIA_ENTRIES;
}

export function saveMediaEntries(entries: MediaEntry[]) {
  safeStorage.setItem('bju_verse_media', JSON.stringify(entries));
}

export function addMediaEntry(entry: MediaEntry) {
  const current = getMediaEntries();
  current.unshift(entry); // Newest on top
  saveMediaEntries(current);
}

export function deleteMediaEntry(id: string) {
  const current = getMediaEntries();
  const filtered = current.filter(item => item.id !== id);
  saveMediaEntries(filtered);
}

// User-authored Comments local system
export interface Comment {
  id: string;
  mediaId: string;
  userName: string;
  text: string;
  timestamp: string;
}

export function getComments(mediaId: string): Comment[] {
  const stored = safeStorage.getItem(`bju_comments_${mediaId}`);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return [];
    }
  }
  
  // Dummy starting reviews
  const defaults: Comment[] = [
    {
      id: 'c1',
      mediaId,
      userName: 'Kenshiro_C90',
      text: 'Visual fidelity is stunning! Standard 60fps loads immediately on my rig.',
      timestamp: '2 hours ago'
    },
    {
      id: 'c2',
      mediaId,
      userName: 'cyber_romance',
      text: 'Absolutely insane. Playback speeds work flawlessly.',
      timestamp: 'Yesterday'
    }
  ];
  return defaults;
}

export function addComment(comment: Comment) {
  const current = getComments(comment.mediaId);
  current.unshift(comment);
  safeStorage.setItem(`bju_comments_${comment.mediaId}`, JSON.stringify(current));
}

// Security Passcode Auth - Cyber style
export const ADMIN_PASSCODE = 'bunny@96.96'; // Secure custom passcode requested by operator
