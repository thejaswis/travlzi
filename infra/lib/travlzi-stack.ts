import * as path from 'node:path';
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as apigwv2 from 'aws-cdk-lib/aws-apigatewayv2';
import * as integrations from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';

export class TravlziStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // Small defaults and reserved concurrency help keep a low-traffic
    // starter deployment predictable. They are not a hard spending cap.
    const plannerHandler = new lambda.Function(this, 'PlannerHandler', {
      functionName: 'travlzi-planner-api',
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'planner.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '..', 'lambda')),
      memorySize: 256,
      timeout: cdk.Duration.seconds(10),
      reservedConcurrentExecutions: 2,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    const api = new apigwv2.HttpApi(this, 'PlannerHttpApi', {
      apiName: 'travlzi-planner-api',
      description: 'Starter serverless API for the Travlzi static website',
      corsPreflight: {
        allowOrigins: ['https://travlzi.com', 'https://www.travlzi.com'],
        allowMethods: [
          apigwv2.CorsHttpMethod.GET,
          apigwv2.CorsHttpMethod.POST,
        ],
        allowHeaders: ['content-type'],
        maxAge: cdk.Duration.hours(1),
      },
      defaultRouteSettings: {
        throttlingBurstLimit: 4,
        throttlingRateLimit: 2,
      },
    });

    const integration = new integrations.HttpLambdaIntegration(
      'PlannerLambdaIntegration',
      plannerHandler,
    );

    api.addRoutes({
      path: '/health',
      methods: [apigwv2.HttpMethod.GET],
      integration,
    });

    api.addRoutes({
      path: '/api/itinerary',
      methods: [apigwv2.HttpMethod.POST],
      integration,
    });

    new cdk.CfnOutput(this, 'PlannerApiEndpoint', {
      value: api.apiEndpoint,
      description: 'Base URL for the Travlzi API; append /api/itinerary for planner requests.',
    });

    new cdk.CfnOutput(this, 'HealthCheckUrl', {
      value: `${api.apiEndpoint}/health`,
    });
  }
}
