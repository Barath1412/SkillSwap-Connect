import React from 'react';
import { Outlet } from 'react-router-dom';
import NavBar from './NavBar';
import Footer from './Footer';

export default function Layout({
  setView,
  currentView = 'home',
  isAuthed = false,
  token,
  onLogout,
  user,
  children
}) {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50 text-gray-900 font-sans antialiased">
      <NavBar
        setView={setView}
        currentView={currentView}
        isAuthed={isAuthed}
        token={token}
        onLogout={onLogout}
        user={user}
      />
      <main className="flex-1">
        {children || <Outlet />}
      </main>
      <Footer setView={setView} />
    </div>
  );
}
