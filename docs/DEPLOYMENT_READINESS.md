# Deployment Configuration and Release Workflow

## Existing Netlify site

The existing production site is <https://aipatient.netlify.app>. Its current dashboard configuration was inspected read-only:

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

These are recorded site settings, not values changed by this project documentation. Use the Netlify dashboard to confirm current deployment status and deployed commit.

## Release workflow

1. Push a release branch to the existing GitHub repository using a normal, non-force push.
2. Open or update a pull request targeting `main`; review the complete diff, required GitHub checks, and its matching Netlify deploy preview.
3. Keep the preview in Scripted demo mode for automated checks. Never enter a personal Gemini key or send a live provider request as part of deployment verification.
4. Merge only after required checks and the preview pass. The existing Git-connected workflow should then build the production branch.
5. Verify the production deploy status, deployment ID, source commit, site health, and critical UI paths in the Netlify dashboard and deployed website.

Do not use a direct production deploy command when the Git-connected workflow succeeds. Do not change the existing production settings as part of a routine application release.

## Gemini and persistence safety

- Keep shared server-side Gemini access disabled on public hosting. Personal Gemini BYOK runs from each user's browser and does not require a server-side key.
- Automated and synthetic browser checks must block provider requests. Do not enter real API keys into tests, screenshots, reports, or chat.
- The application exports reports as local JSON downloads. No external database persistence is configured or required for deployment.
- Do not enable billing, paid services, external persistence, or new production credentials as part of this workflow.
