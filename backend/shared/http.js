export const response = (statusCode, body) => ({
  statusCode,
  headers: {
    'content-type': 'application/json',
    'access-control-allow-origin': process.env.ALLOWED_ORIGIN || '*'
  },
  body: JSON.stringify(body)
});

export const bodyOf = event => {
  try {
    return event.body ? JSON.parse(event.body) : {};
  } catch {
    throw new Error('Request body must be valid JSON.');
  }
};

export const claimsOf = event =>
  event.requestContext?.authorizer?.jwt?.claims ||
  event.requestContext?.authorizer?.claims ||
  {};

export const userIdOf = event => {
  const id = claimsOf(event).sub;
  if (!id) throw new Error('Unauthorized');
  return id;
};

export const displayNameFromEvent = (event, body = {}) => {
  if (typeof body.displayName === 'string' && body.displayName.trim()) {
    return body.displayName.trim().slice(0, 80);
  }
  const claims = claimsOf(event);
  const candidate = claims.name || claims['cognito:username'] || claims.email;
  if (typeof candidate === 'string' && candidate.trim()) {
    return candidate.trim().slice(0, 80);
  }
  return undefined;
};

export const cityFromBody = (body = {}) => {
  if (typeof body.city === 'string' && body.city.trim()) {
    return body.city.trim().slice(0, 80);
  }
  return undefined;
};

export const handlerWrapper = fn => async event => {
  try {
    return response(200, await fn(event));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    const status = message === 'Unauthorized' ? 401
      : /not found/i.test(message) ? 404
        : /forbidden|not allowed/i.test(message) ? 403
          : error?.name === 'ConditionalCheckFailedException' || error?.name === 'TransactionCanceledException' ? 409
            : error?.$metadata || error?.code || (error instanceof Error && error.name !== 'Error') ? 500
              : 400;
    return response(status, { message: status >= 500 ? 'Internal server error' : message });
  }
};
