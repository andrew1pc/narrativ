/**
 * Monitoring Service
 * Runs background jobs to check prices and news at scheduled intervals
 */

import cron from 'node-cron';
import { getDb } from '../utils/initDb.js';
import { getQuote, getNews, isMarketOpen } from './marketDataService.js';
import { analyzePosition, getRelevantPrinciple } from './llmService.js';

// Track last analysis time to avoid excessive API calls
const lastAnalysisTime = new Map();
const ANALYSIS_COOLDOWN_MS = 60 * 60 * 1000; // 1 hour minimum between analyses

/**
 * Check if we should run analysis for a position
 */
function shouldRunAnalysis(positionId, priceChangePercent) {
  const lastTime = lastAnalysisTime.get(positionId);
  const now = Date.now();

  // Always run if price moved more than 2%
  if (Math.abs(priceChangePercent) > 2) {
    return true;
  }

  // Otherwise, respect cooldown
  if (lastTime && (now - lastTime) < ANALYSIS_COOLDOWN_MS) {
    return false;
  }

  return true;
}

/**
 * Run price and news monitoring for active positions
 */
async function runMonitoringCycle() {
  console.log(`[${new Date().toISOString()}] Running monitoring cycle...`);

  const db = getDb();

  // Get all active positions
  const positions = db.prepare(`
    SELECT p.*, t.clarified_thesis, t.timeframe, t.catalysts, t.invalidation_criteria, t.conviction_level
    FROM positions p
    JOIN thesis t ON t.position_id = p.id
    WHERE p.status = 'active' AND t.is_complete = 1
  `).all();

  if (positions.length === 0) {
    console.log('No active positions to monitor');
    return;
  }

  for (const position of positions) {
    try {
      console.log(`Monitoring ${position.ticker}...`);

      // Get current quote
      const quote = await getQuote(position.ticker);
      const currentPrice = quote.price;

      // Get last cached analysis
      const lastAnalysis = db.prepare(`
        SELECT price_at_analysis FROM analysis_cache
        WHERE position_id = ?
        ORDER BY created_at DESC
        LIMIT 1
      `).get(position.id);

      const lastPrice = lastAnalysis?.price_at_analysis || position.entry_price;
      const priceChangePercent = ((currentPrice - lastPrice) / lastPrice) * 100;

      console.log(`  Price: $${currentPrice.toFixed(2)} (${priceChangePercent > 0 ? '+' : ''}${priceChangePercent.toFixed(2)}% since last analysis)`);

      // Check if price crossed key levels
      const crossedStop = currentPrice <= position.stop_loss;
      const crossedTarget = currentPrice >= position.take_profit;

      if (crossedStop) {
        console.log(`  WARNING: Price crossed stop loss ($${position.stop_loss})`);
      }
      if (crossedTarget) {
        console.log(`  NOTE: Price crossed take profit target ($${position.take_profit})`);
      }

      // Decide if we should run full analysis
      if (shouldRunAnalysis(position.id, priceChangePercent) || crossedStop || crossedTarget) {
        console.log('  Running AI analysis...');

        // Get news
        let news = [];
        try {
          news = await getNews(position.ticker, 5);
        } catch (e) {
          console.error('  Failed to fetch news:', e.message);
        }

        // Get events
        const events = db.prepare(`
          SELECT * FROM events WHERE position_id = ? ORDER BY event_date ASC
        `).all(position.id);

        // Parse thesis
        const thesisData = {
          summary: position.clarified_thesis,
          timeframe: position.timeframe,
          catalysts: position.catalysts ? JSON.parse(position.catalysts) : [],
          invalidation_criteria: position.invalidation_criteria ? JSON.parse(position.invalidation_criteria) : [],
          conviction: position.conviction_level
        };

        // Run analysis
        const analysis = await analyzePosition(position, thesisData, currentPrice, news, events);

        // Get trading principle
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
          position.id,
          analysis.sentiment,
          analysis.thesis_status,
          analysis.narrative,
          JSON.stringify(analysis.key_factors),
          analysis.suggested_action,
          principle ? `${principle.principle}: ${principle.context}` : null,
          currentPrice
        );

        // Update news cache
        db.prepare('DELETE FROM news_cache WHERE position_id = ?').run(position.id);
        const insertNews = db.prepare(`
          INSERT INTO news_cache (position_id, ticker, headline, description, url, source, published_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `);
        for (const article of news) {
          insertNews.run(
            position.id,
            position.ticker,
            article.title,
            article.description,
            article.url,
            article.source,
            article.publishedDate
          );
        }

        lastAnalysisTime.set(position.id, Date.now());

        console.log(`  Analysis complete: ${analysis.sentiment} | Thesis: ${analysis.thesis_status}`);
      } else {
        console.log('  Skipping analysis (no significant changes)');
      }
    } catch (error) {
      console.error(`  Error monitoring ${position.ticker}:`, error.message);
    }
  }

  console.log('Monitoring cycle complete');
}

/**
 * Run news-only monitoring (for after hours)
 */
async function runNewsMonitoringCycle() {
  console.log(`[${new Date().toISOString()}] Running after-hours news monitoring...`);

  const db = getDb();

  const positions = db.prepare(`
    SELECT p.ticker, p.id FROM positions p WHERE p.status = 'active'
  `).all();

  for (const position of positions) {
    try {
      const news = await getNews(position.ticker, 5);

      // Update news cache
      db.prepare('DELETE FROM news_cache WHERE position_id = ?').run(position.id);
      const insertNews = db.prepare(`
        INSERT INTO news_cache (position_id, ticker, headline, description, url, source, published_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const article of news) {
        insertNews.run(
          position.id,
          position.ticker,
          article.title,
          article.description,
          article.url,
          article.source,
          article.publishedDate
        );
      }

      console.log(`  Updated news for ${position.ticker}: ${news.length} articles`);
    } catch (error) {
      console.error(`  Error fetching news for ${position.ticker}:`, error.message);
    }
  }
}

/**
 * Start the monitoring service
 */
export function startMonitoringService() {
  // Run every 15 minutes during market hours (9:30 AM - 4:00 PM ET, Mon-Fri)
  // Cron: minute 0,15,30,45 of hours 9-16, Mon-Fri
  // Note: This is simplified - production should use proper timezone handling
  cron.schedule('*/15 9-16 * * 1-5', async () => {
    if (isMarketOpen()) {
      try {
        await runMonitoringCycle();
      } catch (error) {
        console.error('Monitoring cycle failed:', error);
      }
    } else {
      console.log('Market closed, skipping price monitoring');
    }
  });

  // Run news monitoring every hour outside market hours
  cron.schedule('0 17-23,0-8 * * 1-5', async () => {
    try {
      await runNewsMonitoringCycle();
    } catch (error) {
      console.error('News monitoring failed:', error);
    }
  });

  // Weekend news monitoring (every 4 hours)
  cron.schedule('0 */4 * * 0,6', async () => {
    try {
      await runNewsMonitoringCycle();
    } catch (error) {
      console.error('Weekend news monitoring failed:', error);
    }
  });

  console.log('Monitoring service scheduled');
}

// Export for manual triggering
export { runMonitoringCycle, runNewsMonitoringCycle };
