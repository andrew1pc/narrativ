import React, { useState } from 'react';
import { positionApi, thesisApi } from '../services/api';
import ThesisChat from '../components/ThesisChat';
import LevelSuggestion from '../components/LevelSuggestion';

const STEPS = {
  POSITION_DETAILS: 'position_details',
  THESIS_CHAT: 'thesis_chat',
  LEVEL_SUGGESTION: 'level_suggestion'
};

function NewPosition({ onPositionCreated, onCancel }) {
  const [step, setStep] = useState(STEPS.POSITION_DETAILS);
  const [position, setPosition] = useState(null);
  const [tickerInfo, setTickerInfo] = useState(null);

  // Position details form
  const [ticker, setTicker] = useState('');
  const [entryPrice, setEntryPrice] = useState('');
  const [positionSize, setPositionSize] = useState('');
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmitDetails = async (e) => {
    e.preventDefault();
    setError(null);

    if (!ticker || !entryPrice || !positionSize) {
      setError('All fields are required');
      return;
    }

    try {
      setValidating(true);

      // Create position
      const data = await positionApi.create({
        ticker: ticker.toUpperCase(),
        entry_price: parseFloat(entryPrice),
        position_size: parseFloat(positionSize)
      });

      setPosition(data.position);
      setTickerInfo(data.tickerInfo);
      setStep(STEPS.THESIS_CHAT);
    } catch (err) {
      setError(err.message);
    } finally {
      setValidating(false);
    }
  };

  const handleThesisComplete = () => {
    setStep(STEPS.LEVEL_SUGGESTION);
  };

  const handleLevelsConfirmed = () => {
    onPositionCreated(position);
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* Progress Steps */}
      <div className="flex items-center justify-center mb-8">
        <div className="flex items-center gap-2">
          <StepIndicator
            number={1}
            label="Details"
            active={step === STEPS.POSITION_DETAILS}
            completed={step !== STEPS.POSITION_DETAILS}
          />
          <div className="w-8 h-0.5 bg-gray-700" />
          <StepIndicator
            number={2}
            label="Thesis"
            active={step === STEPS.THESIS_CHAT}
            completed={step === STEPS.LEVEL_SUGGESTION}
          />
          <div className="w-8 h-0.5 bg-gray-700" />
          <StepIndicator
            number={3}
            label="Levels"
            active={step === STEPS.LEVEL_SUGGESTION}
            completed={false}
          />
        </div>
      </div>

      {/* Step Content */}
      {step === STEPS.POSITION_DETAILS && (
        <div className="bg-gray-800 rounded-xl p-6">
          <h2 className="text-xl font-semibold mb-6">Position Details</h2>

          <form onSubmit={handleSubmitDetails}>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  Ticker Symbol
                </label>
                <input
                  type="text"
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value.toUpperCase())}
                  placeholder="e.g., AAPL"
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:border-blue-500 uppercase"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  Entry Price ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={entryPrice}
                  onChange={(e) => setEntryPrice(e.target.value)}
                  placeholder="e.g., 185.50"
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  Position Size (shares)
                </label>
                <input
                  type="number"
                  value={positionSize}
                  onChange={(e) => setPositionSize(e.target.value)}
                  placeholder="e.g., 100"
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-400 text-sm">
                {error}
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 px-4 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={validating}
                className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50"
              >
                {validating ? 'Validating...' : 'Continue'}
              </button>
            </div>
          </form>
        </div>
      )}

      {step === STEPS.THESIS_CHAT && position && (
        <ThesisChat
          position={position}
          tickerInfo={tickerInfo}
          onComplete={handleThesisComplete}
        />
      )}

      {step === STEPS.LEVEL_SUGGESTION && position && (
        <LevelSuggestion
          position={position}
          onConfirm={handleLevelsConfirmed}
        />
      )}
    </div>
  );
}

function StepIndicator({ number, label, active, completed }) {
  return (
    <div className="flex flex-col items-center">
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
          completed
            ? 'bg-green-600 text-white'
            : active
            ? 'bg-blue-600 text-white'
            : 'bg-gray-700 text-gray-400'
        }`}
      >
        {completed ? '✓' : number}
      </div>
      <span className={`text-xs mt-1 ${active ? 'text-white' : 'text-gray-500'}`}>
        {label}
      </span>
    </div>
  );
}

export default NewPosition;
