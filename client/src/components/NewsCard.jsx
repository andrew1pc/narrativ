import React from 'react';

function NewsCard({ news, ticker }) {
  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6">
      <h3 className="text-sm text-gray-400 uppercase tracking-wide mb-4">
        Recent News
      </h3>

      {news && news.length > 0 ? (
        <div className="space-y-4">
          {news.slice(0, 5).map((article, idx) => (
            <a
              key={idx}
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block group"
            >
              <div className="flex justify-between items-start gap-2">
                <h4 className="text-sm text-gray-200 group-hover:text-blue-400 transition-colors line-clamp-2">
                  {article.headline || article.title}
                </h4>
              </div>
              <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                <span>{article.source}</span>
                <span>•</span>
                <span>{formatDate(article.published_at || article.publishedDate)}</span>
              </div>
            </a>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">
          <p>No recent news</p>
          <p className="text-sm mt-1">for {ticker}</p>
        </div>
      )}
    </div>
  );
}

export default NewsCard;
