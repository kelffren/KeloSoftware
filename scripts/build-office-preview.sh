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
npm run build
