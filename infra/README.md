# Travlzi AWS infrastructure

This branch prepares a low-traffic, serverless account backend for the existing GitHub Pages site.

## Included
- Cognito User Pool with **email/password sign-up and sign-in only**. Google identity provider is not configured.
- Email verification and password recovery through Cognito.
- Public browser app client with no client secret; use Cognito SRP from the website.
- DynamoDB on-demand table for user profiles and saved trips.
- API Gateway HTTP API with Cognito JWT authorization on profile/trip routes.
- Existing public itinerary endpoint remains a validation-only placeholder; AI is not enabled.
- Monthly AWS Budget of USD 20 with actual-cost alert at 75% ($15) and forecast alert at 100%, sent to supporttravlzi@gmail.com.
- Lambda concurrency and API throttling limits; these reduce risk but do not create a hard spending cap.

## API routes
- GET /health (public)
- POST /api/itinerary (public; returns AI_NOT_CONFIGURED after validation)
- GET, PUT /api/profile (authenticated)
- GET, POST /api/trips (authenticated)
- DELETE /api/trips/{tripId} (authenticated)

The browser must send a Cognito **access token** in the Authorization: Bearer header for authenticated routes. Never put user passwords or AWS credentials in the website or repository.

## Deployment notes
Region defaults to ap-south-1 (Mumbai). Review the synthesized CloudFormation and monthly budget configuration before deployment. The AWS Budgets notifications are alerts, not a hard cap; charges can exceed $20. Budget notifications can take time to arrive and AWS account eligibility/pricing varies.

Use a dedicated least-privilege IAM deployment role rather than root credentials. Deploy only after the account owner has reviewed the CDK diff and budget.

## Website integration still required
The static website does not yet have the sign-up/sign-in screens or Cognito client integration. Implement those using AWS Amplify Auth (email/password + SRP) and the output UserPoolId/UserPoolClientId. Preserve existing local planner data and offer an explicit import/sync step after sign-in.
