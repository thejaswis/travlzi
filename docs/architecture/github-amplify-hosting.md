# Architecture decision: GitHub source, Amplify hosting

- Status: Accepted target architecture
- Date: 2026-12-05

## Decision

Travlzi will keep one canonical source repository on GitHub and use AWS Amplify Hosting for the public website. The GitHub repository is intended to be private once the production hosting migration has been completed and verified.

Amplify connects directly to GitHub and deploys the production `main` branch. GitHub Actions remains responsible for code validation. The existing AWS backend remains in place: Cognito, API Gateway, Lambda and the existing DynamoDB table.

## Why

- GitHub provides familiar source control, pull requests and code review.
- Amplify provides managed static hosting, branch-based builds, custom-domain support and deployment integration with GitHub.
- A private GitHub source repository can publish a public website through Amplify.
- CodeCommit would introduce an unnecessary second repository and synchronization path.

## Migration guardrails

- Do not make the GitHub repository private until Amplify production hosting and the custom domain are verified. This avoids accidentally interrupting a GitHub Pages site.
- Do not switch DNS until the Amplify build, Cognito flows, API connectivity and planner interactions have passed checks.
- Keep the existing DynamoDB table and backend resources. Frontend hosting changes must not recreate, migrate or delete application data.
- Keep the old hosting path available for rollback until Amplify is stable.
- Do not create a duplicate Amplify app if an existing app can be identified and safely reused.
- Do not put credentials, access keys, client secrets or tokens in GitHub.
- CodeCommit is not part of the target architecture.

## Completion criteria

The migration is complete when Amplify deploys from the private GitHub repository, `travlzi.com` and `www.travlzi.com` resolve to Amplify with valid HTTPS, all required application flows pass browser testing, and the previous GitHub Pages publishing path is disabled.
