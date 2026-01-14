/**
 * Market Data Service
 * Abstracts the underlying data provider for easy switching
 */

import { getTiingoProvider } from './providers/tiingo.js';

// Provider abstraction - can switch between providers
let provider = null;

function getProvider() {
  if (!provider) {
    // Currently using Tiingo, but can be switched
    provider = getTiingoProvider();
  }
  return provider;
}

/**
 * Get current quote for a ticker
 */
export async function getQuote(ticker) {
  return getProvider().getQuote(ticker.toUpperCase());
}

/**
 * Get historical prices
 */
export async function getHistoricalPrices(ticker, startDate, endDate) {
  return getProvider().getHistoricalPrices(ticker.toUpperCase(), startDate, endDate);
}

/**
 * Validate a ticker symbol
 */
export async function validateTicker(ticker) {
  return getProvider().validateTicker(ticker.toUpperCase());
}

/**
 * Get news for a ticker
 */
export async function getNews(ticker, limit = 10) {
  return getProvider().getNews(ticker.toUpperCase(), limit);
}

/**
 * Get ticker metadata
 */
export async function getTickerMetadata(ticker) {
  return getProvider().getTickerMetadata(ticker.toUpperCase());
}

/**
 * Check if US markets are currently open
 */
export function isMarketOpen() {
  const now = new Date();
  const day = now.getDay();

  // Weekend check
  if (day === 0 || day === 6) return false;

  // Convert to Eastern Time (approximate - doesn't handle DST perfectly)
  const utcHour = now.getUTCHours();
  const utcMinute = now.getUTCMinutes();
  const etOffset = -5; // EST (would be -4 for EDT)
  let etHour = utcHour + etOffset;
  if (etHour < 0) etHour += 24;

  const marketOpenHour = 9;
  const marketOpenMinute = 30;
  const marketCloseHour = 16;
  const marketCloseMinute = 0;

  const currentMinutes = etHour * 60 + utcMinute;
  const openMinutes = marketOpenHour * 60 + marketOpenMinute;
  const closeMinutes = marketCloseHour * 60 + marketCloseMinute;

  return currentMinutes >= openMinutes && currentMinutes < closeMinutes;
}

/**
 * Get time until next market open
 */
export function getTimeUntilMarketOpen() {
  // Simplified - returns approximate time
  const now = new Date();
  const day = now.getDay();

  if (isMarketOpen()) {
    return { isOpen: true, minutesUntilOpen: 0 };
  }

  // This is a simplified calculation
  // A production system would use a proper market calendar
  return {
    isOpen: false,
    message: 'Market is currently closed'
  };
}
