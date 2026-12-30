import 'server-only';
import { env } from '../env';
import { settings } from '../settings';
/** Muse AI is open only when a key exists and the owner has set a monthly budget. */
export const aiOpen = async () => !!env.aiKey && (await settings()).ai.monthlyBudgetUsd > 0;
