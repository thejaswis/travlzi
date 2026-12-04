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

function isValidRequest(value: unknown): value is PlannerRequest {
  if (!value || typeof value !== 'object') return false;
  const input = value as Record<string, unknown>;
  return (
    typeof input.destination === 'string' &&
    input.destination.trim().length > 0 &&
    input.destination.length <= 120 &&
    typeof input.origin === 'string' &&
    input.origin.length <= 120 &&
    typeof input.startDate === 'string' &&
    /^\\d{4}-\\d{2}-\\d{2}$/.test(input.startDate) &&
    typeof input.endDate === 'string' &&
    /^\\d{4}-\\d{2}-\\d{2}$/.test(input.endDate) &&
    Number.isInteger(input.travellers) &&
    Number(input.travellers) >= 1 &&
    Number(input.travellers) <= 20 &&
    typeof input.style === 'string' &&
    input.style.length <= 40 &&
    typeof input.budgetPerPerson === 'number' &&
    Number.isFinite(input.budgetPerPerson) &&
    input.budgetPerPerson >= 0
  );
}

export async function handler(event: {
  body?: string | null;
  requestContext?: { http?: { method?: string } };
}) {
  if (event.requestContext?.http?.method !== 'POST') {
    return json(405, { error: 'Method not allowed' });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(event.body ?? '');
  } catch {
    return json(400, { error: 'Request body must be valid JSON' });
  }

  if (!isValidRequest(payload)) {
    return json(400, { error: 'Invalid itinerary request' });
  }

  // Integration point: connect the selected AI provider here.
  // Keep provider credentials in AWS Secrets Manager; never in website files.
  return json(503, {
    error: 'Itinerary generation is not configured yet.',
    code: 'AI_PROVIDER_NOT_CONFIGURED',
  });
}
