#!/usr/bin/env bash
set -euo pipefail
mkdir -p modules/office-preview
 git clone https://github.com/VictorSandovalDev/OpenOfficeForAll.git modules/office-preview/upstream
cd modules/office-preview/upstream
git checkout --detach 23d6b8999396f9e9d51291bf85bd7b72161f833f
npm ci --include=dev
npm test
npm run build
