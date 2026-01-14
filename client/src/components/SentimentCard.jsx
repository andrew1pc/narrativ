import React from 'react';

const SENTIMENT_CONFIG = {
  'Strong Sell': { class: 'sentiment-strong-sell', color: 'text-red-400', bg: 'bg-red-500' },
  'Sell': { class: 'sentiment-sell', color: 'text-orange-400', bg: 'bg-orange-500' },
  'Hold': { class: 'sentiment-hold', color: 'text-yellow-400', bg: 'bg-yellow-500' },
  'Buy': { class: 'sentiment-buy', color: 'text-lime-400', bg: 'bg-lime-500' },
  'Strong Buy': { class: 'sentiment-strong-buy', color: 'text-green-400', bg: 'bg-green-500' }
};

const THESIS_STATUS_CONFIG = {
  'INTACT': { class: 'thesis-intact', label: 'Thesis Intact', color: 'text-green-400' },
  'WEAKENING': { class: 'thesis-weakening', label: 'Thesis Weakening', color: 'text-yellow-400' },
  'INVALIDATED': { class: 'thesis-invalidated', label: 'Thesis Invalidated', color: 'text-red-400' }
};

function SentimentCard({ sentiment, thesisStatus }) {
  const sentimentConfig = SENTIMENT_CONFIG[sentiment] || SENTIMENT_CONFIG['Hold'];
  const thesisConfig = THESIS_STATUS_CONFIG[thesisStatus] || THESIS_STATUS_CONFIG['INTACT'];

  // Calculate gauge position (0-100)
  const sentimentLevels = ['Strong Sell', 'Sell', 'Hold', 'Buy', 'Strong Buy'];
  const gaugePosition = sentiment
    ? (sentimentLevels.indexOf(sentiment) / (sentimentLevels.length - 1)) * 100
    : 50;

  return (
    <div className="bg-gray-800 rounded-xl p-6">
      <h3 className="text-sm text-gray-400 uppercase tracking-wide mb-4">Sentiment</h3>

      {sentiment ? (
        <>
          {/* Sentiment Gauge */}
          <div className="relative h-3 bg-gray-700 rounded-full mb-4 overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-red-500 via-yellow-500 to-green-500"
              style={{ width: '100%' }}
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-lg border-2 border-gray-800 transition-all duration-500"
              style={{ left: `calc(${gaugePosition}% - 8px)` }}
            />
          </div>

          {/* Sentiment Label */}
          <div className="text-center mb-4">
            <span className={`sentiment-badge ${sentimentConfig.class}`}>
              {sentiment}
            </span>
          </div>

          {/* Thesis Status */}
          <div className="pt-4 border-t border-gray-700">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Thesis Status</span>
              <span className={`sentiment-badge ${thesisConfig.class}`}>
                {thesisConfig.label}
              </span>
            </div>
          </div>
        </>
      ) : (
        <div className="text-center py-8 text-gray-500">
          <p>No analysis yet</p>
          <p className="text-sm mt-1">Click "Refresh Analysis" to run</p>
        </div>
      )}
    </div>
  );
}

export default SentimentCard;
