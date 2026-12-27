#!/usr/bin/env bash
set -euo pipefail

files=$(git diff --name-only --no-renames "$BASE_REF...HEAD" -- . \
  ':(exclude,icase)*.md' \
  ':(exclude,icase)*.png' \
  ':(exclude,icase)*.jpg' \
  ':(exclude,icase)*.jpeg' \
  ':(exclude,icase)*.gif' \
  ':(exclude,icase)*.webp' \
  ':(exclude,icase)*.avif' \
  ':(exclude,icase)*.svg' \
  ':(exclude,icase)*.ico' \
  ':(exclude)docs/design/*.html')
if [ -n "$files" ]; then
  echo "These changed files need the tests:"
  echo "$files"
  echo "need_tests=true" >> "$GITHUB_OUTPUT"
else
  echo "Only images, Markdown files, or design drawings changed, so the tests are skipped."
  echo "need_tests=false" >> "$GITHUB_OUTPUT"
fi
