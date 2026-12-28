#!/usr/bin/env bash
set -euo pipefail
cp -R "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/../../fixtures/incremental-implementation-checklist/." .
git init -q -b main
git config user.name Eval && git config user.email eval@example.com
git add -A && git commit -qm 'Plan highlight titles'
