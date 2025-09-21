import React from 'react';
import Header from './Header.jsx';
import Sidebar from './Sidebar.jsx';
import Footer from './Footer.jsx';

const Layout = ({ children, authenticated = false }) => {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header authenticated={authenticated} />
      
      <div className="flex-1 flex">
        {authenticated && <Sidebar />}
        
        <main className={`flex-1 ${authenticated ? 'lg:ml-64' : ''}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {children}
          </div>
        </main>
      </div>
      
      <Footer />
    </div>
  );
};

export default Layout;