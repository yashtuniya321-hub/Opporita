import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, CheckCircle2, Clock, ExternalLink, Lightbulb, Sparkles } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { formatDeadline } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

export function RoadmapsPage() {
  const {
    roadmaps,
    toggleRoadmapTask,
    adjustRoadmapDailyMinutes,
    student,
    apiHealth,
    pushToast,
  } = useApp();
  const navigate = useNavigate();

  const [aiTipByRoadmap, setAiTipByRoadmap] = useState<Record<string, { summary: string; tips: string[] }>>({});
  const [loadingTipId, setLoadingTipId] = useState<string | null>(null);

  const requestAiCoachTips = async (roadmapId: string, title: string, missingSkills: string[], dailyMinutes: number) => {
    setLoadingTipId(roadmapId);
    try {
      const res = await fetch('/api/ai/roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          opportunityTitle: title,
          missingSkills,
          currentSkills: student.skills,
          dailyMinutes,
          remainingDays: 14,
          language: student.preferredLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast({ title: 'AI Coach unavailable', description: data.error, variant: 'warning' });
        return;
      }
      setAiTipByRoadmap((prev) => ({
        ...prev,
        [roadmapId]: {
          summary: data.guidance?.motivationalSummary ?? '',
          tips: data.guidance?.practicalTips ?? [],
        },
      }));
    } catch {
      pushToast({ title: 'Network error fetching AI tips', variant: 'danger' });
    } finally {
      setLoadingTipId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-primary" /> Deadline-Aware Preparation Roadmaps
          </h1>
          <p className="text-sm text-muted-foreground">
            Track daily tasks, weekly milestones, practical mini-projects, and recalculate anytime your study schedule changes.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate('/reverse-engine')}>
          Create New Roadmap
        </Button>
      </div>

      {roadmaps.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center space-y-3">
            <div className="font-semibold">No active preparation roadmaps yet</div>
            <p className="text-sm text-muted-foreground">
              Evaluate an opportunity in the Reverse Opportunity Engine to generate a personalized roadmap.
            </p>
            <Button onClick={() => navigate('/reverse-engine')}>Open Reverse Opportunity Engine</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {roadmaps.map((roadmap) => {
            const doneCount = roadmap.tasks.filter((t) => t.isCompleted).length;
            const percent = roadmap.tasks.length ? Math.round((doneCount / roadmap.tasks.length) * 100) : 0;
            const weeks = Array.from(new Set(roadmap.tasks.map((t) => t.weekNumber))).sort((a, b) => a - b);
            const aiTip = aiTipByRoadmap[roadmap.id];

            return (
              <Card key={roadmap.id} className="shadow-card">
                <CardHeader className="border-b border-border pb-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant={roadmap.status === 'completed' ? 'success' : 'teal'}>
                          {roadmap.status === 'completed' ? 'Completed' : 'Active Plan'}
                        </Badge>
                        {roadmap.targetDeadline && (
                          <span className="text-xs text-muted-foreground">
                            Target Deadline: {formatDeadline(roadmap.targetDeadline)}
                          </span>
                        )}
                      </div>
                      <CardTitle className="text-lg mt-1">{roadmap.title}</CardTitle>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-xs">
                        <label htmlFor={`slider-${roadmap.id}`} className="font-medium block mb-1">
                          Daily Study Budget: <strong>{roadmap.dailyMinutes} mins/day</strong>
                        </label>
                        <input
                          id={`slider-${roadmap.id}`}
                          type="range"
                          min={30}
                          max={240}
                          step={15}
                          value={roadmap.dailyMinutes}
                          onChange={(e) => adjustRoadmapDailyMinutes(roadmap.id, Number(e.target.value))}
                          className="accent-primary"
                        />
                      </div>
                      {apiHealth.geminiConfigured && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={loadingTipId === roadmap.id}
                          onClick={() =>
                            requestAiCoachTips(roadmap.id, roadmap.title, roadmap.missingSkills, roadmap.dailyMinutes)
                          }
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          {loadingTipId === roadmap.id ? 'Thinking...' : 'AI Study Tips'}
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span>Completion Progress</span>
                      <span className="font-semibold">
                        {doneCount} / {roadmap.tasks.length} tasks ({percent}%)
                      </span>
                    </div>
                    <Progress value={percent} ariaLabel={`Progress for ${roadmap.title}`} />
                  </div>
                </CardHeader>

                <CardContent className="pt-5 space-y-5">
                  {aiTip && (
                    <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 text-xs space-y-1.5">
                      <div className="font-semibold flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-primary" /> Gemini Study Coach Guidance
                      </div>
                      <p>{aiTip.summary}</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                        {aiTip.tips.map((tip, idx) => (
                          <li key={idx}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Mini Project Milestone */}
                  <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-1.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-accent flex items-center gap-1.5">
                      <Lightbulb className="h-3.5 w-3.5" /> Practical Mini-Project
                    </div>
                    <div className="font-semibold text-sm">{roadmap.miniProject.title}</div>
                    <p className="text-xs text-muted-foreground">{roadmap.miniProject.description}</p>
                  </div>

                  {/* Weekly Milestones & Daily Checkboxes */}
                  {weeks.map((weekNum) => (
                    <div key={weekNum} className="space-y-2.5">
                      <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Week {weekNum} Milestones
                      </div>
                      <div className="space-y-2">
                        {roadmap.tasks
                          .filter((t) => t.weekNumber === weekNum)
                          .map((task) => (
                            <label
                              key={task.id}
                              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                                task.isCompleted ? 'border-blue-200 bg-blue-50/40 dark:border-blue-900 dark:bg-[#0F172A]/20' : 'border-border hover:bg-muted/40'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={task.isCompleted}
                                onChange={() => toggleRoadmapTask(roadmap.id, task.id)}
                                className="mt-1 h-4 w-4 rounded accent-primary"
                              />
                              <div className="flex-1 min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className={`text-sm font-medium ${task.isCompleted ? 'line-through text-muted-foreground' : ''}`}>
                                    {task.title}
                                  </span>
                                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <Badge variant="outline">Day {task.dayNumber}</Badge>
                                    <span className="inline-flex items-center gap-1">
                                      <Clock className="h-3 w-3" /> {task.estimatedMinutes}m
                                    </span>
                                  </div>
                                </div>
                                <p className="text-xs text-muted-foreground">{task.description}</p>
                                {task.resourceUrl && (
                                  <a
                                    href={task.resourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                  >
                                    {task.resourceTitle || 'Open Resource'} <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                              </div>
                              {task.isCompleted && <CheckCircle2 className="h-4 w-4 text-[#2563EB] shrink-0 mt-0.5" />}
                            </label>
                          ))}
                      </div>
                    </div>
                  ))}

                  <p className="text-xs text-muted-foreground border-t border-border pt-3">{roadmap.disclaimer}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
