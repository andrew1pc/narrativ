const API_BASE = '/api';

class ApiError extends Error {
  constructor(message, code, status) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;

  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  });

  const data = await response.json();

  if (!response.ok) {
    throw new ApiError(
      data.error?.message || 'An error occurred',
      data.error?.code || 'UNKNOWN_ERROR',
      response.status
    );
  }

  return data;
}

// Position API
export const positionApi = {
  getActive: () => request('/positions/active'),
  getAll: (status = 'active') => request(`/positions?status=${status}`),
  getById: (id) => request(`/positions/${id}`),
  create: (data) => request('/positions', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  update: (id, data) => request(`/positions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data)
  }),
  close: (id, exitPrice) => request(`/positions/${id}/close`, {
    method: 'POST',
    body: JSON.stringify({ exit_price: exitPrice })
  }),
  validateTicker: (ticker) => request('/positions/validate-ticker', {
    method: 'POST',
    body: JSON.stringify({ ticker })
  })
};

// Thesis API
export const thesisApi = {
  get: (positionId) => request(`/thesis/${positionId}`),
  chat: (positionId, message) => request(`/thesis/${positionId}/chat`, {
    method: 'POST',
    body: JSON.stringify({ message })
  }),
  suggestLevels: (positionId) => request(`/thesis/${positionId}/suggest-levels`, {
    method: 'POST'
  }),
  confirmLevels: (positionId, stopLoss, takeProfit) => request(`/thesis/${positionId}/confirm-levels`, {
    method: 'POST',
    body: JSON.stringify({ stop_loss: stopLoss, take_profit: takeProfit })
  })
};

// Analysis API
export const analysisApi = {
  get: (positionId) => request(`/analysis/${positionId}`),
  refresh: (positionId) => request(`/analysis/${positionId}/refresh`, {
    method: 'POST'
  }),
  getNews: (positionId) => request(`/analysis/${positionId}/news`),
  getEvents: (positionId) => request(`/analysis/${positionId}/events`),
  addEvent: (positionId, data) => request(`/analysis/${positionId}/events`, {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  getUsageStats: () => request('/analysis/usage/stats')
};

// Market Data API
export const marketApi = {
  getQuote: (ticker) => request(`/market/quote/${ticker}`),
  getNews: (ticker, limit = 10) => request(`/market/news/${ticker}?limit=${limit}`),
  getInfo: (ticker) => request(`/market/info/${ticker}`),
  getStatus: () => request('/market/status')
};

export { ApiError };
