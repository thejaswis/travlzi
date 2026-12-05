const {
  DynamoDBClient, GetItemCommand, UpdateItemCommand, QueryCommand,
  PutItemCommand, DeleteItemCommand
} = require("@aws-sdk/client-dynamodb");
const { randomUUID } = require("node:crypto");

const ddb = new DynamoDBClient({});
const tableName = process.env.USER_DATA_TABLE;
const json = (statusCode, body) => ({
  statusCode,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  body: JSON.stringify(body),
});
const av = value => {
  if (value === null || value === undefined) return { NULL: true };
  if (typeof value === "string") return { S: value };
  if (typeof value === "number") return { N: String(value) };
  if (typeof value === "boolean") return { BOOL: value };
  if (Array.isArray(value)) return { L: value.map(av) };
  if (typeof value === "object") return { M: Object.fromEntries(Object.entries(value).map(([k,v]) => [k,av(v)])) };
  return { S: String(value) };
};
const marshall = value => Object.fromEntries(Object.entries(value).map(([k,v]) => [k,av(v)]));
const uv = value => {
  if ("S" in value) return value.S;
  if ("N" in value) return Number(value.N);
  if ("BOOL" in value) return value.BOOL;
  if ("NULL" in value) return null;
  if ("L" in value) return value.L.map(uv);
  if ("M" in value) return unmarshall(value.M);
  return undefined;
};
const unmarshall = value => Object.fromEntries(Object.entries(value || {}).map(([k,v]) => [k,uv(v)]));

function isRealDate(value) {
  if (typeof value !== "string" || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function validRequest(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  if (typeof input.destination !== "string" || !input.destination.trim() || input.destination.length > 120) return false;
  if (typeof input.origin !== "string" || input.origin.length > 120) return false;
  if (!isRealDate(input.startDate) || !isRealDate(input.endDate)) return false;
  if (!Number.isInteger(input.travellers) || input.travellers < 1 || input.travellers > 20) return false;
  if (typeof input.style !== "string" || input.style.length > 40) return false;
  if (!Number.isFinite(input.budgetPerPerson) || input.budgetPerPerson < 0 || input.budgetPerPerson > 100000000) return false;
  const days = (Date.parse(input.endDate + "T00:00:00Z") - Date.parse(input.startDate + "T00:00:00Z")) / 86400000;
  return days >= 0 && days <= 30;
}
function estimateBudget(input) {
  const days = Math.max(1, Math.round((Date.parse(input.endDate + "T00:00:00Z") - Date.parse(input.startDate + "T00:00:00Z")) / 86400000) + 1);
  const perPerson = input.budgetPerPerson;
  const factor = ({ budget: 0.78, relaxed: 1.12, adventure: 1.08, culture: 1, family: 1.15, balanced: 1 })[input.style] || 1;
  return {
    currency: "INR", travellers: input.travellers, days,
    budgetPerPerson: Math.round(perPerson), groupBudget: Math.round(perPerson * input.travellers),
    dailyAllowancePerPerson: Math.round(perPerson / days),
    suggestedAllocationPerPerson: {
      stay: Math.round(perPerson * 0.35 * factor), transport: Math.round(perPerson * 0.2),
      food: Math.round(perPerson * 0.2 * factor), activities: Math.round(perPerson * 0.15),
      buffer: Math.round(perPerson * 0.1),
    },
    pricingType: "planning-estimate",
    disclaimer: "Planning estimate only, not a live flight, hotel or booking quote. Actual costs vary by dates, availability and provider.",
  };
}
function userClaims(event) {
  const claims = event.requestContext?.authorizer?.jwt?.claims;
  return claims?.sub ? { userId: String(claims.sub) } : null;
}
async function cognitoAttributes(event) {
  const auth = event.headers?.authorization || event.headers?.Authorization || "";
  const token = String(auth).replace(/^Bearer\s+/i, "");
  if (!token) throw new Error("Missing access token");
  const response = await fetch("https://cognito-idp." + process.env.AWS_REGION + ".amazonaws.com/", {
    method: "POST",
    headers: { "content-type": "application/x-amz-json-1.1", "x-amz-target": "AWSCognitoIdentityProviderService.GetUser" },
    body: JSON.stringify({ AccessToken: token }),
  });
  if (!response.ok) throw new Error("Could not retrieve account attributes");
  const result = await response.json();
  return Object.fromEntries((result.UserAttributes || []).map(a => [a.Name, a.Value]));
}

exports.handler = async function handler(event) {
  const method = event.requestContext?.http?.method;
  const route = event.routeKey || method + " " + (event.rawPath || "");
  if (method === "GET" && event.rawPath === "/health") {
    return json(200, { service: "travlzi-api", status: "ok", accounts: "enabled" });
  }
  if (route === "POST /api/pricing/estimate") {
    if ((event.body || "").length > 10000) return json(413, { error: "Request body is too large" });
    let payload;
    try { payload = JSON.parse(event.body || ""); } catch { return json(400, { error: "Request body must be valid JSON" }); }
    if (!validRequest(payload)) return json(400, { error: "Invalid pricing request" });
    return json(200, { estimate: estimateBudget(payload) });
  }
  if (route === "POST /api/itinerary") {
    if ((event.body || "").length > 10000) return json(413, { error: "Request body is too large" });
    let payload;
    try { payload = JSON.parse(event.body || ""); } catch { return json(400, { error: "Request body must be valid JSON" }); }
    if (!validRequest(payload)) return json(400, { error: "Invalid itinerary request" });
    return json(503, { error: "AI itinerary generation is not enabled yet.", code: "AI_NOT_CONFIGURED" });
  }

  const user = userClaims(event);
  if (!user) return json(401, { error: "Authentication required" });

  if (route === "GET /api/profile") {
    const result = await ddb.send(new GetItemCommand({
      TableName: tableName, Key: marshall({ userId: user.userId, recordKey: "PROFILE" }),
    }));
    const attrs = await cognitoAttributes(event);
    const saved = unmarshall(result.Item);
    return json(200, { profile: { ...(saved || { userId: user.userId }), email: attrs.email || "", displayName: saved?.displayName || attrs.name || "" } });
  }

  if (route === "PUT /api/profile") {
    let body;
    try { body = JSON.parse(event.body || "{}"); } catch { return json(400, { error: "Invalid JSON" }); }
    if (!body || typeof body !== "object" || Array.isArray(body) || typeof body.displayName !== "string" || !body.displayName.trim()) {
      return json(400, { error: "A display name is required." });
    }
    const attrs = await cognitoAttributes(event);
    const names = { "#displayName": "displayName", "#email": "email", "#updatedAt": "updatedAt" };
    const values = {
      ":displayName": av(body.displayName.trim().slice(0, 80)),
      ":email": av(attrs.email || ""),
      ":updatedAt": av(new Date().toISOString()),
    };
    let expression = "SET #displayName = :displayName, #email = :email, #updatedAt = :updatedAt";
    if (body.preferences && typeof body.preferences === "object" && !Array.isArray(body.preferences)) {
      names["#preferences"] = "preferences";
      values[":preferences"] = av(body.preferences);
      expression += ", #preferences = :preferences";
    }
    const saved = await ddb.send(new UpdateItemCommand({
      TableName: tableName,
      Key: marshall({ userId: user.userId, recordKey: "PROFILE" }),
      UpdateExpression: expression,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
      ReturnValues: "ALL_NEW",
    }));
    return json(200, { profile: unmarshall(saved.Attributes) });
  }

  if (route === "GET /api/trips") {
    const result = await ddb.send(new QueryCommand({
      TableName: tableName, KeyConditionExpression: "userId = :userId AND begins_with(recordKey, :prefix)",
      ExpressionAttributeValues: { ":userId": av(user.userId), ":prefix": av("TRIP#") },
      ScanIndexForward: false, Limit: 100,
    }));
    return json(200, { trips: (result.Items || []).map(unmarshall) });
  }

  if (route === "POST /api/trips") {
    if ((event.body || "").length > 25000) return json(413, { error: "Trip is too large" });
    let body;
    try { body = JSON.parse(event.body || "{}"); } catch { return json(400, { error: "Invalid JSON" }); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return json(400, { error: "Invalid trip" });
    const tripId = randomUUID();
    const trip = {
      userId: user.userId, recordKey: "TRIP#" + tripId, tripId,
      title: typeof body.title === "string" ? body.title.slice(0, 120) : "Saved trip",
      data: body.data || {}, createdAt: new Date().toISOString(),
    };
    await ddb.send(new PutItemCommand({ TableName: tableName, Item: marshall(trip) }));
    return json(201, { trip });
  }

  if (route === "DELETE /api/trips/{tripId}") {
    const tripId = event.pathParameters?.tripId;
    if (typeof tripId !== "string" || !/^[0-9a-f-]{36}$/i.test(tripId)) return json(400, { error: "Invalid trip ID" });
    await ddb.send(new DeleteItemCommand({
      TableName: tableName, Key: marshall({ userId: user.userId, recordKey: "TRIP#" + tripId }),
    }));
    return json(200, { deleted: true });
  }
  return json(404, { error: "Not found" });
};
