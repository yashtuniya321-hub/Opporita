import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Search, ShieldCheck, Users, XCircle } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { LANGUAGE_LABELS } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/radix';
import { VerificationBadge } from '@/components/shared/StatusBadges';
import type { MentorProfile } from '@/types/domain';

export function MentorshipPage() {
  const { mentors, mentorshipRequests, createMentorshipRequest, respondMentorshipRequest, activeRole } = useApp();

  const [expertiseFilter, setExpertiseFilter] = useState('');
  const [langFilter, setLangFilter] = useState('all');
  const [selectedMentor, setSelectedMentor] = useState<MentorProfile | null>(null);
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');
  const [slotLabel, setSlotLabel] = useState('');
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});

  // Only show verified mentors publicly in student directory (mentor/admin can see pending)
  const visibleMentors = useMemo(() => {
    return mentors.filter((m) => {
      if (activeRole === 'student' && m.verificationStatus !== 'verified') return false;
      if (
        expertiseFilter.trim() &&
        !m.expertise.some((e) => e.toLowerCase().includes(expertiseFilter.trim().toLowerCase())) &&
        !m.fullName.toLowerCase().includes(expertiseFilter.trim().toLowerCase())
      ) {
        return false;
      }
      if (langFilter !== 'all' && !m.languages.includes(langFilter as 'en' | 'hi' | 'mr')) return false;
      return true;
    });
  }, [mentors, activeRole, expertiseFilter, langFilter]);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMentor) return;
    await createMentorshipRequest({
      mentorId: selectedMentor.userId,
      mentorName: selectedMentor.fullName,
      topic,
      message,
      slotLabel: slotLabel || 'Flexible availability',
    });
    setSelectedMentor(null);
    setTopic('');
    setMessage('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Users className="h-6 w-6 text-primary" /> Verified Mentorship Network
        </h1>
        <p className="text-sm text-muted-foreground">
          Connect with verified mentors for application reviews, portfolio feedback, and career clarity.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            aria-label="Filter mentors by expertise or name"
            value={expertiseFilter}
            onChange={(e) => setExpertiseFilter(e.target.value)}
            placeholder="Filter by expertise (e.g. React, Scholarships, GitHub)..."
            className="pl-9"
          />
        </div>
        <select
          aria-label="Filter mentors by language"
          value={langFilter}
          onChange={(e) => setLangFilter(e.target.value)}
          className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
        >
          <option value="all">All Languages</option>
          <option value="en">English</option>
          <option value="hi">Hindi</option>
          <option value="mr">Marathi</option>
        </select>
      </div>

      {/* Mentor Directory */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleMentors.map((mentor) => (
          <Card key={mentor.userId} className="flex flex-col justify-between">
            <CardHeader className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <VerificationBadge status={mentor.verificationStatus} />
                <span className="text-xs text-muted-foreground">
                  {mentor.languages.map((l) => LANGUAGE_LABELS[l]).join(' · ')}
                </span>
              </div>
              <div>
                <CardTitle className="text-base">{mentor.fullName}</CardTitle>
                <CardDescription className="text-xs mt-0.5">{mentor.headline}</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground leading-relaxed">{mentor.bio}</p>
                <div className="flex flex-wrap gap-1.5">
                  {mentor.expertise.map((exp) => (
                    <Badge key={exp} variant="muted">{exp}</Badge>
                  ))}
                </div>
                <div className="space-y-1 text-xs">
                  <div className="font-semibold flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-accent" /> Open Slots
                  </div>
                  {mentor.availability.map((slot) => (
                    <div key={slot.id} className="text-muted-foreground">
                      • {slot.dayLabel} · {slot.timeRange} ({slot.timezone})
                    </div>
                  ))}
                </div>
              </div>

              <Button
                size="sm"
                className="w-full mt-2"
                disabled={mentor.verificationStatus !== 'verified'}
                onClick={() => {
                  setSelectedMentor(mentor);
                  setSlotLabel(
                    mentor.availability[0]
                      ? `${mentor.availability[0].dayLabel} · ${mentor.availability[0].timeRange}`
                      : 'Flexible'
                  );
                }}
              >
                {mentor.verificationStatus === 'verified' ? 'Request Application Review' : 'Awaiting Verification'}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Mentorship Requests & Mentor Management Queue */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {activeRole === 'mentor' ? 'Mentor Review Queue & Feedback' : 'My Mentorship Requests & Feedback'}
          </CardTitle>
          <CardDescription>
            {activeRole === 'mentor'
              ? 'Approve or decline student requests and record application review feedback.'
              : 'Track session status and read mentor feedback on your applications.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {mentorshipRequests.length === 0 ? (
            <p className="text-sm text-muted-foreground">No mentorship requests yet.</p>
          ) : (
            mentorshipRequests.map((req) => (
              <div key={req.id} className="rounded-xl border border-border p-4 space-y-2.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold">{req.topic}</div>
                    <div className="text-xs text-muted-foreground">
                      Student: {req.studentName} → Mentor: {req.mentorName} · {req.slotLabel}
                    </div>
                  </div>
                  <Badge
                    variant={
                      req.status === 'approved'
                        ? 'success'
                        : req.status === 'rejected'
                        ? 'danger'
                        : 'warning'
                    }
                    className="capitalize"
                  >
                    {req.status}
                  </Badge>
                </div>

                <p className="text-xs text-muted-foreground">{req.message}</p>

                {req.mentorFeedback && (
                  <div className="rounded-lg bg-blue-50/70 p-2.5 text-xs text-foreground dark:bg-[#0F172A]/30 dark:text-[#BFDBFE]">
                    <strong>Mentor Feedback:</strong> {req.mentorFeedback}
                  </div>
                )}

                {(activeRole === 'mentor' || activeRole === 'admin') && req.status === 'pending' && (
                  <div className="space-y-2 pt-2 border-t border-border">
                    <Input
                      value={feedbackDrafts[req.id] ?? ''}
                      onChange={(e) => setFeedbackDrafts((p) => ({ ...p, [req.id]: e.target.value }))}
                      placeholder="Write review feedback or session preparation note..."
                      className="h-8 text-xs"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="accent"
                        onClick={() => respondMentorshipRequest(req.id, 'approved', feedbackDrafts[req.id])}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Send Feedback
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => respondMentorshipRequest(req.id, 'rejected', feedbackDrafts[req.id])}
                      >
                        <XCircle className="h-3.5 w-3.5" /> Decline
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Request Modal */}
      <Dialog open={Boolean(selectedMentor)} onOpenChange={(o) => !o && setSelectedMentor(null)}>
        {selectedMentor && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
                Request Mentorship — {selectedMentor.fullName}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleRequestSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="m-slot">Preferred Slot</Label>
                <select
                  id="m-slot"
                  value={slotLabel}
                  onChange={(e) => setSlotLabel(e.target.value)}
                  className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  {selectedMentor.availability.map((s) => {
                    const label = `${s.dayLabel} · ${s.timeRange} ${s.timezone}`;
                    return (
                      <option key={s.id} value={label}>
                        {label}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="m-topic">Session Topic</Label>
                <Input
                  id="m-topic"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Review my React mini-project before internship application"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="m-msg">Context &amp; Questions</Label>
                <Textarea
                  id="m-msg"
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share what you've prepared so far and specific feedback needed..."
                />
              </div>
              <Button type="submit" className="w-full">
                Send Mentorship Request
              </Button>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
