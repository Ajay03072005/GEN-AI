import React, { useState } from 'react';
import { motion } from 'framer-motion';

const ClausePanel = ({
  clauses = [],
  selectedClause,
  onClauseSelect,
  onClauseHighlight,
  highlightedClauses = []
}) => {
  const [filterType, setFilterType] = useState('all');
  const [filterRisk, setFilterRisk] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const clauseTypes = [
    'termination',
    'payment',
    'liability',
    'intellectual_property',
    'confidentiality',
    'dispute_resolution',
    'force_majeure',
    'governing_law',
    'assignment',
    'amendment'
  ];

  const riskLevels = ['low', 'medium', 'high', 'critical'];

  const filteredClauses = clauses.filter(clause => {
    const matchesType = filterType === 'all' || clause.type === filterType;
    const matchesRisk = filterRisk === 'all' || clause.riskLevel === filterRisk;
    const matchesSearch = !searchTerm || 
      clause.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
      clause.summary?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesType && matchesRisk && matchesSearch;
  });

  const getRiskColor = (riskLevel) => {
    switch (riskLevel) {
      case 'critical': return 'text-red-700 bg-red-100 border-red-200';
      case 'high': return 'text-orange-700 bg-orange-100 border-orange-200';
      case 'medium': return 'text-yellow-700 bg-yellow-100 border-yellow-200';
      case 'low': return 'text-green-700 bg-green-100 border-green-200';
      default: return 'text-gray-700 bg-gray-100 border-gray-200';
    }
  };

  const getTypeIcon = (type) => {
    const icons = {
      termination: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      ),
      payment: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
        </svg>
      ),
      liability: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
      ),
      intellectual_property: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
      ),
      confidentiality: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      ),
      default: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      )
    };
    return icons[type] || icons.default;
  };

  const isClauseHighlighted = (clauseId) => {
    return highlightedClauses.some(c => c.id === clauseId);
  };

  if (clauses.length === 0) {
    return (
      <div className="p-6 text-center">
        <div className="mx-auto h-12 w-12 text-gray-400 mb-4">
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">No Clauses Found</h3>
        <p className="text-gray-600">
          The document analysis is still in progress or no significant clauses were identified.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Search and Filters */}
      <div className="p-4 border-b border-gray-200 space-y-3">
        {/* Search */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            placeholder="Search clauses..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md text-sm placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
          />
        </div>

        {/* Filters */}
        <div className="grid grid-cols-2 gap-2">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="text-sm border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary-500"
          >
            <option value="all">All Types</option>
            {clauseTypes.map(type => (
              <option key={type} value={type}>
                {type.replace('_', ' ').toUpperCase()}
              </option>
            ))}
          </select>

          <select
            value={filterRisk}
            onChange={(e) => setFilterRisk(e.target.value)}
            className="text-sm border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary-500"
          >
            <option value="all">All Risks</option>
            {riskLevels.map(risk => (
              <option key={risk} value={risk}>
                {risk.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-gray-500">
          {filteredClauses.length} of {clauses.length} clauses
        </div>
      </div>

      {/* Clauses List */}
      <div className="flex-1 overflow-y-auto">
        <div className="space-y-2 p-4">
          {filteredClauses.map((clause, index) => (
            <motion.div
              key={clause.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`
                relative p-3 border rounded-lg cursor-pointer transition-all duration-200
                ${selectedClause?.id === clause.id
                  ? 'border-primary-300 bg-primary-50 shadow-md'
                  : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                }
              `}
              onClick={() => onClauseSelect(clause)}
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <div className="text-gray-600">
                    {getTypeIcon(clause.type)}
                  </div>
                  <span className="text-sm font-medium text-gray-900 capitalize">
                    {clause.type.replace('_', ' ')}
                  </span>
                </div>
                
                <div className="flex items-center space-x-1">
                  <span className={`
                    inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border
                    ${getRiskColor(clause.riskLevel)}
                  `}>
                    {clause.riskLevel?.toUpperCase() || 'UNKNOWN'}
                  </span>
                  
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onClauseHighlight(clause.id);
                    }}
                    className={`
                      p-1 rounded hover:bg-gray-100 transition-colors
                      ${isClauseHighlighted(clause.id) ? 'text-blue-600' : 'text-gray-400'}
                    `}
                    title={isClauseHighlighted(clause.id) ? 'Remove highlight' : 'Highlight in document'}
                  >
                    <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M18.5 4l-1.16 4.35-.96 3.65c-.15.56-.81.96-1.38.96H8l2.83 2.83c.39.39.39 1.02 0 1.41-.39.39-1.02.39-1.41 0l-4.24-4.24c-.39-.39-.39-1.02 0-1.41L9.42 7.31c.39-.39 1.02-.39 1.41 0 .39.39.39 1.02 0 1.41L8 11.17h7l.96-3.65L17.12 3h1.38z"/>
                    </svg>
                  </button>
                </div>
              </div>

              {/* Summary */}
              {clause.summary && (
                <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                  {clause.summary}
                </p>
              )}

              {/* Text Preview */}
              <p className="text-xs text-gray-500 line-clamp-3">
                {clause.text.length > 100 
                  ? `${clause.text.substring(0, 100)}...`
                  : clause.text
                }
              </p>

              {/* Risk Indicators */}
              {clause.riskFactors && clause.riskFactors.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {clause.riskFactors.slice(0, 3).map((factor, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center px-1.5 py-0.5 rounded text-xs bg-gray-100 text-gray-700"
                    >
                      {factor}
                    </span>
                  ))}
                  {clause.riskFactors.length > 3 && (
                    <span className="text-xs text-gray-500">
                      +{clause.riskFactors.length - 3} more
                    </span>
                  )}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ClausePanel;