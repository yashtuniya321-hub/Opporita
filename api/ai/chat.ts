import type { ApiRequest, ApiResponse } from '../_lib/types.ts';
import { callGemini } from '../_lib/gemini.ts';
import { checkRateLimit, getClientIp } from '../_lib/rateLimit.ts';
import { sanitizeTextInput } from '../_lib/validation.ts';

const CHAT_SYSTEM_PROMPT = `You are PathAI, the helpful, grounded student career assistant on PathBridge AI.
CRITICAL RULES:
1. NEVER invent scholarships, internships, deadlines, URLs, or selection results.
2. Only cite opportunities and deadlines present in the PROVIDED_VERIFIED_RECORDS context. If asked about something not in the context, state clearly that you do not have verified database records for it and suggest searching or scanning the official notice.
3. Only use the student's profile details if profileContext is provided (meaning consent was granted).
4. Respond in the requested language: English ('en'), Hindi ('hi'), or Marathi ('mr').
5. Be concise, practical, encouraging, and transparent about eligibility uncertainty.`;

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rl = checkRateLimit(`chat:${getClientIp(req.headers)}`, 25, 60_000);
  if (!rl.allowed) {
    return res.status(429).json({ error: 'Rate limit exceeded. Please wait before sending more messages.' });
  }

  const body = (req.body ?? {}) as {
    message?: string;
    language?: 'en' | 'hi' | 'mr';
    profileContext?: unknown;
    verifiedOpportunities?: unknown[];
    history?: Array<{ role: string; content: string }>;
  };

  const message = sanitizeTextInput(body.message, 4000);
  if (!message) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  const lang = body.language === 'hi' || body.language === 'mr' ? body.language : 'en';
  const contextText = [
    `Requested Language: ${lang}`,
    body.profileContext ? `Consented Student Profile:\n${JSON.stringify(body.profileContext).slice(0, 2000)}` : 'Student Profile: Not shared (no consent).',
    `PROVIDED_VERIFIED_RECORDS:\n${JSON.stringify((body.verifiedOpportunities ?? []).slice(0, 12)).slice(0, 6000)}`,
    body.history?.length
      ? `Recent Conversation:\n${body.history
          .slice(-6)
          .map((m) => `${m.role}: ${sanitizeTextInput(m.content, 500)}`)
          .join('\n')}`
      : '',
    `Student Question: ${message}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const aiResult = await callGemini({
    systemInstruction: CHAT_SYSTEM_PROMPT,
    parts: [{ text: contextText }],
    jsonMode: false,
    temperature: 0.3,
  });

  if (!aiResult.ok) {
    return res.status(aiResult.status).json({ error: aiResult.error, configured: aiResult.configured });
  }

  return res.status(200).json({ ok: true, reply: aiResult.text });
}
