#!/usr/bin/env bash
set -euo pipefail
mkdir -p modules/office-preview
if [ ! -d modules/office-preview/upstream/.git ]; then
  git clone https://github.com/VictorSandovalDev/OpenOfficeForAll.git modules/office-preview/upstream
fi
cd modules/office-preview/upstream
git checkout --detach 23d6b8999396f9e9d51291bf85bd7b72161f833f
npm ci --include=dev
# Test defaults must not inherit the production edit policy or account settings.
env -u EDIT_POLICY -u ACCOUNTS -u OFFICE_ACCESS_KEY -u OFFICE_ADMIN_KEY -u HOST -u PORT npm test
python3 - <<'PY'
from pathlib import Path
p=Path('src/App.tsx')
s=p.read_text()
old='const [profile, setProfile] = useState<{ name: string; color: string; avatar: AvatarLook; accessKey: string; adminKey: string; sessionToken: string } | null>(null);'
new=old.replace('(null);',"""(() => {
    if (!new URLSearchParams(location.search).has('keloPreview') || room !== 'mi-oficina') return null;
    const name = localStorage.getItem('office-name') || ('Invitado ' + crypto.randomUUID().slice(0, 6));
    localStorage.setItem('office-name', name);
    return { name, color: localStorage.getItem('office-color') || COLORS[0], avatar: readLook(name), accessKey: '', adminKey: '', sessionToken: '' };
  });""")
assert s.count(old)==1
p.write_text(s.replace(old,new))
PY
python3 - <<'PY'
from pathlib import Path
p=Path('src/App.tsx')
s=p.read_text()
anchor='  const [profile, setProfile]'
assert s.count(anchor)==1
s=s.replace(anchor,'  const [mobileChatList, setMobileChatList] = useState(false);\n'+anchor)
s=s.replace('<div className="app-shell">','<div className={`app-shell${showChatView ? ` mobile-chat ${mobileChatList ? "mobile-chat-list" : "mobile-chat-thread"}` : ""}`}>')
s=s.replace("setPanel(old => old === 'chat' ? 'people' : 'chat');","setMobileChatList(false); setPanel(old => old === 'chat' ? 'people' : 'chat');")
s=s.replace('<div className="chat-sidebar">','<div className="chat-sidebar" onClick={event => { if (event.target instanceof Element && event.target.closest(".chat-nav-row")) setMobileChatList(false); }}>')
s=s.replace('{showChatView && <ChatView','{showChatView && <button type="button" className="mobile-chat-back" onClick={() => setMobileChatList(true)}>← Chats</button>}\n        {showChatView && <ChatView')
assert 'mobile-chat-back' in s and 'mobile-chat-thread' in s
p.write_text(s)
PY
cat >> src/styles.css <<'KELO_CSS'
/* KELO mobile chat: one pane, no desktop overflow. */
.mobile-chat-back{display:none}
@media(max-width:760px){
.app-shell.mobile-chat{height:100dvh;min-height:0;width:100%;max-width:100vw;overflow:hidden;flex-direction:column}
.mobile-chat .rail{order:2;width:100%;height:auto;flex-direction:row;padding:4px 8px calc(4px + env(safe-area-inset-bottom));gap:4px;overflow-x:auto;flex-shrink:0}
.mobile-chat .rail-main,.mobile-chat .rail-bottom{flex-direction:row;width:auto;gap:4px;margin:0;flex:none}.mobile-chat .rail .brand,.mobile-chat .rail-search{margin:0;flex:none}.mobile-chat .rail-search span{display:none}.mobile-chat .nav-item{flex:none;min-width:44px;min-height:44px}
.mobile-chat .workspace{padding:0;gap:0;width:100%;min-height:0;overflow:hidden}
.mobile-chat .side-panel,.mobile-chat .map-area{width:100%;max-width:100%;min-width:0;min-height:0;flex:1;border-radius:0}
.mobile-chat-thread .side-panel,.mobile-chat-list .map-area{display:none}
.mobile-chat .mini-office,.mobile-chat .invite-card,.mobile-chat .touch-pad,.mobile-chat .video-strip,.mobile-chat .meeting-bar{display:none}
.mobile-chat .chat-view{inset:0;border-radius:0;padding-top:44px;min-width:0;max-width:100%;overflow:hidden}
.mobile-chat-back{display:block;position:absolute;top:0;left:0;z-index:15;height:44px;padding:0 16px;background:var(--panel);color:var(--text);font-weight:600;width:100%;text-align:left}
.mobile-chat .chat-view-header{min-width:0;gap:6px;padding:8px 12px}.mobile-chat .chat-title{min-width:0;overflow:hidden}.mobile-chat .chat-title span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mobile-chat .chat-header-tools{gap:4px;flex:none}.mobile-chat .chat-members{display:none}
.mobile-chat .chat-composer{min-width:0;margin:4px 8px 8px}.mobile-chat .chat-composer textarea{font-size:16px;min-width:0;width:100%}.mobile-chat .chat-toolbar{flex-wrap:wrap;gap:2px}.mobile-chat .chat-toolbar button{flex:none;min-height:40px}.mobile-chat .chat-toolbar .chat-send{width:44px;min-height:44px}.mobile-chat .chat-scroll{overscroll-behavior:contain;min-height:0}.mobile-chat .chat-sidebar{min-width:0;overflow:auto}.mobile-chat .panel-search input{font-size:16px}
}

KELO_CSS
cat >> src/styles.css <<'KELO_FULLSCREEN'
@media(max-width:900px), (pointer:coarse){
html,body,#root{width:100%;height:100%;margin:0;overflow:hidden;overscroll-behavior:none}
.app-shell:not(.mobile-chat){width:100%;max-width:100vw;height:100dvh;min-height:0;overflow:hidden;position:relative;flex-direction:column}
.app-shell:not(.mobile-chat) .workspace{width:100%;min-width:0;min-height:0;padding:0;gap:0;overflow:hidden;position:relative}
.app-shell:not(.mobile-chat) .map-area{width:100%;max-width:100%;min-width:0;min-height:0;flex:1;border-radius:0;overflow:hidden}
.app-shell:not(.mobile-chat) .side-panel.panel-people{display:none}
.app-shell:not(.mobile-chat) .side-panel:not(.panel-people){position:absolute;inset:0 auto 0 0;width:min(320px,90%);max-width:90%;z-index:20}
.app-shell:not(.mobile-chat) .rail{order:2;width:100%;height:auto;flex-direction:row;padding:4px 8px calc(4px + env(safe-area-inset-bottom));gap:4px;overflow-x:auto;flex-shrink:0}
.app-shell:not(.mobile-chat) .rail-main,.app-shell:not(.mobile-chat) .rail-bottom{flex-direction:row;width:auto;gap:4px;margin:0;flex:none}
.app-shell:not(.mobile-chat) .rail .brand,.app-shell:not(.mobile-chat) .rail-search{margin:0;flex:none}
.app-shell:not(.mobile-chat) .rail-search span{display:none}
.app-shell:not(.mobile-chat) .nav-item{flex:none;min-width:44px;min-height:44px}
}
KELO_FULLSCREEN
cat >> src/styles.css <<'KELO_IMMERSIVE'
@media(max-width:900px), (pointer:coarse){
.app-shell:not(.mobile-chat) .workspace{flex:1;position:relative}
.app-shell:not(.mobile-chat) .map-area{position:absolute;inset:0;width:100%;height:100%;max-height:none}
.app-shell:not(.mobile-chat) .rail{position:absolute;bottom:calc(8px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100% - 24px);z-index:25;border-radius:18px;background:#151b20d9;box-shadow:0 4px 18px #0004;padding:4px;scrollbar-width:none}
.app-shell:not(.mobile-chat) .rail::-webkit-scrollbar{display:none}
.app-shell:not(.mobile-chat) .rail .brand,.app-shell:not(.mobile-chat) .rail-search{display:none}
.app-shell:not(.mobile-chat) .touch-pad{bottom:calc(72px + env(safe-area-inset-bottom));left:0;right:0;max-width:100%;box-sizing:border-box;pointer-events:none}
.app-shell:not(.mobile-chat) .touch-pad button{pointer-events:auto;min-height:44px;touch-action:none;background:#18232cbb;border-radius:16px}
.app-shell:not(.mobile-chat) .mini-office{display:none}
.app-shell:not(.mobile-chat) .side-panel{max-height:calc(100% - 70px);overflow:auto}
}
KELO_IMMERSIVE
npm run build
