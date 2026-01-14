/**
 * Tiingo API Provider
 * Handles all interactions with Tiingo for price data and news
 */

const TIINGO_BASE_URL = 'https://api.tiingo.com';

class TiingoProvider {
  constructor(apiKey) {
    if (!apiKey) {
      throw new Error('Tiingo API key is required. Set TIINGO_API_KEY in your .env file.');
    }
    this.apiKey = apiKey;
    this.requestCount = 0;
    this.lastRequestTime = null;
  }

  async _fetch(endpoint, params = {}) {
    const url = new URL(`${TIINGO_BASE_URL}${endpoint}`);
    url.searchParams.set('token', this.apiKey);

    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, value);
      }
    }

    this.requestCount++;
    this.lastRequestTime = new Date();

    const response = await fetch(url.toString(), {
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 404) {
        throw new Error(`Ticker not found. Please verify the symbol is correct.`);
      }
      if (response.status === 429) {
        throw new Error('Rate limit exceeded. Please wait before making more requests.');
      }
      if (response.status === 401) {
        throw new Error('Invalid Tiingo API key. Please check your TIINGO_API_KEY.');
      }
      throw new Error(`Tiingo API error (${response.status}): ${errorText}`);
    }

    return response.json();
  }

  /**
   * Get current quote for a ticker
   */
  async getQuote(ticker) {
    const data = await this._fetch(`/iex/${ticker}`);

    if (!data || data.length === 0) {
      throw new Error(`No quote data available for ${ticker}`);
    }

    const quote = data[0];
    return {
      ticker: quote.ticker,
      price: quote.last || quote.tngoLast,
      open: quote.open,
      high: quote.high,
      low: quote.low,
      close: quote.prevClose,
      volume: quote.volume,
      timestamp: quote.timestamp,
      change: quote.last - quote.prevClose,
      changePercent: ((quote.last - quote.prevClose) / quote.prevClose) * 100
    };
  }

  /**
   * Get end-of-day historical prices
   */
  async getHistoricalPrices(ticker, startDate, endDate) {
    const data = await this._fetch(`/tiingo/daily/${ticker}/prices`, {
      startDate,
      endDate
    });

    return data.map(d => ({
      date: d.date,
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
      volume: d.volume,
      adjClose: d.adjClose
    }));
  }

  /**
   * Validate that a ticker exists
   */
  async validateTicker(ticker) {
    try {
      const data = await this._fetch(`/tiingo/daily/${ticker}`);
      return {
        valid: true,
        ticker: data.ticker,
        name: data.name,
        exchange: data.exchangeCode,
        description: data.description
      };
    } catch (error) {
      if (error.message.includes('not found')) {
        return { valid: false, ticker, error: 'Ticker not found' };
      }
      throw error;
    }
  }

  /**
   * Get news for a ticker
   */
  async getNews(ticker, limit = 10) {
    const data = await this._fetch('/tiingo/news', {
      tickers: ticker,
      limit
    });

    return data.map(article => ({
      id: article.id,
      title: article.title,
      description: article.description,
      url: article.url,
      source: article.source,
      publishedDate: article.publishedDate,
      tickers: article.tickers,
      tags: article.tags
    }));
  }

  /**
   * Get ticker metadata (company info, etc.)
   */
  async getTickerMetadata(ticker) {
    const data = await this._fetch(`/tiingo/daily/${ticker}`);
    return {
      ticker: data.ticker,
      name: data.name,
      description: data.description,
      exchange: data.exchangeCode,
      startDate: data.startDate,
      endDate: data.endDate
    };
  }

  /**
   * Get request stats (for monitoring)
   */
  getStats() {
    return {
      requestCount: this.requestCount,
      lastRequestTime: this.lastRequestTime
    };
  }
}

// Singleton instance
let instance = null;

export function getTiingoProvider() {
  if (!instance) {
    instance = new TiingoProvider(process.env.TIINGO_API_KEY);
  }
  return instance;
}

export default TiingoProvider;
