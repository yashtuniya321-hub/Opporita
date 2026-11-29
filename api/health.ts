import type { ApiRequest, ApiResponse } from './_lib/types.ts';
import { isGeminiConfigured } from './_lib/gemini.ts';
import { isSupabaseAdminConfigured } from './_lib/supabaseAdmin.ts';

export default async function handler(_req: ApiRequest, res: ApiResponse) {
  res.status(200).json({
    ok: true,
    service: 'PathBridge AI API',
    geminiConfigured: isGeminiConfigured(),
    supabaseAdminConfigured: isSupabaseAdminConfigured(),
    timestamp: new Date().toISOString(),
  });
}
