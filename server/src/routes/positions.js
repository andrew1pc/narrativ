import { Router } from 'express';
import { getDb } from '../utils/initDb.js';
import { validateTicker, getQuote, getTickerMetadata } from '../services/marketDataService.js';

const router = Router();

/**
 * GET /api/positions
 * Get all positions (active by default)
 */
router.get('/', (req, res, next) => {
  try {
    const db = getDb();
    const status = req.query.status || 'active';

    const positions = db.prepare(`
      SELECT p.*, t.raw_thesis, t.clarified_thesis, t.is_complete as thesis_complete
      FROM positions p
      LEFT JOIN thesis t ON t.position_id = p.id
      WHERE p.status = ?
      ORDER BY p.created_at DESC
    `).all(status);

    res.json({ positions });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/positions/active
 * Get the current active position (MVP: single position)
 */
router.get('/active', (req, res, next) => {
  try {
    const db = getDb();

    const position = db.prepare(`
      SELECT p.*, t.raw_thesis, t.clarified_thesis, t.timeframe, t.catalysts,
             t.invalidation_criteria, t.conviction_level, t.is_complete as thesis_complete
      FROM positions p
      LEFT JOIN thesis t ON t.position_id = p.id
      WHERE p.status = 'active'
      ORDER BY p.created_at DESC
      LIMIT 1
    `).get();

    if (!position) {
      return res.json({ position: null });
    }

    // Parse JSON fields
    if (position.catalysts) position.catalysts = JSON.parse(position.catalysts);
    if (position.invalidation_criteria) position.invalidation_criteria = JSON.parse(position.invalidation_criteria);

    res.json({ position });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/positions/:id
 * Get a specific position
 */
router.get('/:id', (req, res, next) => {
  try {
    const db = getDb();
    const { id } = req.params;

    const position = db.prepare(`
      SELECT p.*, t.raw_thesis, t.clarified_thesis, t.timeframe, t.catalysts,
             t.invalidation_criteria, t.conviction_level, t.is_complete as thesis_complete
      FROM positions p
      LEFT JOIN thesis t ON t.position_id = p.id
      WHERE p.id = ?
    `).get(id);

    if (!position) {
      return res.status(404).json({ error: { message: 'Position not found', code: 'NOT_FOUND' } });
    }

    // Parse JSON fields
    if (position.catalysts) position.catalysts = JSON.parse(position.catalysts);
    if (position.invalidation_criteria) position.invalidation_criteria = JSON.parse(position.invalidation_criteria);

    res.json({ position });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/positions
 * Create a new position
 */
router.post('/', async (req, res, next) => {
  try {
    const db = getDb();
    const { ticker, entry_price, position_size } = req.body;

    // Validate required fields
    if (!ticker || !entry_price || !position_size) {
      return res.status(400).json({
        error: {
          message: 'Missing required fields: ticker, entry_price, position_size',
          code: 'VALIDATION_ERROR'
        }
      });
    }

    // Check if there's already an active position (MVP: single position)
    const existingActive = db.prepare(`
      SELECT id FROM positions WHERE status = 'active'
    `).get();

    if (existingActive) {
      return res.status(400).json({
        error: {
          message: 'An active position already exists. Close it before opening a new one.',
          code: 'ACTIVE_POSITION_EXISTS'
        }
      });
    }

    // Validate ticker
    const tickerValidation = await validateTicker(ticker);
    if (!tickerValidation.valid) {
      return res.status(400).json({
        error: {
          message: `Invalid ticker: ${ticker}. Please check the symbol and try again.`,
          code: 'INVALID_TICKER'
        }
      });
    }

    // Create position
    const result = db.prepare(`
      INSERT INTO positions (ticker, entry_price, position_size)
      VALUES (?, ?, ?)
    `).run(ticker.toUpperCase(), entry_price, position_size);

    const position = db.prepare('SELECT * FROM positions WHERE id = ?').get(result.lastInsertRowid);

    // Create empty thesis record
    db.prepare(`
      INSERT INTO thesis (position_id, raw_thesis)
      VALUES (?, '')
    `).run(position.id);

    res.status(201).json({
      position,
      tickerInfo: tickerValidation
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/positions/:id
 * Update position (stop loss, take profit, etc.)
 */
router.patch('/:id', (req, res, next) => {
  try {
    const db = getDb();
    const { id } = req.params;
    const { stop_loss, take_profit } = req.body;

    const position = db.prepare('SELECT * FROM positions WHERE id = ?').get(id);
    if (!position) {
      return res.status(404).json({ error: { message: 'Position not found', code: 'NOT_FOUND' } });
    }

    const updates = [];
    const values = [];

    if (stop_loss !== undefined) {
      updates.push('stop_loss = ?');
      values.push(stop_loss);
    }
    if (take_profit !== undefined) {
      updates.push('take_profit = ?');
      values.push(take_profit);
    }

    if (updates.length > 0) {
      updates.push("updated_at = datetime('now')");
      values.push(id);

      db.prepare(`
        UPDATE positions SET ${updates.join(', ')} WHERE id = ?
      `).run(...values);
    }

    const updated = db.prepare('SELECT * FROM positions WHERE id = ?').get(id);
    res.json({ position: updated });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/positions/:id/close
 * Close a position
 */
router.post('/:id/close', (req, res, next) => {
  try {
    const db = getDb();
    const { id } = req.params;
    const { exit_price } = req.body;

    const position = db.prepare('SELECT * FROM positions WHERE id = ?').get(id);
    if (!position) {
      return res.status(404).json({ error: { message: 'Position not found', code: 'NOT_FOUND' } });
    }

    if (position.status === 'closed') {
      return res.status(400).json({ error: { message: 'Position is already closed', code: 'ALREADY_CLOSED' } });
    }

    db.prepare(`
      UPDATE positions
      SET status = 'closed', exit_price = ?, closed_at = datetime('now'), updated_at = datetime('now')
      WHERE id = ?
    `).run(exit_price || null, id);

    const updated = db.prepare('SELECT * FROM positions WHERE id = ?').get(id);
    res.json({ position: updated });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/positions/validate-ticker
 * Validate a ticker symbol
 */
router.post('/validate-ticker', async (req, res, next) => {
  try {
    const { ticker } = req.body;

    if (!ticker) {
      return res.status(400).json({
        error: { message: 'Ticker is required', code: 'VALIDATION_ERROR' }
      });
    }

    const validation = await validateTicker(ticker);
    res.json(validation);
  } catch (error) {
    next(error);
  }
});

export default router;
