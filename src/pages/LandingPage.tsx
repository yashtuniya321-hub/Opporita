import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Briefcase,
  ChevronDown,
  Code2,
  Compass,
  FileText,
  GitBranch,
  GraduationCap,
  HeartHandshake,
  KanbanSquare,
  Moon,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Trophy,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApp } from '@/contexts/AppContext';
import { analyzeOpportunityEligibility } from '@/lib/engines/reverseOpportunityEngine';
import { EligibilityBadge } from '@/components/shared/StatusBadges';
import { OpportiaLogo } from '@/components/shared/OpportiaLogo';
import { AppleSilkBackground } from '@/components/shared/AppleSilkBackground';
import { CommandPalette } from '@/components/shared/CommandPalette';
import { AnimatedCounter, useMotionAllowed } from '@/components/fx/InteractiveFX';

const CATEGORIES = [
  { name: 'Scholarships', category: 'scholarship', icon: GraduationCap },
  { name: 'Internships', category: 'internship', icon: Briefcase },
  { name: 'Hackathons', category: 'hackathon', icon: Code2 },
  { name: 'Fellowships', category: 'fellowship', icon: Award },
  { name: 'Mentorship', category: 'mentorship', icon: Users },
  { name: 'Competitions', category: 'competition', icon: Trophy },
  { name: 'Free Courses', category: 'free_course', icon: BookOpen },
  { name: 'Apprenticeships', category: 'apprenticeship', icon: Compass },
];

const PILLARS = [
  { n: '01', title: 'Verified Discovery', body: 'Every listing indexed with official source links and transparent trust checks.' },
  { n: '02', title: 'Eligibility Engine', body: 'Separates fixed restrictions from learnable gaps — before the deadline.' },
  { n: '03', title: 'Guided Preparation', body: 'Adaptive roadmaps, Kanban tracking and multilingual AI guidance.' },
];

const FEATURES = [
  { icon: GitBranch, title: 'Reverse Engine', desc: 'Separates fixed restrictions from learnable gaps.' },
  { icon: ScanLine, title: 'Poster Scanner', desc: 'Extract posters & PDFs with Gemini AI.' },
  { icon: ShieldAlert, title: 'Trust Checker', desc: 'Explainable risk flags for suspicious listings.' },
  { icon: KanbanSquare, title: 'Application Tracker', desc: 'Kanban board with deadline calendar.' },
  { icon: BookOpen, title: 'Adaptive Roadmaps', desc: 'Recalculates daily tasks as your schedule changes.' },
  { icon: Bot, title: 'Opportia AI', desc: 'Guidance in English, Hindi and Marathi.' },
  { icon: FileText, title: 'Resume Studio', desc: 'ATS-clean templates with AI feedback.' },
  { icon: ShieldCheck, title: 'Privacy First', desc: 'Export or delete your data anytime.' },
];

const FAQS = [
  { q: 'How is Opportia different from a job board?', a: 'Job boards reject students for missing 1–2 learnable skills. Opportia uses a deterministic Reverse Opportunity Engine to separate fixed eligibility rules from learnable skill gaps, builds deadline-aware preparation roadmaps, and grounds AI responses in verified listings.' },
  { q: 'Does a 60% skill match mean a 60% chance of selection?', a: 'No. Opportia explicitly separates skill coverage from selection probability. A 60% match simply tells you which skills you already hold and which you can learn before the deadline.' },
  { q: 'What if I am missing a fixed requirement like graduation year?', a: 'Opportia never generates a misleading roadmap for unchangeable constraints. Fixed restrictions like graduation year or degree level are surfaced clearly upfront.' },
  { q: 'How does Opportia handle sensitive information?', a: 'Optional scholarship details require explicit consent and can be revoked anytime. Uploaded posters are treated as untrusted data and checked by our Trust Checker.' },
];

export function LandingPage() {
  const { darkMode, setDarkMode, opportunities, student, authUser } = useApp();
  const motionAllowed = useMotionAllowed();
  const navigate = useNavigate();
  const heroRef = useRef<HTMLElement>(null);

  const [previewSkills, setPreviewSkills] = useState<string[]>(['HTML', 'CSS', 'JavaScript']);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cursorGlow, setCursorGlow] = useState({ x: 50, y: 50, active: false });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const previewStudent = { ...student, skills: previewSkills };
  const previewOpp = opportunities[0];
  const previewAnalysis = previewOpp ? analyzeOpportunityEligibility(previewStudent, previewOpp) : null;

  const toggleSkill = (s: string) =>
    setPreviewSkills((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]));

  const goOpps = (category?: string) => {
    navigate(category ? `/opportunities?category=${category}` : '/opportunities');
  };
  const goEligibility = () => {
    navigate('/reverse-engine');
  };

  // Scroll-reveal for sections
  useEffect(() => {
    if (!motionAllowed) return;
    const els = document.querySelectorAll<HTMLElement>('.reveal-on-scroll');
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { (e.target as HTMLElement).style.opacity = '1'; (e.target as HTMLElement).style.transform = 'none'; } }),
      { threshold: 0.1 }
    );
    els.forEach((el) => { el.style.opacity = '0'; el.style.transform = 'translateY(20px)'; el.style.transition = 'opacity 0.5s ease, transform 0.5s ease'; io.observe(el); });
    return () => io.disconnect();
  }, [motionAllowed]);

  return (
    <div className="min-h-screen bg-background text-foreground">

      {/* ── Floating Glassmorphic Navbar ── */}
      <div className="sticky top-3 z-40 mx-auto max-w-6xl px-4 sm:px-6">
        <header className="flex h-[58px] items-center justify-between rounded-2xl border border-border/80 bg-background/80 px-4 sm:px-6 backdrop-blur-md shadow-soft">
          <Link to="/" aria-label="Opportia"><OpportiaLogo /></Link>

          <nav className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <button type="button" onClick={() => goOpps('scholarship')} className="hover:text-foreground transition-colors">Scholarships</button>
            <button type="button" onClick={() => goOpps('internship')} className="hover:text-foreground transition-colors">Internships</button>
            <a href="#how-it-works" className="hover:text-foreground transition-colors">How it works</a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Open universal search"
              onClick={() => setSearchOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-border bg-card/80 px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <span>Search</span>
              <kbd className="rounded bg-muted px-1 py-0.5 text-[10px]">⌘K</kbd>
            </button>
            <button
              type="button"
              aria-label="Toggle theme"
              onClick={() => setDarkMode(!darkMode)}
              className="rounded-full p-2 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {authUser ? (
              <Button size="sm" className="rounded-full bg-[#5B21B6] text-white hover:bg-[#4C1D95]" onClick={() => navigate('/dashboard')}>
                Dashboard <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full border-[#5B21B6]/45 text-foreground hover:border-[#5B21B6] hover:bg-[#5B21B6]/10 dark:border-[#A78BFA]/45 dark:hover:border-[#A78BFA] dark:hover:bg-[#A78BFA]/10"
                  onClick={() => navigate('/auth?mode=login')}
                >
                  Login
                </Button>
                <Button
                  size="sm"
                  className="rounded-full bg-[#5B21B6] text-white hover:bg-[#4C1D95] shadow-sm shadow-[#5B21B6]/25"
                  onClick={() => navigate('/auth?mode=signup')}
                >
                  Sign Up
                </Button>
              </>
            )}
          </div>
        </header>
      </div>

      {/* ── Hero ── */}
      <section
        ref={heroRef}
        onMouseMove={(e) => {
          if (!motionAllowed) return;
          const rect = e.currentTarget.getBoundingClientRect();
          setCursorGlow({
            x: ((e.clientX - rect.left) / rect.width) * 100,
            y: ((e.clientY - rect.top) / rect.height) * 100,
            active: true,
          });
        }}
        onMouseLeave={() => setCursorGlow((prev) => ({ ...prev, active: false }))}
        className="relative -mt-[70px] pt-[70px] overflow-hidden border-b border-border"
      >
        <AppleSilkBackground />
        {motionAllowed && cursorGlow.active && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] transition-opacity duration-300"
            style={{
              background: `radial-gradient(420px circle at ${cursorGlow.x}% ${cursorGlow.y}%, rgba(99, 91, 255, 0.08), transparent 70%)`,
            }}
          />
        )}

        <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8 py-24 sm:py-32 lg:py-40 text-center">
          <p className="hero-badge mb-6 inline-block rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-muted-foreground">
            opporita.com · Verified Student Opportunity Platform
          </p>

          <h1 className="hero-headline font-serif text-4xl sm:text-5xl lg:text-6xl tracking-tight text-foreground leading-[1.08] max-w-3xl mx-auto">
            Your potential deserves{' '}
            <span className="italic text-primary">opportunity.</span>
          </h1>

          <p className="hero-subhead mt-6 mx-auto max-w-xl text-base sm:text-lg text-muted-foreground leading-relaxed">
            Discover verified scholarships, internships and fellowships — then get a step-by-step plan to qualify before deadlines close.
          </p>

          <div className="hero-cta mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button size="lg" className="group px-8 h-12 text-base" onClick={() => goOpps()}>
              Explore Opportunities{' '}
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Button>
            <Button size="lg" variant="outline" className="group px-8 h-12 text-base" onClick={goEligibility}>
              Check My Eligibility{' '}
              <ArrowRight className="h-4 w-4 opacity-0 -ml-1 transition-all duration-200 group-hover:opacity-100 group-hover:ml-1 group-hover:translate-x-0.5" />
            </Button>
          </div>

          <div className="mt-16 flex items-center justify-center gap-10 sm:gap-16 border-t border-border pt-10">
            <div className="text-center">
              <div className="font-serif text-3xl text-foreground"><AnimatedCounter value={opportunities.length} />+</div>
              <div className="text-xs text-muted-foreground mt-1">Verified Listings</div>
            </div>
            <div className="text-center">
              <div className="font-serif text-3xl text-primary">3</div>
              <div className="text-xs text-muted-foreground mt-1">Languages</div>
            </div>
            <div className="text-center">
              <div className="font-serif text-3xl text-foreground">100%</div>
              <div className="text-xs text-muted-foreground mt-1">Rule-Based Eligibility</div>
            </div>
          </div>

          {/* Scroll indicator */}
          <div className="mt-10 flex justify-center">
            <div className="scroll-indicator flex flex-col items-center gap-1 text-muted-foreground/50">
              <ChevronDown className="h-5 w-5" />
            </div>
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-5 sm:px-8 py-20 sm:py-28">
        <div className="reveal-on-scroll text-center mb-14">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-3">How it works</p>
          <h2 className="font-serif text-3xl sm:text-4xl text-foreground tracking-tight">Built to remove hidden barriers.</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
          {PILLARS.map((p) => (
            <div key={p.n} className="reveal-on-scroll space-y-3">
              <div className="text-xs font-bold text-primary/60">{p.n}</div>
              <h3 className="font-serif text-xl text-foreground">{p.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Live Eligibility Preview ── */}
      <section id="reverse-preview" className="border-y border-border bg-card py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="reveal-on-scroll space-y-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">Eligibility Engine</p>
              <h2 className="font-serif text-3xl tracking-tight text-foreground">See what you qualify for — and how to bridge the gap.</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Instead of rejecting you for one missing skill, Opportia separates <strong className="text-foreground">learnable gaps</strong> from <strong className="text-foreground">fixed restrictions</strong>.
              </p>
              <div className="space-y-2 pt-1">
                <div className="text-xs font-medium text-muted-foreground mb-1">Toggle sample student skills:</div>
                <div className="flex flex-wrap gap-2">
                  {['HTML', 'CSS', 'JavaScript', 'React', 'GitHub'].map((s) => {
                    const on = previewSkills.includes(s);
                    return (
                      <button key={s} type="button" onClick={() => toggleSkill(s)}
                        className={`rounded border px-3 py-1.5 text-xs font-medium transition-colors ${on ? 'border-primary bg-primary text-white' : 'border-border text-muted-foreground hover:border-foreground/40'}`}>
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {previewOpp && previewAnalysis && (
              <div className="reveal-on-scroll bg-background border border-border rounded-xl p-6 space-y-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-muted-foreground">{previewOpp.organizationName}</div>
                    <h3 className="font-serif text-xl text-foreground mt-0.5">{previewOpp.title}</h3>
                  </div>
                  <EligibilityBadge classification={previewAnalysis.classification} />
                </div>

                <div className="grid grid-cols-3 gap-3 text-center">
                  {[
                    { val: `${previewAnalysis.skillMatchPercent}%`, label: 'Skill Match', color: 'text-primary' },
                    { val: previewAnalysis.learnableSkillGaps.length, label: 'Learnable Gaps', color: 'text-foreground' },
                    { val: `${previewAnalysis.remainingDays ?? '—'}d`, label: 'Days Left', color: 'text-foreground' },
                  ].map((m) => (
                    <div key={m.label} className="border border-border rounded-lg p-3">
                      <div className={`font-serif text-2xl ${m.color}`}>{m.val}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">{m.label}</div>
                    </div>
                  ))}
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed">{previewAnalysis.explanation}</p>

                <div className="flex items-center justify-between pt-1 border-t border-border">
                  <span className="text-[11px] text-muted-foreground">Skill match ≠ selection probability</span>
                  <Button size="sm" onClick={goEligibility}>Open Engine <ArrowRight className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── Categories ── */}
      <section className="mx-auto max-w-6xl px-5 sm:px-8 py-20 sm:py-28">
        <div className="reveal-on-scroll flex items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-2">Discover</p>
            <h2 className="font-serif text-3xl tracking-tight">Browse by category</h2>
          </div>
          <Button variant="outline" size="sm" onClick={() => goOpps()}>View all <ArrowRight className="h-4 w-4" /></Button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <button key={cat.name} type="button" onClick={() => goOpps(cat.category)}
                className="reveal-on-scroll group flex items-center gap-3 border border-border rounded-lg p-4 text-left hover:border-primary/50 hover:bg-muted/50 transition-colors">
                <Icon className="h-4 w-4 text-primary shrink-0" />
                <span className="text-sm font-medium text-foreground">{cat.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ── Features ── */}
      <section className="border-t border-border bg-card py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="reveal-on-scroll text-center mb-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-3">Platform</p>
            <h2 className="font-serif text-3xl tracking-tight">Everything students need to succeed.</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="reveal-on-scroll space-y-2">
                  <Icon className="h-5 w-5 text-primary mb-3" />
                  <div className="font-semibold text-sm text-foreground">{f.title}</div>
                  <div className="text-xs text-muted-foreground leading-relaxed">{f.desc}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Impact + Institutions ── */}
      <section className="mx-auto max-w-6xl px-5 sm:px-8 py-20 sm:py-28">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="reveal-on-scroll border border-border rounded-xl p-8 space-y-3">
            <HeartHandshake className="h-5 w-5 text-primary" />
            <h3 className="font-serif text-xl">Transparent social impact</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Opportia measures real progress — roadmaps completed, skill gaps closed, applications submitted — not vanity clicks. All metrics are voluntarily reported and consent-gated.
            </p>
          </div>
          <div className="reveal-on-scroll border border-border rounded-xl p-8 space-y-4">
            <h3 className="font-serif text-xl">For colleges, NGOs & trusts</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Partner institutions can submit opportunities, coordinate mentor cohorts, and view anonymized student readiness trends.
            </p>
            <div className="flex gap-2 pt-1">
              <Button size="sm" variant="outline" onClick={() => navigate('/auth?mode=register')}>Partner Onboarding</Button>
              <Button size="sm" onClick={() => goOpps()}>Preview Workspace</Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="border-t border-border py-20 sm:py-28">
        <div className="mx-auto max-w-2xl px-5 sm:px-8">
          <h2 className="reveal-on-scroll font-serif text-3xl tracking-tight text-center mb-10">Frequently asked questions</h2>
          <div className="space-y-2">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="reveal-on-scroll border border-border rounded-lg overflow-hidden">
                  <button type="button" aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium hover:bg-muted/40 transition-colors">
                    <span>{item.q}</span>
                    <ChevronDown className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="border-t border-border px-5 py-4 text-sm text-muted-foreground leading-relaxed">{item.a}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-border bg-[#111111] text-[#F9F9F9] py-10">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <OpportiaLogo inverted />
            <p className="text-xs text-[#F9F9F9]/60 mt-2">opporita.com · Opportunity Access for Every Student</p>
          </div>
          <div className="flex flex-wrap gap-6 text-xs text-[#F9F9F9]/70">
            <button type="button" onClick={() => goOpps('scholarship')} className="hover:text-white transition-colors">Scholarships</button>
            <button type="button" onClick={() => goOpps('internship')} className="hover:text-white transition-colors">Internships</button>
            <Link to="/auth" className="hover:text-white transition-colors">Sign In</Link>
            <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
          </div>
        </div>
      </footer>
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
