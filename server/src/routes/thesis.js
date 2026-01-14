import { Router } from 'express';
import { getDb } from '../utils/initDb.js';
import { clarifyThesis, suggestLevels } from '../services/llmService.js';
import { getTickerMetadata } from '../services/marketDataService.js';

const router = Router();

/**
 * GET /api/thesis/:positionId
 * Get thesis and chat history for a position
 */
router.get('/:positionId', (req, res, next) => {
  try {
    const db = getDb();
    const { positionId } = req.params;

    const thesis = db.prepare(`
      SELECT * FROM thesis WHERE position_id = ?
    `).get(positionId);

    if (!thesis) {
      return res.status(404).json({
        error: { message: 'Thesis not found for this position', code: 'NOT_FOUND' }
      });
    }

    const chatHistory = db.prepare(`
      SELECT role, content, created_at
      FROM thesis_chat
      WHERE thesis_id = ?
      ORDER BY created_at ASC
    `).all(thesis.id);

    // Parse JSON fields
    let catalysts = null;
    let invalidationCriteria = null;
    try {
      if (thesis.catalysts) catalysts = JSON.parse(thesis.catalysts);
      if (thesis.invalidation_criteria) invalidationCriteria = JSON.parse(thesis.invalidation_criteria);
    } catch (e) {
      // Ignore JSON parse errors
    }

    res.json({
      thesis: {
        ...thesis,
        catalysts,
        invalidation_criteria: invalidationCriteria
      },
      chatHistory
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/thesis/:positionId/chat
 * Send a message in the thesis clarification chat
 */
router.post('/:positionId/chat', async (req, res, next) => {
  try {
    const db = getDb();
    const { positionId } = req.params;
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({
        error: { message: 'Message is required', code: 'VALIDATION_ERROR' }
      });
    }

    // Get thesis
    const thesis = db.prepare('SELECT * FROM thesis WHERE position_id = ?').get(positionId);
    if (!thesis) {
      return res.status(404).json({
        error: { message: 'Thesis not found for this position', code: 'NOT_FOUND' }
      });
    }

    // If this is the first message, update raw_thesis
    if (!thesis.raw_thesis) {
      db.prepare('UPDATE thesis SET raw_thesis = ? WHERE id = ?').run(message, thesis.id);
    }

    // Save user message
    db.prepare(`
      INSERT INTO thesis_chat (thesis_id, role, content)
      VALUES (?, 'user', ?)
    `).run(thesis.id, message);

    // Get full conversation history
    const chatHistory = db.prepare(`
      SELECT role, content FROM thesis_chat WHERE thesis_id = ? ORDER BY created_at ASC
    `).all(thesis.id);

    // Format for Claude API
    const messages = chatHistory.map(m => ({
      role: m.role,
      content: m.content
    }));

    // Get AI response
    const response = await clarifyThesis(null, messages);

    // Save assistant message
    db.prepare(`
      INSERT INTO thesis_chat (thesis_id, role, content)
      VALUES (?, 'assistant', ?)
    `).run(thesis.id, response.message);

    // If thesis is complete, update the thesis record
    if (response.isComplete && response.clarifiedThesis) {
      const ct = response.clarifiedThesis;
      db.prepare(`
        UPDATE thesis
        SET clarified_thesis = ?,
            timeframe = ?,
            catalysts = ?,
            invalidation_criteria = ?,
            conviction_level = ?,
            is_complete = 1,
            updated_at = datetime('now')
        WHERE id = ?
      `).run(
        ct.summary,
        ct.timeframe,
        JSON.stringify(ct.catalysts || []),
        JSON.stringify(ct.invalidation_criteria || []),
        ct.conviction,
        thesis.id
      );
    }

    res.json({
      message: response.message,
      isComplete: response.isComplete,
      clarifiedThesis: response.clarifiedThesis,
      usage: response.usage
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/thesis/:positionId/suggest-levels
 * Get AI-suggested stop loss and take profit levels
 */
router.post('/:positionId/suggest-levels', async (req, res, next) => {
  try {
    const db = getDb();
    const { positionId } = req.params;

    // Get position and thesis
    const position = db.prepare('SELECT * FROM positions WHERE id = ?').get(positionId);
    if (!position) {
      return res.status(404).json({
        error: { message: 'Position not found', code: 'NOT_FOUND' }
      });
    }

    const thesis = db.prepare('SELECT * FROM thesis WHERE position_id = ?').get(positionId);
    if (!thesis || !thesis.is_complete) {
      return res.status(400).json({
        error: { message: 'Thesis must be complete before suggesting levels', code: 'THESIS_INCOMPLETE' }
      });
    }

    // Get ticker info
    let tickerInfo = {};
    try {
      tickerInfo = await getTickerMetadata(position.ticker);
    } catch (e) {
      // Continue without ticker info
    }

    // Parse thesis data
    const thesisData = {
      summary: thesis.clarified_thesis,
      timeframe: thesis.timeframe,
      catalysts: thesis.catalysts ? JSON.parse(thesis.catalysts) : [],
      invalidation_criteria: thesis.invalidation_criteria ? JSON.parse(thesis.invalidation_criteria) : [],
      conviction: thesis.conviction_level
    };

    // Get AI suggestions
    const suggestions = await suggestLevels(
      position.ticker,
      position.entry_price,
      thesisData,
      tickerInfo
    );

    res.json({ suggestions });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/thesis/:positionId/confirm-levels
 * Confirm and save the stop loss and take profit levels
 */
router.post('/:positionId/confirm-levels', (req, res, next) => {
  try {
    const db = getDb();
    const { positionId } = req.params;
    const { stop_loss, take_profit } = req.body;

    if (!stop_loss || !take_profit) {
      return res.status(400).json({
        error: { message: 'stop_loss and take_profit are required', code: 'VALIDATION_ERROR' }
      });
    }

    const position = db.prepare('SELECT * FROM positions WHERE id = ?').get(positionId);
    if (!position) {
      return res.status(404).json({
        error: { message: 'Position not found', code: 'NOT_FOUND' }
      });
    }

    db.prepare(`
      UPDATE positions
      SET stop_loss = ?, take_profit = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(stop_loss, take_profit, positionId);

    const updated = db.prepare('SELECT * FROM positions WHERE id = ?').get(positionId);
    res.json({ position: updated });
  } catch (error) {
    next(error);
  }
});

export default router;
