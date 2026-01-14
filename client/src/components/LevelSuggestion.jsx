import React, { useState, useEffect } from 'react';
import { thesisApi } from '../services/api';

function LevelSuggestion({ position, onConfirm }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [suggestions, setSuggestions] = useState(null);
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const loadSuggestions = async () => {
      try {
        setLoading(true);
        const data = await thesisApi.suggestLevels(position.id);
        setSuggestions(data.suggestions);
        setStopLoss(data.suggestions.stop_loss.toString());
        setTakeProfit(data.suggestions.take_profit.toString());
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadSuggestions();
  }, [position.id]);

  const handleConfirm = async () => {
    try {
      setConfirming(true);
      await thesisApi.confirmLevels(
        position.id,
        parseFloat(stopLoss),
        parseFloat(takeProfit)
      );
      onConfirm();
    } catch (err) {
      setError(err.message);
    } finally {
      setConfirming(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-800 rounded-xl p-8 text-center">
        <div className="spinner mx-auto mb-4"></div>
        <p className="text-gray-400">AI is analyzing your thesis to suggest levels...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-gray-800 rounded-xl p-8 text-center">
        <p className="text-red-400 mb-4">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg"
        >
          Retry
        </button>
      </div>
    );
  }

  const stopLossPercent = ((position.entry_price - parseFloat(stopLoss)) / position.entry_price * 100).toFixed(1);
  const takeProfitPercent = ((parseFloat(takeProfit) - position.entry_price) / position.entry_price * 100).toFixed(1);

  return (
    <div className="bg-gray-800 rounded-xl p-6">
      <h2 className="text-xl font-semibold mb-6">Stop Loss & Take Profit Levels</h2>

      <div className="space-y-6">
        {/* Stop Loss */}
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-red-400 font-medium">Stop Loss</span>
            <span className="text-sm text-gray-400">-{stopLossPercent}% from entry</span>
          </div>
          <input
            type="number"
            step="0.01"
            value={stopLoss}
            onChange={(e) => setStopLoss(e.target.value)}
            className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:border-red-500"
          />
          {suggestions && (
            <p className="text-sm text-gray-400 mt-2">
              {suggestions.stop_loss_rationale}
            </p>
          )}
        </div>

        {/* Take Profit */}
        <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-green-400 font-medium">Take Profit</span>
            <span className="text-sm text-gray-400">+{takeProfitPercent}% from entry</span>
          </div>
          <input
            type="number"
            step="0.01"
            value={takeProfit}
            onChange={(e) => setTakeProfit(e.target.value)}
            className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:border-green-500"
          />
          {suggestions && (
            <p className="text-sm text-gray-400 mt-2">
              {suggestions.take_profit_rationale}
            </p>
          )}
        </div>

        {/* Risk/Reward Summary */}
        <div className="p-4 bg-gray-700/50 rounded-lg">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">Entry Price</span>
            <span className="font-medium">${position.entry_price}</span>
          </div>
          <div className="flex items-center justify-between text-sm mt-2">
            <span className="text-gray-400">Risk/Reward Ratio</span>
            <span className="font-medium">
              1:{(parseFloat(takeProfitPercent) / parseFloat(stopLossPercent)).toFixed(1)}
            </span>
          </div>
        </div>

        {suggestions?.additional_notes && (
          <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
            <p className="text-sm text-blue-400">{suggestions.additional_notes}</p>
          </div>
        )}

        <button
          onClick={handleConfirm}
          disabled={confirming || !stopLoss || !takeProfit}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium disabled:opacity-50"
        >
          {confirming ? 'Saving...' : 'Confirm & Start Monitoring'}
        </button>
      </div>
    </div>
  );
}

export default LevelSuggestion;
