import type { ApiRequest, ApiResponse } from '../_lib/types.ts';
import { callGemini } from '../_lib/gemini.ts';
import { checkRateLimit, getClientIp } from '../_lib/rateLimit.ts';
import { sanitizeTextInput } from '../_lib/validation.ts';

const ROADMAP_SYSTEM_PROMPT = `You are PathBridge AI's preparation coach.
Generate realistic, deadline-aware guidance for missing skills only.
Rules:
1. Never promise selection or guarantee qualification.
2. Tailor advice to the student's current level, missing skills, daily study minutes, and remaining days.
3. Return strict JSON:
{
  "motivationalSummary": string,
  "practicalTips": string[],
  "recommendedMiniProjectIdea": {
    "title": string,
    "description": string,
    "deliverables": string[]
  },
  "estimationDisclaimer": string
}`;

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rl = checkRateLimit(`roadmap:${getClientIp(req.headers)}`, 20, 60_000);
  if (!rl.allowed) {
    return res.status(429).json({ error: 'Rate limit exceeded. Try again shortly.' });
  }

  const body = (req.body ?? {}) as {
    opportunityTitle?: string;
    missingSkills?: string[];
    currentSkills?: string[];
    dailyMinutes?: number;
    remainingDays?: number;
    language?: string;
  };

  const title = sanitizeTextInput(body.opportunityTitle, 200);
  if (!title) {
    return res.status(400).json({ error: 'opportunityTitle is required.' });
  }

  const prompt = `
Opportunity: ${title}
Student current skills: ${(body.currentSkills ?? []).join(', ') || 'Beginner'}
Missing skills to learn: ${(body.missingSkills ?? []).join(', ') || 'None specified'}
Daily available study time: ${Number(body.dailyMinutes ?? 60)} minutes
Remaining days until deadline: ${Number(body.remainingDays ?? 14)} days
Preferred language code: ${sanitizeTextInput(body.language ?? 'en', 5)}
`;

  const aiResult = await callGemini({
    systemInstruction: ROADMAP_SYSTEM_PROMPT,
    parts: [{ text: prompt }],
    jsonMode: true,
    temperature: 0.3,
  });

  if (!aiResult.ok) {
    return res.status(aiResult.status).json({ error: aiResult.error, configured: aiResult.configured });
  }

  try {
    return res.status(200).json({ ok: true, guidance: JSON.parse(aiResult.text) });
  } catch {
    return res.status(502).json({ error: 'Invalid JSON returned by Gemini.' });
  }
}
