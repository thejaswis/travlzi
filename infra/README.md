# Travlzi AWS infrastructure — free-first starter

This CDK app adds a small serverless API alongside the existing static GitHub Pages website. It does not migrate the website, change the homepage chatbot, or change the planner's current local-storage behaviour.

## What is included

- API Gateway HTTP API with low default route throttling (2 requests/second, burst of 4).
- One Node.js 22 Lambda with 256 MB memory, a 10-second timeout and reserved concurrency of 2.
- One-week CloudWatch log retention.
- `GET /health` for a basic health check.
- `POST /api/itinerary` validates the existing planner request shape, then returns `503 AI_NOT_CONFIGURED`.

AI provider calls, model services, databases, authentication, custom domains, NAT gateways and always-on compute are deliberately not included. The existing planner catches the 503 and falls back to its built-in local starter itinerary. The homepage helper remains its current scripted FAQ-style assistant.

## Free-tier and cost notes

This is designed to keep a small experiment inexpensive, not to guarantee a zero bill. AWS eligibility and allowances depend on the account age, account plan, region, service and current AWS terms. Lambda has an ongoing free usage allowance; API Gateway HTTP API has a time-limited free allowance for eligible new customers. Check the AWS Free Tier and service pricing pages for the account before deployment.

The API's throttling and Lambda reserved concurrency reduce runaway traffic, but they are **not a hard spending cap**. CloudWatch logs, data transfer, requests above eligible allowances and other account activity can still incur charges. Do not deploy until the AWS account owner has reviewed the estimate, billing alerts and account plan. Keep the existing GitHub Pages hosting for now.

Useful references:
- https://aws.amazon.com/free/
- https://aws.amazon.com/lambda/pricing/
- https://aws.amazon.com/api-gateway/pricing/

## Build and synthesize

From this directory:

```bash
npm install
npm run build
npm run synth
```

To deploy later, an AWS account owner should first review the AWS Free Tier eligibility and billing settings, then configure credentials and run:

```bash
npx cdk bootstrap aws://ACCOUNT_ID/ap-south-1
npm run diff
npm run deploy
```

Review the proposed resources and estimated charges before approving deployment. Nothing in this repository deploys AWS resources automatically.

## Connect the website later

Only after an AI provider has been deliberately selected and implemented, copy the `PlannerApiEndpoint` CloudFormation output and configure it before `planner.js` loads:

```html
<script>
  window.TRAVLZI_CONFIG = {
    aiEndpoint: "https://YOUR_API_ID.execute-api.ap-south-1.amazonaws.com/api/itinerary"
  };
</script>
<script src="planner.js" defer></script>
```

Do not set this endpoint while the handler is still returning `503 AI_NOT_CONFIGURED`; the existing local itinerary generator already works without it.

## Security notes

- No provider credentials or other secrets are needed for this starter.
- Never put provider credentials in HTML, JavaScript, JSON content files, or Git.
- CORS restricts browser origins but is not authentication; non-browser clients can still call a public API.
- Before accepting public traffic, add suitable abuse controls (for example, CAPTCHA or authenticated requests), request validation, monitoring and provider-specific safeguards.
- Validate and bound any future model response to the planner's expected `{ days: [...] }` shape.
