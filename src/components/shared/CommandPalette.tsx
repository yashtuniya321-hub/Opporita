import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Compass,
  FileText,
  GitBranch,
  KanbanSquare,
  LayoutDashboard,
  ScanLine,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '@/contexts/AppContext';

const PAGES = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Opportunities', to: '/opportunities', icon: Compass },
  { label: 'Reverse Eligibility Engine', to: '/reverse-engine', icon: GitBranch },
  { label: 'AI Poster Scanner', to: '/scanner', icon: ScanLine },
  { label: 'Adaptive Roadmaps', to: '/roadmaps', icon: BookOpen },
  { label: 'Application Tracker', to: '/applications', icon: KanbanSquare },
  { label: 'Opportia AI Assistant', to: '/assistant', icon: Bot },
  { label: 'Resume Studio', to: '/resume', icon: FileText },
  { label: 'Mentorship', to: '/mentorship', icon: Users },
  { label: 'Settings & Profile', to: '/settings', icon: Settings },
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { opportunities } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const filteredPages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PAGES.slice(0, 5);
    return PAGES.filter((p) => p.label.toLowerCase().includes(q));
  }, [query]);

  const filteredOpps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return opportunities.slice(0, 4);
    return opportunities
      .filter(
        (o) =>
          o.title.toLowerCase().includes(q) ||
          o.organizationName.toLowerCase().includes(q) ||
          o.category.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [opportunities, query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Universal Search"
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#15121D]/45 px-4 pt-20 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-card shadow-elevated page-transition"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search opportunities, scholarships, or pages..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <button
            type="button"
            aria-label="Close search"
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          {filteredPages.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Pages
              </div>
              <div className="space-y-1">
                {filteredPages.map((p) => {
                  const Icon = p.icon;
                  return (
                    <button
                      key={p.to}
                      type="button"
                      onClick={() => {
                        navigate(p.to);
                        onClose();
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm text-foreground hover:bg-[#E9DDFB]/45 dark:hover:bg-[#5B21B6]/25 transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 text-[#635BFF]" />
                        {p.label}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {filteredOpps.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Opportunities
              </div>
              <div className="space-y-1">
                {filteredOpps.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => {
                      navigate(`/opportunities/${o.id}`);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-[#E9DDFB]/45 dark:hover:bg-[#5B21B6]/25 transition-colors"
                  >
                    <div className="min-w-0 pr-3">
                      <div className="font-medium truncate text-foreground">{o.title}</div>
                      <div className="text-xs text-muted-foreground truncate">
                        {o.organizationName} · {o.category.replace('_', ' ')}
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredPages.length === 0 && filteredOpps.length === 0 && (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No matching pages or opportunities found.
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-muted/40 px-4 py-2 text-[11px] text-muted-foreground">
          <span>Navigate anywhere with Cmd + K / Ctrl + K</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
