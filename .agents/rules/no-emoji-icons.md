# Rule: Ban Emoji as UI Icons in Frontend Components

## Context & Scope
Áp dụng cho toàn bộ codebase phía Frontend (React/Next.js).

## Banned Constructs
Tuyệt đối không sử dụng bất kỳ ký tự Unicode Emoji nào để làm icon trong giao diện UI:
- ❌ `<span>🔒</span>`, `🔒`
- ❌ `<span>🎮</span>`, `🎮`
- ❌ `<span>⚡</span>`, `⚡`
- ❌ `<span>🏆</span>`, `🏆`
- ❌ `<span>🎯</span>`, `🎯`
- ❌ `<span>👑</span>`, `👑`
- ❌ `<span>🛡️</span>`, `🛡️`
- ❌ `<span>✅</span>`, `✅`
- ❌ `<span>❌</span>`, `❌`
- ❌ `<span>⚠️</span>`, `⚠️`

## Mandatory Replacements
Luôn luôn sử dụng thư viện Vector SVG `lucide-react`:
- Dùng `<Lock size={12-16} className="..." />` thay cho `🔒`
- Dùng `<Gamepad2 size={13-16} className="..." />` thay cho `🎮`
- Dùng `<Zap size={14-16} className="..." />` thay cho `⚡`
- Dùng `<Trophy size={14-16} className="..." />` thay cho `🏆`
- Dùng `<Target size={14-16} className="..." />` thay cho `🎯`
- Dùng `<Crown size={14-16} className="..." />` thay cho `👑`
- Dùng `<Shield size={14-16} className="..." />` thay cho `🛡️`
- Dùng `<CheckCircle2 size={14-16} className="..." />` thay cho `✅`
- Dùng `<XCircle size={14-16} className="..." />` thay cho `❌`
- Dùng `<AlertTriangle size={14-16} className="..." />` thay cho `⚠️`
- Dùng `<RefreshCw size={14-16} className="..." />` thay cho `🔄`
- Dùng `<Flame size={14-16} className="..." />` thay cho `🔥`
