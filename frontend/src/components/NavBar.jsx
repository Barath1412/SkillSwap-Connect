import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Plus, 
  User, 
  LogOut, 
  Menu, 
  X, 
  Bell, 
  MessageSquare, 
  Briefcase, 
  Users, 
  Shield,
  Repeat
} from 'lucide-react';
import Avatar from './ui/Avatar';
import Button from './ui/Button';
import { api } from '../lib/api';

export default function NavBar({ setView, currentView = 'home', isAuthed, token, onLogout, user }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);

  useEffect(() => {
    if (isAuthed && token) {
      fetchCounts();
    } else {
      setPendingCount(0);
      setUnreadMessagesCount(0);
    }
  }, [isAuthed, token, currentView]);

  const fetchCounts = async () => {
    try {
      const dealsRes = await api('/api/deals/pending-count', { token });
      setPendingCount(dealsRes.count || 0);

      const msgRes = await api('/api/messages/unread-count', { token });
      setUnreadMessagesCount(msgRes.count || 0);
    } catch {
      // Non-fatal if fails
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      if (setView) setView('browse', { q: searchQuery.trim() });
    } else {
      if (setView) setView('browse');
    }
  };

  const handleNav = (viewName, params) => {
    if (setView) setView(viewName, params);
    setIsMobileMenuOpen(false);
    setShowUserMenu(false);
  };

  const isActive = (viewName) => currentView === viewName;

  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo */}
          <div className="flex items-center">
            <button
              onClick={() => handleNav('home')}
              className="flex items-center space-x-2 focus:outline-none cursor-pointer"
            >
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-md">
                <span className="text-white font-bold text-lg">S</span>
              </div>
              <span className="text-2xl font-extrabold tracking-tight text-gray-900">
                SkillSwap <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Connect</span>
              </span>
            </button>
          </div>

          {/* Desktop Search Bar */}
          <div className="hidden md:flex flex-1 max-w-xl mx-8">
            <form onSubmit={handleSearch} className="w-full">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Search className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  placeholder="Search for skills, projects, or services..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50/50 pl-10 pr-24 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1/2 transform -translate-y-1/2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Search
                </button>
              </div>
            </form>
          </div>

          {/* Desktop Navigation (Auth Aware) */}
          <div className="hidden md:flex items-center space-x-2">
            {isAuthed ? (
              <>
                <button
                  onClick={() => handleNav('browse')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive('browse')
                      ? 'bg-blue-50 text-blue-600 font-bold'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <Search className="h-4 w-4" />
                  <span>Browse</span>
                </button>

                <button
                  onClick={() => handleNav('barter')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive('barter')
                      ? 'bg-blue-50 text-blue-600 font-bold'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <Users className="h-4 w-4" />
                  <span>Barter</span>
                </button>

                {/* Deals Button with Badge */}
                <button
                  onClick={() => handleNav('deals')}
                  className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all relative cursor-pointer ${
                    isActive('deals')
                      ? 'bg-blue-50 text-blue-600 font-bold'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <Repeat className="h-4 w-4" />
                  <span>Deals</span>
                  {pendingCount > 0 && (
                    <span className="bg-amber-500 text-white text-[10px] rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center font-bold">
                      {pendingCount}
                    </span>
                  )}
                </button>

                <Button
                  onClick={() => handleNav('new')}
                  size="sm"
                  variant="primary"
                  icon={Plus}
                >
                  Post Project
                </Button>

                {/* Messages Button with Unread Badge */}
                <button
                  onClick={() => handleNav('messages')}
                  className={`p-2 rounded-xl transition-all relative cursor-pointer ${
                    isActive('messages')
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                  title="Messages"
                >
                  <MessageSquare className="h-5 w-5" />
                  {unreadMessagesCount > 0 && (
                    <span className="absolute top-1 right-1 bg-red-500 text-white text-[10px] rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center font-bold animate-pulse">
                      {unreadMessagesCount}
                    </span>
                  )}
                </button>

                {/* User Dropdown */}
                <div className="relative ml-1">
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="flex items-center space-x-2 p-1.5 rounded-xl hover:bg-gray-100 transition-colors focus:outline-none cursor-pointer"
                  >
                    <Avatar name={user?.name} src={user?.avatar} size="md" status="online" />
                  </button>

                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 animate-fade-in">
                      <div className="px-4 py-3 border-b border-gray-100">
                        <div className="text-sm font-bold text-gray-900">{user?.name || 'User'}</div>
                        <div className="text-xs text-gray-500 truncate">{user?.email || 'user@example.com'}</div>
                      </div>

                      <div className="py-1">
                        <button
                          onClick={() => handleNav('dashboard')}
                          className={`w-full flex items-center space-x-3 px-4 py-2 text-sm text-left transition-colors cursor-pointer ${
                            isActive('dashboard') ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          <Briefcase className="h-4 w-4 text-gray-400" />
                          <span>Dashboard</span>
                        </button>

                        <button
                          onClick={() => handleNav('messages')}
                          className={`w-full flex items-center space-x-3 px-4 py-2 text-sm text-left transition-colors cursor-pointer ${
                            isActive('messages') ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          <MessageSquare className="h-4 w-4 text-gray-400" />
                          <span className="flex-1">Messages</span>
                          {unreadMessagesCount > 0 && (
                            <span className="bg-red-500 text-white text-[10px] rounded-full px-1.5 py-0.5 font-bold">
                              {unreadMessagesCount}
                            </span>
                          )}
                        </button>

                        <button
                          onClick={() => handleNav('deals')}
                          className={`w-full flex items-center space-x-3 px-4 py-2 text-sm text-left transition-colors cursor-pointer ${
                            isActive('deals') ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          <Repeat className="h-4 w-4 text-gray-400" />
                          <span className="flex-1">My Deals</span>
                          {pendingCount > 0 && (
                            <span className="bg-amber-500 text-white text-[10px] rounded-full px-1.5 py-0.5 font-bold">
                              {pendingCount}
                            </span>
                          )}
                        </button>

                        <button
                          onClick={() => handleNav('profile')}
                          className={`w-full flex items-center space-x-3 px-4 py-2 text-sm text-left transition-colors cursor-pointer ${
                            isActive('profile') ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          <User className="h-4 w-4 text-gray-400" />
                          <span>Profile</span>
                        </button>

                        {user?.role === 'admin' && (
                          <button
                            onClick={() => handleNav('admin')}
                            className={`w-full flex items-center space-x-3 px-4 py-2 text-sm text-left transition-colors cursor-pointer ${
                              isActive('admin') ? 'bg-purple-50 text-purple-600 font-semibold' : 'text-gray-700 hover:bg-purple-50'
                            }`}
                          >
                            <Shield className="h-4 w-4 text-purple-500" />
                            <span>Admin Panel</span>
                          </button>
                        )}
                      </div>

                      <div className="border-t border-gray-100 pt-1">
                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            onLogout?.();
                          }}
                          className="w-full flex items-center space-x-3 px-4 py-2 text-sm text-left text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <LogOut className="h-4 w-4 text-red-500" />
                          <span>Logout</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-3">
                <Button
                  variant="ghost"
                  onClick={() => handleNav('login')}
                  className={isActive('login') ? 'text-blue-600 bg-blue-50 font-semibold' : ''}
                >
                  Login
                </Button>
                <Button
                  variant="primary"
                  onClick={() => handleNav('register')}
                >
                  Get Started
                </Button>
              </div>
            )}
          </div>

          {/* Mobile Hamburger Button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-xl text-gray-600 hover:bg-gray-100 focus:outline-none"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-gray-100 py-4 space-y-3 animate-fade-in">
            {isAuthed ? (
              <>
                <div className="flex items-center space-x-3 px-2 pb-3 border-b border-gray-100">
                  <Avatar name={user?.name} src={user?.avatar} size="lg" />
                  <div>
                    <div className="font-bold text-gray-900 text-sm">{user?.name || 'User'}</div>
                    <div className="text-xs text-gray-500">{user?.email}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button
                    variant={isActive('browse') ? 'primary' : 'secondary'}
                    size="sm"
                    icon={Search}
                    onClick={() => handleNav('browse')}
                  >
                    Browse
                  </Button>
                  <Button
                    variant={isActive('messages') ? 'primary' : 'secondary'}
                    size="sm"
                    icon={MessageSquare}
                    onClick={() => handleNav('messages')}
                  >
                    Messages {unreadMessagesCount > 0 ? `(${unreadMessagesCount})` : ''}
                  </Button>
                  <Button
                    variant={isActive('deals') ? 'primary' : 'secondary'}
                    size="sm"
                    icon={Repeat}
                    onClick={() => handleNav('deals')}
                  >
                    Deals {pendingCount > 0 ? `(${pendingCount})` : ''}
                  </Button>
                  <Button
                    variant={isActive('profile') ? 'primary' : 'secondary'}
                    size="sm"
                    icon={User}
                    onClick={() => handleNav('profile')}
                  >
                    Profile
                  </Button>
                </div>

                <Button
                  variant="primary"
                  size="md"
                  icon={Plus}
                  className="w-full mt-2"
                  onClick={() => handleNav('new')}
                >
                  Post New Project
                </Button>

                <Button
                  variant="danger"
                  size="md"
                  icon={LogOut}
                  className="w-full mt-2"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onLogout?.();
                  }}
                >
                  Logout
                </Button>
              </>
            ) : (
              <div className="space-y-2 pt-2">
                <Button
                  variant="secondary"
                  size="md"
                  className="w-full"
                  onClick={() => handleNav('login')}
                >
                  Login
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  className="w-full"
                  onClick={() => handleNav('register')}
                >
                  Get Started
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
