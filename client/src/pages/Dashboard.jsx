import React, { useState, useEffect, useCallback } from 'react';
import { analysisApi, marketApi } from '../services/api';
import SentimentCard from '../components/SentimentCard';
import PositionCard from '../components/PositionCard';
import NarrativeCard from '../components/NarrativeCard';
import NewsCard from '../components/NewsCard';
import EventsCard from '../components/EventsCard';
import TradingWisdomCard from '../components/TradingWisdomCard';
import ChartCard from '../components/ChartCard';
import ThesisSummary from '../components/ThesisSummary';

function Dashboard({ position, onPositionUpdate }) {
  const [quote, setQuote] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [news, setNews] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [marketOpen, setMarketOpen] = useState(false);

  const loadDashboardData = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      setError(null);

      // Load all data in parallel
      const [quoteData, analysisData, newsData, eventsData, marketStatus] = await Promise.all([
        marketApi.getQuote(position.ticker).catch(() => null),
        analysisApi.get(position.id).catch(() => ({ analysis: null })),
        analysisApi.getNews(position.id).catch(() => ({ news: [] })),
        analysisApi.getEvents(position.id).catch(() => ({ events: [] })),
        marketApi.getStatus().catch(() => ({ isOpen: false }))
      ]);

      if (quoteData?.quote) setQuote(quoteData.quote);
      if (analysisData?.analysis) setAnalysis(analysisData.analysis);
      if (newsData?.news) setNews(newsData.news);
      if (eventsData?.events) setEvents(eventsData.events);
      setMarketOpen(marketStatus.isOpen);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [position.id, position.ticker]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleRefresh = async () => {
    try {
      setRefreshing(true);

      // Run a fresh AI analysis
      const data = await analysisApi.refresh(position.id);

      setAnalysis(data.analysis);
      if (data.quote) setQuote(data.quote);
      if (data.news) setNews(data.news);

    } catch (err) {
      setError(err.message);
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-400">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Calculate P&L
  const currentPrice = quote?.price || position.entry_price;
  const pnl = (currentPrice - position.entry_price) * position.position_size;
  const pnlPercent = ((currentPrice - position.entry_price) / position.entry_price) * 100;

  return (
    <div className="space-y-6">
      {/* Top Bar with Refresh */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className={`w-2 h-2 rounded-full ${marketOpen ? 'bg-green-500' : 'bg-gray-500'}`} />
          <span className="text-sm text-gray-400">
            {marketOpen ? 'Market Open' : 'Market Closed'}
          </span>
          {quote && (
            <span className="text-sm text-gray-500">
              Last update: {new Date(quote.timestamp).toLocaleTimeString()}
            </span>
          )}
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm disabled:opacity-50"
        >
          {refreshing ? (
            <>
              <div className="spinner"></div>
              <span>Analyzing...</span>
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>Refresh Analysis</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-500/20 border border-red-500/30 rounded-lg text-red-400">
          {error}
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="space-y-6">
          <SentimentCard
            sentiment={analysis?.sentiment}
            thesisStatus={analysis?.thesis_status}
          />
          <PositionCard
            position={position}
            currentPrice={currentPrice}
            pnl={pnl}
            pnlPercent={pnlPercent}
          />
        </div>

        {/* Center Column */}
        <div className="lg:col-span-2 space-y-6">
          <ThesisSummary position={position} />
          <NarrativeCard
            narrative={analysis?.narrative}
            suggestedAction={analysis?.suggested_action}
            keyFactors={analysis?.key_factors}
          />
        </div>
      </div>

      {/* Chart */}
      <ChartCard
        ticker={position.ticker}
        entryPrice={position.entry_price}
        stopLoss={position.stop_loss}
        takeProfit={position.take_profit}
      />

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <NewsCard news={news} ticker={position.ticker} />
        <EventsCard events={events} positionId={position.id} />
        <TradingWisdomCard wisdom={analysis?.trading_wisdom} />
      </div>
    </div>
  );
}

export default Dashboard;
