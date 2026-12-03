import crypto from 'crypto';
import type { ZodSchema } from 'zod';
import { env } from '../config/env.js';

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const FALLBACK_MODEL = 'llama-3.1-8b-instant';
const TIMEOUT_MS = 15000;
const CACHE_TTL_MS = 5 * 60 * 1000;
const RATE_WINDOW_MS = 60 * 1000;
const MAX_REQ_PER_MIN = 20;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const responseCache = new Map<string, CacheEntry<unknown>>();
const studentRateMap = new Map<string, number[]>();

function checkStudentRateLimit(studentId: string): boolean {
  const now = Date.now();
  const timestamps = (studentRateMap.get(studentId) ?? []).filter(
    (t) => now - t < RATE_WINDOW_MS
  );
  if (timestamps.length >= MAX_REQ_PER_MIN) {
    return false;
  }
  timestamps.push(now);
  studentRateMap.set(studentId, timestamps);
  return true;
}

async function fetchGroqCompletion(
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<{ ok: boolean; status: number; content?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        response_format: { type: 'json_object' },
        temperature: 0.3,
        max_tokens: 1400,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return { ok: false, status: res.status };
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return {
      ok: true,
      status: res.status,
      content: json.choices?.[0]?.message?.content,
    };
  } catch {
    return { ok: false, status: 0 };
  } finally {
    clearTimeout(timer);
  }
}

export async function callStructuredLLM<T>(options: {
  studentId: string;
  cacheKey?: string;
  systemPrompt: string;
  userPrompt: string;
  schema: ZodSchema<T>;
  fallback: () => T;
}): Promise<{ data: T; ai_powered: boolean; model_used: string | null }> {
  if (!env.GROQ_API_KEY) {
    return { data: options.fallback(), ai_powered: false, model_used: null };
  }

  if (options.cacheKey) {
    const fullKey = crypto
      .createHash('sha256')
      .update(`${options.studentId}:${options.cacheKey}`)
      .digest('hex');
    const cached = responseCache.get(fullKey);
    if (cached && cached.expiresAt > Date.now()) {
      return {
        data: cached.value as T,
        ai_powered: true,
        model_used: env.GROQ_MODEL,
      };
    }
  }

  if (!checkStudentRateLimit(options.studentId)) {
    return { data: options.fallback(), ai_powered: false, model_used: null };
  }

  let currentModel = env.GROQ_MODEL || 'llama-3.3-70b-versatile';
  let promptToSend = options.userPrompt;

  for (let attempt = 0; attempt < 2; attempt++) {
    let result = await fetchGroqCompletion(
      currentModel,
      options.systemPrompt,
      promptToSend
    );

    // Rate-limit fallback to 8B instant model
    if (!result.ok && result.status === 429 && currentModel !== FALLBACK_MODEL) {
      currentModel = FALLBACK_MODEL;
      result = await fetchGroqCompletion(
        currentModel,
        options.systemPrompt,
        promptToSend
      );
    }

    if (!result.ok || !result.content) {
      continue;
    }

    try {
      const parsedJson = JSON.parse(result.content);
      const validated = options.schema.safeParse(parsedJson);
      if (validated.success) {
        if (options.cacheKey) {
          const fullKey = crypto
            .createHash('sha256')
            .update(`${options.studentId}:${options.cacheKey}`)
            .digest('hex');
          responseCache.set(fullKey, {
            value: validated.data,
            expiresAt: Date.now() + CACHE_TTL_MS,
          });
        }
        return { data: validated.data, ai_powered: true, model_used: currentModel };
      }

      // Retry once with validation error feedback
      promptToSend = `${options.userPrompt}\n\nPrevious JSON failed schema validation: ${JSON.stringify(
        validated.error.flatten().fieldErrors
      )}. Return ONLY valid JSON matching the schema.`;
    } catch {
      promptToSend = `${options.userPrompt}\n\nPrevious output was not valid JSON. Return ONLY valid JSON.`;
    }
  }

  return { data: options.fallback(), ai_powered: false, model_used: null };
}
