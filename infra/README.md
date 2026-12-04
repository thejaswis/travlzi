# Travlzi AWS infrastructure

This CDK app adds a server-side HTTP API for the existing static GitHub Pages trip planner. It does not migrate the website or change its current local-storage behaviour.

## Current integration

The existing `planner.js` posts these fields to `TRAVLZI_CONFIG.aiEndpoint`:
`destination`, `origin`, `startDate`, `endDate`, `travellers`, `style`, and `budgetPerPerson`.

The API route is `POST /api/itinerary`. The Lambda currently validates the request and returns `503 AI_PROVIDER_NOT_CONFIGURED`; the existing planner catches this and uses its local starter itinerary. Choose and configure an AI provider before enabling generated itineraries.

## Deploy

From this directory:

```bash
npm install
npm run build
npx cdk bootstrap aws://ACCOUNT_ID/ap-south-1
npm run synth
npm run diff
npm run deploy
```

Review the diff and AWS charges before deploying. The stack creates an API Gateway HTTP API, a Node.js Lambda and a CloudWatch log group. API Gateway has basic route throttling and CORS is restricted to the Travlzi website origins.

## Connect the website

Copy the `PlannerApiEndpoint` CloudFormation output and configure it before `planner.js` loads:

```html
<script>
  window.TRAVLZI_CONFIG = {
    aiEndpoint: "https://YOUR_API_ID.execute-api.ap-south-1.amazonaws.com/api/itinerary"
  };
</script>
<script src="planner.js" defer></script>
```

The API is intentionally not wired into the live site by this infrastructure commit. Select an AI provider, add server-side secret retrieval and response validation, then configure the endpoint on the website.

## Security notes

- Never put provider credentials in HTML, JavaScript, JSON content files, or Git.
- Add provider-specific secrets to AWS Secrets Manager when the provider is selected.
- Add abuse controls appropriate to the public endpoint (for example, CAPTCHA or authenticated requests, quotas, and monitoring) before production use.
- Validate and bound the provider response to the planner's expected `{ days: [...] }` shape.
