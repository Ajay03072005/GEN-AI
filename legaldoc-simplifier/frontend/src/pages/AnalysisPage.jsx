import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../contexts/AuthContext.jsx';
import RiskRadarChart from '../components/charts/RiskRadarChart.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import { motion } from 'framer-motion';

const AnalysisPage = () => {
  const { id } = useParams(); // Document ID
  const navigate = useNavigate();
  
  const [document, setDocument] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [categoryDetails, setCategoryDetails] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (id) {
      fetchAnalysis();
    } else {
      // Demo mode if no document ID
      setLoading(false);
      setAnalysis(generateDemoAnalysis());
    }
  }, [id]);

  const fetchAnalysis = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch document details
      const docResponse = await api.get(`/documents/${id}`);
      setDocument(docResponse.data);

      // Fetch comprehensive analysis
      const analysisResponse = await api.get(`/documents/${id}/analysis`);
      setAnalysis(analysisResponse.data);

    } catch (error) {
      console.error('Error fetching analysis:', error);
      const message = error.response?.data?.message || 'Failed to load analysis';
      setError(message);
      toast.error(message);
      
      if (error.response?.status === 404) {
        navigate('/dashboard');
      }
    } finally {
      setLoading(false);
    }
  };

  const generateDemoAnalysis = () => {
    return {
      riskScore: 72,
      riskBreakdown: {
        financial: 85,
        legal: 78,
        operational: 45,
        termination: 90,
        intellectual_property: 35,
        force_majeure: 25
      },
      clauses: [
        {
          id: '1',
          type: 'termination',
          riskLevel: 'critical',
          text: 'Either party may terminate this agreement immediately without cause or notice.',
          summary: 'Allows immediate termination without cause',
          riskFactors: ['No notice period', 'Immediate effect', 'No protection'],
          recommendations: ['Negotiate minimum notice period', 'Add termination restrictions']
        },
        {
          id: '2',
          type: 'financial',
          riskLevel: 'high',
          text: 'Payment shall be made within 30 days with 2% monthly penalty for late payment.',
          summary: 'High penalty rates for late payment',
          riskFactors: ['Compound interest', 'High penalty rate', 'No grace period'],
          recommendations: ['Negotiate penalty caps', 'Add grace period clause']
        },
        {
          id: '3',
          type: 'liability',
          riskLevel: 'high',
          text: 'Party A shall indemnify and hold harmless Party B from all claims, damages, and expenses.',
          summary: 'Broad indemnification obligations',
          riskFactors: ['Unlimited liability', 'Broad scope', 'No exclusions'],
          recommendations: ['Add liability caps', 'Limit indemnification scope']
        }
      ],
      keyTerms: [
        { term: 'Contract Duration', value: '3 years with auto-renewal', risk: 'medium' },
        { term: 'Payment Terms', value: 'Net 30 days', risk: 'low' },
        { term: 'Governing Law', value: 'Delaware State Law', risk: 'low' },
        { term: 'Dispute Resolution', value: 'Binding Arbitration', risk: 'medium' }
      ],
      recommendations: [
        'Negotiate termination notice period of at least 30 days',
        'Add penalty caps for late payments',
        'Include force majeure protections',
        'Clarify IP ownership terms',
        'Review liability and indemnification clauses'
      ],
      summary: {
        totalClauses: 45,
        riskyClauses: 8,
        favorableClauses: 12,
        neutralClauses: 25,
        overallAssessment: 'This contract presents above-average risk levels, particularly in termination and financial clauses. Immediate attention is recommended for high-risk provisions.'
      }
    };
  };

  const handleCategorySelect = (categoryId) => {
    setSelectedCategory(categoryId);
    setCategoryDetails(generateCategoryDetails(categoryId));
  };

  const generateCategoryDetails = (categoryId) => {
    const detailsMap = {
      financial: {
        score: 85,
        level: 'High Risk',
        description: 'High financial exposure identified in payment and penalty clauses',
        keyFindings: [
          'Late payment penalties compound monthly at 2%',
          'No cap on total penalty amount',
          'Currency fluctuation risk not addressed',
          'Payment terms favor the counterparty'
        ],
        affectedClauses: 3,
        recommendations: [
          'Negotiate payment term extensions',
          'Add penalty caps or graduated penalties',
          'Include currency hedging clauses',
          'Request payment guarantees'
        ]
      },
      legal: {
        score: 78,
        level: 'High Risk',
        description: 'Significant liability and indemnification concerns',
        keyFindings: [
          'Unlimited liability exposure',
          'Broad indemnification obligations',
          'Limited liability exclusions',
          'Unfavorable governing law'
        ],
        affectedClauses: 4,
        recommendations: [
          'Negotiate liability caps',
          'Limit indemnification scope',
          'Add mutual liability provisions',
          'Review governing law implications'
        ]
      },
      termination: {
        score: 90,
        level: 'Critical Risk',
        description: 'Severe termination risks with limited protection',
        keyFindings: [
          'Immediate termination without cause',
          'No notice period required',
          'Limited transition assistance',
          'Harsh post-termination obligations'
        ],
        affectedClauses: 2,
        recommendations: [
          'Negotiate minimum notice periods',
          'Add termination for convenience restrictions',
          'Include transition assistance requirements',
          'Limit post-termination obligations'
        ]
      }
    };

    return detailsMap[categoryId] || detailsMap.financial;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <LoadingSpinner size="xl" />
          <p className="mt-4 text-lg text-gray-600">Loading document analysis...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="mx-auto h-24 w-24 text-red-500 mb-4">
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Analysis</h3>
        <p className="text-gray-600 mb-4">{error}</p>
        <button
          onClick={() => navigate('/dashboard')}
          className="btn btn-primary"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-4 mb-4">
          {id && (
            <button
              onClick={() => navigate(`/document/${id}`)}
              className="text-gray-500 hover:text-gray-700"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {document ? `Analysis: ${document.originalName}` : 'Document Analysis Dashboard'}
            </h1>
            <p className="text-gray-600 mt-1">
              Comprehensive AI-powered legal document analysis and risk assessment
            </p>
          </div>
        </div>

        {/* Analysis Summary Cards */}
        {analysis && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-6 rounded-lg border border-gray-200">
              <div className="text-center">
                <div className="text-3xl font-bold text-red-600 mb-1">
                  {analysis.riskScore || 0}
                </div>
                <div className="text-sm text-gray-500">Risk Score</div>
                <div className="text-xs text-gray-400 mt-1">Out of 100</div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg border border-gray-200">
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600 mb-1">
                  {analysis.summary?.riskyClauses || analysis.clauses?.filter(c => c.riskLevel === 'high' || c.riskLevel === 'critical').length || 0}
                </div>
                <div className="text-sm text-gray-500">High Risk Clauses</div>
                <div className="text-xs text-gray-400 mt-1">Need attention</div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg border border-gray-200">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600 mb-1">
                  {analysis.summary?.totalClauses || analysis.clauses?.length || 0}
                </div>
                <div className="text-sm text-gray-500">Total Clauses</div>
                <div className="text-xs text-gray-400 mt-1">Analyzed</div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg border border-gray-200">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600 mb-1">
                  {analysis.recommendations?.length || 0}
                </div>
                <div className="text-sm text-gray-500">Recommendations</div>
                <div className="text-xs text-gray-400 mt-1">For improvement</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="mb-6">
        <nav className="flex space-x-8 border-b border-gray-200">
          {[
            { id: 'overview', label: 'Overview', icon: '📊' },
            { id: 'risk-radar', label: 'Risk Radar', icon: '🎯' },
            { id: 'clauses', label: 'Clause Analysis', icon: '📋' },
            { id: 'recommendations', label: 'Recommendations', icon: '💡' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                flex items-center space-x-2 px-3 py-2 border-b-2 font-medium text-sm transition-colors duration-200
                ${activeTab === tab.id
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }
              `}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="mb-8">
        {activeTab === 'overview' && analysis && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {/* Overall Assessment */}
            <div className="bg-white p-6 rounded-lg border border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Overall Assessment</h2>
              <p className="text-gray-700 leading-relaxed">
                {analysis.summary?.overallAssessment || 
                 "This document has been analyzed for potential risks and opportunities. Review the detailed sections below for specific recommendations."}
              </p>
            </div>

            {/* Key Terms */}
            {analysis.keyTerms && (
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Key Terms</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {analysis.keyTerms.map((term, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                      <div>
                        <div className="font-medium text-gray-900">{term.term}</div>
                        <div className="text-sm text-gray-600">{term.value}</div>
                      </div>
                      <span className={`
                        inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                        ${term.risk === 'high' ? 'bg-red-100 text-red-800' :
                          term.risk === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }
                      `}>
                        {term.risk?.toUpperCase() || 'LOW'} RISK
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'risk-radar' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            {/* Radar Chart */}
            <div className="lg:col-span-2">
              <div className="bg-white p-6 rounded-lg border border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Risk Category Breakdown</h2>
                <RiskRadarChart
                  analysis={analysis}
                  onCategorySelect={handleCategorySelect}
                  selectedCategory={selectedCategory}
                  size="large"
                />
              </div>
            </div>

            {/* Category Details */}
            <div className="lg:col-span-1">
              <div className="bg-white p-6 rounded-lg border border-gray-200 sticky top-6">
                {selectedCategory && categoryDetails ? (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">
                      {selectedCategory.replace('_', ' ').toUpperCase()} RISK
                    </h3>
                    
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-3 bg-gray-50 rounded">
                        <span className="font-medium">Risk Score</span>
                        <span className={`text-lg font-bold ${
                          categoryDetails.score >= 80 ? 'text-red-600' :
                          categoryDetails.score >= 60 ? 'text-orange-600' :
                          categoryDetails.score >= 40 ? 'text-yellow-600' : 'text-green-600'
                        }`}>
                          {categoryDetails.score}/100
                        </span>
                      </div>

                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Assessment</h4>
                        <p className="text-sm text-gray-600">{categoryDetails.description}</p>
                      </div>

                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Key Findings</h4>
                        <ul className="space-y-1">
                          {categoryDetails.keyFindings.map((finding, idx) => (
                            <li key={idx} className="text-sm text-gray-600 flex items-start">
                              <span className="inline-block w-2 h-2 bg-red-400 rounded-full mt-2 mr-2 flex-shrink-0"></span>
                              {finding}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Recommendations</h4>
                        <ul className="space-y-1">
                          {categoryDetails.recommendations.map((rec, idx) => (
                            <li key={idx} className="text-sm text-blue-600 flex items-start">
                              <span className="inline-block w-2 h-2 bg-blue-400 rounded-full mt-2 mr-2 flex-shrink-0"></span>
                              {rec}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <div className="text-center py-8">
                    <div className="mx-auto h-12 w-12 text-gray-400 mb-3">
                      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                    <h3 className="font-medium text-gray-900 mb-1">Select a Risk Category</h3>
                    <p className="text-sm text-gray-600">
                      Click on a category in the radar chart to view detailed analysis.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'clauses' && analysis?.clauses && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-lg border border-gray-200"
          >
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Clause Analysis</h2>
              <p className="text-gray-600 mt-1">Detailed breakdown of all identified clauses and their risk levels</p>
            </div>
            
            <div className="divide-y divide-gray-200">
              {analysis.clauses.map((clause, idx) => (
                <div key={clause.id} className="p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className="text-sm font-medium text-gray-900 capitalize">
                          {clause.type.replace('_', ' ')}
                        </span>
                        <span className={`
                          inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                          ${clause.riskLevel === 'critical' ? 'bg-red-100 text-red-800' :
                            clause.riskLevel === 'high' ? 'bg-orange-100 text-orange-800' :
                            clause.riskLevel === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }
                        `}>
                          {clause.riskLevel?.toUpperCase() || 'LOW'} RISK
                        </span>
                      </div>
                      
                      {clause.summary && (
                        <p className="text-sm text-gray-900 font-medium mb-2">{clause.summary}</p>
                      )}
                      
                      <p className="text-sm text-gray-600 mb-3 line-clamp-3">{clause.text}</p>
                      
                      {clause.riskFactors && clause.riskFactors.length > 0 && (
                        <div className="mb-3">
                          <div className="text-xs font-medium text-gray-700 mb-1">Risk Factors:</div>
                          <div className="flex flex-wrap gap-1">
                            {clause.riskFactors.map((factor, factorIdx) => (
                              <span
                                key={factorIdx}
                                className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-red-100 text-red-700"
                              >
                                {factor}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {clause.recommendations && clause.recommendations.length > 0 && (
                        <div>
                          <div className="text-xs font-medium text-gray-700 mb-1">Recommendations:</div>
                          <ul className="text-xs text-blue-600 space-y-0.5">
                            {clause.recommendations.map((rec, recIdx) => (
                              <li key={recIdx} className="flex items-start">
                                <span className="inline-block w-1 h-1 bg-blue-400 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                                {rec}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {activeTab === 'recommendations' && analysis?.recommendations && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-white p-6 rounded-lg border border-gray-200"
          >
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Action Recommendations</h2>
            <p className="text-gray-600 mb-6">
              Priority actions to reduce risk and improve contract terms
            </p>
            
            <div className="space-y-4">
              {analysis.recommendations.map((recommendation, idx) => (
                <div key={idx} className="flex items-start space-x-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium">
                    {idx + 1}
                  </div>
                  <div className="flex-1">
                    <p className="text-blue-900 font-medium">{recommendation}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default AnalysisPage;