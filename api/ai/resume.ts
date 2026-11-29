import type { ApiRequest, ApiResponse } from '../_lib/types.ts';
import { callGemini } from '../_lib/gemini.ts';
import { checkRateLimit, getClientIp } from '../_lib/rateLimit.ts';
import { sanitizeTextInput } from '../_lib/validation.ts';

const RESUME_SYSTEM_PROMPT = `You are PathBridge AI's honest resume writing assistant.
CRITICAL RULES:
1. NEVER invent qualifications, jobs, degrees, metrics, or skills the student does not have.
2. Only improve phrasing, clarity, action verbs, and relevance to the target opportunity based strictly on the facts provided.
3. Return strict JSON:
{
  "improvedSummary": string,
  "bulletSuggestions": string[],
  "tailoringNotes": string[]
}`;

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rl = checkRateLimit(`resume:${getClientIp(req.headers)}`, 20, 60_000);
  if (!rl.allowed) {
    return res.status(429).json({ error: 'Rate limit exceeded.' });
  }

  const body = (req.body ?? {}) as {
    summary?: string;
    projects?: Array<{ title: string; description: string }>;
    skills?: string[];
    targetOpportunity?: string;
  };

  const prompt = `
Target Opportunity: ${sanitizeTextInput(body.targetOpportunity ?? 'General Student Opportunity', 200)}
Student Skills: ${(body.skills ?? []).join(', ')}
Current Summary: ${sanitizeTextInput(body.summary ?? '', 1000)}
Projects: ${JSON.stringify((body.projects ?? []).slice(0, 6))}
`;

  const aiResult = await callGemini({
    systemInstruction: RESUME_SYSTEM_PROMPT,
    parts: [{ text: prompt }],
    jsonMode: true,
    temperature: 0.25,
  });

  if (!aiResult.ok) {
    return res.status(aiResult.status).json({ error: aiResult.error, configured: aiResult.configured });
  }

  try {
    return res.status(200).json({ ok: true, suggestions: JSON.parse(aiResult.text) });
  } catch {
    return res.status(502).json({ error: 'Invalid JSON returned by Gemini.' });
  }
}
