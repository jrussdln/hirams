---
name: GitPush
description: Stage, commit, and push the current work in the HIRAMS repo to origin. Use when the user asks to save, commit, push, or upload changes to GitHub.
---

# GitPush

Stage local changes, create a commit, and push it to `origin`. The repo root is the workspace folder that contains both `apiHirams/` (Laravel) and `hirams/` (React). All commands below run from that root.

## When to use

- User says "commit and push", "push this", "save to git", "upload changes".
- User asks to run `git add .`, `git commit`, and `git push`.

## Preconditions

1. Confirm the workspace is a git repo and note the current branch:

   ```powershell
   git rev-parse --is-inside-work-tree
   git branch --show-current
   git remote -v
   ```

   Expected remote: `origin` → `https://github.com/jrussdln/hirams.git`, branch `main`.

2. Inspect what will be included before staging:

   ```powershell
   git status --short
   ```

## Workflow

1. **Stage** — by default stage only the files relevant to the task:

   ```powershell
   git add <path1> <path2>
   ```

   If the user explicitly asks for `git add .`, stage everything, but first warn them that this also includes any unrelated or pre-existing changes shown by `git status --short`.

2. **Verify the staged set**:

   ```powershell
   git diff --cached --stat
   ```

   If anything unexpected is staged (secrets, build output, unrelated work), unstage it before committing:

   ```powershell
   git restore --staged <path>
   ```

3. **Commit** with a message that describes the change. Prefer a short imperative summary; use the user's exact message if they supplied one:

   ```powershell
   git commit -m "<message>"
   ```

4. **Push** to the tracking branch:

   ```powershell
   git push
   ```

   For a new branch:

   ```powershell
   git push -u origin <branch>
   ```

5. **Confirm** the push succeeded and report the commit hash and branch:

   ```powershell
   git log -1 --oneline
   git status --short
   ```

## Rules

- Never commit `.env`, credentials, tokens, or `vendor/` / `node_modules/` output.
- Never use `git push --force` unless the user explicitly requests it.
- Do not change branch or remote without asking.
- If the user gives an exact command sequence (for example `git add .`, `git commit -m "..."`, `git push`), follow it verbatim, then report exactly what was included in the commit.
- If the push is rejected (non-fast-forward), stop and tell the user; suggest `git pull --rebase` only after they confirm.

## Troubleshooting

| Problem | Fix |
|---|---|
| Push rejected: non-fast-forward | Ask before `git pull --rebase`, then push again. |
| No upstream branch | `git push -u origin <branch>`. |
| Authentication failure | Ask the user to check their GitHub credentials / PAT. |
| Nothing to commit | `git status --short` is clean — report that there was nothing to push. |
| Line-ending warnings (`LF will be replaced by CRLF`) | Harmless on Windows; no action needed. |
