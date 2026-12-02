# Deployment Readiness

**Status: Not approved for release.** The current local release branch and documentation changes have not been pushed, merged, or deployed. No Netlify settings were changed.

## Verified local and GitHub state

- Local branch: `restoration/local-ai-patient`.
- The local branch is based on `origin/verification/mobile-byok-recovery`; the remote PR source branch has not been updated.
- Pull Request #1 is an open draft targeting `main`. Review the current PR and its checks again after any approved push.
- The local simulator remains available at <http://127.0.0.1:3994>. Server-side Gemini mode reports disabled.
- Application tests, lint, TypeScript, and production build passed during earlier restoration verification. They were not repeated for this documentation-only change.
- No additional live Gemini request was made or is authorized.

## Netlify site and build configuration

The existing production site is <https://aipatient.netlify.app>. Its dashboard was inspected read-only:

| Setting | Verified value |
|---|---|
| Connected repository | `KeyToCoding/ai-patient-simulator` |
| Framework | Next.js |
| Base directory | `/` |
| Package directory | Unset |
| Build command | `npm run build` |
| Publish directory | `.next` |
| Functions directory | `netlify/functions` |
| Production branch | `main` |
| Branch deploys | Production branch only |
| Pull-request deploy previews | Enabled |
| Untrusted deploys | Approval required |
| Build image | Ubuntu Noble 24.04 |
| `NODE_VERSION` override | Unset |

These are current site settings, not settings changed by this task. The existing site is Git-connected; do not bypass it with a direct production CLI deploy.

## Approval-gated release procedure

Do not run these commands until the owner explicitly approves publishing:

1. Update PR #1's existing source branch from the verified local release branch:

   ```bash
   git push origin restoration/local-ai-patient:verification/mobile-byok-recovery
   ```

2. Review the GitHub checks and Netlify deploy preview. Untrusted preview deployments require approval. Confirm the preview remains in Scripted demo mode unless the user separately authorizes a live Gemini test; no such test is authorized here.
3. After separate approval, mark PR #1 ready and merge it:

   ```bash
   gh pr ready 1 --repo KeyToCoding/ai-patient-simulator
   gh pr merge 1 --repo KeyToCoding/ai-patient-simulator --merge --delete-branch=false
   ```

4. The merge to `main` should trigger the existing Git-connected Netlify production flow. Verify the resulting deployment and production smoke checks only after deployment is approved.

Do not force-push, rewrite published history, change production settings, or run `netlify deploy --prod` as part of this proposal.

## Safety gates

- Keep `GEMINI_LIVE_ENABLED` unset on the public deployment. Personal Gemini BYOK is a separate browser-to-Google flow and does not require the server-side flag.
- Use only fictional cases and keep secrets out of the repository, screenshots, and reports.
- Do not enable external database persistence; JSON reports remain local downloads.
- Verify attribution and the final PR diff before publishing. See [the local restoration report](./FINAL_LOCAL_RESTORATION_REPORT.md).
