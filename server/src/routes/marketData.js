import { Router } from 'express';
import { getQuote, getNews, isMarketOpen, getTickerMetadata } from '../services/marketDataService.js';

const router = Router();

/**
 * GET /api/market/quote/:ticker
 * Get current quote for a ticker
 */
router.get('/quote/:ticker', async (req, res, next) => {
  try {
    const { ticker } = req.params;
    const quote = await getQuote(ticker);
    res.json({ quote });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/market/news/:ticker
 * Get news for a ticker
 */
router.get('/news/:ticker', async (req, res, next) => {
  try {
    const { ticker } = req.params;
    const limit = parseInt(req.query.limit) || 10;
    const news = await getNews(ticker, limit);
    res.json({ news });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/market/info/:ticker
 * Get metadata for a ticker
 */
router.get('/info/:ticker', async (req, res, next) => {
  try {
    const { ticker } = req.params;
    const info = await getTickerMetadata(ticker);
    res.json({ info });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/market/status
 * Get market open/closed status
 */
router.get('/status', (req, res) => {
  res.json({
    isOpen: isMarketOpen(),
    timestamp: new Date().toISOString()
  });
});

export default router;
