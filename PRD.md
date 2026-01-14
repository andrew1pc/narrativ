# Product Requirements Document (PRD)

## 1. Overview

**Product Name:** TBD (working title: Trade Thesis Monitor)
**Version:** 1.0 MVP
**Last Updated:** 2026-01-12

### 1.1 Problem Statement
Active traders and investors must constantly monitor their positions across multiple data streams (price action, news, fundamentals, SEC filings, social sentiment) and interpret all of this information through the lens of their specific trade thesis. This is time-consuming, cognitively demanding, and prone to emotional bias.

### 1.2 Product Vision
A web application that monitors stock positions and interprets all relevant market data through the user's specific trade thesis. The product acts as an intelligent co-pilot that:
- Understands the user's trade rationale through natural conversation
- Continuously monitors price, news, fundamentals, and events
- Provides sentiment analysis relative to the thesis (not just general market sentiment)
- Offers actionable suggestions based on established trading principles
- Alerts users when their thesis may be invalidated

### 1.3 Target Users
- Active retail traders and investors
- Users who have a specific thesis for their trades (not passive index investors)
- Users who want to reduce time spent monitoring and interpreting market data

---

## 2. Goals & Success Metrics

### 2.1 Business Goals
- Help users make more informed, less emotional trading decisions
- Reduce time users spend manually monitoring positions
- Provide institutional-quality trade monitoring for retail users

### 2.2 Success Metrics (Future)
- User retention and engagement
- User-reported decision quality improvement
- Time saved per user per day

---

## 3. Functional Requirements

### 3.1 Core Features (MVP)

| Feature | Description | Priority |
|---------|-------------|----------|
| Thesis Input | Chat-style interface for user to describe trade thesis in free-form text | P0 |
| Thesis Clarification | AI asks follow-up questions to fully understand strategy (bias toward asking vs assuming) | P0 |
| Position Entry | User enters ticker, entry price, position size | P0 |
| AI-Suggested Levels | AI suggests stop loss and take profit levels based on thesis | P0 |
| Price Monitoring | Track current price, P&L ($, %), distance to stop/target | P0 |
| News Monitoring | Aggregate news from multiple sources, filter for relevance to thesis | P0 |
| Sentiment Analysis | 5-tier sentiment + thesis health status | P0 |
| Narrative Summary | Clear, concise AI-generated explanation of current situation | P0 |
| Trading Principles | Surface relevant wisdom from established traders | P0 |
| Events Calendar | Track upcoming earnings, SEC filings, and AI-extracted catalysts | P0 |
| TradingView Chart | Embedded chart with entry, stop, and target levels marked | P0 |
| Position Close | User can close position and open a new one | P0 |

### 3.2 Features (Post-MVP)

| Feature | Description | Priority |
|---------|-------------|----------|
| Multi-Position | Monitor multiple positions simultaneously | P1 |
| Email Summaries | Daily emails at market open, midday, close (configurable) | P1 |
| Real-Time Alerts | Push notifications for urgent events | P1 |
| User Authentication | Username/password, then Google OAuth | P1 |
| Performance Analytics | Historical trade performance tracking | P1 |
| Position Editing | Edit thesis, add to position (average up/down) | P1 |
| Crypto Support | Extend to cryptocurrency tickers | P2 |
| Source Weighting | Adjust importance of different news sources | P2 |
| Trader Personas | Adopt specific trader philosophies (e.g., "trade like Steve Cohen") | P2 |
| Social Features | Share trade ideas, public publishing | P2 |
| Mobile App | iOS/Android application | P2 |
| Desktop App | Native desktop application | P2 |
| LLM Selection | User can choose between Claude, GPT-4, etc. | P2 |

### 3.3 User Flows

#### Flow 1: New Position Entry
```
1. User clicks "New Position"
2. User enters ticker symbol (validated against API)
3. User enters entry price and position size
4. Chat interface opens for thesis input
5. User describes thesis in free-form text
6. AI asks clarifying questions (iterative until confident)
7. AI suggests stop loss and take profit levels with rationale
8. User confirms or adjusts levels
9. Position is created and monitoring begins
10. Dashboard displays position with all monitoring data
```

#### Flow 2: Dashboard Monitoring
```
1. User loads dashboard
2. System fetches latest price data (if market open)
3. System runs news scan
4. AI analyzes current state vs thesis
5. Dashboard displays:
   - Current price, P&L, distance to levels
   - Sentiment indicator (5-tier)
   - Thesis health status
   - Narrative summary
   - Relevant news headlines
   - Upcoming events
   - TradingView chart
   - Trading principle suggestions
```

#### Flow 3: Position Close
```
1. User clicks "Close Position"
2. User enters exit price (or marks as "exited at market")
3. System calculates final P&L
4. Position moves to history (future feature)
5. User can now open a new position
```

### 3.4 Data Requirements

#### Data Inputs
- **User Data:** Ticker, entry price, position size, thesis (text), stop/target levels
- **Market Data:** Real-time/delayed stock prices, volume
- **News Data:** Financial news articles, SEC filings, social sentiment
- **Events Data:** Earnings dates, dividend dates, filing dates
- **Reference Data:** Trading principles database

#### Data Storage
- User positions and thesis information
- Historical price snapshots for position
- Cached news and analysis results
- Trading principles reference data

---

## 4. Technical Requirements

### 4.1 Technology Stack

**Frontend:**
- React (or Vue/Svelte - developer choice)
- TailwindCSS for styling
- Dark mode UI
- TradingView embedded widget for charts

**Backend:**
- Node.js or Python (developer choice)
- RESTful API architecture
- Background job scheduler for monitoring

**Database:**
- PostgreSQL or SQLite (MVP can use SQLite for simplicity)

**AI/LLM:**
- Claude API (Anthropic) as primary
- Abstraction layer to support future LLM switching
- Cost controls: caching, rate limiting, spending caps

**External APIs:**
- Tiingo (price data, news) - abstract for easy switching
- SEC EDGAR (filings) - respect rate limits
- TradingView (embedded charts)

### 4.2 Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend                              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │  Dashboard  │  │ Chat/Thesis │  │  TradingView Embed  │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      Backend API                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────────┐  │
│  │ Position │  │  Thesis  │  │ Analysis │  │  Monitoring │  │
│  │ Service  │  │ Service  │  │ Service  │  │   Service   │  │
│  └──────────┘  └──────────┘  └──────────┘  └─────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
          ┌───────────────────┼───────────────────┐
          ▼                   ▼                   ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────────┐
│   Database   │    │  Claude API  │    │  External APIs   │
│   (SQLite)   │    │    (LLM)     │    │ (Tiingo, EDGAR)  │
└──────────────┘    └──────────────┘    └──────────────────┘
```

### 4.3 Monitoring Service Logic

```
Every 15 minutes (during market hours):
  1. Fetch latest price data
  2. Check if price crossed stop loss or take profit
  3. Scan for new relevant news
  4. If significant change detected OR scheduled interval:
     - Run AI analysis
     - Update sentiment and narrative
     - Cache results

Outside market hours:
  - Skip price monitoring
  - Continue news monitoring for overnight developments

AI Analysis Triggers:
  - Price moves >2% since last analysis
  - Major news detected (AI judgment)
  - Price crosses key levels (stop, target, entry)
  - Scheduled refresh (hourly during market hours)
```

### 4.4 Cost Control Mechanisms

1. **Caching:** Store analysis results, don't re-run if inputs unchanged
2. **Rate Limiting:** Max 1 full AI analysis per position per hour (unless triggered)
3. **Spending Caps:** Configurable monthly limit with alerts at 80%
4. **Smart Triggers:** Only run full analysis when meaningful changes occur
5. **Token Optimization:** Use concise prompts, summarize news before sending to LLM

### 4.5 API Abstraction Layer

All external APIs must be accessed through an abstraction layer:

```
interface PriceDataProvider {
  getQuote(ticker: string): Quote
  getHistoricalPrices(ticker: string, range: string): Price[]
}

interface NewsProvider {
  getNews(ticker: string, since: Date): NewsArticle[]
}

interface FilingsProvider {
  getFilings(ticker: string, types: string[]): Filing[]
}
```

This allows easy switching between providers (e.g., Alpha Vantage to Polygon).

### 4.6 Security Requirements

- Secure storage of API keys (environment variables, not in code)
- Input validation on all user inputs
- SQL injection prevention (parameterized queries)
- XSS prevention (sanitize outputs)
- Rate limiting on API endpoints

---

## 5. UI/UX Requirements

### 5.1 Design Principles
- Dark mode only (MVP)
- Clean, minimal interface
- Information hierarchy: most critical info most prominent
- Mobile-responsive (for future mobile app)

### 5.2 Dashboard Layout

```
┌─────────────────────────────────────────────────────────────────┐
│  HEADER: Logo | Position: AAPL | [Close Position]               │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────────┐  ┌─────────────────────────────────┐   │
│  │   SENTIMENT CARD    │  │        THESIS SUMMARY           │   │
│  │   ┌───────────┐     │  │                                 │   │
│  │   │  BULLISH  │     │  │  "Long AAPL based on expected   │   │
│  │   └───────────┘     │  │   iPhone 16 sales beat..."      │   │
│  │   Thesis: INTACT    │  │                                 │   │
│  └─────────────────────┘  └─────────────────────────────────┘   │
│                                                                  │
│  ┌─────────────────────┐  ┌─────────────────────────────────┐   │
│  │    POSITION P&L     │  │      AI NARRATIVE SUMMARY       │   │
│  │   Entry: $185.00    │  │                                 │   │
│  │   Current: $192.50  │  │  "Your thesis remains intact.   │   │
│  │   P&L: +$750 (+4%)  │  │   Recent news about AI features │   │
│  │   Stop: $175 (8%)   │  │   supports your bull case..."   │   │
│  │   Target: $210 (9%) │  │                                 │   │
│  └─────────────────────┘  └─────────────────────────────────┘   │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                   TRADINGVIEW CHART                       │   │
│  │              (with entry, stop, target lines)             │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌─────────────────────┐  ┌─────────────────────────────────┐   │
│  │   RECENT NEWS       │  │     UPCOMING EVENTS             │   │
│  │   • Headline 1...   │  │     • Earnings: Feb 1           │   │
│  │   • Headline 2...   │  │     • Product event: Feb 15     │   │
│  │   • Headline 3...   │  │     • 10-K Filing: Feb 28       │   │
│  └─────────────────────┘  └─────────────────────────────────┘   │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │   TRADING WISDOM                                          │   │
│  │   "Your position is up 4%. Consider taking partial        │   │
│  │    profits to lock in gains while letting runners run."   │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 5.3 Sentiment Display

**5-Tier Sentiment Scale:**
| Level | Label | Color | Description |
|-------|-------|-------|-------------|
| 1 | Strong Sell | Red | Thesis invalidated, exit recommended |
| 2 | Sell | Orange | Thesis weakening significantly |
| 3 | Hold | Yellow | Neutral, monitor closely |
| 4 | Buy | Light Green | Thesis intact, favorable conditions |
| 5 | Strong Buy | Green | Thesis strengthening, very favorable |

**Thesis Health Status:**
| Status | Color | Description |
|--------|-------|-------------|
| INTACT | Green | Original thesis still valid |
| WEAKENING | Yellow | Some concerning developments |
| INVALIDATED | Red | Thesis no longer holds, consider exit |

### 5.4 Chat Interface (Thesis Input)

- Full-screen modal or dedicated page
- Chat bubbles: User (right), AI (left)
- AI should:
  - Acknowledge the thesis
  - Ask specific clarifying questions
  - Confirm understanding before proceeding
- Example flow:
  ```
  User: "I'm long NVDA because I think AI infrastructure spending
         will continue to grow and they have dominant market share"

  AI: "I understand you're bullish on NVDA based on continued AI
       infrastructure growth and their market dominance. A few
       questions to better monitor this thesis:

       1. What timeframe are you thinking? (weeks, months, years)
       2. Are there specific catalysts you're watching? (earnings,
          product launches, customer announcements)
       3. What would change your mind? (competitor gains share,
          spending slowdown, margin compression)"
  ```

---

## 6. Sentiment Analysis Logic

### 6.1 AI Analysis Prompt Structure

The AI should analyze:

1. **Price Action vs Thesis**
   - Is price movement consistent with thesis?
   - Has price hit key levels?

2. **News Sentiment**
   - Are recent news items supportive or contrary to thesis?
   - Any thesis-invalidating news?

3. **Fundamental Changes**
   - Any earnings surprises?
   - Guidance changes?
   - Analyst rating changes?

4. **Upcoming Catalysts**
   - Are expected catalysts still on track?
   - Any new catalysts identified?

5. **Risk Assessment**
   - Distance to stop loss
   - Time in trade
   - Volatility changes

### 6.2 Thesis Invalidation Triggers

The AI should flag thesis as potentially invalidated when:

- Price breaks stop loss level
- Fundamental change contradicts thesis (e.g., earnings miss when thesis was bullish on earnings)
- News directly contradicts thesis (e.g., product cancellation, key executive departure)
- Expected catalyst doesn't materialize by expected date
- Competitive landscape changes significantly

---

## 7. Trading Principles Database

### 7.1 Initial Principles (General Wisdom)

```json
[
  {
    "id": 1,
    "principle": "Cut losses short, let winners run",
    "context": "When a position moves against you significantly, accept the loss early rather than hoping for recovery. When winning, don't rush to take profits.",
    "applies_when": ["position_losing", "position_winning"]
  },
  {
    "id": 2,
    "principle": "Never add to a losing position",
    "context": "Averaging down often leads to larger losses. If your thesis is wrong, adding more capital won't make it right.",
    "applies_when": ["position_losing", "considering_add"]
  },
  {
    "id": 3,
    "principle": "Take partial profits at predetermined levels",
    "context": "When your position reaches profit targets, consider taking some profits off the table to lock in gains.",
    "applies_when": ["approaching_target", "significant_profit"]
  },
  {
    "id": 4,
    "principle": "If the thesis is invalidated, exit regardless of P&L",
    "context": "Your original reason for entering no longer exists. Being right about the thesis matters more than the current P&L.",
    "applies_when": ["thesis_invalidated"]
  },
  {
    "id": 5,
    "principle": "Don't let a winning trade turn into a losing trade",
    "context": "If you have significant unrealized gains, consider adjusting your stop loss to protect profits.",
    "applies_when": ["significant_profit", "price_reversing"]
  },
  {
    "id": 6,
    "principle": "The market can stay irrational longer than you can stay solvent",
    "context": "Even if your thesis is correct, timing matters. Be patient but also respect your stop levels.",
    "applies_when": ["thesis_intact", "position_losing"]
  },
  {
    "id": 7,
    "principle": "Plan your trade and trade your plan",
    "context": "Stick to your predetermined entry, stop, and target levels. Emotional mid-trade adjustments usually hurt performance.",
    "applies_when": ["always"]
  },
  {
    "id": 8,
    "principle": "Risk management is more important than being right",
    "context": "You can be wrong on many trades and still be profitable if you manage risk properly.",
    "applies_when": ["always"]
  },
  {
    "id": 9,
    "principle": "Be patient for the right setup, then be decisive",
    "context": "Don't force trades. But when your criteria are met, act with conviction.",
    "applies_when": ["new_position"]
  },
  {
    "id": 10,
    "principle": "Review and learn from every trade",
    "context": "After closing a position, analyze what went right and wrong to improve future decisions.",
    "applies_when": ["position_closed"]
  }
]
```

### 7.2 Principle Selection Logic

The AI should select relevant principles based on:
- Current P&L status (winning/losing)
- Thesis health status
- Recent price action
- Proximity to stop/target levels
- Time in trade

---

## 8. Non-Functional Requirements

### 8.1 Performance
- Dashboard load time: <3 seconds
- API response time: <500ms (excluding AI analysis)
- AI analysis time: <30 seconds

### 8.2 Reliability
- Graceful degradation if external APIs fail
- Clear error messages explaining what went wrong
- Retry logic for transient failures

### 8.3 Scalability (Post-MVP)
- Support multiple concurrent users
- Support multiple positions per user
- Efficient caching to reduce API costs

---

## 9. Constraints & Assumptions

### 9.1 Constraints
- Tiingo free tier: 1000 requests/day (sufficient for MVP)
- SEC EDGAR: Respect rate limits (10 requests/second max)
- Claude API costs: ~$0.01-0.05 per analysis
- TradingView widget: Free tier has limitations

### 9.2 Assumptions
- User has basic understanding of trading concepts
- User will provide meaningful thesis (not just "I think it will go up")
- Market data delays (15-20 min) are acceptable for MVP
- Single position limitation is acceptable for MVP

---

## 10. Out of Scope (MVP)

- Multiple simultaneous positions
- User authentication/accounts
- Email notifications
- Real-time push alerts
- Mobile application
- Cryptocurrency support
- Options/derivatives support
- Portfolio-level analytics
- Social/sharing features
- Historical trade performance tracking
- Custom technical indicators

---

## 11. Open Questions

*None remaining - all questions resolved during requirements gathering*

---

## 12. Implementation Notes for Claude Code

### 12.1 Suggested Implementation Order

1. **Project Setup**
   - Initialize frontend (React + Vite recommended)
   - Initialize backend (Node.js + Express or Python + FastAPI)
   - Set up database schema
   - Configure environment variables

2. **Core Data Layer**
   - Implement API abstraction layer
   - Integrate Tiingo for price data and news
   - Set up SEC EDGAR client (respect rate limits)

3. **Position Management**
   - Create position CRUD operations
   - Build position entry form
   - Implement ticker validation

4. **Thesis System**
   - Build chat interface component
   - Implement Claude API integration
   - Create thesis clarification prompt logic
   - Store thesis and context

5. **Analysis Engine**
   - Implement sentiment analysis prompts
   - Build thesis health evaluation
   - Create narrative summary generation
   - Implement trading principles matching

6. **Monitoring Service**
   - Set up background job scheduler
   - Implement 15-minute price checks
   - Implement news scanning
   - Add analysis trigger logic

7. **Dashboard UI**
   - Build dashboard layout
   - Integrate TradingView widget
   - Create sentiment display components
   - Add news and events sections

8. **Polish**
   - Error handling throughout
   - Loading states
   - Dark mode styling
   - Cost control implementation

### 12.2 Key Technical Decisions

- **LLM Integration:** Use a service class that abstracts the LLM provider. Start with Claude, but design for swappability.
- **Background Jobs:** Use node-cron (Node.js) or APScheduler (Python) for scheduled monitoring
- **State Management:** React Context or Zustand for frontend state
- **API Abstraction:** Create interface/protocol for each external data type, implement concrete providers

### 12.3 Environment Variables Required

```
# LLM
ANTHROPIC_API_KEY=

# Market Data & News
TIINGO_API_KEY=

# Database (if using external)
DATABASE_URL=

# Cost Controls
MONTHLY_LLM_BUDGET_USD=50
LLM_COST_ALERT_THRESHOLD=0.8
```

### 12.4 Critical Implementation Notes

1. **Bias toward asking questions:** When AI is uncertain about thesis, it MUST ask rather than assume. Implement confidence scoring.

2. **Rate limit respect:** Implement exponential backoff for all external APIs. SEC EDGAR especially - they will block you.

3. **Cost controls are mandatory:** Track every LLM API call cost. Implement caching aggressively. Never run analysis in loops without guards.

4. **Market hours awareness:** Use a reliable market calendar. Account for holidays, early closes.

5. **Error messages must be useful:** "Something went wrong" is not acceptable. Every error should explain what happened and what user can do.

---

## Appendix A: API Rate Limits Reference

| API | Rate Limit | Notes |
|-----|------------|-------|
| Tiingo (Free) | 1000/day | Generous free tier |
| Tiingo (Paid) | 50,000+/day | ~$10-30/month |
| SEC EDGAR | 10/second | Respect or get blocked |
| Claude API | Token-based | ~$3/1M input, $15/1M output |

---

## Appendix B: Example AI Prompts

### Thesis Clarification Prompt
```
You are helping a trader articulate their trade thesis. Your goal is to fully understand their reasoning so you can later monitor the trade effectively.

The user has described their thesis as:
"{user_thesis}"

Ask clarifying questions to understand:
1. Timeframe (days, weeks, months, years)
2. Specific catalysts they're watching
3. What would invalidate their thesis
4. Key metrics or events to monitor
5. Their conviction level

Be conversational but thorough. Bias toward asking more questions rather than assuming. When you feel you fully understand, summarize the thesis back to them for confirmation.
```

### Sentiment Analysis Prompt
```
You are analyzing a trade position. Evaluate the current situation against the user's thesis.

THESIS: {thesis_summary}
ENTRY: ${entry_price} | CURRENT: ${current_price} | P&L: {pnl_percent}%
STOP: ${stop_loss} | TARGET: ${take_profit}

RECENT NEWS:
{news_items}

UPCOMING EVENTS:
{events}

Provide:
1. SENTIMENT: One of [Strong Sell, Sell, Hold, Buy, Strong Buy]
2. THESIS_STATUS: One of [INTACT, WEAKENING, INVALIDATED]
3. NARRATIVE: 2-3 sentence summary of current situation relative to thesis
4. KEY_FACTORS: Bullet points of most important current factors
5. SUGGESTED_ACTION: What should the trader consider doing?

Be direct and actionable. Focus on thesis-relative analysis, not general market commentary.
```
