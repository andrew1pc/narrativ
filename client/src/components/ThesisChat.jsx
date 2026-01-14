import React, { useState, useRef, useEffect } from 'react';
import { thesisApi } from '../services/api';

function ThesisChat({ position, tickerInfo, onComplete }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load existing chat history
  useEffect(() => {
    const loadChat = async () => {
      try {
        const data = await thesisApi.get(position.id);
        if (data.chatHistory && data.chatHistory.length > 0) {
          setMessages(data.chatHistory);
          if (data.thesis.is_complete) {
            setIsComplete(true);
          }
        }
      } catch (err) {
        // No existing chat, that's fine
      }
    };
    loadChat();
  }, [position.id]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || sending) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setSending(true);

    try {
      const response = await thesisApi.chat(position.id, userMessage);
      setMessages(prev => [...prev, { role: 'assistant', content: response.message }]);

      if (response.isComplete) {
        setIsComplete(true);
      }
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `Error: ${err.message}. Please try again.`,
        isError: true
      }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-gray-800 rounded-xl overflow-hidden flex flex-col h-[600px]">
      {/* Header */}
      <div className="p-4 border-b border-gray-700">
        <h2 className="text-lg font-semibold">Describe Your Trade Thesis</h2>
        <p className="text-sm text-gray-400 mt-1">
          {tickerInfo?.name || position.ticker} @ ${position.entry_price}
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-500 py-8">
            <p className="mb-2">Tell me about your trade thesis.</p>
            <p className="text-sm">
              Why are you entering this position? What catalysts are you watching?
            </p>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`chat-message flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-lg px-4 py-3 ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : msg.isError
                  ? 'bg-red-500/20 text-red-400'
                  : 'bg-gray-700 text-gray-100'
              }`}
            >
              <p className="whitespace-pre-wrap">{msg.content}</p>
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex justify-start">
            <div className="bg-gray-700 rounded-lg px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="spinner"></div>
                <span className="text-gray-400 text-sm">Thinking...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      {!isComplete ? (
        <form onSubmit={handleSend} className="p-4 border-t border-gray-700">
          <div className="flex gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe your thesis..."
              disabled={sending}
              className="flex-1 px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:border-blue-500 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send
            </button>
          </div>
        </form>
      ) : (
        <div className="p-4 border-t border-gray-700 bg-green-500/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-green-400">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span className="font-medium">Thesis captured successfully</span>
            </div>
            <button
              onClick={onComplete}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg"
            >
              Continue to Levels
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ThesisChat;
