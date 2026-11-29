import React, { useState } from 'react';
import { AlertCircle, Bot, Mic, Send, Volume2 } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { LANGUAGE_LABELS } from '@/lib/i18n';
import { formatDeadline } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/radix';
import type { SupportedLanguage } from '@/types/domain';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  modeNote?: string;
}

export function AssistantPage() {
  const { student, opportunities, eligibilityMap, apiHealth, language, pushToast } = useApp();

  const [chatLang, setChatLang] = useState<SupportedLanguage>(language);
  const [shareProfileConsent, setShareProfileConsent] = useState(student.aiProfileConsentGiven);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hi! I am PathAI. I can help you understand eligibility requirements, compare verified opportunities, close skill gaps, or practice interview questions—grounded strictly in PathBridge records.',
    },
  ]);

  const verifiedOpps = opportunities.filter((o) => o.verificationStatus === 'verified');

  const generateGroundedOfflineReply = (question: string): string => {
    const q = question.toLowerCase();
    const matchedOpp = verifiedOpps.find(
      (o) =>
        q.includes(o.category.replace('_', ' ')) ||
        q.includes('react') ||
        q.includes('internship') ||
        q.includes('scholarship') ||
        q.includes('hackathon')
    );

    if (q.includes('interview') || q.includes('practice')) {
      return `Here are 3 realistic practice questions grounded in your target opportunities:\n1. Walk me through a project you built using ${student.skills.slice(0, 3).join(', ') || 'your core skills'}.\n2. How did you break down a requirement you hadn't used before?\n3. Why does this specific opportunity align with your learning goals?\n\n(Grounded Offline Guidance — configure GEMINI_API_KEY for full conversational Gemini coaching.)`;
    }

    if (matchedOpp) {
      const analysis = eligibilityMap[matchedOpp.id];
      return `Based on verified listing "${matchedOpp.title}" by ${matchedOpp.organizationName} (Deadline: ${formatDeadline(
        matchedOpp.deadline
      )}):\n• Classification: ${analysis?.classification ?? 'check details'}\n• Required Skill Match: ${
        analysis?.skillMatchPercent ?? 0
      }%\n• Missing Skills: ${
        analysis?.learnableSkillGaps.map((g) => g.label).join(', ') || 'None'
      }\n• Next Step: ${analysis?.explanation ?? matchedOpp.eligibilitySummary}\n\n(Grounded Offline Summary — live Gemini AI requires server GEMINI_API_KEY.)`;
    }

    return `I found ${verifiedOpps.length} verified opportunities in PathBridge (${verifiedOpps
      .slice(0, 3)
      .map((o) => `${o.title} [Deadline: ${formatDeadline(o.deadline)}]`)
      .join('; ')}). Ask about a specific listing, skill gap, or interview prep!\n\n(Note: Live Gemini conversational AI requires GEMINI_API_KEY on the server.)`;
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = { id: `u_${Date.now()}`, role: 'user', content: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    if (!apiHealth.geminiConfigured) {
      const fallback = generateGroundedOfflineReply(trimmed);
      setMessages((prev) => [
        ...prev,
        { id: `a_${Date.now()}`, role: 'assistant', content: fallback, modeNote: 'Deterministic Grounded Fallback (No GEMINI_API_KEY)' },
      ]);
      setSending(false);
      return;
    }

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language: chatLang,
          profileContext: shareProfileConsent
            ? {
                educationLevel: student.educationLevel,
                course: student.course,
                academicYear: student.academicYear,
                skills: student.skills,
                dailyStudyMinutes: student.dailyStudyMinutes,
              }
            : null,
          verifiedOpportunities: verifiedOpps.map((o) => ({
            title: o.title,
            organizationName: o.organizationName,
            category: o.category,
            deadline: o.deadline,
            requiredSkills: o.requiredSkills,
            eligibilitySummary: o.eligibilitySummary,
          })),
          history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a_${Date.now()}`,
            role: 'assistant',
            content: `${data.error}\n\n${generateGroundedOfflineReply(trimmed)}`,
            modeNote: 'Fallback after API error',
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          { id: `a_${Date.now()}`, role: 'assistant', content: data.reply, modeNote: 'Live Gemini AI · Grounded' },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `a_${Date.now()}`, role: 'assistant', content: generateGroundedOfflineReply(trimmed), modeNote: 'Offline Fallback' },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      pushToast({ title: 'Voice input not supported in this browser', variant: 'warning' });
      return;
    }

    const recognition = new SpeechRec() as {
      lang: string;
      start: () => void;
      onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
    };
    recognition.lang = chatLang === 'hi' ? 'hi-IN' : chatLang === 'mr' ? 'mr-IN' : 'en-IN';
    setListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) {
      pushToast({ title: 'Text-to-speech not supported in this browser', variant: 'warning' });
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = chatLang === 'hi' ? 'hi-IN' : chatLang === 'mr' ? 'mr-IN' : 'en-IN';
    window.speechSynthesis.speak(utter);
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Bot className="h-6 w-6 text-primary" /> PathAI Career Assistant
          </h1>
          <p className="text-sm text-muted-foreground">
            Multilingual guidance grounded strictly in verified PathBridge opportunities—never inventing deadlines or grants.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            aria-label="Assistant response language"
            value={chatLang}
            onChange={(e) => setChatLang(e.target.value as SupportedLanguage)}
            className="h-9 rounded-lg border border-input bg-card px-2.5 text-xs font-medium"
          >
            {(['en', 'hi', 'mr'] as SupportedLanguage[]).map((c) => (
              <option key={c} value={c}>
                {LANGUAGE_LABELS[c]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!apiHealth.geminiConfigured && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
          <span>
            <code>GEMINI_API_KEY</code> is not configured; PathAI is running in deterministic grounded fallback mode using verified database records.
          </span>
        </div>
      )}

      <Card>
        <CardHeader className="border-b border-border py-3 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm">Profile Context Consent</CardTitle>
            <CardDescription className="text-xs">
              Share your skills ({student.skills.length}) and study budget with PathAI for tailored answers.
            </CardDescription>
          </div>
          <Switch
            checked={shareProfileConsent}
            onCheckedChange={setShareProfileConsent}
            aria-label="Share student profile context with PathAI"
          />
        </CardHeader>

        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              'Which verified internships can I prepare for in 15 days?',
              'Explain why I am missing skills for CivicWeb Internship',
              'Help me practice 3 interview questions',
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => setInput(prompt)}
                className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs hover:bg-muted"
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="h-[380px] space-y-3 overflow-y-auto rounded-xl border border-border bg-background p-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-primary text-white'
                      : 'border border-border bg-card text-foreground'
                  }`}
                >
                  {m.content}
                </div>
                {m.role === 'assistant' && (
                  <div className="mt-1 flex items-center gap-2">
                    {m.modeNote && <Badge variant="muted">{m.modeNote}</Badge>}
                    <button
                      type="button"
                      onClick={() => speakText(m.content)}
                      aria-label="Read response aloud"
                      className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      <Volume2 className="h-3 w-3" /> Listen
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleSend} className="flex gap-2">
            <Input
              aria-label="Ask PathAI"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about eligibility, skill gaps, checklists, or interview prep..."
            />
            <Button
              type="button"
              variant={listening ? 'accent' : 'outline'}
              size="icon"
              aria-label="Voice input"
              onClick={handleVoiceInput}
            >
              <Mic className="h-4 w-4" />
            </Button>
            <Button type="submit" disabled={sending || !input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
