import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  DoorOpen,
  FileCheck2,
  GitBranch,
  Send,
  Sparkles,
} from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';

export function OpportunityJourney() {
  const { savedOpportunityIds, student, roadmaps, applications, opportunities } = useApp();

  const hasDiscovered = savedOpportunityIds.length > 0 || applications.length > 0;
  const hasCheckedEligibility =
    student.onboardingCompleted && student.skills.length > 0 && opportunities.length > 0;
  const hasPreparedDocs =
    Boolean(student.fullName.trim()) &&
    Boolean(student.course.trim()) &&
    student.skills.length >= 2;
  const hasCompletedPrep =
    roadmaps.some((r) => r.tasks.some((t) => t.isCompleted)) ||
    applications.some((a) => ['preparing', 'submitted', 'interview', 'accepted'].includes(a.stage));
  const hasSubmitted = applications.some((a) =>
    ['submitted', 'interview', 'accepted'].includes(a.stage)
  );
  const allStepsDone =
    hasDiscovered && hasCheckedEligibility && hasPreparedDocs && hasCompletedPrep && hasSubmitted;

  const milestones = [
    {
      id: 1,
      title: 'Discover Opportunity',
      to: '/opportunities',
      icon: Compass,
      done: hasDiscovered,
      action: 'Browse verified scholarships & internships',
    },
    {
      id: 2,
      title: 'Check Eligibility',
      to: '/reverse-engine',
      icon: GitBranch,
      done: hasCheckedEligibility,
      action: 'Run deterministic eligibility check',
    },
    {
      id: 3,
      title: 'Prepare Documents',
      to: '/resume',
      icon: FileCheck2,
      done: hasPreparedDocs,
      action: 'Complete profile & ATS resume',
    },
    {
      id: 4,
      title: 'Complete Application',
      to: '/roadmaps',
      icon: Sparkles,
      done: hasCompletedPrep,
      action: 'Finish preparation roadmap tasks',
    },
    {
      id: 5,
      title: 'Submit Application',
      to: '/applications',
      icon: Send,
      done: hasSubmitted,
      action: 'Mark application as submitted in Tracker',
    },
    {
      id: 6,
      title: 'Opportunity Unlocked',
      to: '/applications',
      icon: DoorOpen,
      done: allStepsDone,
      action: 'Track follow-ups & interview readiness',
    },
  ];

  const completedCount = milestones.filter((m) => m.done).length;
  const progressPercent = Math.round((completedCount / milestones.length) * 100);
  const currentIndex = milestones.findIndex((m) => !m.done);
  const nextMilestone = currentIndex === -1 ? milestones[5] : milestones[currentIndex];

  return (
    <section
      aria-label="The Opportunity Journey"
      className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-soft"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#635BFF]">
            Your Opportunity Journey
          </div>
          <h2 className="mt-1 font-serif text-2xl text-foreground">
            From discovery to submission — {progressPercent}% complete
          </h2>
        </div>

        <Button
          size="sm"
          asChild
          className="rounded-full bg-[#25104F] text-white hover:bg-[#635BFF] shrink-0"
        >
          <Link to={nextMilestone.to}>
            Next: {nextMilestone.title} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>

      {/* Curved Pathway + 6 Milestones */}
      <div className="relative mt-7">
        {/* Flowing curved SVG pathway behind milestones on desktop */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute left-0 right-0 top-5 hidden h-10 w-full lg:block"
          viewBox="0 0 1000 40"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M40,20 C180,4 300,36 500,20 C700,4 820,36 960,20"
            stroke="currentColor"
            className="text-border"
            strokeWidth="2.5"
            strokeDasharray="5 5"
          />
          <path
            d="M40,20 C180,4 300,36 500,20 C700,4 820,36 960,20"
            stroke="#635BFF"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="1000"
            strokeDashoffset={1000 - Math.round((progressPercent / 100) * 1000)}
            style={{ transition: 'stroke-dashoffset 0.7s ease' }}
          />
          {progressPercent > 0 && (
            <path
              d="M40,20 C180,4 300,36 500,20 C700,4 820,36 960,20"
              stroke="#E9DDFB"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="36 964"
              opacity="0.85"
            >
              <animate
                attributeName="stroke-dashoffset"
                from="1000"
                to="0"
                dur="3.6s"
                repeatCount="indefinite"
              />
            </path>
          )}
        </svg>

        <div className="relative z-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {milestones.map((m, idx) => {
            const Icon = m.icon;
            const isCurrent = idx === currentIndex;
            const isDoor = m.id === 6;

            return (
              <Link
                key={m.id}
                to={m.to}
                className="group flex flex-col items-center text-center space-y-2 rounded-xl p-2 transition-colors hover:bg-[#E9DDFB]/30 dark:hover:bg-[#5B21B6]/20"
              >
                <div
                  className={`relative flex h-11 w-11 items-center justify-center rounded-full border transition-all ${
                    m.done
                      ? 'border-[#635BFF] bg-[#635BFF] text-white shadow-sm'
                      : isCurrent
                      ? 'border-[#635BFF] bg-[#E9DDFB]/70 text-[#25104F] milestone-breathe dark:bg-[#25104F] dark:text-[#E9DDFB]'
                      : 'border-border bg-background text-muted-foreground'
                  } ${isDoor && allStepsDone ? 'ring-4 ring-[#FCE0D5]/70' : ''}`}
                >
                  {m.done && !isDoor ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <Icon className={`h-5 w-5 ${isDoor && allStepsDone ? 'door-open-once' : ''}`} />
                  )}
                </div>

                <div className="space-y-0.5">
                  <div
                    className={`text-xs font-semibold leading-tight ${
                      m.done || isCurrent ? 'text-foreground' : 'text-muted-foreground'
                    }`}
                  >
                    {m.title}
                  </div>
                  <div className="text-[10px] text-muted-foreground line-clamp-2">
                    {m.action}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      <p className="mt-4 border-t border-border pt-3 text-[11px] text-muted-foreground">
        Progress is saved automatically from your workspace activity. Completing application steps improves readiness and does not guarantee selection.
      </p>
    </section>
  );
}
