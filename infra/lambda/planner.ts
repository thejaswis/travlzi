type PlannerRequest = {
  destination: string;
  origin: string;
  startDate: string;
  endDate: string;
  travellers: number;
  style: string;
  budgetPerPerson: number;
};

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

export async function handler(event: {
  body?: string | null;
  requestContext?: { http?: { method?: string } };
}) {
  const method = event.requestContext?.http?.method;

  if (method === 'GET') {
    return json(200, {
      service: 'travlzi-api',
      status: 'ok',
      ai: 'not-configured',
    });
  }

  if (method !== 'POST') {
    return json(405, { error: 'Method not allowed' });
  }

  const body = event.body ?? '';
  if (body.length > 10_000) {
    return json(413, { error: 'Request body is too large' });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return json(400, { error: 'Request body must be valid JSON' });
  }

  if (!isValidRequest(payload)) {
    return json(400, { error: 'Invalid itinerary request' });
  }

  // AI is deliberately disabled in this free-first starter.
  // The current website planner catches this response and uses its
  // built-in local itinerary templates instead.
  return json(503, {
    error: 'AI itinerary generation is not enabled yet.',
    code: 'AI_NOT_CONFIGURED',
  });
}
