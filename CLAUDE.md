# CLAUDE.md

## Single page

NextRead is a single page app: everything lives on the main page (`app/page.tsx`).
Don't add pages; fold new features into the main page, kept small (a list, a
disclosure, an icon). Only the login and OAuth consent pages stand apart.

## Git workflow

When a requested change is done and checked, commit it and push it straight to
`main`. Don't ask first, and don't use a branch or a pull request.
