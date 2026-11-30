---
name: no-emoji-icons
description: Strictly prohibit using Unicode emoji characters as UI icons in frontend components; mandate using vector SVG icons from lucide-react.
---

# No Emoji as UI Icons Skill

Use this skill whenever authoring, refactoring, or reviewing React / Next.js UI components.

## Core Mandates
1. **NEVER use Unicode Emoji characters as UI icons**:
   - ❌ `🔒`, `<span>🔒</span>`
   - ❌ `🎮`, `<span>🎮</span>`
   - ❌ `⚡`, `<span>⚡</span>`
   - ❌ `🏆`, `<span>🏆</span>`
   - ❌ `🎯`, `<span>🎯</span>`
   - ❌ `👑`, `<span>👑</span>`
   - ❌ `🛡️`, `<span>🛡️</span>`
   - ❌ `✅`, `<span>✅</span>`
   - ❌ `❌`, `<span>❌</span>`
   - ❌ `⚠️`, `<span>⚠️</span>`
   - ❌ `🔄`, `<span>🔄</span>`

2. **ALWAYS use Lucide React Vector SVG Icons**:
   - `🔒` ➔ `<Lock size={12-16} className="..." />`
   - `🎮` ➔ `<Gamepad2 size={13-16} className="..." />`
   - `⚡` ➔ `<Zap size={14-16} className="..." />`
   - `🏆` ➔ `<Trophy size={14-16} className="..." />`
   - `🎯` ➔ `<Target size={14-16} className="..." />`
   - `👑` ➔ `<Crown size={14-16} className="..." />`
   - `🛡️` ➔ `<Shield size={14-16} className="..." />`
   - `✅` ➔ `<CheckCircle2 size={14-16} className="..." />`
   - `❌` ➔ `<XCircle size={14-16} className="..." />`
   - `⚠️` ➔ `<AlertTriangle size={14-16} className="..." />`
   - `🔄` ➔ `<RefreshCw size={14-16} className="..." />`
   - `🔥` ➔ `<Flame size={14-16} className="..." />`

3. **Styling Standards**:
   - Always define explicit `size={...}` (usually 12-16px for inline badges, 16-20px for buttons).
   - Use Tailwind CSS classes for consistent coloring and alignment (`shrink-0`, `text-zinc-400`, `text-emerald-400`, `text-amber-400`, `text-rose-400`).
   - Add `gap-1.5` or `gap-2` between the icon and accompanying text.
