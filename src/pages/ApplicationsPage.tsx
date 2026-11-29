import { useState } from 'react';
import { Calendar, CheckSquare, KanbanSquare, Plus } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { daysUntilDeadline, formatDeadline } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, Switch } from '@/components/ui/radix';
import { CelebrationOverlay } from '@/components/fx/InteractiveFX';
import type { ApplicationRecord, ApplicationStage } from '@/types/domain';

const STAGES: Array<{ value: ApplicationStage; label: string }> = [
  { value: 'saved', label: 'Saved' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'ready_to_apply', label: 'Ready to Apply' },
  { value: 'applied', label: 'Applied' },
  { value: 'interview', label: 'Interview' },
  { value: 'selected', label: 'Selected' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
];

export function ApplicationsPage() {
  const { applications, updateApplication, toggleChecklistItem, addChecklistItem, pushToast } = useApp();

  const [viewMode, setViewMode] = useState<'kanban' | 'calendar'>('kanban');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [newChecklistTitle, setNewChecklistTitle] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<{ title: string; organization: string; stageLabel: string } | null>(null);

  const selectedApp = applications.find((a) => a.id === selectedAppId) ?? null;

  const moveStage = async (appId: string, nextStage: ApplicationStage) => {
    const app = applications.find((a) => a.id === appId);
    await updateApplication(appId, { stage: nextStage });
    const stageLabel = STAGES.find((s) => s.value === nextStage)?.label ?? nextStage;
    pushToast({ title: `Moved to ${stageLabel}` });
    if (app && (nextStage === 'applied' || nextStage === 'selected')) {
      setCelebration({
        title: app.title,
        organization: app.organizationName,
        stageLabel: nextStage === 'selected' ? 'Opportunity Secured!' : 'Application Submitted!',
      });
    }
  };

  const upcomingCalendarApps = [...applications]
    .filter((a) => a.deadline)
    .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime());

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <KanbanSquare className="h-6 w-6 text-primary" /> Application Tracker
          </h1>
          <p className="text-sm text-muted-foreground">
            Private workspace for your applications, checklists, deadline reminders, and interview preparation.
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            size="sm"
            variant={viewMode === 'kanban' ? 'default' : 'outline'}
            onClick={() => setViewMode('kanban')}
          >
            <KanbanSquare className="h-4 w-4" /> Kanban Board
          </Button>
          <Button
            size="sm"
            variant={viewMode === 'calendar' ? 'default' : 'outline'}
            onClick={() => setViewMode('calendar')}
          >
            <Calendar className="h-4 w-4" /> Deadline Calendar
          </Button>
        </div>
      </div>

      {viewMode === 'kanban' ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STAGES.map((stage) => {
            const stageApps = applications.filter((a) => a.stage === stage.value);
            return (
              <div
                key={stage.value}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedId) {
                    moveStage(draggedId, stage.value);
                    setDraggedId(null);
                  }
                }}
                className="w-72 shrink-0 rounded-xl border border-border bg-muted/40 p-3 space-y-3 min-h-[380px]"
              >
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold uppercase tracking-wider">{stage.label}</span>
                  <Badge variant="muted">{stageApps.length}</Badge>
                </div>

                {stageApps.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                    Drag cards here
                  </div>
                ) : (
                  stageApps.map((app: ApplicationRecord) => {
                    const doneChk = app.checklist.filter((c) => c.isCompleted).length;
                    const days = daysUntilDeadline(app.deadline);
                    return (
                      <Card
                        key={app.id}
                        draggable
                        onDragStart={() => setDraggedId(app.id)}
                        className="cursor-grab active:cursor-grabbing hover:border-primary/40"
                      >
                        <CardContent className="p-3.5 space-y-2.5">
                          <div>
                            <div className="text-[11px] text-muted-foreground">{app.organizationName}</div>
                            <button
                              type="button"
                              onClick={() => setSelectedAppId(app.id)}
                              className="text-left text-sm font-semibold hover:text-primary"
                            >
                              {app.title}
                            </button>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <span>
                              Checklist: {doneChk}/{app.checklist.length}
                            </span>
                            {days !== null && (
                              <Badge variant={days <= 5 ? 'danger' : 'muted'}>
                                {days >= 0 ? `${days}d left` : 'Expired'}
                              </Badge>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-border">
                            <select
                              aria-label={`Move ${app.title} stage`}
                              value={app.stage}
                              onChange={(e) => moveStage(app.id, e.target.value as ApplicationStage)}
                              className="h-7 rounded border border-input bg-card px-1.5 text-[11px]"
                            >
                              {STAGES.map((s) => (
                                <option key={s.value} value={s.value}>
                                  {s.label}
                                </option>
                              ))}
                            </select>
                            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setSelectedAppId(app.id)}>
                              Notes &amp; Checklist
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Upcoming Application Deadlines</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingCalendarApps.length === 0 ? (
              <p className="text-sm text-muted-foreground">No dated deadlines tracked yet.</p>
            ) : (
              upcomingCalendarApps.map((app) => {
                const days = daysUntilDeadline(app.deadline);
                return (
                  <div
                    key={app.id}
                    onClick={() => setSelectedAppId(app.id)}
                    className="flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3.5 hover:bg-muted/40"
                  >
                    <div>
                      <div className="font-semibold text-sm">{app.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {app.organizationName} · Stage: <strong className="capitalize">{app.stage.replace('_', ' ')}</strong>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium">{formatDeadline(app.deadline)}</span>
                      {days !== null && (
                        <Badge variant={days <= 7 ? 'danger' : 'teal'}>
                          {days >= 0 ? `${days} days left` : 'Closed'}
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      )}

      {/* Application Detail Modal */}
      <Dialog open={Boolean(selectedApp)} onOpenChange={(open) => !open && setSelectedAppId(null)}>
        {selectedApp && (
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>{selectedApp.title}</DialogTitle>
              <p className="text-xs text-muted-foreground">
                {selectedApp.organizationName} · Deadline: {formatDeadline(selectedApp.deadline)}
              </p>
            </DialogHeader>

            <div className="space-y-4">
              {/* Checklist */}
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <CheckSquare className="h-4 w-4 text-primary" /> Application Checklist
                </Label>
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {selectedApp.checklist.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-2 rounded-lg border border-border p-2 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={item.isCompleted}
                        onChange={() => toggleChecklistItem(selectedApp.id, item.id)}
                        className="accent-primary"
                      />
                      <span className={item.isCompleted ? 'line-through text-muted-foreground' : ''}>{item.title}</span>
                    </label>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    value={newChecklistTitle}
                    onChange={(e) => setNewChecklistTitle(e.target.value)}
                    placeholder="Add checklist item..."
                    className="h-8 text-xs"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await addChecklistItem(selectedApp.id, newChecklistTitle);
                      setNewChecklistTitle('');
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </Button>
                </div>
              </div>

              {/* Personal Notes */}
              <div className="space-y-1.5">
                <Label htmlFor="app-notes">Personal Notes</Label>
                <Textarea
                  id="app-notes"
                  rows={3}
                  value={selectedApp.notes}
                  onChange={(e) => updateApplication(selectedApp.id, { notes: e.target.value })}
                  placeholder="Submission links, mentor feedback, questions..."
                />
              </div>

              {/* Interview Prep */}
              <div className="space-y-1.5">
                <Label htmlFor="app-interview">Interview Preparation Notes</Label>
                <Textarea
                  id="app-interview"
                  rows={2}
                  value={selectedApp.interviewPrepNotes}
                  onChange={(e) => updateApplication(selectedApp.id, { interviewPrepNotes: e.target.value })}
                  placeholder="Key talking points, mini-project walkthrough..."
                />
              </div>

              {/* Voluntary Outcome Reporting */}
              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 p-3 text-xs">
                <div>
                  <div className="font-semibold">Voluntarily report outcome for anonymized impact stats</div>
                  <div className="text-muted-foreground">Helps measure real interview/selection impact without PII.</div>
                </div>
                <Switch
                  checked={selectedApp.outcomeVoluntarilyReported}
                  onCheckedChange={(checked) =>
                    updateApplication(selectedApp.id, { outcomeVoluntarilyReported: checked })
                  }
                  aria-label="Voluntarily report application outcome"
                />
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>

      <CelebrationOverlay
        open={Boolean(celebration)}
        title={celebration?.title ?? ''}
        organization={celebration?.organization ?? ''}
        stageLabel={celebration?.stageLabel ?? ''}
        onClose={() => setCelebration(null)}
      />
    </div>
  );
}
