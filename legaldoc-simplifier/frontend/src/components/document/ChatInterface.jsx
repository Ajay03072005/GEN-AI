import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

const ChatInterface = ({ documentId, selectedClause, onSendMessage }) => {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState([]);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    // Initialize with welcome message and suggested questions
    const welcomeMessage = {
      id: 'welcome',
      text: "Hi! I'm your AI legal assistant. I can help you understand this document, explain specific clauses, and answer questions about potential risks or implications.",
      sender: 'ai',
      timestamp: new Date().toISOString()
    };

    const defaultSuggestions = [
      "What are the main risks in this document?",
      "Explain the termination clauses",
      "What are my obligations under this contract?",
      "Are there any unusual or concerning provisions?",
      "What happens if I breach this agreement?"
    ];

    setMessages([welcomeMessage]);
    setSuggestedQuestions(defaultSuggestions);
  }, [documentId]);

  useEffect(() => {
    // Update suggested questions based on selected clause
    if (selectedClause) {
      const clauseSpecificQuestions = [
        `Explain this ${selectedClause.type.replace('_', ' ')} clause in simple terms`,
        `What are the risks of this clause?`,
        `What are my obligations in this section?`,
        `How does this clause compare to industry standards?`,
        `What should I negotiate about this clause?`
      ];
      setSuggestedQuestions(clauseSpecificQuestions);
    }
  }, [selectedClause]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (text = inputMessage) => {
    if (!text.trim() || isLoading) return;

    const userMessage = {
      id: Date.now().toString(),
      text: text.trim(),
      sender: 'user',
      timestamp: new Date().toISOString(),
      clauseContext: selectedClause ? {
        id: selectedClause.id,
        type: selectedClause.type,
        text: selectedClause.text.substring(0, 200) + '...'
      } : null
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await onSendMessage(text.trim());
      
      const aiMessage = {
        id: (Date.now() + 1).toString(),
        text: response.message || response.text || 'I apologize, but I could not process your request.',
        sender: 'ai',
        timestamp: new Date().toISOString(),
        references: response.references || [],
        confidence: response.confidence || null
      };

      setMessages(prev => [...prev, aiMessage]);

      // Update suggested questions based on AI response
      if (response.suggestedQuestions) {
        setSuggestedQuestions(response.suggestedQuestions);
      }

    } catch (error) {
      console.error('Error sending message:', error);
      
      const errorMessage = {
        id: (Date.now() + 1).toString(),
        text: error.message || 'Sorry, I encountered an error. Please try again.',
        sender: 'ai',
        timestamp: new Date().toISOString(),
        isError: true
      };

      setMessages(prev => [...prev, errorMessage]);
      toast.error('Failed to send message');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleSuggestedQuestion = (question) => {
    setInputMessage(question);
    inputRef.current?.focus();
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const renderMessage = (message) => {
    const isUser = message.sender === 'user';
    
    return (
      <motion.div
        key={message.id}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}
      >
        <div className={`max-w-[80%] ${isUser ? 'order-2' : 'order-1'}`}>
          {/* Message Bubble */}
          <div
            className={`
              px-4 py-2 rounded-lg shadow-sm
              ${isUser 
                ? 'bg-primary-600 text-white rounded-br-sm' 
                : message.isError
                  ? 'bg-red-100 text-red-800 border border-red-200 rounded-bl-sm'
                  : 'bg-white border border-gray-200 rounded-bl-sm'
              }
            `}
          >
            {/* Clause Context */}
            {message.clauseContext && (
              <div className="mb-2 p-2 bg-black bg-opacity-10 rounded text-sm">
                <div className="font-medium text-xs uppercase tracking-wide opacity-75">
                  About {message.clauseContext.type.replace('_', ' ')} clause:
                </div>
                <div className="text-xs opacity-90 mt-1">
                  {message.clauseContext.text}
                </div>
              </div>
            )}

            {/* Message Text */}
            <div className="whitespace-pre-wrap">{message.text}</div>

            {/* AI Message Extras */}
            {!isUser && (
              <>
                {/* References */}
                {message.references && message.references.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-gray-200">
                    <div className="text-xs text-gray-500 mb-1">References:</div>
                    <div className="space-y-1">
                      {message.references.map((ref, idx) => (
                        <div key={idx} className="text-xs text-blue-600 hover:text-blue-800 cursor-pointer">
                          📄 {ref.clauseType || 'Document section'}: {ref.text?.substring(0, 50)}...
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Confidence Score */}
                {message.confidence && (
                  <div className="mt-2 pt-2 border-t border-gray-200">
                    <div className="text-xs text-gray-500">
                      Confidence: {Math.round(message.confidence * 100)}%
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Timestamp */}
          <div
            className={`text-xs text-gray-500 mt-1 ${
              isUser ? 'text-right' : 'text-left'
            }`}
          >
            {formatTimestamp(message.timestamp)}
          </div>
        </div>

        {/* Avatar */}
        <div className={`flex-shrink-0 ${isUser ? 'order-1 mr-2' : 'order-2 ml-2'}`}>
          <div
            className={`
              w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
              ${isUser 
                ? 'bg-primary-600 text-white' 
                : 'bg-gray-200 text-gray-600'
              }
            `}
          >
            {isUser ? 'U' : 'AI'}
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="h-full flex flex-col">
      {/* Chat Header */}
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <h3 className="font-medium text-gray-900">AI Legal Assistant</h3>
        {selectedClause && (
          <p className="text-sm text-gray-600 mt-1">
            Discussing: {selectedClause.type.replace('_', ' ')} clause
          </p>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map(renderMessage)}
        
        {/* Loading Indicator */}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex justify-start"
          >
            <div className="flex items-center space-x-2 bg-white border border-gray-200 rounded-lg px-4 py-2">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
              <span className="text-sm text-gray-500">AI is thinking...</span>
            </div>
          </motion.div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Questions */}
      {suggestedQuestions.length > 0 && (
        <div className="px-4 py-2 border-t border-gray-100">
          <div className="text-xs text-gray-500 mb-2">Suggested questions:</div>
          <div className="flex flex-wrap gap-2">
            {suggestedQuestions.slice(0, 3).map((question, idx) => (
              <button
                key={idx}
                onClick={() => handleSuggestedQuestion(question)}
                className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors"
              >
                {question.length > 40 ? `${question.substring(0, 40)}...` : question}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="p-4 border-t border-gray-200 bg-white">
        <div className="flex space-x-2">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={selectedClause 
                ? `Ask about this ${selectedClause.type.replace('_', ' ')} clause...`
                : "Ask me anything about this document..."
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
              rows="2"
              disabled={isLoading}
            />
          </div>
          <button
            onClick={() => handleSendMessage()}
            disabled={!inputMessage.trim() || isLoading}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        
        <div className="text-xs text-gray-500 mt-2">
          Press Enter to send, Shift+Enter for new line
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;