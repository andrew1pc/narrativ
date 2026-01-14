import React from 'react';

function ThesisSummary({ position }) {
  const thesis = position.clarified_thesis || position.raw_thesis;

  return (
    <div className="bg-gray-800 rounded-xl p-6">
      <h3 className="text-sm text-gray-400 uppercase tracking-wide mb-4">Your Thesis</h3>

      <p className="text-gray-200 leading-relaxed">{thesis || 'No thesis recorded'}</p>

      {/* Thesis Details */}
      <div className="mt-4 pt-4 border-t border-gray-700 grid grid-cols-2 gap-4">
        {position.timeframe && (
          <div>
            <span className="text-xs text-gray-500">Timeframe</span>
            <p className="text-sm text-gray-300">{position.timeframe}</p>
          </div>
        )}
        {position.conviction_level && (
          <div>
            <span className="text-xs text-gray-500">Conviction</span>
            <p className="text-sm text-gray-300">{position.conviction_level}</p>
          </div>
        )}
      </div>

      {/* Catalysts */}
      {position.catalysts && position.catalysts.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-700">
          <span className="text-xs text-gray-500">Watching For</span>
          <div className="flex flex-wrap gap-2 mt-2">
            {position.catalysts.map((catalyst, idx) => (
              <span
                key={idx}
                className="px-2 py-1 bg-gray-700 rounded text-xs text-gray-300"
              >
                {catalyst}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Invalidation Criteria */}
      {position.invalidation_criteria && position.invalidation_criteria.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-700">
          <span className="text-xs text-gray-500">Exit If</span>
          <div className="flex flex-wrap gap-2 mt-2">
            {position.invalidation_criteria.map((criteria, idx) => (
              <span
                key={idx}
                className="px-2 py-1 bg-red-500/20 border border-red-500/30 rounded text-xs text-red-400"
              >
                {criteria}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default ThesisSummary;
