import type { MatchScore as MatchScoreType } from '../../types';

interface MatchScoreProps {
  score: MatchScoreType | null;
  isLoading: boolean;
}

function getRecommendationStyle(recommendation: string): { bg: string; text: string; icon: string } {
  const lower = recommendation.toLowerCase();
  if (lower.includes('strong apply')) {
    return { bg: 'bg-green-50 border-green-200', text: 'text-green-800', icon: '🎯' };
  } else if (lower.includes('skip')) {
    return { bg: 'bg-red-50 border-red-200', text: 'text-red-800', icon: '⏭️' };
  } else if (lower.includes('caveat') || lower.includes('maybe')) {
    return { bg: 'bg-yellow-50 border-yellow-200', text: 'text-yellow-800', icon: '⚠️' };
  } else {
    return { bg: 'bg-blue-50 border-blue-200', text: 'text-blue-800', icon: '✅' };
  }
}

export default function MatchScore({ score, isLoading }: MatchScoreProps) {
  if (isLoading) {
    return (
      <div className="p-4 bg-white rounded-lg border border-gray-200">
        <h3 className="font-semibold text-gray-900 mb-3">Match Analysis</h3>
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-2">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!score) {
    return (
      <div className="p-4 bg-white rounded-lg border border-gray-200">
        <h3 className="font-semibold text-gray-900 mb-3">Match Analysis</h3>
        <p className="text-sm text-gray-500">Click "Analyze Match" to see how well you fit this role.</p>
      </div>
    );
  }

  const overallColor = score.overall >= 80 ? 'text-green-600' : score.overall >= 60 ? 'text-blue-600' : score.overall >= 40 ? 'text-yellow-600' : 'text-red-600';
  const recStyle = getRecommendationStyle(score.recommendation);

  return (
    <div className="p-4 bg-white rounded-lg border border-gray-200">
      <h3 className="font-semibold text-gray-900 mb-3">Match Analysis</h3>

      {/* Overall Score */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className={`text-3xl font-bold ${overallColor}`}>{score.overall}%</span>
          <span className="text-sm text-gray-500">Overall Match</span>
        </div>
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className={`h-full ${score.overall >= 80 ? 'bg-green-500' : score.overall >= 60 ? 'bg-blue-500' : score.overall >= 40 ? 'bg-yellow-500' : 'bg-red-500'} transition-all duration-500`}
            style={{ width: `${score.overall}%` }}
          />
        </div>
      </div>

      {/* Summary */}
      {score.summary && (
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <p className="text-sm text-gray-700">{score.summary}</p>
        </div>
      )}

      {/* Strengths */}
      {score.strengths && score.strengths.length > 0 && (
        <div className="mb-4">
          <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Strengths</h4>
          <ul className="text-sm text-gray-700 space-y-2">
            {score.strengths.map((strength, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
                <span>{strength}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Gaps */}
      {score.gaps && score.gaps.length > 0 && (
        <div className="mb-4">
          <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Gaps</h4>
          <ul className="text-sm text-gray-700 space-y-2">
            {score.gaps.map((gap, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-yellow-500 mt-0.5 flex-shrink-0">!</span>
                <span>{gap}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Recommendation */}
      <div className={`p-3 rounded-lg border ${recStyle.bg}`}>
        <div className="flex items-start gap-2">
          <span className="text-lg">{recStyle.icon}</span>
          <p className={`text-sm font-medium ${recStyle.text}`}>{score.recommendation}</p>
        </div>
      </div>
    </div>
  );
}
