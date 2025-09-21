import React from 'react';
import { motion } from 'framer-motion';
import RiskRadarChart from '../charts/RiskRadarChart.jsx';

const RiskSummary = ({ analysis, onClauseSelect }) => {
  if (!analysis) {
    return (
      <div className="p-6 text-center">
        <div className="mx-auto h-12 w-12 text-gray-400 mb-4">
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Risk Analysis Pending</h3>
        <p className="text-gray-600">
          Risk assessment will be available once document analysis is complete.
        </p>
      </div>
    );
  }

  const overallRiskScore = analysis.riskScore || 0;
  const riskLevel = overallRiskScore >= 80 ? 'critical' : 
                   overallRiskScore >= 60 ? 'high' : 
                   overallRiskScore >= 40 ? 'medium' : 'low';

  const getRiskColor = (score) => {
    if (score >= 80) return 'text-red-700 bg-red-100 border-red-200';
    if (score >= 60) return 'text-orange-700 bg-orange-100 border-orange-200';
    if (score >= 40) return 'text-yellow-700 bg-yellow-100 border-yellow-200';
    return 'text-green-700 bg-green-100 border-green-200';
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-red-600';
    if (score >= 60) return 'text-orange-600';
    if (score >= 40) return 'text-yellow-600';
    return 'text-green-600';
  };

  const getHighRiskClauses = () => {
    return analysis.clauses?.filter(clause => 
      clause.riskLevel === 'critical' || clause.riskLevel === 'high'
    ) || [];
  };

  const getRecommendations = () => {
    return analysis.recommendations || [
      'Review termination clauses carefully',
      'Consider legal consultation for liability sections',
      'Negotiate payment terms if necessary',
      'Ensure compliance requirements are understood'
    ];
  };

  return (
    <div className="h-full overflow-y-auto">
      {/* Overall Risk Score */}
      <div className="p-4 border-b border-gray-200">
        <div className="text-center">
          <div className="mx-auto w-20 h-20 relative mb-3">
            <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-gray-200"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                className={getScoreColor(overallRiskScore)}
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeDasharray={`${overallRiskScore}, 100`}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className={`text-lg font-bold ${getScoreColor(overallRiskScore)}`}>
                {overallRiskScore}
              </span>
            </div>
          </div>
          
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            Risk Score
          </h3>
          <span className={`
            inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border
            ${getRiskColor(overallRiskScore)}
          `}>
            {riskLevel.toUpperCase()} RISK
          </span>
        </div>
      </div>

      {/* Mini Radar Chart */}
      <div className="p-4 border-b border-gray-200">
        <h4 className="font-semibold text-gray-900 mb-3">Risk Breakdown</h4>
        <div className="mb-4">
          <RiskRadarChart
            analysis={analysis}
            size="small"
          />
        </div>
      </div>

      {/* High Risk Clauses */}
      <div className="p-4 border-b border-gray-200">
        <h4 className="font-semibold text-gray-900 mb-3">High Risk Clauses</h4>
        {getHighRiskClauses().length > 0 ? (
          <div className="space-y-2">
            {getHighRiskClauses().slice(0, 3).map((clause) => (
              <div
                key={clause.id}
                onClick={() => onClauseSelect(clause)}
                className="p-2 border border-red-200 bg-red-50 rounded cursor-pointer hover:bg-red-100 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-red-900 capitalize">
                    {clause.type.replace('_', ' ')}
                  </span>
                  <span className="text-xs px-2 py-0.5 bg-red-200 text-red-800 rounded-full">
                    {clause.riskLevel?.toUpperCase()}
                  </span>
                </div>
                <p className="text-xs text-red-700 mt-1 line-clamp-2">
                  {clause.summary || clause.text.substring(0, 80) + '...'}
                </p>
              </div>
            ))}
            {getHighRiskClauses().length > 3 && (
              <p className="text-xs text-gray-500 text-center">
                +{getHighRiskClauses().length - 3} more high risk clauses
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-gray-600">No high-risk clauses identified.</p>
        )}
      </div>

      {/* Recommendations */}
      <div className="p-4">
        <h4 className="font-semibold text-gray-900 mb-3">Top Recommendations</h4>
        <div className="space-y-2">
          {getRecommendations().slice(0, 4).map((recommendation, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="flex items-start space-x-2 p-2 bg-blue-50 border border-blue-200 rounded"
            >
              <div className="flex-shrink-0 mt-0.5">
                <svg className="h-3 w-3 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-xs text-blue-800">{recommendation}</p>
            </motion.div>
          ))}
          {getRecommendations().length > 4 && (
            <p className="text-xs text-gray-500 text-center mt-2">
              +{getRecommendations().length - 4} more recommendations
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default RiskSummary;