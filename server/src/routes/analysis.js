import { Router } from 'express';
import { getDb } from '../utils/initDb.js';
import { analyzePosition, getRelevantPrinciple, getMonthlySpending } from '../services/llmService.js';
import { getQuote, getNews } from '../services/marketDataService.js';

const router = Router();

/**
 * GET /api/analysis/:positionId
 * Get the latest analysis for a position
 */
router.get('/:positionId', (req, res, next) => {
  try {
    const db = getDb();
    const { positionId } = req.params;

    const analysis = db.prepare(`
      SELECT * FROM analysis_cache
      WHERE position_id = ?
      ORDER BY created_at DESC
      LIMIT 1
    `).get(positionId);

    if (!analysis) {
      return res.json({ analysis: null });
    }

    // Parse JSON fields
    if (analysis.key_factors) {
      try {
        analysis.key_factors = JSON.parse(analysis.key_factors);
      } catch (e) {
        // Keep as string if not JSON
      }
    }

    res.json({ analysis });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/analysis/:positionId/refresh
 * Run a fresh analysis for a position
 */
router.post('/:positionId/refresh', async (req, res, next) => {
  try {
    const db = getDb();
    const { positionId } = req.params;

    // Get position
    const position = db.prepare('SELECT * FROM positions WHERE id = ?').get(positionId);
    if (!position) {
      return res.status(404).json({
        error: { message: 'Position not found', code: 'NOT_FOUND' }
      });
    }

    if (position.status !== 'active') {
      return res.status(400).json({
        error: { message: 'Cannot analyze a closed position', code: 'POSITION_CLOSED' }
      });
    }

    // Get thesis
    const thesis = db.prepare('SELECT * FROM thesis WHERE position_id = ?').get(positionId);
    if (!thesis || !thesis.is_complete) {
      return res.status(400).json({
        error: { message: 'Thesis must be complete before analysis', code: 'THESIS_INCOMPLETE' }
      });
    }

    // Get current quote
    const quote = await getQuote(position.ticker);
    const currentPrice = quote.price;

    // Get recent news
    let news = [];
    try {
      news = await getNews(position.ticker, 5);
    } catch (e) {
      console.error('Failed to fetch news:', e.message);
    }

    // Get events
    const events = db.prepare(`
      SELECT * FROM events
      WHERE position_id = ?
      ORDER BY event_date ASC
    `).all(positionId);

    // Parse thesis data
    const thesisData = {
      summary: thesis.clarified_thesis,
      timeframe: thesis.timeframe,
      catalysts: thesis.catalysts ? JSON.parse(thesis.catalysts) : [],
      invalidation_criteria: thesis.invalidation_criteria ? JSON.parse(thesis.invalidation_criteria) : [],
      conviction: thesis.conviction_level
    };

    // Run AI analysis
    const analysis = await analyzePosition(position, thesisData, currentPrice, news, events);

    // Calculate context for trading principle selection
    const pnlPercent = ((currentPrice - position.entry_price) / position.entry_price) * 100;
    const distanceToTarget = ((position.take_profit - currentPrice) / currentPrice) * 100;

    const principle = getRelevantPrinciple({
      pnlPercent,
      distanceToTarget,
      thesisStatus: analysis.thesis_status
    });

    // Cache the analysis
    db.prepare(`
      INSERT INTO analysis_cache
      (position_id, sentiment, thesis_status, narrative, key_factors, suggested_action, trading_wisdom, price_at_analysis)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      positionId,
      analysis.sentiment,
      analysis.thesis_status,
      analysis.narrative,
      JSON.stringify(analysis.key_factors),
      analysis.suggested_action,
      principle ? `${principle.principle}: ${principle.context}` : null,
      currentPrice
    );

    // Update news cache
    db.prepare('DELETE FROM news_cache WHERE position_id = ?').run(positionId);
    const insertNews = db.prepare(`
      INSERT INTO news_cache (position_id, ticker, headline, description, url, source, published_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const article of news) {
      insertNews.run(
        positionId,
        position.ticker,
        article.title,
        article.description,
        article.url,
        article.source,
        article.publishedDate
      );
    }

    res.json({
      analysis: {
        ...analysis,
        trading_wisdom: principle ? `${principle.principle}: ${principle.context}` : null,
        price_at_analysis: currentPrice
      },
      quote,
      news
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/analysis/:positionId/news
 * Get cached news for a position
 */
router.get('/:positionId/news', (req, res, next) => {
  try {
    const db = getDb();
    const { positionId } = req.params;

    const news = db.prepare(`
      SELECT * FROM news_cache
      WHERE position_id = ?
      ORDER BY published_at DESC
    `).all(positionId);

    res.json({ news });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/analysis/:positionId/events
 * Get events for a position
 */
router.get('/:positionId/events', (req, res, next) => {
  try {
    const db = getDb();
    const { positionId } = req.params;

    const events = db.prepare(`
      SELECT * FROM events
      WHERE position_id = ?
      ORDER BY event_date ASC
    `).all(positionId);

    res.json({ events });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/analysis/:positionId/events
 * Add a custom event to track
 */
router.post('/:positionId/events', (req, res, next) => {
  try {
    const db = getDb();
    const { positionId } = req.params;
    const { event_type, event_date, description } = req.body;

    if (!event_type || !event_date) {
      return res.status(400).json({
        error: { message: 'event_type and event_date are required', code: 'VALIDATION_ERROR' }
      });
    }

    const position = db.prepare('SELECT ticker FROM positions WHERE id = ?').get(positionId);
    if (!position) {
      return res.status(404).json({
        error: { message: 'Position not found', code: 'NOT_FOUND' }
      });
    }

    const result = db.prepare(`
      INSERT INTO events (position_id, ticker, event_type, event_date, description, source)
      VALUES (?, ?, ?, ?, ?, 'user')
    `).run(positionId, position.ticker, event_type, event_date, description);

    const event = db.prepare('SELECT * FROM events WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ event });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/analysis/usage/stats
 * Get LLM usage statistics
 */
router.get('/usage/stats', (req, res, next) => {
  try {
    const spending = getMonthlySpending();
    res.json({ usage: spending });
  } catch (error) {
    next(error);
  }
});

export default router;
