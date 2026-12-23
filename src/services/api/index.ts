import { mockRepositories } from './mock/mockRepos';
import type { AppRepositories } from './types';

/**
 * Active repository provider.
 * Currently uses local mock repositories with localStorage persistence (no Appwrite API).
 * To integrate Appwrite later, create `src/services/api/appwrite/` implementing
 * `AppRepositories` and swap the export below — zero UI changes needed.
 */
export const api: AppRepositories = mockRepositories;
