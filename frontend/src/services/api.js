const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

export const API_BASE_URL = (
  configuredBaseUrl || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

async function getJson(path, signal) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Unable to reach the backend');
  }

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  try {
    return await response.json();
  } catch {
    throw new Error('The backend returned an empty or malformed response.');
  }
}

export async function getHealth({ signal } = {}) {
  const health = await getJson('/api/health', signal);
  if (health.status !== 'ok') {
    throw new Error('Backend health response was not successful');
  }

  return health;
}

export async function getAppliances({ signal } = {}) {
  const appliances = await getJson('/api/appliances', signal);
  if (!Array.isArray(appliances) || appliances.length !== 5) {
    throw new Error('The appliance service did not return five appliances');
  }

  const applianceIds = new Set();
  for (const appliance of appliances) {
    const replacementCost = appliance?.estimated_replacement_cost;
    if (
      typeof appliance?.id !== 'string' ||
      !appliance.id.trim() ||
      applianceIds.has(appliance.id) ||
      typeof appliance.name !== 'string' ||
      !appliance.name.trim() ||
      typeof appliance.description !== 'string' ||
      typeof appliance.typical_lifespan_years !== 'number' ||
      !Number.isFinite(appliance.typical_lifespan_years) ||
      appliance.typical_lifespan_years <= 0 ||
      typeof replacementCost?.minimum !== 'number' ||
      !Number.isFinite(replacementCost.minimum) ||
      typeof replacementCost.maximum !== 'number' ||
      !Number.isFinite(replacementCost.maximum) ||
      replacementCost.minimum < 0 ||
      replacementCost.minimum > replacementCost.maximum
    ) {
      throw new Error('The appliance service returned invalid appliance data');
    }

    applianceIds.add(appliance.id);
  }

  return appliances;
}

export async function assessAppliance(assessment, { signal } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/assess`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(assessment),
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error(
      'Unable to reach the assessment service. Check the backend connection and try again.',
    );
  }

  let result;
  try {
    result = await response.json();
  } catch {
    if (response.ok) {
      throw new Error(
        'The assessment service returned an empty or malformed response.',
      );
    }
    result = null;
  }

  if (!response.ok) {
    const detail = result?.detail;
    const validationErrors = result?.errors || detail;
    const message = Array.isArray(validationErrors)
      ? validationErrors
          .map((item) => {
            const field =
              typeof item.field === 'string'
                ? item.field
                : Array.isArray(item.loc)
              ? item.loc.filter((part) => part !== 'body').join('.')
              : '';
            const description = item.message || item.msg || 'Invalid value';
            return field ? `${field}: ${description}` : description;
          })
          .join('; ')
      : typeof detail === 'string'
        ? detail
        : detail?.message || `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new Error(
      'The assessment service returned an empty or malformed response.',
    );
  }

  return result;
}