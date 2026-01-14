import React, { useEffect, useRef } from 'react';

function ChartCard({ ticker, entryPrice, stopLoss, takeProfit }) {
  const containerRef = useRef(null);

  useEffect(() => {
    // Clean up any existing widget
    if (containerRef.current) {
      containerRef.current.innerHTML = '';
    }

    // Create the TradingView widget
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: ticker,
      interval: 'D',
      timezone: 'America/New_York',
      theme: 'dark',
      style: '1',
      locale: 'en',
      enable_publishing: false,
      backgroundColor: 'rgba(17, 24, 39, 1)',
      gridColor: 'rgba(55, 65, 81, 0.5)',
      hide_top_toolbar: false,
      hide_legend: false,
      save_image: false,
      hide_volume: false,
      support_host: 'https://www.tradingview.com'
    });

    const widgetContainer = document.createElement('div');
    widgetContainer.className = 'tradingview-widget-container__widget';
    widgetContainer.style.height = '100%';
    widgetContainer.style.width = '100%';

    if (containerRef.current) {
      containerRef.current.appendChild(widgetContainer);
      containerRef.current.appendChild(script);
    }

    return () => {
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, [ticker]);

  return (
    <div className="bg-gray-800 rounded-xl overflow-hidden">
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <h3 className="text-sm text-gray-400 uppercase tracking-wide">
            Chart
          </h3>
          <div className="flex items-center gap-4 text-xs">
            <span className="text-gray-400">
              Entry: <span className="text-blue-400">${entryPrice?.toFixed(2)}</span>
            </span>
            <span className="text-gray-400">
              Stop: <span className="text-red-400">${stopLoss?.toFixed(2)}</span>
            </span>
            <span className="text-gray-400">
              Target: <span className="text-green-400">${takeProfit?.toFixed(2)}</span>
            </span>
          </div>
        </div>
      </div>

      <div
        ref={containerRef}
        className="tradingview-widget-container"
        style={{ height: '400px', width: '100%' }}
      />

      {/* Level Lines Overlay Info */}
      <div className="p-3 bg-gray-700/30 border-t border-gray-700">
        <p className="text-xs text-gray-500 text-center">
          Note: Entry, stop, and target levels shown above for reference.
          Use TradingView's drawing tools to add these to the chart.
        </p>
      </div>
    </div>
  );
}

export default ChartCard;
