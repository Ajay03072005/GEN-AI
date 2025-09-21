import React from 'react';

const DashboardPage = () => {
  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="card-body">
            <h3 className="text-lg font-semibold mb-2">Recent Documents</h3>
            <p className="text-gray-600">No documents uploaded yet.</p>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <h3 className="text-lg font-semibold mb-2">Analysis Summary</h3>
            <p className="text-gray-600">Upload a document to get started.</p>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <h3 className="text-lg font-semibold mb-2">Quick Actions</h3>
            <p className="text-gray-600">Upload your first document now.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;