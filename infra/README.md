# Travlzi AWS infrastructure

This branch keeps the existing GitHub-based website deployment and adds the serverless account API in AWS.

## Included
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

The CDK stack uses `dynamodb.Table.fromTableName(..., 'travlzi-user-data')` and grants the Lambda read/write access. This is intentional: it attaches the application to the already-deployed table instead of creating a second table or replacing existing data.

Current item conventions used by the Lambda:
- Profile: `userId=<Cognito sub>`, `recordKey=PROFILE`
- Saved trip: `userId=<Cognito sub>`, `recordKey=TRIP#<UUID>`

Any future table schema change must be reviewed against the live table first and then recorded as a deliberate infrastructure/data migration. Do not replace this table with a newly created table as part of a normal website deployment.

## API routes
- GET `/health` (public)
- POST `/api/itinerary` (public; validates input, then returns `AI_NOT_CONFIGURED` because AI generation is not enabled)
- GET, PUT `/api/profile` (authenticated)
- GET, POST `/api/trips` (authenticated)
- DELETE `/api/trips/{tripId}` (authenticated)

The browser sends a Cognito access token in the `Authorization: Bearer` header for authenticated routes. Never put user passwords, AWS credentials, access keys or client secrets in the website or repository.

## Website and deployment

- GitHub remains the source repository and deployment workflow for the static website.
- The live `main` branch and existing website are kept unchanged until the draft pull request is reviewed and tested.
- The account page uses the deployed Cognito User Pool and public web client configuration.
- Planner drafts remain local to the browser unless the user explicitly saves a trip to their account.
- The API CORS allow-list includes the existing Travlzi website origins and the previously used Amplify preview origin.

## Deployment notes

Region: `ap-south-1` (Mumbai). Review the CDK diff and synthesized CloudFormation before deployment. AWS Budget notifications are alerts, not a hard spending cap; charges can exceed $20. Budget notifications may take time to arrive and AWS pricing/account eligibility can vary.

Use a dedicated least-privilege IAM deployment role. Do not use root credentials for routine deployments. Deploy only after the account owner has reviewed the infrastructure diff and budget.
