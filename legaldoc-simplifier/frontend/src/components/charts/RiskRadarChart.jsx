import React, { useState, useMemo } from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { motion } from 'framer-motion';

const RiskRadarChart = ({ 
  analysis, 
  onCategorySelect, 
  selectedCategory = null,
  size = 'large' 
}) => {
  const [hoveredCategory, setHoveredCategory] = useState(null);

  const riskCategories = useMemo(() => [
    {
      id: 'financial',
      name: 'Financial',
      fullName: 'Financial Risk',
      description: 'Payment terms, penalties, financial obligations, and monetary risks',
      color: '#ef4444', // red-500
      icon: '💰',
      examples: ['Late payment penalties', 'Currency risk', 'Price escalation clauses']
    },
    {
      id: 'legal',
      name: 'Legal',
      fullName: 'Legal & Compliance Risk',
      description: 'Liability, indemnification, regulatory compliance, and legal exposure',
      color: '#f97316', // orange-500
      icon: '⚖️',
      examples: ['Unlimited liability', 'Indemnification clauses', 'Regulatory compliance']
    },
    {
      id: 'operational',
      name: 'Operational',
      fullName: 'Operational Risk',
      description: 'Performance obligations, service levels, and operational constraints',
      color: '#eab308', // yellow-500
      icon: '⚙️',
      examples: ['SLA requirements', 'Performance metrics', 'Operational dependencies']
    },
    {
      id: 'termination',
      name: 'Termination',
      fullName: 'Termination Risk',
      description: 'Contract exit conditions, termination clauses, and end-of-contract risks',
      color: '#8b5cf6', // violet-500
      icon: '🚪',
      examples: ['Termination for convenience', 'Notice periods', 'Exit obligations']
    },
    {
      id: 'intellectual_property',
      name: 'IP',
      fullName: 'Intellectual Property Risk',
      description: 'IP ownership, licensing, confidentiality, and data protection',
      color: '#06b6d4', // cyan-500
      icon: '🔒',
      examples: ['IP ownership transfer', 'Confidentiality breaches', 'Data security']
    },
    {
      id: 'force_majeure',
      name: 'Force Majeure',
      fullName: 'Force Majeure Risk',
      description: 'Unforeseeable circumstances, business continuity, and disruption risks',
      color: '#10b981', // emerald-500
      icon: '🌪️',
      examples: ['Natural disasters', 'Pandemic clauses', 'Supply chain disruption']
    }
  ], []);

  const radarData = useMemo(() => {
    if (!analysis?.riskBreakdown) {
      // Default demo data if no analysis available
      return riskCategories.map(category => ({
        category: category.name,
        score: Math.floor(Math.random() * 60) + 20, // Random score between 20-80
        fullData: category
      }));
    }

    return riskCategories.map(category => ({
      category: category.name,
      score: analysis.riskBreakdown[category.id] || 0,
      fullData: category
    }));
  }, [analysis, riskCategories]);

  const maxScore = 100;
  const getScoreColor = (score) => {
    if (score >= 80) return '#dc2626'; // red-600
    if (score >= 60) return '#ea580c'; // orange-600
    if (score >= 40) return '#ca8a04'; // yellow-600
    return '#059669'; // emerald-600
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const category = data.fullData;
      
      return (
        <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg max-w-sm">
          <div className="flex items-center space-x-2 mb-2">
            <span className="text-lg">{category.icon}</span>
            <h3 className="font-semibold text-gray-900">{category.fullName}</h3>
          </div>
          <p className="text-sm text-gray-600 mb-2">{category.description}</p>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Risk Score:</span>
            <span 
              className="text-lg font-bold"
              style={{ color: getScoreColor(data.score) }}
            >
              {data.score}/100
            </span>
          </div>
          <div className="text-xs text-gray-500">
            <div className="font-medium mb-1">Common examples:</div>
            <ul className="list-disc list-inside space-y-0.5">
              {category.examples.map((example, idx) => (
                <li key={idx}>{example}</li>
              ))}
            </ul>
          </div>
        </div>
      );
    }
    return null;
  };

  const CustomDot = (props) => {
    const { cx, cy, payload } = props;
    const category = payload.fullData;
    const isSelected = selectedCategory === category.id;
    const isHovered = hoveredCategory === category.id;
    
    return (
      <circle
        cx={cx}
        cy={cy}
        r={isSelected || isHovered ? 8 : 6}
        fill={category.color}
        stroke="white"
        strokeWidth={2}
        className="cursor-pointer transition-all duration-200"
        onClick={() => onCategorySelect?.(category.id)}
        onMouseEnter={() => setHoveredCategory(category.id)}
        onMouseLeave={() => setHoveredCategory(null)}
      />
    );
  };

  const chartSize = size === 'large' ? 400 : size === 'medium' ? 300 : 200;

  return (
    <div className="w-full">
      {/* Chart */}
      <div className="flex justify-center mb-6">
        <div style={{ width: chartSize, height: chartSize }}>
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData} margin={{ top: 40, right: 40, bottom: 40, left: 40 }}>
              <PolarGrid 
                stroke="#e5e7eb" 
                strokeWidth={1}
                radialLines={true}
              />
              <PolarAngleAxis 
                dataKey="category" 
                className="text-sm font-medium"
                tick={{ fontSize: 12, fill: '#374151' }}
              />
              <PolarRadiusAxis
                angle={0}
                domain={[0, maxScore]}
                tick={{ fontSize: 10, fill: '#6b7280' }}
                strokeWidth={0}
              />
              <Radar
                name="Risk Score"
                dataKey="score"
                stroke="#3b82f6"
                fill="#3b82f6"
                fillOpacity={0.1}
                strokeWidth={2}
                dot={<CustomDot />}
              />
              <Tooltip content={<CustomTooltip />} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Legend/Category Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {radarData.map((item, index) => {
          const category = item.fullData;
          const isSelected = selectedCategory === category.id;
          const isHovered = hoveredCategory === category.id;
          
          return (
            <motion.div
              key={category.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`
                p-4 border rounded-lg cursor-pointer transition-all duration-200
                ${isSelected 
                  ? 'border-primary-300 bg-primary-50 shadow-md' 
                  : isHovered
                    ? 'border-gray-300 bg-gray-50 shadow-sm'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }
              `}
              onClick={() => onCategorySelect?.(category.id)}
              onMouseEnter={() => setHoveredCategory(category.id)}
              onMouseLeave={() => setHoveredCategory(null)}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span className="text-xl">{category.icon}</span>
                  <h3 className="font-semibold text-gray-900 text-sm">{category.fullName}</h3>
                </div>
                <div className="text-right">
                  <div 
                    className="text-lg font-bold"
                    style={{ color: getScoreColor(item.score) }}
                  >
                    {item.score}
                  </div>
                  <div className="text-xs text-gray-500">/ 100</div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                <div
                  className="h-2 rounded-full transition-all duration-500"
                  style={{ 
                    width: `${item.score}%`,
                    backgroundColor: getScoreColor(item.score)
                  }}
                />
              </div>

              {/* Description */}
              <p className="text-xs text-gray-600 mb-2">{category.description}</p>

              {/* Risk Level */}
              <div className="flex items-center justify-between">
                <span className={`
                  inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                  ${item.score >= 80 ? 'bg-red-100 text-red-800' :
                    item.score >= 60 ? 'bg-orange-100 text-orange-800' :
                    item.score >= 40 ? 'bg-yellow-100 text-yellow-800' :
                    'bg-green-100 text-green-800'
                  }
                `}>
                  {item.score >= 80 ? 'Critical' :
                   item.score >= 60 ? 'High' :
                   item.score >= 40 ? 'Medium' : 'Low'} Risk
                </span>
                
                {isSelected && (
                  <div className="text-primary-600">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Overall Risk Summary */}
      {analysis && (
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-900">Overall Risk Assessment</h3>
              <p className="text-sm text-gray-600 mt-1">
                Based on analysis of {analysis.clauses?.length || 0} contract clauses
              </p>
            </div>
            <div className="text-right">
              <div 
                className="text-2xl font-bold"
                style={{ color: getScoreColor(analysis.riskScore || 0) }}
              >
                {analysis.riskScore || 0}
              </div>
              <div className="text-sm text-gray-500">Overall Score</div>
            </div>
          </div>
          
          <div className="mt-3 w-full bg-gray-200 rounded-full h-3">
            <div
              className="h-3 rounded-full transition-all duration-500"
              style={{ 
                width: `${analysis.riskScore || 0}%`,
                backgroundColor: getScoreColor(analysis.riskScore || 0)
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default RiskRadarChart;