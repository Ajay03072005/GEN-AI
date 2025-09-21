import React, { useState, useEffect, useRef } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

const DocumentViewer = ({
  document,
  analysis,
  highlightedClauses,
  selectedClause,
  onClauseSelect,
  onClauseHighlight
}) => {
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const containerRef = useRef(null);

  useEffect(() => {
    // Auto-fit document to container width
    if (containerRef.current) {
      const containerWidth = containerRef.current.offsetWidth - 40; // Account for padding
      const defaultPageWidth = 612; // Default PDF page width in points
      const newScale = Math.min(containerWidth / defaultPageWidth, 2.0);
      setScale(newScale);
    }
  }, []);

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
    setLoading(false);
    setError(null);
  };

  const onDocumentLoadError = (error) => {
    console.error('Error loading PDF:', error);
    setError('Failed to load document. Please try refreshing the page.');
    setLoading(false);
  };

  const changePage = (offset) => {
    setPageNumber(prevPageNumber => {
      const newPage = prevPageNumber + offset;
      return Math.max(1, Math.min(newPage, numPages));
    });
  };

  const handleZoom = (delta) => {
    setScale(prevScale => {
      const newScale = prevScale + delta;
      return Math.max(0.5, Math.min(newScale, 3.0));
    });
  };

  const handleClauseClick = (clause) => {
    if (clause.pageNumber && clause.pageNumber !== pageNumber) {
      setPageNumber(clause.pageNumber);
    }
    onClauseSelect(clause);
  };

  const renderTextContent = () => {
    if (!document.extractedText) return null;

    const text = document.extractedText;
    let highlightedText = text;

    // Apply highlighting for clauses
    highlightedClauses.forEach((clause, index) => {
      if (clause.text && clause.text.length > 10) {
        const highlightClass = selectedClause?.id === clause.id 
          ? 'bg-yellow-300 border-l-4 border-yellow-500 pl-2' 
          : 'bg-blue-100 hover:bg-blue-200 cursor-pointer';
        
        highlightedText = highlightedText.replace(
          clause.text,
          `<span class="${highlightClass}" data-clause-id="${clause.id}" title="${clause.type}: ${clause.riskLevel}">${clause.text}</span>`
        );
      }
    });

    return (
      <div 
        className="prose max-w-none p-6 bg-white"
        dangerouslySetInnerHTML={{ __html: highlightedText }}
        onClick={(e) => {
          const clauseId = e.target.getAttribute('data-clause-id');
          if (clauseId) {
            const clause = highlightedClauses.find(c => c.id === clauseId);
            if (clause) handleClauseClick(clause);
          }
        }}
      />
    );
  };

  const renderImageContent = () => {
    return (
      <div className="flex justify-center p-6">
        <img
          src={document.fileUrl}
          alt={document.originalName}
          className="max-w-full h-auto shadow-lg rounded-lg"
          style={{ transform: `scale(${scale})` }}
        />
      </div>
    );
  };

  const renderPDFContent = () => {
    return (
      <div className="flex flex-col items-center">
        <Document
          file={document.fileUrl}
          onLoadSuccess={onDocumentLoadSuccess}
          onLoadError={onDocumentLoadError}
          loading={<div className="text-center py-8">Loading PDF...</div>}
        >
          <Page
            pageNumber={pageNumber}
            scale={scale}
            className="shadow-lg"
            renderTextLayer={true}
            renderAnnotationLayer={true}
          />
        </Document>
        
        {/* PDF Navigation */}
        {numPages > 1 && (
          <div className="mt-4 flex items-center space-x-4 bg-white px-4 py-2 rounded-lg shadow">
            <button
              onClick={() => changePage(-1)}
              disabled={pageNumber <= 1}
              className="p-2 text-gray-500 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            
            <span className="text-sm text-gray-700">
              Page {pageNumber} of {numPages}
            </span>
            
            <button
              onClick={() => changePage(1)}
              disabled={pageNumber >= numPages}
              className="p-2 text-gray-500 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderDocumentContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading document...</p>
          </div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="mx-auto h-12 w-12 text-red-500 mb-4">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <p className="text-red-600">{error}</p>
          </div>
        </div>
      );
    }

    // Render based on document type
    if (document.mimeType === 'application/pdf') {
      return renderPDFContent();
    } else if (document.mimeType.startsWith('image/')) {
      return renderImageContent();
    } else if (document.extractedText) {
      return renderTextContent();
    } else {
      return (
        <div className="text-center py-12">
          <p className="text-gray-600">Document preview not available for this file type.</p>
          <a
            href={document.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary mt-4"
          >
            Download Document
          </a>
        </div>
      );
    }
  };

  return (
    <div ref={containerRef} className="h-full flex flex-col bg-gray-50">
      {/* Toolbar */}
      <div className="bg-white border-b border-gray-200 px-4 py-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600">
              {document.mimeType === 'application/pdf' ? 'PDF Document' : 
               document.mimeType.startsWith('image/') ? 'Image Document' : 
               'Text Document'}
            </span>
            
            {analysis && (
              <span className="text-sm text-gray-600">
                {analysis.clauses?.length || 0} clauses identified
              </span>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            {/* Zoom Controls */}
            <button
              onClick={() => handleZoom(-0.2)}
              className="p-1 text-gray-500 hover:text-gray-700 rounded"
              title="Zoom Out"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM13 10H7" />
              </svg>
            </button>
            
            <span className="text-xs text-gray-500 min-w-12 text-center">
              {Math.round(scale * 100)}%
            </span>
            
            <button
              onClick={() => handleZoom(0.2)}
              className="p-1 text-gray-500 hover:text-gray-700 rounded"
              title="Zoom In"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Document Content */}
      <div className="flex-1 overflow-auto">
        {renderDocumentContent()}
      </div>
    </div>
  );
};

export default DocumentViewer;