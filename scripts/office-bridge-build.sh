#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../modules/virtual-office"
npm ci --include=dev
env -u EDIT_POLICY -u ACCOUNTS -u OFFICE_ACCESS_KEY -u OFFICE_ADMIN_KEY -u HOST -u PORT npm test
npm run build
test -s ../../site/oficina/index.html
