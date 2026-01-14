import React, { useState, useEffect } from 'react';
import { positionApi } from './services/api';
import Dashboard from './pages/Dashboard';
import NewPosition from './pages/NewPosition';
import Header from './components/Header';

function App() {
  const [activePosition, setActivePosition] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showNewPosition, setShowNewPosition] = useState(false);

  const loadActivePosition = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await positionApi.getActive();
      setActivePosition(data.position);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivePosition();
  }, []);

  const handlePositionCreated = (position) => {
    setActivePosition(position);
    setShowNewPosition(false);
  };

  const handlePositionClosed = () => {
    setActivePosition(null);
  };

  const handleNewPositionClick = () => {
    setShowNewPosition(true);
  };

  const handleCancelNewPosition = () => {
    setShowNewPosition(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button
            onClick={loadActivePosition}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <Header
        position={activePosition}
        onNewPosition={handleNewPositionClick}
        onPositionClosed={handlePositionClosed}
      />

      <main className="container mx-auto px-4 py-6">
        {showNewPosition ? (
          <NewPosition
            onPositionCreated={handlePositionCreated}
            onCancel={handleCancelNewPosition}
          />
        ) : activePosition ? (
          <Dashboard
            position={activePosition}
            onPositionUpdate={loadActivePosition}
          />
        ) : (
          <div className="text-center py-20">
            <h2 className="text-2xl font-semibold mb-4">No Active Position</h2>
            <p className="text-gray-400 mb-8">
              Create a new position to start monitoring your trade thesis.
            </p>
            <button
              onClick={handleNewPositionClick}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium"
            >
              New Position
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
