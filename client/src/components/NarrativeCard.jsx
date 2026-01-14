import React from 'react';

function NarrativeCard({ narrative, suggestedAction, keyFactors }) {
  if (!narrative) {
    return (
      <div className="bg-gray-800 rounded-xl p-6">
        <h3 className="text-sm text-gray-400 uppercase tracking-wide mb-4">AI Analysis</h3>
        <div className="text-center py-8 text-gray-500">
          <p>No analysis available</p>
          <p className="text-sm mt-1">Click "Refresh Analysis" to generate</p>
        </div>
      </div>
    );
  }

  // Parse key factors if it's a string
  let factors = keyFactors;
  if (typeof keyFactors === 'string') {
    try {
      factors = JSON.parse(keyFactors);
    } catch {
      factors = [keyFactors];
    }
  }

  return (
    <div className="bg-gray-800 rounded-xl p-6">
      <h3 className="text-sm text-gray-400 uppercase tracking-wide mb-4">AI Analysis</h3>

      {/* Narrative */}
      <p className="text-lg leading-relaxed mb-6">{narrative}</p>

      {/* Key Factors */}
      {factors && factors.length > 0 && (
        <div className="mb-6">
          <h4 className="text-sm text-gray-400 mb-3">Key Factors</h4>
          <ul className="space-y-2">
            {factors.map((factor, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-blue-400 mt-1">•</span>
                <span className="text-gray-300">{factor}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Suggested Action */}
      {suggestedAction && (
        <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
          <h4 className="text-sm text-blue-400 mb-2">Suggested Action</h4>
          <p className="text-gray-200">{suggestedAction}</p>
        </div>
      )}
    </div>
  );
}

export default NarrativeCard;
