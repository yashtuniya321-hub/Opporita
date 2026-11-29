import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Circle, Compass } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { useMotionAllowed } from '@/components/fx/InteractiveFX';
import { cn } from '@/lib/utils';

export interface RoadmapMilestone {
  id: string;
  label: string;
  completed: boolean;
  route: string;
}

export function StudentProgressRoadmap() {
  const { student, eligibilityMap, roadmaps, savedOpportunityIds, applications } = useApp();
  const motionAllowed = useMotionAllowed();
  const navigate = useNavigate();

  const milestones: RoadmapMilestone[] = useMemo(() => {
    const profileDone = Boolean(student.onboardingCompleted || (student.fullName.trim() && student.skills.length > 0));
    const eligibilityDone = profileDone && Object.keys(eligibilityMap).length > 0;
    const docsDone =
      student.documentsOwned.length > 0 || roadmaps.some((r) => r.tasks.some((t) => t.isCompleted));
    const shortlistedDone = savedOpportunityIds.length > 0 || applications.length > 0;
    const submittedDone = applications.some((a) => ['applied', 'interview', 'selected'].includes(a.stage));
    const securedDone = applications.some((a) => a.stage === 'selected');

    return [
      { id: 'profile', label: 'Profile Completed', completed: profileDone, route: '/onboarding' },
      { id: 'eligibility', label: 'Eligibility Checked', completed: eligibilityDone, route: '/reverse-engine' },
      { id: 'documents', label: 'Documents & Prep', completed: docsDone, route: '/roadmaps' },
      { id: 'shortlisted', label: 'Opportunity Shortlisted', completed: shortlistedDone, route: '/opportunities' },
      { id: 'submitted', label: 'Application Submitted', completed: submittedDone, route: '/applications' },
      { id: 'secured', label: 'Opportunity Secured', completed: securedDone, route: '/applications' },
    ];
  }, [student, eligibilityMap, roadmaps, savedOpportunityIds, applications]);

  const completedCount = milestones.filter((m) => m.completed).length;
  const percent = Math.round((completedCount / milestones.length) * 100);

  return (
    <div className="editorial-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-primary" />
            <h2 className="font-serif text-lg tracking-tight text-foreground">
              Interactive Student Progress Roadmap
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {completedCount} of {milestones.length} pathway milestones completed across your Opportia workspace.
          </p>
        </div>
        <div className="rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-bold text-accent">
          {percent}% Complete
        </div>
      </div>

      {/* Architectural Stepped 3D Pathway or Clean 2D Fallback */}
      {motionAllowed ? (
        <div className="relative h-44 w-full bg-[#F9F9F9] dark:bg-[#0E1E2E]">
          <Canvas shadows dpr={[1, 1.5]} camera={{ position: [0, 1.8, 5.2], fov: 40 }}>
            <color attach="background" args={['#F9F9F9']} />
            <ambientLight intensity={0.85} />
            <directionalLight position={[4, 6, 4]} intensity={1.3} castShadow />

            <group position={[0, -0.35, 0]}>
              {milestones.map((m, idx) => {
                const x = -2.5 + idx * 1.0;
                const y = idx * 0.12;
                const color = m.completed ? (idx >= 4 ? '#111111' : '#2563EB') : '#E5E7EB';
                return (
                  <group key={m.id} position={[x, y, 0]}>
                    <mesh castShadow receiveShadow>
                      <boxGeometry args={[0.82, 0.18 + idx * 0.06, 0.95]} />
                      <meshStandardMaterial
                        color={color}
                        roughness={m.completed ? 0.35 : 0.75}
                        metalness={m.completed ? 0.2 : 0.05}
                      />
                    </mesh>
                    {m.completed && (
                      <mesh position={[0, 0.24 + idx * 0.03, 0]}>
                        <cylinderGeometry args={[0.07, 0.07, 0.18, 12]} />
                        <meshStandardMaterial color="#111111" metalness={0.5} roughness={0.3} />
                      </mesh>
                    )}
                  </group>
                );
              })}
              <ContactShadows position={[0, -0.15, 0]} opacity={0.25} scale={9} blur={2} />
            </group>
          </Canvas>
        </div>
      ) : (
        <div className="px-5 py-5">
          <div className="flex items-center gap-2">
            {milestones.map((m) => (
              <div
                key={m.id}
                className={cn(
                  'h-2.5 flex-1 rounded-full transition-all',
                  m.completed ? 'bg-primary' : 'bg-muted'
                )}
              />
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 border-t border-border bg-muted/30 p-3 sm:grid-cols-3 lg:grid-cols-6">
        {milestones.map((m, idx) => (
          <button
            key={m.id}
            type="button"
            onClick={() => navigate(m.route)}
            className={cn(
              'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition',
              m.completed
                ? 'border-accent/35 bg-accent/10 text-foreground hover:bg-accent/15'
                : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
            )}
          >
            {m.completed ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-accent" />
            ) : (
              <Circle className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
            )}
            <span className="truncate font-medium">
              {idx + 1}. {m.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
