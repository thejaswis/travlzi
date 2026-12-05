# Travlzi AWS infrastructure

This document describes the intended production architecture and the currently deployed backend. The target hosting design is **private GitHub source + AWS Amplify Hosting + the existing AWS serverless backend**. GitHub remains the single source of truth; CodeCommit is not part of the deployment path.

## Target architecture

- **Source control:** the existing GitHub repository, `thejaswis/travlzi`, set to private after the hosting migration is verified.
- **Frontend hosting:** AWS Amplify Hosting connected directly to the GitHub repository. Amplify builds and publishes the static website from `main`.
- **Domain:** `travlzi.com` and `www.travlzi.com` point to the Amplify-hosted site after domain and HTTPS validation.
- **Authentication:** Amazon Cognito email/password sign-up, email verification, sign-in and password reset.
- **Application API:** API Gateway HTTP API with Cognito JWT authorization on account profile and saved-trip routes, backed by Lambda.
- **Persistence:** the existing DynamoDB table `travlzi-user-data` in `ap-south-1`, preserved in place.
- **CI/CD:** GitHub Actions for code validation; Amplify connected to GitHub for frontend build and deployment.
- **CodeCommit:** not used. Do not create a second source repository or mirror the code there.

## Safe hosting migration sequence

1. Keep the current GitHub Pages deployment and public repository unchanged while setting up Amplify.
2. Connect Amplify directly to GitHub and deploy the `main` branch. Grant the Amplify GitHub App access only to this repository.
3. Validate the Amplify build, routes (`/planner.html`, `/account.html`), assets, Cognito sign-up/verification/sign-in/password reset, API calls, saved trips and planner interactions.
4. Add the exact Amplify HTTPS origin to the API CORS allow-list and deploy the reviewed CDK change if required. Do not guess the Amplify hostname.
5. Configure `travlzi.com` and `www.travlzi.com` in Amplify; verify DNS, certificate issuance, redirects and HTTPS.
6. Switch the domain only after the Amplify-hosted site passes checks. Keep the old hosting path available for rollback until the new site is stable.
7. Only after Amplify is confirmed as the production host, disable GitHub Pages publishing and change the GitHub repository visibility to private. Verify the public website still works after the repository becomes private.
8. Do not delete the CodeCommit repository or existing AWS resources as part of this migration unless separately reviewed and explicitly approved.

**Important:** Making a repository private before migrating off GitHub Pages can interrupt a Free-plan Pages site. A private source repository can still feed a public Amplify website. The website remains publicly accessible; repository source code does not.

## Included AWS backend

- Cognito User Pool with email/password sign-up and sign-in. Google identity provider is not configured.
- Email verification, resend-code and password-recovery flows through Cognito.
- Public browser app client with no client secret.
- API Gateway HTTP API with Cognito JWT authorization on profile and saved-trip routes.
- Lambda API handler for account profiles and saved trips.
- Existing DynamoDB table imported by name. CDK does not create, replace or migrate this table.
- Monthly AWS Budget of USD 20 with actual-cost email alerts at 75% ($15) and 100% ($20), sent to supporttravlzi@gmail.com.

## Existing DynamoDB table — preserved

The deployed table is `travlzi-user-data` in `ap-south-1`.

| Setting | Existing value |
| --- | --- |
| Billing | On-demand / PAY_PER_REQUEST |
| Partition key | `userId` (String) |
| Sort key | `recordKey` (String) |
| Encryption | AWS KMS |
| Global secondary indexes | None currently configured |

The CDK stack uses `dynamodb.Table.fromTableName(..., 'travlzi-user-data')` and grants the Lambda read/write access. This attaches the application to the already-deployed table instead of creating a second table or replacing existing data.

Current item conventions used by the Lambda:
- Profile: `userId=<Cognito sub>`, `recordKey=PROFILE`
- Saved trip: `userId=<Cognito sub>`, `recordKey=TRIP#<UUID>`

Any future table schema change must be reviewed against the live table first and recorded as a deliberate infrastructure/data migration. Do not replace this table as part of a normal website deployment.

## API routes

- GET `/health` (public)
- POST `/api/itinerary` (public; validates input, then returns `AI_NOT_CONFIGURED` because AI generation is not enabled)
- GET, PUT `/api/profile` (authenticated)
- GET, POST `/api/trips` (authenticated)
- DELETE `/api/trips/{tripId}` (authenticated)

The browser sends a Cognito access token in the `Authorization: Bearer` header for authenticated routes. Never put user passwords, AWS credentials, access keys or client secrets in the website or repository.

## Current backend and deployment notes

Region: `ap-south-1` (Mumbai). Review the CDK diff and synthesized CloudFormation before any backend deployment. AWS Budget notifications are alerts, not a hard spending cap; charges can exceed $20.

The frontend hosting migration is a separate step from CDK backend deployment. Do not redeploy or recreate the DynamoDB table to change frontend hosting. Use a dedicated least-privilege IAM deployment role; do not use root credentials for routine deployments.
