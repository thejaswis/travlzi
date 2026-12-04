import * as path from 'node:path';
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as apigwv2 from 'aws-cdk-lib/aws-apigatewayv2';
import * as integrations from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as authorizers from 'aws-cdk-lib/aws-apigatewayv2-authorizers';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';

export class TravlziStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // Email/password accounts only. The browser app is a public client:
    // no client secret is generated or embedded in the website.
    const userPool = new cognito.UserPool(this, 'TravlziUserPool', {
      userPoolName: 'travlzi-users',
      selfSignUpEnabled: true,
      signInAliases: { email: true },
      autoVerify: { email: true },
      standardAttributes: {
        email: { required: true, mutable: true },
        fullname: { required: false, mutable: true },
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      passwordPolicy: {
        minLength: 10,
        requireDigits: true,
        requireLowercase: true,
        requireUppercase: true,
        requireSymbols: false,
      },
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    const userPoolClient = userPool.addClient('TravlziWebClient', {
      userPoolClientName: 'travlzi-public-web',
      generateSecret: false,
      authFlows: {
        userSrp: true,
        userPassword: true,
      },
      preventUserExistenceErrors: true,
      enableTokenRevocation: true,
      accessTokenValidity: cdk.Duration.minutes(60),
      idTokenValidity: cdk.Duration.minutes(60),
      refreshTokenValidity: cdk.Duration.days(30),
    });

    const userData = new dynamodb.Table(this, 'TravlziUserData', {
      tableName: 'travlzi-user-data',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'recordKey', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    const apiHandler = new lambda.Function(this, 'PlannerHandler', {
      functionName: 'travlzi-planner-api',
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'planner.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '..', 'lambda')),
      memorySize: 256,
      timeout: cdk.Duration.seconds(10),
      reservedConcurrentExecutions: 2,
      logRetention: logs.RetentionDays.ONE_WEEK,
      environment: {
        USER_DATA_TABLE: userData.tableName,
      },
    });
    userData.grantReadWriteData(apiHandler);

    const api = new apigwv2.HttpApi(this, 'PlannerHttpApi', {
      apiName: 'travlzi-planner-api',
      description: 'Travlzi planner and authenticated account API',
      corsPreflight: {
        allowOrigins: ['https://travlzi.com', 'https://www.travlzi.com'],
        allowMethods: [
          apigwv2.CorsHttpMethod.GET,
          apigwv2.CorsHttpMethod.POST,
          apigwv2.CorsHttpMethod.PUT,
          apigwv2.CorsHttpMethod.DELETE,
        ],
        allowHeaders: ['content-type', 'authorization'],
        maxAge: cdk.Duration.hours(1),
      },
      defaultRouteSettings: {
        throttlingBurstLimit: 4,
        throttlingRateLimit: 2,
      },
    });

    const integration = new integrations.HttpLambdaIntegration(
      'PlannerLambdaIntegration',
      apiHandler,
    );

    const jwtAuthorizer = new authorizers.HttpJwtAuthorizer(
      'TravlziCognitoAuthorizer',
      userPool.userPoolProviderUrl,
      { jwtAudience: [userPoolClient.userPoolClientId] },
    );

    api.addRoutes({
      path: '/health',
      methods: [apigwv2.HttpMethod.GET],
      integration,
    });

    // Existing planner remains available without an account.
    api.addRoutes({
      path: '/api/itinerary',
      methods: [apigwv2.HttpMethod.POST],
      integration,
    });

    // Profile and saved-trip routes require a valid Cognito access token.
    api.addRoutes({
      path: '/api/profile',
      methods: [apigwv2.HttpMethod.GET, apigwv2.HttpMethod.PUT],
      integration,
      authorizer: jwtAuthorizer,
    });
    api.addRoutes({
      path: '/api/trips',
      methods: [apigwv2.HttpMethod.GET, apigwv2.HttpMethod.POST],
      integration,
      authorizer: jwtAuthorizer,
    });
    api.addRoutes({
      path: '/api/trips/{tripId}',
      methods: [apigwv2.HttpMethod.DELETE],
      integration,
      authorizer: jwtAuthorizer,
    });

    // Monthly cost notifications are alerts, not a hard AWS spending cap.
    new cognito.CfnUserPool(this, 'UnusedPlaceholder', {
      userPoolName: 'travlzi-placeholder-not-used',
    }).overrideLogicalId('UnusedPlaceholderDisabled');

    new cdk.CfnResource(this, 'MonthlyBudget', {
      type: 'AWS::Budgets::Budget',
      properties: {
        Budget: {
          BudgetName: 'travlzi-monthly-cost-budget',
          BudgetLimit: { Amount: 20, Unit: 'USD' },
          TimeUnit: 'MONTHLY',
          BudgetType: 'COST',
        },
        NotificationsWithSubscribers: [
          {
            Notification: {
              NotificationType: 'ACTUAL',
              ComparisonOperator: 'GREATER_THAN',
              Threshold: 75,
              ThresholdType: 'PERCENTAGE',
            },
            Subscribers: [
              { SubscriptionType: 'EMAIL', Address: 'supporttravlzi@gmail.com' },
            ],
          },
          {
            Notification: {
              NotificationType: 'FORECASTED',
              ComparisonOperator: 'GREATER_THAN',
              Threshold: 100,
              ThresholdType: 'PERCENTAGE',
            },
            Subscribers: [
              { SubscriptionType: 'EMAIL', Address: 'supporttravlzi@gmail.com' },
            ],
          },
        ],
      },
    });

    new cdk.CfnOutput(this, 'PlannerApiEndpoint', {
      value: api.apiEndpoint,
      description: 'Base URL for the Travlzi API.',
    });
    new cdk.CfnOutput(this, 'HealthCheckUrl', {
      value: `${api.apiEndpoint}/health`,
    });
    new cdk.CfnOutput(this, 'UserPoolId', {
      value: userPool.userPoolId,
    });
    new cdk.CfnOutput(this, 'UserPoolClientId', {
      value: userPoolClient.userPoolClientId,
    });
    new cdk.CfnOutput(this, 'UserDataTableName', {
      value: userData.tableName,
    });
  }
}
