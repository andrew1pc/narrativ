import React from 'react';

function TradingWisdomCard({ wisdom }) {
  if (!wisdom) {
    return (
      <div className="bg-gray-800 rounded-xl p-6">
        <h3 className="text-sm text-gray-400 uppercase tracking-wide mb-4">
          Trading Wisdom
        </h3>
        <div className="text-center py-8 text-gray-500">
          <p>Run an analysis to get</p>
          <p className="text-sm mt-1">relevant trading advice</p>
        </div>
      </div>
    );
  }

  // Parse wisdom if it's in "Principle: Context" format
  let principle = wisdom;
  let context = '';

  if (wisdom.includes(':')) {
    const parts = wisdom.split(':');
    principle = parts[0].trim();
    context = parts.slice(1).join(':').trim();
  }

  return (
    <div className="bg-gray-800 rounded-xl p-6">
      <h3 className="text-sm text-gray-400 uppercase tracking-wide mb-4">
        Trading Wisdom
      </h3>

      <div className="relative">
        {/* Quote marks */}
        <span className="absolute -left-2 -top-2 text-4xl text-blue-500/20 font-serif">
          "
        </span>

        <div className="pl-4">
          <p className="text-lg text-gray-200 font-medium italic mb-3">
            {principle}
          </p>
          {context && (
            <p className="text-sm text-gray-400 leading-relaxed">
              {context}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default TradingWisdomCard;
