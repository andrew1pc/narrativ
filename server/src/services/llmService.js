/**
 * LLM Service
 * Handles all AI/LLM interactions with cost controls
 */

import Anthropic from '@anthropic-ai/sdk';
import { getDb } from '../utils/initDb.js';

// Cost per million tokens (as of 2024)
const CLAUDE_COSTS = {
  'claude-sonnet-4-20250514': { input: 3.0, output: 15.0 },
  'claude-3-5-sonnet-20241022': { input: 3.0, output: 15.0 },
  'claude-3-haiku-20240307': { input: 0.25, output: 1.25 }
};

const DEFAULT_MODEL = 'claude-sonnet-4-20250514';
const MONTHLY_BUDGET_USD = parseFloat(process.env.MONTHLY_LLM_BUDGET_USD || '50');
const ALERT_THRESHOLD = parseFloat(process.env.LLM_COST_ALERT_THRESHOLD || '0.8');

let client = null;

function getClient() {
  if (!client) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error('ANTHROPIC_API_KEY is required. Set it in your .env file.');
    }
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return client;
}

/**
 * Calculate cost for a request
 */
function calculateCost(model, inputTokens, outputTokens) {
  const costs = CLAUDE_COSTS[model] || CLAUDE_COSTS[DEFAULT_MODEL];
  const inputCost = (inputTokens / 1_000_000) * costs.input;
  const outputCost = (outputTokens / 1_000_000) * costs.output;
  return inputCost + outputCost;
}

/**
 * Log usage to database
 */
function logUsage(model, inputTokens, outputTokens, cost, purpose) {
  const db = getDb();
  db.prepare(`
    INSERT INTO llm_usage (model, input_tokens, output_tokens, cost_usd, purpose)
    VALUES (?, ?, ?, ?, ?)
  `).run(model, inputTokens, outputTokens, cost, purpose);
}

/**
 * Get current month's spending
 */
export function getMonthlySpending() {
  const db = getDb();
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const result = db.prepare(`
    SELECT COALESCE(SUM(cost_usd), 0) as total
    FROM llm_usage
    WHERE created_at >= ?
  `).get(startOfMonth.toISOString());

  return {
    spent: result.total,
    budget: MONTHLY_BUDGET_USD,
    remaining: MONTHLY_BUDGET_USD - result.total,
    percentUsed: (result.total / MONTHLY_BUDGET_USD) * 100,
    isOverBudget: result.total >= MONTHLY_BUDGET_USD,
    isNearBudget: result.total >= MONTHLY_BUDGET_USD * ALERT_THRESHOLD
  };
}

/**
 * Check if we can make an LLM request
 */
function checkBudget() {
  const spending = getMonthlySpending();
  if (spending.isOverBudget) {
    throw new Error(`Monthly LLM budget of $${MONTHLY_BUDGET_USD} exceeded. Current spending: $${spending.spent.toFixed(2)}`);
  }
  if (spending.isNearBudget) {
    console.warn(`Warning: LLM spending at ${spending.percentUsed.toFixed(1)}% of monthly budget`);
  }
  return true;
}

/**
 * Send a message to Claude
 */
export async function chat(messages, options = {}) {
  checkBudget();

  const model = options.model || DEFAULT_MODEL;
  const maxTokens = options.maxTokens || 2048;
  const systemPrompt = options.systemPrompt || '';
  const purpose = options.purpose || 'general';

  const anthropic = getClient();

  const response = await anthropic.messages.create({
    model,
    max_tokens: maxTokens,
    system: systemPrompt,
    messages
  });

  const inputTokens = response.usage.input_tokens;
  const outputTokens = response.usage.output_tokens;
  const cost = calculateCost(model, inputTokens, outputTokens);

  // Log usage
  logUsage(model, inputTokens, outputTokens, cost, purpose);

  return {
    content: response.content[0].text,
    usage: {
      inputTokens,
      outputTokens,
      cost
    },
    stopReason: response.stop_reason
  };
}

/**
 * Thesis clarification conversation
 */
export async function clarifyThesis(thesis, conversationHistory = []) {
  const systemPrompt = `You are helping a trader articulate their trade thesis. Your goal is to fully understand their reasoning so you can later monitor the trade effectively.

Your job is to ask clarifying questions to understand:
1. Timeframe (days, weeks, months, years)
2. Specific catalysts they're watching (earnings, product launches, regulatory decisions, etc.)
3. What would invalidate their thesis (what would make them exit?)
4. Key metrics or events to monitor
5. Their conviction level (how confident are they?)

IMPORTANT RULES:
- Be conversational but thorough
- ALWAYS bias toward asking more questions rather than assuming
- Ask only 2-3 questions at a time to avoid overwhelming the user
- When you feel you fully understand the thesis, summarize it back to them and ask for confirmation
- If they confirm, respond with exactly "THESIS_COMPLETE:" followed by a JSON summary

When complete, your final message should be:
THESIS_COMPLETE:{"timeframe":"...","catalysts":["..."],"invalidation_criteria":["..."],"key_metrics":["..."],"conviction":"...","summary":"..."}`;

  const messages = conversationHistory.length > 0
    ? conversationHistory
    : [{ role: 'user', content: `My trade thesis: ${thesis}` }];

  const response = await chat(messages, {
    systemPrompt,
    purpose: 'thesis_clarification',
    maxTokens: 1024
  });

  const isComplete = response.content.includes('THESIS_COMPLETE:');
  let clarifiedThesis = null;

  if (isComplete) {
    try {
      const jsonStr = response.content.split('THESIS_COMPLETE:')[1].trim();
      clarifiedThesis = JSON.parse(jsonStr);
    } catch (e) {
      // If JSON parsing fails, thesis is not actually complete
      console.error('Failed to parse thesis JSON:', e);
    }
  }

  return {
    message: isComplete ? response.content.split('THESIS_COMPLETE:')[0].trim() : response.content,
    isComplete,
    clarifiedThesis,
    usage: response.usage
  };
}

/**
 * Suggest stop loss and take profit levels
 */
export async function suggestLevels(ticker, entryPrice, thesis, tickerInfo = {}) {
  const systemPrompt = `You are a trading advisor helping to set stop loss and take profit levels.

Based on the trader's thesis and entry price, suggest appropriate levels. Consider:
1. The thesis timeframe (longer = wider stops)
2. The conviction level
3. Key technical or fundamental levels if mentioned
4. Standard risk management (typically 1:2 or 1:3 risk/reward)

Respond with JSON only:
{
  "stop_loss": <price>,
  "stop_loss_percent": <percent below entry>,
  "stop_loss_rationale": "<why this level>",
  "take_profit": <price>,
  "take_profit_percent": <percent above entry>,
  "take_profit_rationale": "<why this level>",
  "additional_notes": "<any other considerations>"
}`;

  const response = await chat([
    {
      role: 'user',
      content: `Ticker: ${ticker}
Company: ${tickerInfo.name || 'Unknown'}
Entry Price: $${entryPrice}
Thesis: ${JSON.stringify(thesis)}`
    }
  ], {
    systemPrompt,
    purpose: 'level_suggestion',
    maxTokens: 512
  });

  try {
    return JSON.parse(response.content);
  } catch (e) {
    console.error('Failed to parse levels JSON:', e);
    throw new Error('Failed to generate level suggestions. Please try again.');
  }
}

/**
 * Analyze position sentiment
 */
export async function analyzePosition(position, thesis, currentPrice, news = [], events = []) {
  const pnl = ((currentPrice - position.entry_price) / position.entry_price) * 100;
  const distanceToStop = ((currentPrice - position.stop_loss) / currentPrice) * 100;
  const distanceToTarget = ((position.take_profit - currentPrice) / currentPrice) * 100;

  const systemPrompt = `You are analyzing a trade position. Evaluate the current situation against the trader's thesis.

Provide your analysis as JSON only:
{
  "sentiment": "<Strong Sell|Sell|Hold|Buy|Strong Buy>",
  "thesis_status": "<INTACT|WEAKENING|INVALIDATED>",
  "narrative": "<2-3 sentence summary of current situation relative to thesis>",
  "key_factors": ["<bullet point 1>", "<bullet point 2>", ...],
  "suggested_action": "<what should the trader consider doing?>"
}

Be direct and actionable. Focus on thesis-relative analysis, not general market commentary.`;

  const newsContext = news.length > 0
    ? `\n\nRECENT NEWS:\n${news.map(n => `- ${n.title} (${n.source})`).join('\n')}`
    : '\n\nNo recent news.';

  const eventsContext = events.length > 0
    ? `\n\nUPCOMING EVENTS:\n${events.map(e => `- ${e.event_type}: ${e.description} (${e.event_date})`).join('\n')}`
    : '\n\nNo upcoming events tracked.';

  const response = await chat([
    {
      role: 'user',
      content: `POSITION: ${position.ticker}
Entry: $${position.entry_price} | Current: $${currentPrice.toFixed(2)} | P&L: ${pnl.toFixed(2)}%
Stop: $${position.stop_loss} (${distanceToStop.toFixed(1)}% away) | Target: $${position.take_profit} (${distanceToTarget.toFixed(1)}% away)

THESIS:
${JSON.stringify(thesis, null, 2)}
${newsContext}
${eventsContext}`
    }
  ], {
    systemPrompt,
    purpose: 'position_analysis',
    maxTokens: 1024
  });

  try {
    return JSON.parse(response.content);
  } catch (e) {
    console.error('Failed to parse analysis JSON:', e);
    throw new Error('Failed to analyze position. Please try again.');
  }
}

/**
 * Get relevant trading principle
 */
export function getRelevantPrinciple(context) {
  const db = getDb();
  const principles = db.prepare('SELECT * FROM trading_principles').all();

  // Find principles that match the current context
  const matching = principles.filter(p => {
    const appliesWhen = JSON.parse(p.applies_when);
    return appliesWhen.includes('always') || appliesWhen.some(condition => {
      switch (condition) {
        case 'position_losing': return context.pnlPercent < 0;
        case 'position_winning': return context.pnlPercent > 0;
        case 'significant_profit': return context.pnlPercent > 10;
        case 'approaching_target': return context.distanceToTarget < 5;
        case 'thesis_invalidated': return context.thesisStatus === 'INVALIDATED';
        case 'thesis_intact': return context.thesisStatus === 'INTACT';
        default: return false;
      }
    });
  });

  if (matching.length === 0) {
    return principles.find(p => JSON.parse(p.applies_when).includes('always'));
  }

  // Return a random matching principle
  return matching[Math.floor(Math.random() * matching.length)];
}
