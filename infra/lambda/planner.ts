import { randomUUID } from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
  QueryCommand,
  DeleteCommand,
} from '@aws-sdk/lib-dynamodb';

type PlannerRequest = {
  destination: string;
  origin: string;
  startDate: string;
  endDate: string;
  travellers: number;
  style: string;
  budgetPerPerson: number;
};

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const tableName = process.env.USER_DATA_TABLE!;
const json = (statusCode: number, body: unknown) => ({
  statusCode,
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify(body),
});

function isRealDate(value: string): boolean {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

function isValidRequest(value: unknown): value is PlannerRequest {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  if (
    typeof input.destination !== 'string' ||
    input.destination.trim().length === 0 ||
    input.destination.length > 120 ||
    typeof input.origin !== 'string' ||
    input.origin.length > 120 ||
    typeof input.startDate !== 'string' ||
    !isRealDate(input.startDate) ||
    typeof input.endDate !== 'string' ||
    !isRealDate(input.endDate) ||
    typeof input.travellers !== 'number' ||
    !Number.isInteger(input.travellers) ||
    input.travellers < 1 ||
    input.travellers > 20 ||
    typeof input.style !== 'string' ||
    input.style.length > 40 ||
    typeof input.budgetPerPerson !== 'number' ||
    !Number.isFinite(input.budgetPerPerson) ||
    input.budgetPerPerson < 0
  ) return false;
  const start = Date.parse(`${input.startDate}T00:00:00.000Z`);
  const end = Date.parse(`${input.endDate}T00:00:00.000Z`);
  const days = (end - start) / 86_400_000;
  return days >= 0 && days <= 30;
}

function userClaims(event: any) {
  const claims = event.requestContext?.authorizer?.jwt?.claims;
  if (!claims?.sub) return null;
  return { userId: String(claims.sub) };
}

async function verifiedCognitoAttributes(event: any): Promise<Record<string, string>> {
  const authorization = event.headers?.authorization ?? event.headers?.Authorization ?? '';
  const accessToken = String(authorization).replace(/^Bearer\s+/i, '');
  if (!accessToken) throw new Error('Missing access token');
  const response = await fetch(`https://cognito-idp.${process.env.AWS_REGION}.amazonaws.com/`, {
    method: 'POST',
    headers: {
      'content-type': 'application/x-amz-json-1.1',
      'x-amz-target': 'AWSCognitoIdentityProviderService.GetUser',
    },
    body: JSON.stringify({ AccessToken: accessToken }),
  });
  if (!response.ok) throw new Error('Could not retrieve verified account attributes');
  const result = await response.json() as { UserAttributes?: Array<{ Name: string; Value: string }> };
  return Object.fromEntries((result.UserAttributes ?? []).map(attribute => [attribute.Name, attribute.Value]));
}

export async function handler(event: any) {
  const method = event.requestContext?.http?.method;
  const route = event.routeKey ?? `${method} ${event.rawPath ?? ''}`;

  if (method === 'GET' && event.rawPath === '/health') {
    return json(200, { service: 'travlzi-api', status: 'ok', accounts: 'enabled' });
  }

  if (route === 'POST /api/itinerary') {
    const body = event.body ?? '';
    if (body.length > 10_000) return json(413, { error: 'Request body is too large' });
    let payload: unknown;
    try { payload = JSON.parse(body); }
    catch { return json(400, { error: 'Request body must be valid JSON' }); }
    if (!isValidRequest(payload)) return json(400, { error: 'Invalid itinerary request' });
    return json(503, {
      error: 'AI itinerary generation is not enabled yet.',
      code: 'AI_NOT_CONFIGURED',
    });
  }

  const user = userClaims(event);
  if (!user) return json(401, { error: 'Authentication required' });

  if (route === 'GET /api/profile') {
    const result = await ddb.send(new GetCommand({
      TableName: tableName,
      Key: { userId: user.userId, recordKey: 'PROFILE' },
    }));
    const attributes = await verifiedCognitoAttributes(event);
    return json(200, {
      profile: {
        ...(result.Item ?? { userId: user.userId }),
        email: attributes.email ?? '',
        displayName: result.Item?.displayName ?? attributes.name ?? '',
      },
    });
  }

  if (route === 'PUT /api/profile') {
    let body: any;
    try { body = JSON.parse(event.body ?? '{}'); }
    catch { return json(400, { error: 'Invalid JSON' }); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return json(400, { error: 'Invalid profile' });
    }
    const attributes = await verifiedCognitoAttributes(event);
    if (typeof body.displayName !== 'string' || !body.displayName.trim()) {
      return json(400, { error: 'Display name is required.' });
    }
    const displayName = body.displayName.trim().slice(0, 80);
    const hasPreferences = body.preferences && typeof body.preferences === 'object' &&
      !Array.isArray(body.preferences);
    const updatedAt = new Date().toISOString();
    const names: Record<string, string> = { '#displayName': 'displayName', '#email': 'email', '#updatedAt': 'updatedAt' };
    const values: Record<string, unknown> = {
      ':displayName': displayName,
      ':email': attributes.email ?? '',
      ':updatedAt': updatedAt,
    };
    let updateExpression = 'SET #displayName = :displayName, #email = :email, #updatedAt = :updatedAt';
    if (hasPreferences) {
      names['#preferences'] = 'preferences';
      values[':preferences'] = body.preferences;
      updateExpression += ', #preferences = :preferences';
    }
    const saved = await ddb.send(new UpdateCommand({
      TableName: tableName,
      Key: { userId: user.userId, recordKey: 'PROFILE' },
      UpdateExpression: updateExpression,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
      ReturnValues: 'ALL_NEW',
    }));
    return json(200, { profile: saved.Attributes });
  }

  if (route === 'GET /api/trips') {
    const result = await ddb.send(new QueryCommand({
      TableName: tableName,
      KeyConditionExpression: 'userId = :userId AND begins_with(recordKey, :prefix)',
      ExpressionAttributeValues: {
        ':userId': user.userId,
        ':prefix': 'TRIP#',
      },
      ScanIndexForward: false,
      Limit: 100,
    }));
    return json(200, { trips: result.Items ?? [] });
  }

  if (route === 'POST /api/trips') {
    if ((event.body ?? '').length > 25_000) {
      return json(413, { error: 'Trip is too large' });
    }
    let body: any;
    try { body = JSON.parse(event.body ?? '{}'); }
    catch { return json(400, { error: 'Invalid JSON' }); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return json(400, { error: 'Invalid trip' });
    }
    const tripId = randomUUID();
    const trip = {
      userId: user.userId,
      recordKey: `TRIP#${tripId}`,
      tripId,
      title: typeof body.title === 'string' ? body.title.slice(0, 120) : 'Saved trip',
      data: body.data ?? {},
      createdAt: new Date().toISOString(),
    };
    await ddb.send(new PutCommand({ TableName: tableName, Item: trip }));
    return json(201, { trip });
  }

  if (route === 'DELETE /api/trips/{tripId}') {
    const tripId = event.pathParameters?.tripId;
    if (typeof tripId !== 'string' || !/^[0-9a-f-]{36}$/i.test(tripId)) {
      return json(400, { error: 'Invalid trip ID' });
    }
    await ddb.send(new DeleteCommand({
      TableName: tableName,
      Key: { userId: user.userId, recordKey: `TRIP#${tripId}` },
    }));
    return json(200, { deleted: true });
  }

  return json(404, { error: 'Not found' });
}
