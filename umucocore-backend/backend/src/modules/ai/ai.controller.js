import { env } from '../../config/env.js';
import { asyncHandler, ok } from '../../utils/http.js';
import { AppError } from '../../utils/errors.js';
import { descriptionPrompt, modelPrompt, parseModel, parsePlan, planPrompt } from './ai.prompts.js';

const TIMEOUT_MS = 45_000;

const notConfigured = () =>
  new AppError(503, 'AI_NOT_CONFIGURED', 'The AI assistant is not available right now. The rest of the toolkit still works.');
const aiFailed = (msg = 'The AI assistant could not answer. Please try again.') => new AppError(502, 'AI_FAILED', msg);

/** Calls Gemini server-side; the key is sent in a header, never in a URL or to the app. */
async function callGemini(prompt, { json }) {
  if (!env.GEMINI_API_KEY) throw notConfigured();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent`;
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: json ? { temperature: 0.6, responseMimeType: 'application/json' } : { temperature: 0.7, maxOutputTokens: 300 },
      }),
    });
  } catch (err) {
    throw aiFailed(err?.name === 'TimeoutError' ? 'The AI assistant took too long. Please try again.' : undefined);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) {
    console.warn('Gemini error', res.status, body.error?.message);
    throw aiFailed();
  }
  const out = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim();
  if (!out) throw aiFailed();
  return out;
}

const parsed = (fn, raw) => {
  try {
    return fn(raw);
  } catch {
    throw aiFailed('The AI answer could not be read. Please try again.');
  }
};

export const businessPlan = asyncHandler(async (req, res) => {
  ok(res, parsed(parsePlan, await callGemini(planPrompt(req.body), { json: true })));
});

export const businessModel = asyncHandler(async (req, res) => {
  ok(res, parsed(parseModel, await callGemini(modelPrompt(req.body), { json: true })));
});

export const businessDescription = asyncHandler(async (req, res) => {
  const text = await callGemini(descriptionPrompt(req.body), { json: false });
  ok(res, { description: text.slice(0, 1000) });
});
