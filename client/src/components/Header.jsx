import React, { useState } from 'react';
import { positionApi } from '../services/api';

function Header({ position, onNewPosition, onPositionClosed }) {
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [exitPrice, setExitPrice] = useState('');
  const [closing, setClosing] = useState(false);

  const handleClosePosition = async () => {
    try {
      setClosing(true);
      await positionApi.close(position.id, exitPrice ? parseFloat(exitPrice) : null);
      setShowCloseModal(false);
      onPositionClosed();
    } catch (err) {
      alert(err.message);
    } finally {
      setClosing(false);
    }
  };

  return (
    <>
      <header className="bg-gray-800 border-b border-gray-700">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h1 className="text-xl font-bold">Trade Thesis Monitor</h1>
              {position && (
                <span className="px-3 py-1 bg-gray-700 rounded-lg text-sm">
                  {position.ticker}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              {position ? (
                <button
                  onClick={() => setShowCloseModal(true)}
                  className="px-4 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-lg text-sm"
                >
                  Close Position
                </button>
              ) : (
                <button
                  onClick={onNewPosition}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm"
                >
                  New Position
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Close Position Modal */}
      {showCloseModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Close Position</h3>
            <p className="text-gray-400 mb-4">
              Close your {position.ticker} position. Optionally enter the exit price for record keeping.
            </p>

            <div className="mb-4">
              <label className="block text-sm text-gray-400 mb-1">
                Exit Price (optional)
              </label>
              <input
                type="number"
                step="0.01"
                value={exitPrice}
                onChange={(e) => setExitPrice(e.target.value)}
                placeholder="Enter exit price..."
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowCloseModal(false)}
                className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleClosePosition}
                disabled={closing}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50"
              >
                {closing ? 'Closing...' : 'Close Position'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Header;
