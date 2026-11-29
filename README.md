# Opportia (opporita.com)

> **Verified Student Opportunity Platform** — A publicly accessible frontend platform connecting students with verified scholarships, internships, hackathons, and fellowships. Features deterministic eligibility calculation and AI-powered preparation roadmaps.

---

## ✨ Highlights

- **Open Access (No Sign-In or Accounts):** Instant, unrestricted access to the dashboard, opportunity discovery, reverse eligibility engine, and roadmaps without creating an account or logging in.
- **Client-Side & Private:** All student preferences, saved opportunities, roadmaps, and application tracking are stored locally in the browser (`localStorage`). No external databases or backend servers are required.
- **Continuous Procedural Background Animations:** Real-time animated liquid silk ribbons on the Landing Page and an animated sunrise mountain landscape on the Opportunity Discovery page.
- **Real Verified Opportunities:** 10 real student opportunities from official organizations (Google Summer of Code, Reliance Foundation, Smart India Hackathon, DAAD WISE, MLH Fellowship, Microsoft Imagine Cup, Harvard CS50, Adobe WIT, Tata Trusts, and MIT OCW).
- **The Opportunity Journey:** Milestone pathway dynamically connected to actual local student activity (discovery, eligibility check, document preparation, and application tracking).
- **Universal Search (`Cmd + K` / `Ctrl + K`):** Instant search modal across opportunities and platform tools.
- **Dark & Light Mode:** Seamless transition between Midnight Purple (`#25104F`) and Warm Ivory (`#FAF8F5`).
- **GitHub Pages Ready:** Configured with `HashRouter` and relative asset paths (`base: './'`) for deployment on GitHub Pages or any static web host.

---

## 🎨 Color Palette

| Color | Hex | Usage |
|---|---|---|
| **Warm Ivory** | `#FAF8F5` | Primary background (Light mode) |
| **Royal Indigo** | `#635BFF` | Interactive accent & focus states |
| **Midnight Purple** | `#25104F` | Primary text, headers & dark surfaces |
| **Primary Purple** | `#5B21B6` | Brand highlights & category badges |
| **Soft Lavender** | `#E9DDFB` | Secondary silk waves & badges |
| **Pastel Blue** | `#C9D2FF` | Secondary silk wave gradients |
| **Soft Peach** | `#FCE0D5` | Sunrise glow & warm silk accents |
| **Ink Black** | `#15121D` | High-contrast typography |

---

## 🚀 Getting Started

### Local Development

```bash
# Clone the repository
git clone https://github.com/yashtuniya321-hub/Opporita.git
cd Opporita

# Install dependencies
npm install

# Start local development server
npm run dev
```

Visit `http://localhost:5173/` in your browser.

### Production Build

```bash
npm run build
npm run preview
```

The output in `dist/` is static and ready to be hosted on GitHub Pages, Vercel, Netlify, or any static hosting service.

---

## 🛠️ Tech Stack

- **Framework:** React 19 + TypeScript
- **Routing:** React Router (`HashRouter` for zero-configuration GitHub Pages compatibility)
- **Bundler:** Vite
- **Styling:** Tailwind CSS + Radix UI
- **Animations:** Procedural SVG (`requestAnimationFrame`), CSS Keyframes, Framer Motion
- **Icons:** Lucide React
- **Storage:** Browser `localStorage` (100% private, zero server footprint)

---

## 📄 License

MIT License
