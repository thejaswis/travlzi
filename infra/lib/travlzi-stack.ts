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

    const plannerHandler = new lambda.Function(this, 'PlannerHandler', {
      functionName: 'travlzi-planner-api',
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'planner.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '..', 'lambda')),
      memorySize: 512,
      timeout: cdk.Duration.seconds(25),
      logRetention: logs.RetentionDays.ONE_MONTH,
      environment: {
        NODE_OPTIONS: '--enable-source-maps',
        AI_PROVIDER: 'not-configured',
      },
    });

    const api = new apigwv2.HttpApi(this, 'PlannerHttpApi', {
      apiName: 'travlzi-planner-api',
      description: 'AI itinerary endpoint consumed by planner.js',
      corsPreflight: {
        allowOrigins: ['https://travlzi.com', 'https://www.travlzi.com'],
        allowMethods: [apigwv2.CorsHttpMethod.POST],
        allowHeaders: ['content-type'],
        maxAge: cdk.Duration.hours(1),
      },
      defaultRouteSettings: {
        throttlingBurstLimit: 10,
        throttlingRateLimit: 5,
      },
    });

    api.addRoutes({
      path: '/api/itinerary',
      methods: [apigwv2.HttpMethod.POST],
      integration: new integrations.HttpLambdaIntegration(
        'PlannerLambdaIntegration',
        plannerHandler,
      ),
    });

    new cdk.CfnOutput(this, 'PlannerApiEndpoint', {
      value: api.apiEndpoint,
      description: 'Set this as TRAVLZI_CONFIG.aiEndpoint in the website.',
    });
  }
}
