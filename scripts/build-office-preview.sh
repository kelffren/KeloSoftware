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
npm run build
