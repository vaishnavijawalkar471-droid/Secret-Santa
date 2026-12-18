export const response = (statusCode, body) => ({ statusCode, headers: { 'content-type':'application/json', 'access-control-allow-origin': process.env.ALLOWED_ORIGIN || '*' }, body: JSON.stringify(body) });
export const bodyOf = event => { try { return event.body ? JSON.parse(event.body) : {}; } catch { throw new Error('Request body must be valid JSON.'); } };
export const userIdOf = event => { const claims = event.requestContext?.authorizer?.jwt?.claims || event.requestContext?.authorizer?.claims || {}; const id = claims.sub; if (!id) throw new Error('Unauthorized'); return id; };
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
