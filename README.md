# Opportia (opporita.com)

> **Verified Student Opportunity Platform** — Discover verified scholarships, internships, hackathons, fellowships, and mentorship programs with rule-based eligibility calculation and AI-powered preparation roadmaps.

---

## ✨ Features

- **Continuous Liquid Silk & Sunrise Animations:** High-performance procedural SVG wave morphing rendered with `requestAnimationFrame` and Catmull-Rom cubic Bézier splines (Apple wallpaper & luxury silk inspired).
- **Opportunity Discovery (`/opportunities`):** Filter by education level, location, deadline window, eligibility status, and category pills (Scholarships, Internships, Hackathons, Fellowships, Mentorship).
- **Reverse Opportunity Engine (`/reverse-engine`):** Separates fixed restrictions from learnable skill gaps and generates milestone preparation timelines before deadlines close.
- **AI Poster Scanner (`/scanner`):** Extracts eligibility, deadlines, and opportunity requirements from student opportunity posters and PDFs using Gemini AI.
- **Trust Checker:** Automated risk indicator analysis flagging suspicious listings with transparent signals.
- **The Opportunity Journey (`/dashboard`):** Unified 6-milestone interactive student journey tracking onboarding, discovery, reverse analysis, skill roadmap, application prep, and final submission.
- **Universal Search (`Cmd + K` / `Ctrl + K`):** Quick navigation across opportunities, tools, and platform pages.
- **Dark & Light Mode:** Midnight purple theme (`#25104F`) and warm ivory theme (`#FAF8F5`) with smooth transitions.
- **Accessibility:** Full `prefers-reduced-motion` compliance, ARIA landmarks, and keyboard navigable controls.

---

## 🎨 Color Palette

| Color | Hex | Usage |
|---|---|---|
| **Warm Ivory** | `#FAF8F5` | Primary background (Light mode) |
| **Royal Indigo** | `#635BFF` | Interactive accent & focus rings |
| **Midnight Purple** | `#25104F` | Primary text, headers & dark surfaces |
| **Primary Purple** | `#5B21B6` | Brand highlights & category badges |
| **Soft Lavender** | `#E9DDFB` | Secondary silk waves & badges |
| **Pastel Blue** | `#C9D2FF` | Secondary silk wave gradients |
| **Soft Peach** | `#FCE0D5` | Sunrise glow & warm silk accents |
| **Ink Black** | `#15121D` | High-contrast copy |

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/yashtuniya321-hub/Opporita.git
cd Opporita

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start development server
npm run dev
```

The app will be running at `http://localhost:5173/`.

### Production Build

```bash
npm run build
npm run preview
```

---

## 🛠️ Tech Stack

- **Framework:** React 19 + TypeScript
- **Bundler:** Vite
- **Styling:** Tailwind CSS + Radix UI
- **Animations:** Procedural SVG (`requestAnimationFrame`), CSS Keyframes, Framer Motion
- **Icons:** Lucide React
- **AI Guidance:** Google Gemini Flash
- **Backend / Auth:** Supabase (optional / demo mode fallback included)

---

## 📄 License

MIT License — see LICENSE for details.
