import React from 'react';

function PositionCard({ position, currentPrice, pnl, pnlPercent }) {
  const isProfit = pnl >= 0;
  const distanceToStop = ((currentPrice - position.stop_loss) / currentPrice) * 100;
  const distanceToTarget = ((position.take_profit - currentPrice) / currentPrice) * 100;

  return (
    <div className="bg-gray-800 rounded-xl p-6">
      <h3 className="text-sm text-gray-400 uppercase tracking-wide mb-4">Position</h3>

      {/* Current Price & P&L */}
      <div className="mb-6">
        <div className="text-3xl font-bold mb-1">
          ${currentPrice.toFixed(2)}
        </div>
        <div className={`text-lg font-medium ${isProfit ? 'text-green-400' : 'text-red-400'}`}>
          {isProfit ? '+' : ''}{pnlPercent.toFixed(2)}%
          <span className="text-sm ml-2">
            ({isProfit ? '+' : ''}${pnl.toFixed(2)})
          </span>
        </div>
      </div>

      {/* Position Details */}
      <div className="space-y-3 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-400">Entry Price</span>
          <span>${position.entry_price.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">Position Size</span>
          <span>{position.position_size} shares</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">Position Value</span>
          <span>${(currentPrice * position.position_size).toFixed(2)}</span>
        </div>
      </div>

      {/* Stop Loss & Take Profit */}
      <div className="mt-6 pt-4 border-t border-gray-700 space-y-3">
        <div className="flex justify-between items-center">
          <div>
            <span className="text-red-400 text-sm">Stop Loss</span>
            <div className="text-red-400 font-medium">${position.stop_loss?.toFixed(2) || '--'}</div>
          </div>
          <div className="text-right">
            <span className="text-xs text-gray-500">Distance</span>
            <div className="text-sm text-gray-400">{distanceToStop.toFixed(1)}%</div>
          </div>
        </div>

        <div className="flex justify-between items-center">
          <div>
            <span className="text-green-400 text-sm">Take Profit</span>
            <div className="text-green-400 font-medium">${position.take_profit?.toFixed(2) || '--'}</div>
          </div>
          <div className="text-right">
            <span className="text-xs text-gray-500">Distance</span>
            <div className="text-sm text-gray-400">{distanceToTarget.toFixed(1)}%</div>
          </div>
        </div>
      </div>

      {/* Visual Progress Bar */}
      <div className="mt-4">
        <div className="relative h-2 bg-gray-700 rounded-full overflow-hidden">
          {/* Stop Loss Zone */}
          <div
            className="absolute inset-y-0 left-0 bg-red-500/30"
            style={{
              width: `${Math.max(0, Math.min(100, ((position.stop_loss - position.entry_price * 0.8) / (position.entry_price * 0.4)) * 100))}%`
            }}
          />
          {/* Current Price Marker */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-blue-500 rounded-full border-2 border-gray-800"
            style={{
              left: `${Math.max(5, Math.min(95, ((currentPrice - position.entry_price * 0.8) / (position.entry_price * 0.4)) * 100))}%`,
              transform: 'translate(-50%, -50%)'
            }}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>Stop</span>
          <span>Entry</span>
          <span>Target</span>
        </div>
      </div>
    </div>
  );
}

export default PositionCard;
