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
import * as iam from 'aws-cdk-lib/aws-iam';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';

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

    // The table was retained from the initial deployment; import it rather
    // than attempting to create a second table with the same physical name.
    const userData = dynamodb.Table.fromTableName(
      this,
      'TravlziUserData',
      'travlzi-user-data',
    );

    const idProofDeleteAfter = new cdk.CfnParameter(this, 'IdProofDeleteAfter', {
      type: 'String',
      default: 'NOT_CONFIGURED',
      description: 'Deletion date for group-trip ID proofs (YYYY-MM-DD). Set this to the day after the confirmed trip end date before enabling uploads.',
      allowedPattern: '^(NOT_CONFIGURED|[0-9]{4}-[0-9]{2}-[0-9]{2}) 'travlzi-planner-api',
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'planner.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '..', 'lambda')),
      memorySize: 512,
      timeout: cdk.Duration.seconds(28),
      logRetention: logs.RetentionDays.ONE_WEEK,
      environment: {
        USER_DATA_TABLE: userData.tableName,
        ID_PROOF_TABLE: idProofMetadata.tableName,
        ID_PROOF_BUCKET: idProofBucket.bucketName,
        ID_PROOF_DELETE_AFTER: idProofDeleteAfter.valueAsString,
        BEDROCK_MODEL_ID: 'global.amazon.nova-2-lite-v1:0',
      },
    });
    userData.grantReadWriteData(apiHandler);
    idProofMetadata.grantReadWriteData(apiHandler);
    idProofBucket.grantReadWrite(apiHandler);
    new events.Rule(this, 'IdProofExpiryCleanupSchedule', {
      description: 'Remove private group-trip ID proof objects and metadata after the configured trip-end deletion date.',
      schedule: events.Schedule.rate(cdk.Duration.hours(1)),
      targets: [new targets.LambdaFunction(apiHandler, {
        event: events.RuleTargetInput.fromObject({ source: 'travlzi.id-proof-cleanup' }),
      })],
    });
    const bedrockProfileArn = cdk.Fn.join('', [
      'arn:', cdk.Aws.PARTITION, ':bedrock:', cdk.Aws.REGION, ':',
      cdk.Aws.ACCOUNT_ID, ':inference-profile/global.amazon.nova-2-lite-v1:0',
    ]);
    const bedrockFoundationModelArn = cdk.Fn.join('', [
      'arn:', cdk.Aws.PARTITION, ':bedrock:*::foundation-model/amazon.nova-2-lite-v1:0',
    ]);
    apiHandler.addToRolePolicy(new iam.PolicyStatement({
      actions: ['bedrock:InvokeModel'],
      resources: [bedrockProfileArn, bedrockFoundationModelArn],
    }));

    const api = new apigwv2.HttpApi(this, 'PlannerHttpApi', {
      apiName: 'travlzi-planner-api',
      description: 'Travlzi planner and authenticated account API',
      corsPreflight: {
        allowOrigins: [
          'https://travlzi.com',
          'https://www.travlzi.com',
          'https://travlzi.amplify.app',
          'https://pr-38-vk2v--travlzi.amplify.app',
          // Amplify preview hostnames are generated per branch/PR. The itinerary route is public,
          // sends no credentials, and is separately throttled at the API stage.
          'https://*',
        ],
        allowMethods: [
          apigwv2.CorsHttpMethod.GET,
          apigwv2.CorsHttpMethod.POST,
          apigwv2.CorsHttpMethod.PUT,
          apigwv2.CorsHttpMethod.DELETE,
        ],
        allowHeaders: ['content-type', 'authorization'],
        maxAge: cdk.Duration.hours(1),
      },
    });

    const defaultStage = api.defaultStage?.node.defaultChild as apigwv2.CfnStage | undefined;
    if (defaultStage) {
      defaultStage.defaultRouteSettings = { throttlingBurstLimit: 5, throttlingRateLimit: 2 };
    }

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

    // Deterministic planning estimates are calculated by the backend.
    // Stable construct IDs let this route be managed without replacing the existing API.
    const pricingIntegration = new apigwv2.CfnIntegration(this, 'PricingEstimateIntegration', {
      apiId: api.apiId,
      integrationType: 'AWS_PROXY',
      integrationUri: cdk.Fn.join('', [
        'arn:', cdk.Aws.PARTITION, ':apigateway:', cdk.Aws.REGION,
        ':lambda:path/2015-03-31/functions/', apiHandler.functionArn, '/invocations',
      ]),
      payloadFormatVersion: '2.0',
    });
    new apigwv2.CfnRoute(this, 'PricingEstimateRoute', {
      apiId: api.apiId,
      routeKey: 'POST /api/pricing/estimate',
      target: cdk.Fn.join('', ['integrations/', pricingIntegration.ref]),
    });
    new lambda.CfnPermission(this, 'PricingEstimatePermission', {
      action: 'lambda:InvokeFunction',
      functionName: apiHandler.functionArn,
      principal: 'apigateway.amazonaws.com',
      sourceArn: cdk.Fn.join('', [
        'arn:', cdk.Aws.PARTITION, ':execute-api:', cdk.Aws.REGION, ':',
        cdk.Aws.ACCOUNT_ID, ':', api.apiId, '/*/POST/api/pricing/estimate',
      ]),
    });
    new apigwv2.CfnRoute(this, 'PricingCatalogueRoute', {
      apiId: api.apiId,
      routeKey: 'GET /api/pricing/catalogue',
      target: cdk.Fn.join('', ['integrations/', pricingIntegration.ref]),
    });
    new lambda.CfnPermission(this, 'PricingCataloguePermission', {
      action: 'lambda:InvokeFunction',
      functionName: apiHandler.functionArn,
      principal: 'apigateway.amazonaws.com',
      sourceArn: cdk.Fn.join('', [
        'arn:', cdk.Aws.PARTITION, ':execute-api:', cdk.Aws.REGION, ':',
        cdk.Aws.ACCOUNT_ID, ':', api.apiId, '/*/GET/api/pricing/catalogue',
      ]),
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

    // Booking requests are tied to the signed-in Cognito user and stored in the existing table.
    api.addRoutes({
      path: '/api/bookings',
      methods: [apigwv2.HttpMethod.POST],
      integration,
      authorizer: jwtAuthorizer,
    });

    api.addRoutes({
      path: '/api/bookings/{bookingId}/id-upload-url',
      methods: [apigwv2.HttpMethod.POST],
      integration,
      authorizer: jwtAuthorizer,
    });
    api.addRoutes({
      path: '/api/bookings/{bookingId}/id-proof-complete',
      methods: [apigwv2.HttpMethod.POST],
      integration,
      authorizer: jwtAuthorizer,
    });

    // Monthly cost notifications are alerts, not a hard AWS spending cap.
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
              NotificationType: 'ACTUAL',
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
    new cdk.CfnOutput(this, 'PrivateIdProofBucketName', {
      value: idProofBucket.bucketName,
      description: 'Private bucket for temporary group-trip identity documents.',
    });
    new cdk.CfnOutput(this, 'IdProofMetadataTableName', {
      value: idProofMetadata.tableName,
      description: 'Stores non-document metadata and scheduled deletion dates only.',
    });
  }
}
,
    });
    const idProofMetadata = new dynamodb.Table(this, 'TravlziIdProofMetadata', {
      tableName: 'travlzi-id-proof-metadata',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'recordKey', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });
    idProofMetadata.addGlobalSecondaryIndex({
      indexName: 'deleteAfter-index',
      partitionKey: { name: 'cleanupPartition', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'deleteAfter', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });
    const idProofBucket = new s3.Bucket(this, 'TravlziPrivateIdProofs', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      encryption: s3.BucketEncryption.S3_MANAGED,
      versioned: false,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
      lifecycleRules: [{ expiration: cdk.Duration.days(365) }],
      cors: [{
        allowedOrigins: ['https://travlzi.com', 'https://www.travlzi.com', 'https://*.amplify.app'],
        allowedMethods: [s3.HttpMethods.PUT],
        allowedHeaders: ['content-type'],
        maxAge: 300,
      }],
    });

    const apiHandler = new lambda.Function(this, 'PlannerHandler', {
      functionName: 'travlzi-planner-api',
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'planner.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '..', 'lambda')),
      memorySize: 512,
      timeout: cdk.Duration.seconds(28),
      logRetention: logs.RetentionDays.ONE_WEEK,
      environment: {
        USER_DATA_TABLE: userData.tableName,
        BEDROCK_MODEL_ID: 'global.amazon.nova-2-lite-v1:0',
      },
    });
    userData.grantReadWriteData(apiHandler);
    const bedrockProfileArn = cdk.Fn.join('', [
      'arn:', cdk.Aws.PARTITION, ':bedrock:', cdk.Aws.REGION, ':',
      cdk.Aws.ACCOUNT_ID, ':inference-profile/global.amazon.nova-2-lite-v1:0',
    ]);
    const bedrockFoundationModelArn = cdk.Fn.join('', [
      'arn:', cdk.Aws.PARTITION, ':bedrock:*::foundation-model/amazon.nova-2-lite-v1:0',
    ]);
    apiHandler.addToRolePolicy(new iam.PolicyStatement({
      actions: ['bedrock:InvokeModel'],
      resources: [bedrockProfileArn, bedrockFoundationModelArn],
    }));

    const api = new apigwv2.HttpApi(this, 'PlannerHttpApi', {
      apiName: 'travlzi-planner-api',
      description: 'Travlzi planner and authenticated account API',
      corsPreflight: {
        allowOrigins: [
          'https://travlzi.com',
          'https://www.travlzi.com',
          'https://travlzi.amplify.app',
          'https://pr-38-vk2v--travlzi.amplify.app',
          // Amplify preview hostnames are generated per branch/PR. The itinerary route is public,
          // sends no credentials, and is separately throttled at the API stage.
          'https://*',
        ],
        allowMethods: [
          apigwv2.CorsHttpMethod.GET,
          apigwv2.CorsHttpMethod.POST,
          apigwv2.CorsHttpMethod.PUT,
          apigwv2.CorsHttpMethod.DELETE,
        ],
        allowHeaders: ['content-type', 'authorization'],
        maxAge: cdk.Duration.hours(1),
      },
    });

    const defaultStage = api.defaultStage?.node.defaultChild as apigwv2.CfnStage | undefined;
    if (defaultStage) {
      defaultStage.defaultRouteSettings = { throttlingBurstLimit: 5, throttlingRateLimit: 2 };
    }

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

    // Deterministic planning estimates are calculated by the backend.
    // Stable construct IDs let this route be managed without replacing the existing API.
    const pricingIntegration = new apigwv2.CfnIntegration(this, 'PricingEstimateIntegration', {
      apiId: api.apiId,
      integrationType: 'AWS_PROXY',
      integrationUri: cdk.Fn.join('', [
        'arn:', cdk.Aws.PARTITION, ':apigateway:', cdk.Aws.REGION,
        ':lambda:path/2015-03-31/functions/', apiHandler.functionArn, '/invocations',
      ]),
      payloadFormatVersion: '2.0',
    });
    new apigwv2.CfnRoute(this, 'PricingEstimateRoute', {
      apiId: api.apiId,
      routeKey: 'POST /api/pricing/estimate',
      target: cdk.Fn.join('', ['integrations/', pricingIntegration.ref]),
    });
    new lambda.CfnPermission(this, 'PricingEstimatePermission', {
      action: 'lambda:InvokeFunction',
      functionName: apiHandler.functionArn,
      principal: 'apigateway.amazonaws.com',
      sourceArn: cdk.Fn.join('', [
        'arn:', cdk.Aws.PARTITION, ':execute-api:', cdk.Aws.REGION, ':',
        cdk.Aws.ACCOUNT_ID, ':', api.apiId, '/*/POST/api/pricing/estimate',
      ]),
    });
    new apigwv2.CfnRoute(this, 'PricingCatalogueRoute', {
      apiId: api.apiId,
      routeKey: 'GET /api/pricing/catalogue',
      target: cdk.Fn.join('', ['integrations/', pricingIntegration.ref]),
    });
    new lambda.CfnPermission(this, 'PricingCataloguePermission', {
      action: 'lambda:InvokeFunction',
      functionName: apiHandler.functionArn,
      principal: 'apigateway.amazonaws.com',
      sourceArn: cdk.Fn.join('', [
        'arn:', cdk.Aws.PARTITION, ':execute-api:', cdk.Aws.REGION, ':',
        cdk.Aws.ACCOUNT_ID, ':', api.apiId, '/*/GET/api/pricing/catalogue',
      ]),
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

    // Booking requests are tied to the signed-in Cognito user and stored in the existing table.
    api.addRoutes({
      path: '/api/bookings',
      methods: [apigwv2.HttpMethod.POST],
      integration,
      authorizer: jwtAuthorizer,
    });

    // Monthly cost notifications are alerts, not a hard AWS spending cap.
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
              NotificationType: 'ACTUAL',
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
,
    });
    const idProofMetadata = new dynamodb.Table(this, 'TravlziIdProofMetadata', {
      tableName: 'travlzi-id-proof-metadata',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'recordKey', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });
    idProofMetadata.addGlobalSecondaryIndex({
      indexName: 'deleteAfter-index',
      partitionKey: { name: 'cleanupPartition', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'deleteAfter', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });
    const idProofBucket = new s3.Bucket(this, 'TravlziPrivateIdProofs', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      encryption: s3.BucketEncryption.S3_MANAGED,
      versioned: false,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
      lifecycleRules: [{ expiration: cdk.Duration.days(365) }],
      cors: [{
        allowedOrigins: ['https://travlzi.com', 'https://www.travlzi.com', 'https://*.amplify.app'],
        allowedMethods: [s3.HttpMethods.PUT],
        allowedHeaders: ['content-type'],
        maxAge: 300,
      }],
    });

    const apiHandler = new lambda.Function(this, 'PlannerHandler', { 'travlzi-planner-api',
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'planner.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '..', 'lambda')),
      memorySize: 512,
      timeout: cdk.Duration.seconds(28),
      logRetention: logs.RetentionDays.ONE_WEEK,
      environment: {
        USER_DATA_TABLE: userData.tableName,
        ID_PROOF_TABLE: idProofMetadata.tableName,
        ID_PROOF_BUCKET: idProofBucket.bucketName,
        ID_PROOF_DELETE_AFTER: idProofDeleteAfter.valueAsString,
        BEDROCK_MODEL_ID: 'global.amazon.nova-2-lite-v1:0',
      },
    });
    userData.grantReadWriteData(apiHandler);
    idProofMetadata.grantReadWriteData(apiHandler);
    idProofBucket.grantReadWrite(apiHandler);
    new events.Rule(this, 'IdProofExpiryCleanupSchedule', {
      description: 'Remove private group-trip ID proof objects and metadata after the configured trip-end deletion date.',
      schedule: events.Schedule.rate(cdk.Duration.hours(1)),
      targets: [new targets.LambdaFunction(apiHandler, {
        event: events.RuleTargetInput.fromObject({ source: 'travlzi.id-proof-cleanup' }),
      })],
    });
    const bedrockProfileArn = cdk.Fn.join('', [
      'arn:', cdk.Aws.PARTITION, ':bedrock:', cdk.Aws.REGION, ':',
      cdk.Aws.ACCOUNT_ID, ':inference-profile/global.amazon.nova-2-lite-v1:0',
    ]);
    const bedrockFoundationModelArn = cdk.Fn.join('', [
      'arn:', cdk.Aws.PARTITION, ':bedrock:*::foundation-model/amazon.nova-2-lite-v1:0',
    ]);
    apiHandler.addToRolePolicy(new iam.PolicyStatement({
      actions: ['bedrock:InvokeModel'],
      resources: [bedrockProfileArn, bedrockFoundationModelArn],
    }));

    const api = new apigwv2.HttpApi(this, 'PlannerHttpApi', {
      apiName: 'travlzi-planner-api',
      description: 'Travlzi planner and authenticated account API',
      corsPreflight: {
        allowOrigins: [
          'https://travlzi.com',
          'https://www.travlzi.com',
          'https://travlzi.amplify.app',
          'https://pr-38-vk2v--travlzi.amplify.app',
          // Amplify preview hostnames are generated per branch/PR. The itinerary route is public,
          // sends no credentials, and is separately throttled at the API stage.
          'https://*',
        ],
        allowMethods: [
          apigwv2.CorsHttpMethod.GET,
          apigwv2.CorsHttpMethod.POST,
          apigwv2.CorsHttpMethod.PUT,
          apigwv2.CorsHttpMethod.DELETE,
        ],
        allowHeaders: ['content-type', 'authorization'],
        maxAge: cdk.Duration.hours(1),
      },
    });

    const defaultStage = api.defaultStage?.node.defaultChild as apigwv2.CfnStage | undefined;
    if (defaultStage) {
      defaultStage.defaultRouteSettings = { throttlingBurstLimit: 5, throttlingRateLimit: 2 };
    }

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

    // Deterministic planning estimates are calculated by the backend.
    // Stable construct IDs let this route be managed without replacing the existing API.
    const pricingIntegration = new apigwv2.CfnIntegration(this, 'PricingEstimateIntegration', {
      apiId: api.apiId,
      integrationType: 'AWS_PROXY',
      integrationUri: cdk.Fn.join('', [
        'arn:', cdk.Aws.PARTITION, ':apigateway:', cdk.Aws.REGION,
        ':lambda:path/2015-03-31/functions/', apiHandler.functionArn, '/invocations',
      ]),
      payloadFormatVersion: '2.0',
    });
    new apigwv2.CfnRoute(this, 'PricingEstimateRoute', {
      apiId: api.apiId,
      routeKey: 'POST /api/pricing/estimate',
      target: cdk.Fn.join('', ['integrations/', pricingIntegration.ref]),
    });
    new lambda.CfnPermission(this, 'PricingEstimatePermission', {
      action: 'lambda:InvokeFunction',
      functionName: apiHandler.functionArn,
      principal: 'apigateway.amazonaws.com',
      sourceArn: cdk.Fn.join('', [
        'arn:', cdk.Aws.PARTITION, ':execute-api:', cdk.Aws.REGION, ':',
        cdk.Aws.ACCOUNT_ID, ':', api.apiId, '/*/POST/api/pricing/estimate',
      ]),
    });
    new apigwv2.CfnRoute(this, 'PricingCatalogueRoute', {
      apiId: api.apiId,
      routeKey: 'GET /api/pricing/catalogue',
      target: cdk.Fn.join('', ['integrations/', pricingIntegration.ref]),
    });
    new lambda.CfnPermission(this, 'PricingCataloguePermission', {
      action: 'lambda:InvokeFunction',
      functionName: apiHandler.functionArn,
      principal: 'apigateway.amazonaws.com',
      sourceArn: cdk.Fn.join('', [
        'arn:', cdk.Aws.PARTITION, ':execute-api:', cdk.Aws.REGION, ':',
        cdk.Aws.ACCOUNT_ID, ':', api.apiId, '/*/GET/api/pricing/catalogue',
      ]),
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

    // Booking requests are tied to the signed-in Cognito user and stored in the existing table.
    api.addRoutes({
      path: '/api/bookings',
      methods: [apigwv2.HttpMethod.POST],
      integration,
      authorizer: jwtAuthorizer,
    });

    api.addRoutes({
      path: '/api/bookings/{bookingId}/id-upload-url',
      methods: [apigwv2.HttpMethod.POST],
      integration,
      authorizer: jwtAuthorizer,
    });
    api.addRoutes({
      path: '/api/bookings/{bookingId}/id-proof-complete',
      methods: [apigwv2.HttpMethod.POST],
      integration,
      authorizer: jwtAuthorizer,
    });

    // Monthly cost notifications are alerts, not a hard AWS spending cap.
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
              NotificationType: 'ACTUAL',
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
    new cdk.CfnOutput(this, 'PrivateIdProofBucketName', {
      value: idProofBucket.bucketName,
      description: 'Private bucket for temporary group-trip identity documents.',
    });
    new cdk.CfnOutput(this, 'IdProofMetadataTableName', {
      value: idProofMetadata.tableName,
      description: 'Stores non-document metadata and scheduled deletion dates only.',
    });
  }
}
,
    });
    const idProofMetadata = new dynamodb.Table(this, 'TravlziIdProofMetadata', {
      tableName: 'travlzi-id-proof-metadata',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'recordKey', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });
    idProofMetadata.addGlobalSecondaryIndex({
      indexName: 'deleteAfter-index',
      partitionKey: { name: 'cleanupPartition', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'deleteAfter', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });
    const idProofBucket = new s3.Bucket(this, 'TravlziPrivateIdProofs', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      encryption: s3.BucketEncryption.S3_MANAGED,
      versioned: false,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
      lifecycleRules: [{ expiration: cdk.Duration.days(365) }],
      cors: [{
        allowedOrigins: ['https://travlzi.com', 'https://www.travlzi.com', 'https://*.amplify.app'],
        allowedMethods: [s3.HttpMethods.PUT],
        allowedHeaders: ['content-type'],
        maxAge: 300,
      }],
    });

    const apiHandler = new lambda.Function(this, 'PlannerHandler', {
      functionName: 'travlzi-planner-api',
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'planner.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '..', 'lambda')),
      memorySize: 512,
      timeout: cdk.Duration.seconds(28),
      logRetention: logs.RetentionDays.ONE_WEEK,
      environment: {
        USER_DATA_TABLE: userData.tableName,
        BEDROCK_MODEL_ID: 'global.amazon.nova-2-lite-v1:0',
      },
    });
    userData.grantReadWriteData(apiHandler);
    const bedrockProfileArn = cdk.Fn.join('', [
      'arn:', cdk.Aws.PARTITION, ':bedrock:', cdk.Aws.REGION, ':',
      cdk.Aws.ACCOUNT_ID, ':inference-profile/global.amazon.nova-2-lite-v1:0',
    ]);
    const bedrockFoundationModelArn = cdk.Fn.join('', [
      'arn:', cdk.Aws.PARTITION, ':bedrock:*::foundation-model/amazon.nova-2-lite-v1:0',
    ]);
    apiHandler.addToRolePolicy(new iam.PolicyStatement({
      actions: ['bedrock:InvokeModel'],
      resources: [bedrockProfileArn, bedrockFoundationModelArn],
    }));

    const api = new apigwv2.HttpApi(this, 'PlannerHttpApi', {
      apiName: 'travlzi-planner-api',
      description: 'Travlzi planner and authenticated account API',
      corsPreflight: {
        allowOrigins: [
          'https://travlzi.com',
          'https://www.travlzi.com',
          'https://travlzi.amplify.app',
          'https://pr-38-vk2v--travlzi.amplify.app',
          // Amplify preview hostnames are generated per branch/PR. The itinerary route is public,
          // sends no credentials, and is separately throttled at the API stage.
          'https://*',
        ],
        allowMethods: [
          apigwv2.CorsHttpMethod.GET,
          apigwv2.CorsHttpMethod.POST,
          apigwv2.CorsHttpMethod.PUT,
          apigwv2.CorsHttpMethod.DELETE,
        ],
        allowHeaders: ['content-type', 'authorization'],
        maxAge: cdk.Duration.hours(1),
      },
    });

    const defaultStage = api.defaultStage?.node.defaultChild as apigwv2.CfnStage | undefined;
    if (defaultStage) {
      defaultStage.defaultRouteSettings = { throttlingBurstLimit: 5, throttlingRateLimit: 2 };
    }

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

    // Deterministic planning estimates are calculated by the backend.
    // Stable construct IDs let this route be managed without replacing the existing API.
    const pricingIntegration = new apigwv2.CfnIntegration(this, 'PricingEstimateIntegration', {
      apiId: api.apiId,
      integrationType: 'AWS_PROXY',
      integrationUri: cdk.Fn.join('', [
        'arn:', cdk.Aws.PARTITION, ':apigateway:', cdk.Aws.REGION,
        ':lambda:path/2015-03-31/functions/', apiHandler.functionArn, '/invocations',
      ]),
      payloadFormatVersion: '2.0',
    });
    new apigwv2.CfnRoute(this, 'PricingEstimateRoute', {
      apiId: api.apiId,
      routeKey: 'POST /api/pricing/estimate',
      target: cdk.Fn.join('', ['integrations/', pricingIntegration.ref]),
    });
    new lambda.CfnPermission(this, 'PricingEstimatePermission', {
      action: 'lambda:InvokeFunction',
      functionName: apiHandler.functionArn,
      principal: 'apigateway.amazonaws.com',
      sourceArn: cdk.Fn.join('', [
        'arn:', cdk.Aws.PARTITION, ':execute-api:', cdk.Aws.REGION, ':',
        cdk.Aws.ACCOUNT_ID, ':', api.apiId, '/*/POST/api/pricing/estimate',
      ]),
    });
    new apigwv2.CfnRoute(this, 'PricingCatalogueRoute', {
      apiId: api.apiId,
      routeKey: 'GET /api/pricing/catalogue',
      target: cdk.Fn.join('', ['integrations/', pricingIntegration.ref]),
    });
    new lambda.CfnPermission(this, 'PricingCataloguePermission', {
      action: 'lambda:InvokeFunction',
      functionName: apiHandler.functionArn,
      principal: 'apigateway.amazonaws.com',
      sourceArn: cdk.Fn.join('', [
        'arn:', cdk.Aws.PARTITION, ':execute-api:', cdk.Aws.REGION, ':',
        cdk.Aws.ACCOUNT_ID, ':', api.apiId, '/*/GET/api/pricing/catalogue',
      ]),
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

    // Booking requests are tied to the signed-in Cognito user and stored in the existing table.
    api.addRoutes({
      path: '/api/bookings',
      methods: [apigwv2.HttpMethod.POST],
      integration,
      authorizer: jwtAuthorizer,
    });

    // Monthly cost notifications are alerts, not a hard AWS spending cap.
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
              NotificationType: 'ACTUAL',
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
