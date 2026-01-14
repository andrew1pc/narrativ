# Trade Thesis Monitor

An AI-powered application that monitors your stock positions and interprets market data through the lens of your specific trade thesis.

## Features

- **Thesis Capture**: Describe your trade thesis in natural language, with AI asking clarifying questions
- **AI-Suggested Levels**: Get stop loss and take profit recommendations based on your thesis
- **Sentiment Analysis**: 5-tier sentiment rating with thesis health status
- **News Monitoring**: Relevant news filtered through your thesis lens
- **Trading Wisdom**: Context-aware trading principles
- **TradingView Charts**: Embedded interactive charts

## Setup

### Prerequisites

- Node.js 18+
- npm
- API Keys:
  - [Anthropic API Key](https://console.anthropic.com/) (for Claude)
  - [Tiingo API Key](https://api.tiingo.com/) (for market data)

### Installation

1. Clone or navigate to the project directory:
   ```bash
   cd /path/to/trading
   ```

2. Install all dependencies:
   ```bash
   npm run install:all
   ```

3. Set up environment variables:
   ```bash
   cd server
   cp .env.example .env
   ```

4. Edit `server/.env` and add your API keys:
   ```
   ANTHROPIC_API_KEY=your_anthropic_key_here
   TIINGO_API_KEY=your_tiingo_key_here
   ```

### Running the Application

**Development mode** (runs both server and client):
```bash
npm run dev
```

Or run them separately:
```bash
# Terminal 1 - Backend (port 3001)
npm run dev:server

# Terminal 2 - Frontend (port 3000)
npm run dev:client
```

Open http://localhost:3000 in your browser.

## Usage

### 1. Create a New Position
- Click "New Position"
- Enter the ticker symbol (e.g., AAPL)
- Enter your entry price and position size
- Click "Continue"

### 2. Describe Your Thesis
- Tell the AI why you're entering this trade
- Answer any clarifying questions
- The AI will confirm when it understands your thesis

### 3. Set Levels
- Review AI-suggested stop loss and take profit levels
- Adjust if needed
- Click "Confirm & Start Monitoring"

### 4. Monitor Your Position
- View real-time sentiment analysis
- See relevant news and events
- Get actionable trading wisdom
- Click "Refresh Analysis" for updated AI insights

### 5. Close Position
- Click "Close Position" in the header
- Optionally enter your exit price
- You can then open a new position

## Architecture

```
trading/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # UI components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API client
│   │   └── styles/        # CSS
│   └── package.json
├── server/                 # Node.js backend
│   ├── src/
│   │   ├── routes/        # API endpoints
│   │   ├── services/      # Business logic
│   │   │   └── providers/ # Data providers (Tiingo)
│   │   ├── models/        # Database models
│   │   └── utils/         # Utilities
│   ├── data/              # SQLite database
│   └── package.json
├── PRD.md                 # Product requirements
└── README.md
```

## API Endpoints

### Positions
- `GET /api/positions/active` - Get active position
- `POST /api/positions` - Create position
- `POST /api/positions/:id/close` - Close position

### Thesis
- `GET /api/thesis/:positionId` - Get thesis and chat history
- `POST /api/thesis/:positionId/chat` - Send chat message
- `POST /api/thesis/:positionId/suggest-levels` - Get AI level suggestions
- `POST /api/thesis/:positionId/confirm-levels` - Confirm levels

### Analysis
- `GET /api/analysis/:positionId` - Get cached analysis
- `POST /api/analysis/:positionId/refresh` - Run fresh analysis
- `GET /api/analysis/:positionId/news` - Get cached news
- `GET /api/analysis/:positionId/events` - Get tracked events
- `POST /api/analysis/:positionId/events` - Add custom event

### Market Data
- `GET /api/market/quote/:ticker` - Get current quote
- `GET /api/market/news/:ticker` - Get news for ticker
- `GET /api/market/status` - Get market open/closed status

## Cost Controls

The application includes built-in cost controls for the Claude API:
- Analysis results are cached
- Rate limiting (max 1 analysis per hour unless triggered)
- Configurable monthly budget with alerts
- Token optimization in prompts

Configure in `server/.env`:
```
MONTHLY_LLM_BUDGET_USD=50
LLM_COST_ALERT_THRESHOLD=0.8
```

## Monitoring Service

The background monitoring service:
- Runs every 15 minutes during market hours
- Checks prices and scans for news
- Triggers AI analysis on significant changes (>2% move)
- Continues news monitoring outside market hours

## Future Enhancements

See PRD.md for the full roadmap, including:
- Multi-position support
- Email notifications
- User authentication
- Mobile app
- Cryptocurrency support
