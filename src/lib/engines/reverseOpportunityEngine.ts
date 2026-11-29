import type {
  EligibilityAnalysis,
  EligibilityClassification,
  LearningRoadmap,
  MiniProject,
  Opportunity,
  OpportunityRequirement,
  RequirementMatchItem,
  RoadmapTask,
  StudentProfile,
} from '@/types/domain';
import { daysUntilDeadline, generateId, normalizeSkill } from '@/lib/utils';

const SKILL_RESOURCES: Record<string, { title: string; url: string; hours: number; exercise: string }> = {
  react: {
    title: 'React Official Quick Start & Interactive Tutorial',
    url: 'https://react.dev/learn',
    hours: 8,
    exercise: 'Build a reusable card & filterable list component using props and useState.',
  },
  github: {
    title: 'GitHub Skills — Introduction to Git & GitHub',
    url: 'https://skills.github.com/',
    hours: 3,
    exercise: 'Create a branch, commit changes, push to GitHub, and open a clean Pull Request.',
  },
  'git and github': {
    title: 'GitHub Skills — Introduction to Git & GitHub',
    url: 'https://skills.github.com/',
    hours: 3,
    exercise: 'Initialize a repo, resolve a merge conflict, and document README.md.',
  },
  typescript: {
    title: 'TypeScript Handbook for JavaScript Programmers',
    url: 'https://www.typescriptlang.org/docs/handbook/typescript-in-5-minutes.html',
    hours: 6,
    exercise: 'Add strict interfaces and union types to an existing JS utility module.',
  },
  python: {
    title: 'Python.org Official Beginner Tutorial',
    url: 'https://docs.python.org/3/tutorial/',
    hours: 8,
    exercise: 'Write a CLI script that reads CSV data and outputs filtered summary stats.',
  },
  sql: {
    title: 'SQLBolt Interactive SQL Lessons',
    url: 'https://sqlbolt.com/',
    hours: 5,
    exercise: 'Write SELECT, JOIN, and GROUP BY queries over a student dataset.',
  },
  'tailwind css': {
    title: 'Tailwind CSS Utility-First Fundamentals',
    url: 'https://tailwindcss.com/docs/utility-first',
    hours: 4,
    exercise: 'Build a responsive mobile-first profile card with accessible focus states.',
  },
  'nodejs': {
    title: 'Node.js Learn — Getting Started',
    url: 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs',
    hours: 6,
    exercise: 'Create a lightweight REST endpoint returning validated JSON.',
  },
  'data structures and algorithms': {
    title: 'VisuAlgo & FreeCodeCamp DSA Curriculum',
    url: 'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures-v8/',
    hours: 12,
    exercise: 'Solve 6 array/hashmap/two-pointer problems with written time complexity notes.',
  },
  'technical writing and documentation': {
    title: 'Google Technical Writing One',
    url: 'https://developers.google.com/tech-writing/one',
    hours: 3,
    exercise: 'Draft a clear 300-word Statement of Purpose and project README.',
  },
};

const SKILL_ALIASES: Record<string, string[]> = {
  'git and github': ['github', 'git', 'git github'],
  github: ['git and github', 'git'],
  'tailwind css': ['tailwind', 'tailwindcss'],
  'data structures and algorithms': ['dsa', 'data structures', 'algorithms'],
  'nodejs': ['node.js', 'node js', 'node'],
  'technical writing and documentation': ['technical writing', 'documentation'],
};

function studentHasSkill(studentSkills: string[], requiredSkill: string): boolean {
  const normReq = normalizeSkill(requiredSkill);
  const aliases = [normReq, ...(SKILL_ALIASES[normReq] ?? []).map(normalizeSkill)];
  const normStudent = studentSkills.map(normalizeSkill);
  return normStudent.some((s) => aliases.includes(s) || s.includes(normReq) || normReq.includes(s));
}

function studentHasDocument(ownedDocs: string[], reqDoc: string): boolean {
  const normReq = normalizeSkill(reqDoc);
  return ownedDocs.some((d) => {
    const nd = normalizeSkill(d);
    return nd === normReq || nd.includes(normReq) || normReq.includes(nd);
  });
}

function evaluateFixedRequirement(
  req: OpportunityRequirement,
  student: StudentProfile
): { status: 'satisfied' | 'failed' | 'unknown'; detail: string } {
  const val = req.requirementValue.trim();
  const lowerVal = val.toLowerCase();

  switch (req.requirementType) {
    case 'education_level': {
      const allowed = lowerVal.split(/,|\/|\bor\b/).map((s) => s.trim());
      const studentLvl = student.educationLevel.toLowerCase();
      const mapAlias: Record<string, string[]> = {
        undergraduate: ['undergraduate', 'bachelor', 'btech', 'b.e', 'bsc', 'bca', 'ug', 'college'],
        postgraduate: ['postgraduate', 'masters', 'mtech', 'msc', 'mca', 'pg'],
        diploma: ['diploma', 'polytechnic'],
        high_school: ['high school', '12th', '10+2', 'secondary'],
      };
      const studentMatches = mapAlias[studentLvl] ?? [studentLvl];
      const ok = allowed.some((a) => studentMatches.some((m) => a.includes(m) || m.includes(a)));
      return ok
        ? { status: 'satisfied', detail: `Your education level (${student.educationLevel}) matches "${val}".` }
        : { status: 'failed', detail: `Requires education level: ${val} (your profile: ${student.educationLevel}).` };
    }

    case 'graduation_year': {
      if (!student.graduationYear) {
        return { status: 'unknown', detail: `Graduation year requirement (${val}) cannot be checked because graduation year is missing from your profile.` };
      }
      const years = val.match(/20\d{2}/g)?.map(Number) ?? [];
      if (years.length === 0) {
        return { status: 'unknown', detail: `Could not parse graduation year rule: "${val}". Verify on official notice.` };
      }
      if (lowerVal.includes('or earlier') || lowerVal.includes('<=') || lowerVal.includes('before')) {
        return student.graduationYear <= years[0]
          ? { status: 'satisfied', detail: `Graduation year ${student.graduationYear} satisfies "${val}".` }
          : { status: 'failed', detail: `Fixed restriction: Requires graduation year ${val}, while your profile lists ${student.graduationYear}.` };
      }
      if (years.includes(student.graduationYear)) {
        return { status: 'satisfied', detail: `Graduation year ${student.graduationYear} matches "${val}".` };
      }
      return {
        status: 'failed',
        detail: `Fixed restriction: Requires graduation year ${val}, while your profile lists ${student.graduationYear}.`,
      };
    }

    case 'academic_year': {
      if (!student.academicYear) {
        return { status: 'unknown', detail: `Academic year (${val}) requires your current year in profile.` };
      }
      const nums = val.match(/\d/g)?.map(Number) ?? [];
      if (nums.length === 0) {
        return { status: 'unknown', detail: `Academic year condition "${val}" requires manual check.` };
      }
      if (lowerVal.includes('final') && student.academicYear < 3) {
        return { status: 'failed', detail: `Fixed restriction: Requires ${val} (your profile: Year ${student.academicYear}).` };
      }
      if (nums.includes(student.academicYear) || lowerVal.includes('any')) {
        return { status: 'satisfied', detail: `Academic year ${student.academicYear} satisfies "${val}".` };
      }
      if (lowerVal.includes('+') || lowerVal.includes('above') || lowerVal.includes('or higher')) {
        return student.academicYear >= nums[0]
          ? { status: 'satisfied', detail: `Academic year ${student.academicYear} satisfies "${val}".` }
          : { status: 'failed', detail: `Fixed restriction: Requires academic year ${val} (your profile: Year ${student.academicYear}).` };
      }
      return { status: 'failed', detail: `Fixed restriction: Requires academic year ${val} (your profile: Year ${student.academicYear}).` };
    }

    case 'location': {
      if (lowerVal.includes('india') || lowerVal.includes('remote') || lowerVal.includes('any')) {
        if (!student.locationState && !student.locationRegion) {
          return { status: 'unknown', detail: `Location requirement "${val}" needs your region/state in profile.` };
        }
        return { status: 'satisfied', detail: `Location (${student.locationState || student.locationRegion}) aligns with "${val}".` };
      }
      const studentLoc = `${student.locationRegion} ${student.locationState}`.toLowerCase();
      if (!studentLoc.trim()) {
        return { status: 'unknown', detail: `Location requirement "${val}" needs your location in profile.` };
      }
      if (studentLoc.includes(lowerVal) || lowerVal.split(',').some((p) => studentLoc.includes(p.trim()))) {
        return { status: 'satisfied', detail: `Location aligns with "${val}".` };
      }
      return { status: 'failed', detail: `Fixed location restriction: Requires ${val}.` };
    }

    case 'gpa': {
      if (student.gpa == null) {
        return { status: 'unknown', detail: `Minimum academic score (${val}) could not be verified — GPA/percentage not added.` };
      }
      const numMatch = val.match(/\d+(\.\d+)?/);
      if (!numMatch) return { status: 'unknown', detail: `Check score requirement "${val}" manually.` };
      const requiredScore = parseFloat(numMatch[0]);
      return student.gpa >= requiredScore
        ? { status: 'satisfied', detail: `Your score (${student.gpa}) meets minimum ${val}.` }
        : { status: 'failed', detail: `Fixed restriction: Minimum ${val} required (your profile: ${student.gpa}).` };
    }

    default:
      return { status: 'unknown', detail: `Additional criterion requires manual verification: ${req.requirementKey} — ${val}.` };
  }
}

export function analyzeOpportunityEligibility(
  student: StudentProfile,
  opportunity: Opportunity
): EligibilityAnalysis {
  const satisfied: RequirementMatchItem[] = [];
  const learnableSkillGaps: RequirementMatchItem[] = [];
  const missingDocuments: RequirementMatchItem[] = [];
  const fixedRestrictions: RequirementMatchItem[] = [];
  const unknownRequirements: RequirementMatchItem[] = [];

  // 1. Evaluate skill requirements cleanly
  const skillReqs = opportunity.requiredSkills.length
    ? opportunity.requiredSkills
    : opportunity.requirements.filter((r) => r.requirementType === 'skill').map((r) => r.requirementValue);

  const uniqueSkills = Array.from(new Set(skillReqs));
  let matchedSkillCount = 0;

  for (const skill of uniqueSkills) {
    const reqObj = opportunity.requirements.find(
      (r) => r.requirementType === 'skill' && normalizeSkill(r.requirementValue) === normalizeSkill(skill)
    );
    const norm = normalizeSkill(skill);
    const fallbackHours = SKILL_RESOURCES[norm]?.hours ?? 6;
    const estHours = reqObj?.estimatedPrepHours ?? fallbackHours;

    if (studentHasSkill(student.skills, skill)) {
      matchedSkillCount += 1;
      satisfied.push({
        label: skill,
        detail: `You already have ${skill} in your profile.`,
        requirementType: 'skill',
      });
    } else {
      learnableSkillGaps.push({
        label: skill,
        detail: `Learnable skill gap — estimated ~${estHours} hrs of focused practice.`,
        requirementType: 'skill',
        estimatedPrepHours: estHours,
      });
    }
  }

  const skillMatchPercent =
    uniqueSkills.length > 0 ? Math.round((matchedSkillCount / uniqueSkills.length) * 100) : 100;

  // 2. Evaluate required documents
  const docs = opportunity.requiredDocuments.length
    ? opportunity.requiredDocuments
    : opportunity.requirements.filter((r) => r.requirementType === 'document').map((r) => r.requirementValue);

  for (const doc of Array.from(new Set(docs))) {
    if (studentHasDocument(student.documentsOwned, doc)) {
      satisfied.push({
        label: doc,
        detail: `Document "${doc}" marked as ready.`,
        requirementType: 'document',
      });
    } else {
      missingDocuments.push({
        label: doc,
        detail: `Prepare or upload "${doc}" before applying.`,
        requirementType: 'document',
        estimatedPrepHours: 1.5,
      });
    }
  }

  // 3. Evaluate structured non-skill, non-document requirements
  const otherReqs = opportunity.requirements.filter(
    (r) => r.requirementType !== 'skill' && r.requirementType !== 'document'
  );

  for (const req of otherReqs) {
    const check = evaluateFixedRequirement(req, student);
    if (check.status === 'satisfied') {
      satisfied.push({
        label: `${req.requirementKey}: ${req.requirementValue}`,
        detail: check.detail,
        requirementType: req.requirementType,
      });
    } else if (check.status === 'failed') {
      fixedRestrictions.push({
        label: `${req.requirementKey}: ${req.requirementValue}`,
        detail: check.detail,
        requirementType: req.requirementType,
      });
    } else {
      unknownRequirements.push({
        label: `${req.requirementKey}: ${req.requirementValue}`,
        detail: check.detail,
        requirementType: req.requirementType,
      });
    }
  }

  if (opportunity.verificationStatus !== 'verified') {
    unknownRequirements.push({
      label: 'Source Verification Pending',
      detail: 'This listing has not completed PathBridge verification; verify official eligibility rules directly.',
      requirementType: 'other',
    });
  }

  const remainingDays = daysUntilDeadline(opportunity.deadline);
  const estimatedPrepHours =
    learnableSkillGaps.reduce((sum, g) => sum + (g.estimatedPrepHours ?? 5), 0) +
    missingDocuments.length * 1.5;

  const availableHoursBeforeDeadline =
    remainingDays !== null && remainingDays > 0
      ? Math.round(((remainingDays * student.dailyStudyMinutes) / 60) * 10) / 10
      : null;

  const isAchievableBeforeDeadline =
    fixedRestrictions.length === 0 &&
    (remainingDays === null ||
      (remainingDays > 0 &&
        (availableHoursBeforeDeadline ?? 0) >= estimatedPrepHours));

  // 4. Deterministic Classification (never conflate skillMatchPercent with eligibility)
  let classification: EligibilityClassification;
  let explanation: string;

  if (remainingDays !== null && remainingDays < 0) {
    classification = 'ineligible';
    fixedRestrictions.unshift({
      label: 'Application Deadline Passed',
      detail: `The deadline was ${Math.abs(remainingDays)} day(s) ago.`,
      requirementType: 'other',
    });
    explanation = 'The application deadline has already passed. Keep an eye out for the next cycle.';
  } else if (fixedRestrictions.length > 0) {
    classification = 'ineligible';
    explanation = `A fixed eligibility restriction prevents qualification (${fixedRestrictions[0].label}). Addressing learnable skills alone will not bypass this restriction.`;
  } else if (unknownRequirements.length > 0 && learnableSkillGaps.length === 0 && missingDocuments.length === 0) {
    classification = 'incomplete_info';
    explanation =
      'No fixed restrictions failed, but one or more eligibility criteria or verification checks require additional profile details or official confirmation.';
  } else if (learnableSkillGaps.length > 0 || missingDocuments.length > 0) {
    classification = unknownRequirements.length > 0 ? 'incomplete_info' : 'potentially_eligible';
    explanation = isAchievableBeforeDeadline
      ? `You meet all fixed rules and match ${skillMatchPercent}% of required skills. With ~${estimatedPrepHours} hrs of focused preparation across ${learnableSkillGaps.length} skill gap(s), you can realistically close the gap before the deadline.`
      : `You meet fixed rules (${skillMatchPercent}% skill match), though ~${estimatedPrepHours} hrs of estimated prep is tight relative to ${remainingDays ?? 0} remaining days. Prioritize core deliverables and checklist items.`;
  } else {
    classification = 'eligible';
    explanation = `Based on available profile and listing information, you satisfy all listed eligibility requirements (${skillMatchPercent}% required skill match).`;
  }

  return {
    opportunityId: opportunity.id,
    classification,
    skillMatchPercent,
    satisfied,
    learnableSkillGaps,
    missingDocuments,
    fixedRestrictions,
    unknownRequirements,
    remainingDays,
    estimatedPrepHours,
    availableHoursBeforeDeadline,
    isAchievableBeforeDeadline,
    explanation,
    cautionNotice:
      'Skill match percentage and preparation estimates measure readiness against listed requirements — they do not represent selection probability or guarantee admission.',
  };
}

export function generatePreparationRoadmap(
  student: StudentProfile,
  opportunity: Opportunity,
  analysis: EligibilityAnalysis,
  overrideDailyMinutes?: number
): LearningRoadmap {
  const dailyMinutes = Math.max(20, overrideDailyMinutes ?? student.dailyStudyMinutes ?? 60);
  const remainingDays = Math.max(3, Math.min(30, analysis.remainingDays ?? 14));
  const missingSkills = analysis.learnableSkillGaps.map((g) => g.label);
  const tasks: RoadmapTask[] = [];

  let currentDay = 1;
  const pushTask = (
    title: string,
    description: string,
    taskType: RoadmapTask['taskType'],
    estimatedMinutes: number,
    resourceTitle?: string,
    resourceUrl?: string
  ) => {
    const day = Math.min(remainingDays, currentDay);
    tasks.push({
      id: generateId('task'),
      dayNumber: day,
      weekNumber: Math.ceil(day / 7),
      title,
      description,
      taskType,
      estimatedMinutes,
      resourceTitle,
      resourceUrl,
      isCompleted: false,
    });
    currentDay = currentDay < remainingDays ? currentDay + 1 : remainingDays;
  };

  for (const skill of missingSkills) {
    const norm = normalizeSkill(skill);
    const res = SKILL_RESOURCES[norm] ?? {
      title: `${skill} Official Documentation & Starter Guide`,
      url: `https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(skill)}`,
      hours: 6,
      exercise: `Complete one small practical exercise demonstrating ${skill}.`,
    };

    pushTask(
      `Learn ${skill} Core Fundamentals`,
      `Study foundational concepts of ${skill} using structured documentation and take concise notes.`,
      'concept',
      Math.min(dailyMinutes, 60),
      res.title,
      res.url
    );

    pushTask(
      `Hands-on Practice: ${skill}`,
      res.exercise,
      'exercise',
      Math.min(dailyMinutes, 60),
      res.title,
      res.url
    );
  }

  const miniProject: MiniProject = missingSkills.length
    ? {
        title: `${opportunity.title.split(' ').slice(0, 3).join(' ')} Readiness Mini-Project`,
        description: `Build and publish a small, verifiable portfolio artifact combining ${missingSkills.join(' + ')} alongside your existing strengths (${student.skills.slice(0, 3).join(', ') || 'core fundamentals'}).`,
        deliverables: [
          'Working prototype or case study aligned with the opportunity domain',
          'Clean GitHub repository with setup steps, screenshots, and live link',
          '2–3 concise resume bullet points explaining what you built',
        ],
        estimatedHours: 4,
      }
    : {
        title: 'Application Portfolio & Narrative Polish',
        description: 'Refine your best existing project README and align your resume bullets with the opportunity requirements.',
        deliverables: ['Updated project README', 'Tailored 1-page resume PDF'],
        estimatedHours: 2,
      };

  pushTask(
    `Build Mini-Project: ${miniProject.title}`,
    miniProject.description,
    'mini_project',
    Math.min(dailyMinutes, 75)
  );

  for (const doc of analysis.missingDocuments) {
    pushTask(
      `Prepare Document: ${doc.label}`,
      doc.detail,
      'checklist',
      30
    );
  }

  pushTask(
    'Final Application Audit & Submission',
    'Verify official instructions, proofread answers, test portfolio links, and submit at least 24 hours before the deadline.',
    'checklist',
    30
  );

  return {
    id: generateId('roadmap'),
    opportunityId: opportunity.id,
    title: `${opportunity.title} — Preparation Roadmap`,
    dailyMinutes,
    targetDeadline: opportunity.deadline,
    estimatedTotalHours: Math.max(2, Math.round(tasks.reduce((s, t) => s + t.estimatedMinutes, 0) / 60)),
    missingSkills,
    tasks,
    miniProject,
    disclaimer:
      'Preparation durations are estimates based on your daily study schedule and do not guarantee shortlisting or selection.',
    createdAt: new Date().toISOString(),
    status: 'active',
  };
}

export function recalculateRoadmapSchedule(
  roadmap: LearningRoadmap,
  newDailyMinutes: number
): LearningRoadmap {
  const safeMinutes = Math.max(20, Math.min(480, newDailyMinutes));
  const remainingDays = Math.max(3, Math.min(30, daysUntilDeadline(roadmap.targetDeadline) ?? 14));

  const incomplete = roadmap.tasks.filter((t) => !t.isCompleted);
  const completed = roadmap.tasks.filter((t) => t.isCompleted);

  let dayCursor = 1;
  let dayMinutesUsed = 0;

  const rescheduledIncomplete = incomplete.map((task) => {
    if (dayMinutesUsed + task.estimatedMinutes > safeMinutes && dayCursor < remainingDays) {
      dayCursor += 1;
      dayMinutesUsed = 0;
    }
    dayMinutesUsed += task.estimatedMinutes;
    return {
      ...task,
      dayNumber: dayCursor,
      weekNumber: Math.ceil(dayCursor / 7),
    };
  });

  const merged = [...completed, ...rescheduledIncomplete].sort((a, b) => a.dayNumber - b.dayNumber);
  const allDone = merged.length > 0 && merged.every((t) => t.isCompleted);

  return {
    ...roadmap,
    dailyMinutes: safeMinutes,
    tasks: merged,
    status: allDone ? 'completed' : 'active',
  };
}
