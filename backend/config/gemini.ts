import { GoogleGenAI } from '@google/genai';

export const DEFAULT_GEMINI_PRIMARY_MODEL = 'gemini-4-hydrogen';
export const DEFAULT_GEMINI_FALLBACK_MODEL = 'gemini-3.5-flash-lite';

export const GEMINI_TEXT_MODEL = DEFAULT_GEMINI_PRIMARY_MODEL;
export const GEMINI_FALLBACK_MODEL = DEFAULT_GEMINI_FALLBACK_MODEL;

const BLOCKED_DEPRECATED_MODELS = new Set([
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-pro',
  'gemini-2.0-flash',
  'gemini-2.0-pro',
  'gemini-2.0-flash-thinking',
]);

function normalizeConfiguredModel(raw: string | undefined, fallback: string): string {
  const cleaned = (raw || '').trim();
  if (!cleaned || BLOCKED_DEPRECATED_MODELS.has(cleaned.toLowerCase())) {
    return fallback;
  }
  return cleaned;
}

export function getGeminiPrimaryModel(): string {
  return normalizeConfiguredModel(process.env.GEMINI_PRIMARY_MODEL, DEFAULT_GEMINI_PRIMARY_MODEL);
}

export function getGeminiFallbackModel(): string {
  return normalizeConfiguredModel(process.env.GEMINI_FALLBACK_MODEL, DEFAULT_GEMINI_FALLBACK_MODEL);
}

function getTrimmedApiKey(): string {
  const raw = process.env.GEMINI_API_KEY;
  if (!raw) return '';
  let trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function isGeminiConfigured(): boolean {
  return getTrimmedApiKey().length > 0;
}

let cachedClient: GoogleGenAI | null = null;
let cachedKeyLength = -1;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = getTrimmedApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!cachedClient || cachedKeyLength !== apiKey.length) {
    cachedKeyLength = apiKey.length;
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
        // Disable slow 5-attempt SDK retry loop so our bounded retry + model failover controls latency.
        retryOptions: { attempts: 1 },
        timeout: 25000,
      },
    });
  }
  return cachedClient;
}

export interface ClassifiedGeminiError {
  status: number;
  code:
    | 'API_KEY_INVALID'
    | 'UNAUTHORIZED'
    | 'PERMISSION_DENIED'
    | 'BAD_REQUEST'
    | 'MODEL_NOT_FOUND'
    | 'RATE_LIMIT_DAILY'
    | 'RATE_LIMIT_EXCEEDED'
    | 'HIGH_DEMAND'
    | 'SERVER_ERROR'
    | 'NETWORK_ERROR'
    | 'NOT_CONFIGURED';
  retryable: boolean;
  tryFallbackModel: boolean;
  isAuthError: boolean;
  cooldownMs: number;
  httpStatusForClient: number;
  summary: string;
  userMessage: string;
  aiGuruFallbackNotice: string;
}

export function classifyGeminiError(err: unknown): ClassifiedGeminiError {
  const raw = err instanceof Error ? err.message : String(err || '');
  const lower = raw.toLowerCase();
  const explicitStatus =
    typeof (err as { status?: unknown })?.status === 'number'
      ? Number((err as { status?: number }).status)
      : typeof (err as { statusCode?: unknown })?.statusCode === 'number'
      ? Number((err as { statusCode?: number }).statusCode)
      : null;
  const regexStatus = raw.match(/\b(400|401|403|404|408|429|500|502|503|504)\b/);
  const status = explicitStatus ?? (regexStatus ? Number(regexStatus[1]) : 0);

  if (lower.includes('not configured on the server')) {
    return {
      status: 0,
      code: 'NOT_CONFIGURED',
      retryable: false,
      tryFallbackModel: false,
      isAuthError: true,
      cooldownMs: 0,
      httpStatusForClient: 503,
      summary: 'NOT_CONFIGURED',
      userMessage: 'AI drafting is not configured right now. Please use Insert Standard Template instead.',
      aiGuruFallbackNotice: 'AI service is not configured. Showing direct results from the Bhoomi database.',
    };
  }

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key')
  ) {
    return {
      status: status || 400,
      code: 'API_KEY_INVALID',
      retryable: false,
      tryFallbackModel: false,
      isAuthError: true,
      cooldownMs: 0,
      httpStatusForClient: 401,
      summary: `HTTP ${status || 400} (API_KEY_INVALID)`,
      userMessage: 'AI service authentication failed. Please check the configured Gemini API key in Settings > Secrets, or use Insert Standard Template.',
      aiGuruFallbackNotice: 'AI service API key is invalid or rejected. Showing direct results from the Bhoomi database.',
    };
  }

  if (status === 401) {
    return {
      status: 401,
      code: 'UNAUTHORIZED',
      retryable: false,
      tryFallbackModel: false,
      isAuthError: true,
      cooldownMs: 0,
      httpStatusForClient: 401,
      summary: 'HTTP 401 (UNAUTHORIZED)',
      userMessage: 'AI service authentication failed. Please verify the Gemini API key in Settings > Secrets, or use Insert Standard Template.',
      aiGuruFallbackNotice: 'AI service authentication failed. Showing direct results from the Bhoomi database.',
    };
  }

  if (status === 403 || lower.includes('permission_denied')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      retryable: false,
      tryFallbackModel: false,
      isAuthError: true,
      cooldownMs: 0,
      httpStatusForClient: 403,
      summary: 'HTTP 403 (PERMISSION_DENIED)',
      userMessage: 'AI service access was denied for the current API key. Please check Settings > Secrets, or use Insert Standard Template.',
      aiGuruFallbackNotice: 'AI service access was denied. Showing direct results from the Bhoomi database.',
    };
  }

  if (status === 404 || lower.includes('not_found') || lower.includes('is not found')) {
    return {
      status: 404,
      code: 'MODEL_NOT_FOUND',
      retryable: false,
      tryFallbackModel: true,
      isAuthError: false,
      cooldownMs: 30 * 60 * 1000,
      httpStatusForClient: 502,
      summary: 'HTTP 404 (MODEL_NOT_FOUND)',
      userMessage: 'The configured AI model is currently unavailable. Please try again or use Insert Standard Template.',
      aiGuruFallbackNotice: 'AI service is temporarily unavailable. Showing direct results from the Bhoomi database.',
    };
  }

  if (status === 400 || lower.includes('invalid_argument')) {
    return {
      status: 400,
      code: 'BAD_REQUEST',
      retryable: false,
      tryFallbackModel: false,
      isAuthError: false,
      cooldownMs: 0,
      httpStatusForClient: 400,
      summary: 'HTTP 400 (BAD_REQUEST)',
      userMessage: 'Could not process the AI draft request with the provided input. Please use Insert Standard Template.',
      aiGuruFallbackNotice: 'AI service could not process that request. Showing direct results from the Bhoomi database.',
    };
  }

  if (status === 429 || lower.includes('rate limit') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    const isDaily = lower.includes('per day') || lower.includes('free tier');
    return {
      status: 429,
      code: isDaily ? 'RATE_LIMIT_DAILY' : 'RATE_LIMIT_EXCEEDED',
      retryable: false,
      tryFallbackModel: true,
      isAuthError: false,
      cooldownMs: isDaily ? 15 * 60 * 1000 : 30 * 1000,
      httpStatusForClient: 429,
      summary: `HTTP 429 (${isDaily ? 'RATE_LIMIT_DAILY' : 'RATE_LIMIT_EXCEEDED'})`,
      userMessage: 'AI service quota is temporarily reached. Please try again later or click Insert Standard Template.',
      aiGuruFallbackNotice: 'AI service is temporarily at its rate limit. Showing direct results from the Bhoomi database.',
    };
  }

  if (status === 503 || lower.includes('high demand') || lower.includes('unavailable') || lower.includes('overloaded')) {
    return {
      status: 503,
      code: 'HIGH_DEMAND',
      retryable: true,
      tryFallbackModel: true,
      isAuthError: false,
      cooldownMs: 2 * 60 * 1000,
      httpStatusForClient: 503,
      summary: 'HTTP 503 (HIGH_DEMAND)',
      userMessage: 'AI service is temporarily busy. Please try again in a moment or click Insert Standard Template.',
      aiGuruFallbackNotice: 'AI service is temporarily unavailable. Showing direct results from the Bhoomi database.',
    };
  }

  if (status === 500 || status === 502 || status === 504 || status === 408) {
    return {
      status,
      code: 'SERVER_ERROR',
      retryable: true,
      tryFallbackModel: true,
      isAuthError: false,
      cooldownMs: 60 * 1000,
      httpStatusForClient: 502,
      summary: `HTTP ${status} (SERVER_ERROR)`,
      userMessage: 'AI service encountered a temporary error. Please try again or click Insert Standard Template.',
      aiGuruFallbackNotice: 'AI service is temporarily unavailable. Showing direct results from the Bhoomi database.',
    };
  }

  return {
    status: status || 502,
    code: 'NETWORK_ERROR',
    retryable: true,
    tryFallbackModel: true,
    isAuthError: false,
    cooldownMs: 30 * 1000,
    httpStatusForClient: 502,
    summary: status ? `HTTP ${status} (NETWORK_ERROR)` : 'NETWORK_ERROR',
    userMessage: 'Unable to reach AI service right now. Please click Insert Standard Template to continue.',
    aiGuruFallbackNotice: 'AI service is temporarily unavailable. Showing direct results from the Bhoomi database.',
  };
}

export function sanitizeGeminiError(err: unknown): string {
  return classifyGeminiError(err).summary;
}

const modelCooldownUntil = new Map<string, number>();

export function clearGeminiModelCooldowns(): void {
  modelCooldownUntil.clear();
}

function isModelInCooldown(model: string): boolean {
  const until = modelCooldownUntil.get(model);
  if (!until) return false;
  if (Date.now() >= until) {
    modelCooldownUntil.delete(model);
    return false;
  }
  return true;
}

function markModelCooldown(model: string, cooldownMs: number): void {
  if (cooldownMs > 0) {
    modelCooldownUntil.set(model, Date.now() + cooldownMs);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface NonStreamingInteractionParams {
  input: unknown;
  system_instruction?: string;
  store?: boolean;
  generation_config?: Record<string, unknown>;
  response_format?: Record<string, unknown>;
  stream?: false;
}

export interface NonStreamingInteractionResult {
  id?: string;
  output_text?: string;
  [key: string]: unknown;
}

export async function createGeminiInteractionWithFallback(options: {
  params: NonStreamingInteractionParams;
  preferFastModel?: boolean;
  maxRetries?: number;
  label?: string;
}): Promise<{ interaction: NonStreamingInteractionResult; modelUsed: string; usedFallbackModel: boolean }> {
  const primary = getGeminiPrimaryModel();
  const fallback = getGeminiFallbackModel();
  const rawOrder = options.preferFastModel ? [fallback, primary] : [primary, fallback];
  const candidateModels = Array.from(new Set(rawOrder));
  const maxRetries = Math.min(Math.max(options.maxRetries ?? 3, 1), 3);
  const label = options.label || 'Gemini';

  const ai = getGeminiClient();

  // Prefer models not currently in cooldown; if every model is in cooldown, still try them in order once.
  const activeModels = candidateModels.filter((m) => !isModelInCooldown(m));
  const orderedToTry = activeModels.length > 0 ? activeModels : candidateModels;

  let lastError: unknown = null;

  for (let mIdx = 0; mIdx < orderedToTry.length; mIdx++) {
    const model = orderedToTry[mIdx];
    const hasNextModel = mIdx < orderedToTry.length - 1;
    // Cap retries to maxRetries (default 3) with exponential backoff on 503/transient errors
    const attemptsForModel = activeModels.length === 0 ? 1 : maxRetries;

    for (let attempt = 1; attempt <= attemptsForModel; attempt++) {
      try {
        const reqParams = {
          ...options.params,
          model,
          stream: false as const,
        };
        const interaction = (await ai.interactions.create(
          reqParams as unknown as Parameters<GoogleGenAI['interactions']['create']>[0],
          { retries: { strategy: 'none' } } as unknown as Parameters<GoogleGenAI['interactions']['create']>[1]
        )) as unknown as NonStreamingInteractionResult;
        return {
          interaction,
          modelUsed: model,
          usedFallbackModel: model !== primary,
        };
      } catch (err) {
        lastError = err;
        const info = classifyGeminiError(err);

        // Never retry invalid API keys or permanent auth errors, and do not switch models on auth errors.
        if (info.isAuthError || !info.tryFallbackModel) {
          console.warn(`[${label}] ${model} failed (${info.summary}) — not retrying.`);
          throw err;
        }

        if (info.retryable && attempt < attemptsForModel) {
          // Exponential backoff: 400ms, 900ms (+ small jitter)
          const backoffMs = Math.round(400 * Math.pow(2, attempt - 1) + Math.random() * 150);
          console.warn(
            `[${label}] ${model} attempt ${attempt}/${attemptsForModel} failed (${info.summary}); retrying in ${backoffMs}ms.`
          );
          await sleep(backoffMs);
          continue;
        }

        markModelCooldown(model, info.cooldownMs);
        if (hasNextModel) {
          console.warn(
            `[${label}] ${model} unavailable (${info.summary}); switching to fallback model ${orderedToTry[mIdx + 1]}.`
          );
        } else {
          console.warn(`[${label}] ${model} unavailable (${info.summary}); no further Gemini models left.`);
        }
        break;
      }
    }
  }

  throw lastError ?? new Error('Gemini request failed.');
}
