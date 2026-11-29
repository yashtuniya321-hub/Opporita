import type { ApiRequest, ApiResponse } from '../_lib/types.ts';
import { verifyAdminFromBearer } from '../_lib/supabaseAdmin.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const auth = await verifyAdminFromBearer(req.headers.authorization);
  if (!auth.ok) {
    return res.status(auth.status).json({ error: auth.error });
  }

  const { userId, adminClient } = auth;
  const body = (req.body ?? {}) as {
    action: string;
    payload?: Record<string, unknown>;
  };

  const payload = body.payload ?? {};

  try {
    switch (body.action) {
      case 'verify_opportunity': {
        const opportunityId = String(payload.opportunityId ?? '');
        const status = String(payload.status ?? 'verified');
        const { error } = await adminClient
          .from('opportunities')
          .update({
            verification_status: status,
            verified_by: userId,
            last_verified_at: new Date().toISOString(),
          })
          .eq('id', opportunityId);
        if (error) throw error;
        await adminClient.from('audit_logs').insert({
          actor_id: userId,
          action: `opportunity_${status}`,
          target_table: 'opportunities',
          target_id: opportunityId,
          metadata: { status },
        });
        return res.status(200).json({ ok: true });
      }

      case 'verify_mentor': {
        const mentorId = String(payload.mentorId ?? '');
        const status = String(payload.status ?? 'verified');
        const { error } = await adminClient
          .from('mentor_profiles')
          .update({
            verification_status: status,
            verified_by: userId,
            verified_at: new Date().toISOString(),
          })
          .eq('user_id', mentorId);
        if (error) throw error;
        await adminClient.from('audit_logs').insert({
          actor_id: userId,
          action: `mentor_${status}`,
          target_table: 'mentor_profiles',
          target_id: mentorId,
          metadata: { status },
        });
        return res.status(200).json({ ok: true });
      }

      case 'resolve_report': {
        const reportId = String(payload.reportId ?? '');
        const status = String(payload.status ?? 'resolved');
        const resolutionNotes = String(payload.resolutionNotes ?? '');
        const { error } = await adminClient
          .from('opportunity_reports')
          .update({ status, reviewed_by: userId, resolution_notes: resolutionNotes })
          .eq('id', reportId);
        if (error) throw error;
        await adminClient.from('audit_logs').insert({
          actor_id: userId,
          action: `report_${status}`,
          target_table: 'opportunity_reports',
          target_id: reportId,
          metadata: { resolutionNotes },
        });
        return res.status(200).json({ ok: true });
      }

      case 'assign_role': {
        const targetUserId = String(payload.targetUserId ?? '');
        const role = String(payload.role ?? 'student');
        if (!['student', 'mentor', 'institution', 'admin'].includes(role)) {
          return res.status(400).json({ error: 'Invalid role' });
        }
        const { error } = await adminClient
          .from('user_roles')
          .upsert({ user_id: targetUserId, role, granted_by: userId }, { onConflict: 'user_id,role' });
        if (error) throw error;
        await adminClient.from('audit_logs').insert({
          actor_id: userId,
          action: 'assign_role',
          target_table: 'user_roles',
          target_id: targetUserId,
          metadata: { role },
        });
        return res.status(200).json({ ok: true });
      }

      default:
        return res.status(400).json({ error: `Unsupported admin action: ${body.action}` });
    }
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Admin operation failed' });
  }
}
