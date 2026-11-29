interface GeminiPart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
}

interface CallGeminiOptions {
  systemInstruction: string;
  parts: GeminiPart[];
  jsonMode?: boolean;
  temperature?: number;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10);
}

export async function callGemini({
  systemInstruction,
  parts,
  jsonMode = false,
  temperature = 0.2,
}: CallGeminiOptions): Promise<{ ok: true; text: string } | { ok: false; status: number; error: string; configured: boolean }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      configured: false,
      error: 'GEMINI_API_KEY is not configured on the server. Add it to .env to enable live Gemini AI.',
    };
  }

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const payload: Record<string, unknown> = {
    system_instruction: { parts: [{ text: systemInstruction }] },
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature,
      ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
    },
  };

  let lastError = 'Gemini API request failed';
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errText = await response.text();
        lastError = `Gemini API error (${response.status}): ${errText.slice(0, 240)}`;
        if (response.status >= 500 && attempt === 0) continue;
        return { ok: false, status: response.status, configured: true, error: lastError };
      }

      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim();
      if (!text) {
        return { ok: false, status: 502, configured: true, error: 'Gemini returned an empty response.' };
      }
      return { ok: true, text };
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Network error calling Gemini';
    }
  }

  return { ok: false, status: 502, configured: true, error: lastError };
}
