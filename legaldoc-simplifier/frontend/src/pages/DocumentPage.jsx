import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../contexts/AuthContext.jsx';
import DocumentViewer from '../components/document/DocumentViewer.jsx';
import ClausePanel from '../components/document/ClausePanel.jsx';
import ChatInterface from '../components/document/ChatInterface.jsx';
import RiskSummary from '../components/document/RiskSummary.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';

const DocumentPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [document, setDocument] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedClause, setSelectedClause] = useState(null);
  const [highlightedClauses, setHighlightedClauses] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('clauses'); // 'clauses', 'chat', 'risk'

  useEffect(() => {
    if (id) {
      fetchDocument();
    }
  }, [id]);

  const fetchDocument = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch document details
      const docResponse = await api.get(`/documents/${id}`);
      const documentData = docResponse.data;
      setDocument(documentData);

      // Fetch analysis if available
      if (documentData.analysisStatus === 'completed') {
        const analysisResponse = await api.get(`/documents/${id}/analysis`);
        setAnalysis(analysisResponse.data);
        setHighlightedClauses(analysisResponse.data.clauses || []);
      } else if (documentData.analysisStatus === 'pending') {
        // Start polling for analysis completion
        pollForAnalysis();
      }

    } catch (error) {
      console.error('Error fetching document:', error);
      const message = error.response?.data?.message || 'Failed to load document';
      setError(message);
      toast.error(message);
      
      if (error.response?.status === 404) {
        navigate('/dashboard');
      }
    } finally {
      setLoading(false);
    }
  };

  const pollForAnalysis = async () => {
    const maxAttempts = 30; // 5 minutes with 10-second intervals
    let attempts = 0;

    const poll = async () => {
      try {
        const response = await api.get(`/documents/${id}/analysis-status`);
        const status = response.data.status;

        if (status === 'completed') {
          await fetchDocument(); // Refresh document data
          return;
        } else if (status === 'failed') {
          setError('Document analysis failed. Please try uploading again.');
          return;
        }

        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(poll, 10000); // Poll every 10 seconds
        } else {
          setError('Analysis is taking longer than expected. Please refresh the page.');
        }
      } catch (error) {
        console.error('Error polling analysis status:', error);
        setError('Failed to check analysis status');
      }
    };

    poll();
  };

  const handleClauseSelect = (clause) => {
    setSelectedClause(clause);
    setActiveTab('clauses');
  };

  const handleClauseHighlight = (clauseId) => {
    setHighlightedClauses(prev => {
      const isHighlighted = prev.some(c => c.id === clauseId);
      if (isHighlighted) {
        return prev.filter(c => c.id !== clauseId);
      } else {
        const clause = analysis?.clauses?.find(c => c.id === clauseId);
        return clause ? [...prev, clause] : prev;
      }
    });
  };

  const handleChatMessage = async (message) => {
    try {
      const response = await api.post(`/documents/${id}/chat`, {
        message,
        context: selectedClause ? { clauseId: selectedClause.id } : null
      });
      return response.data;
    } catch (error) {
      console.error('Error sending chat message:', error);
      throw new Error(error.response?.data?.message || 'Failed to send message');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <LoadingSpinner size="xl" />
          <p className="mt-4 text-lg text-gray-600">
            {document?.analysisStatus === 'pending' ? 'Analyzing document...' : 'Loading document...'}
          </p>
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
        <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Document</h3>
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

  if (!document) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900 mb-2">Document Not Found</h3>
        <p className="text-gray-600 mb-4">The requested document could not be found.</p>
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
    <div className="h-screen flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="text-gray-500 hover:text-gray-700"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <h1 className="text-xl font-semibold text-gray-900 truncate">
                {document.originalName}
              </h1>
              <p className="text-sm text-gray-500">
                Uploaded {new Date(document.uploadedAt).toLocaleDateString()} • 
                {(document.size / 1024 / 1024).toFixed(1)} MB
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            {document.analysisStatus === 'completed' && (
              <div className="flex items-center space-x-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  Analysis Complete
                </span>
              </div>
            )}
            
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Document Viewer */}
        <div className={`flex-1 ${sidebarOpen ? 'w-2/3' : 'w-full'} transition-all duration-300`}>
          <DocumentViewer
            document={document}
            analysis={analysis}
            highlightedClauses={highlightedClauses}
            selectedClause={selectedClause}
            onClauseSelect={handleClauseSelect}
            onClauseHighlight={handleClauseHighlight}
          />
        </div>

        {/* Sidebar */}
        {sidebarOpen && (
          <div className="w-1/3 bg-white border-l border-gray-200 flex flex-col">
            {/* Sidebar Tabs */}
            <div className="border-b border-gray-200">
              <nav className="flex">
                {[
                  { id: 'clauses', label: 'Clauses', icon: 'document-text' },
                  { id: 'chat', label: 'Q&A', icon: 'chat-bubble-left-right' },
                  { id: 'risk', label: 'Risk', icon: 'shield-exclamation' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`
                      flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-colors duration-200
                      ${activeTab === tab.id
                        ? 'border-primary-500 text-primary-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }
                    `}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>

            {/* Sidebar Content */}
            <div className="flex-1 overflow-hidden">
              {activeTab === 'clauses' && (
                <ClausePanel
                  clauses={analysis?.clauses || []}
                  selectedClause={selectedClause}
                  onClauseSelect={handleClauseSelect}
                  onClauseHighlight={handleClauseHighlight}
                  highlightedClauses={highlightedClauses}
                />
              )}
              
              {activeTab === 'chat' && (
                <ChatInterface
                  documentId={id}
                  selectedClause={selectedClause}
                  onSendMessage={handleChatMessage}
                />
              )}
              
              {activeTab === 'risk' && (
                <RiskSummary
                  analysis={analysis}
                  onClauseSelect={handleClauseSelect}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DocumentPage;