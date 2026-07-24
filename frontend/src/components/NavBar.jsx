import React, { useState } from 'react'
import { Search, Plus, User, LogOut, Menu, X, Bell, MessageSquare, Settings, Briefcase, Star, Heart, Users, Shield } from 'lucide-react'

export default function NavBar({ setView, isAuthed, onLogout, user }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showUserMenu, setShowUserMenu] = useState(false)

  const handleSearch = (e) => {
    e.preventDefault()
    // TODO: Implement search functionality
    console.log('Searching for:', searchQuery)
  }

  return (
    <nav className="navbar">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo */}
          <div className="flex items-center">
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <span className="text-white font-bold text-lg">S</span>
              </div>
              <h1 
                className="navbar-brand text-2xl"
                onClick={() => setView('home')}
                role="button"
              >
                SkillSwap Connect
              </h1>
            </div>
          </div>

          {/* Desktop Search Bar */}
          <div className="hidden md:flex flex-1 max-w-2xl mx-8">
            <form onSubmit={handleSearch} className="w-full">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search for skills, projects, or services..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input-field pl-12 pr-4 py-3 text-lg"
                />
                <button 
                  type="submit"
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg transition-colors duration-200"
                >
                  <Search className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-3">
            {isAuthed ? (
              <>
                <button 
                  onClick={() => setView('barter')}
                  className="btn-outline flex items-center space-x-2 px-4 py-2"
                >
                  <Users className="h-4 w-4" />
                  <span className="font-medium">Barter</span>
                </button>
                
                <button 
                  onClick={() => setView('new')}
                  className="btn-primary flex items-center space-x-2 px-6 py-3"
                >
                  <Plus className="h-5 w-5" />
                  <span className="font-semibold">Post Project</span>
                </button>
                
                <button 
                  onClick={() => setView('messages')}
                  className="btn-ghost p-3 relative group"
                >
                  <MessageSquare className="h-6 w-6 text-gray-600 group-hover:text-blue-600 transition-colors" />
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-6 w-6 flex items-center justify-center font-semibold">3</span>
                </button>
                
                <button className="btn-ghost p-3 relative group">
                  <Bell className="h-6 w-6 text-gray-600 group-hover:text-blue-600 transition-colors" />
                  <span className="absolute -top-1 -right-1 bg-blue-500 text-white text-xs rounded-full h-6 w-6 flex items-center justify-center font-semibold">2</span>
                </button>

                {/* User Menu */}
                <div className="relative">
                  <button 
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="flex items-center space-x-3 p-2 rounded-xl hover:bg-gray-100 transition-colors duration-200"
                  >
                    <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                      <User className="h-5 w-5 text-white" />
                    </div>
                    <div className="text-left">
                      <div className="text-sm font-semibold text-gray-900">{user?.name || 'User'}</div>
                      <div className="text-xs text-gray-500">Level 5 Pro</div>
                    </div>
                  </button>

                  {/* User Dropdown */}
                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50">
                      <div className="px-4 py-3 border-b border-gray-100">
                        <div className="text-sm font-semibold text-gray-900">{user?.name || 'User'}</div>
                        <div className="text-xs text-gray-500">{user?.email || 'user@example.com'}</div>
                      </div>
                      
                      <div className="py-2">
                        <button 
                          onClick={() => setView('dashboard')}
                          className="w-full flex items-center space-x-3 px-4 py-2 text-left hover:bg-gray-50 transition-colors"
                        >
                          <Briefcase className="h-5 w-5 text-gray-400" />
                          <span className="text-sm text-gray-700">Dashboard</span>
                        </button>
                        <button 
                          onClick={() => setView('profile')}
                          className="w-full flex items-center space-x-3 px-4 py-2 text-left hover:bg-gray-50 transition-colors"
                        >
                          <User className="h-5 w-5 text-gray-400" />
                          <span className="text-sm text-gray-700">Profile</span>
                        </button>
                        <button className="w-full flex items-center space-x-3 px-4 py-2 text-left hover:bg-gray-50 transition-colors">
                          <Star className="h-5 w-5 text-gray-400" />
                          <span className="text-sm text-gray-700">Reviews</span>
                        </button>
                        <button className="w-full flex items-center space-x-3 px-4 py-2 text-left hover:bg-gray-50 transition-colors">
                          <Heart className="h-5 w-5 text-gray-400" />
                          <span className="text-sm text-gray-700">Saved</span>
                        </button>
                        <button className="w-full flex items-center space-x-3 px-4 py-2 text-left hover:bg-gray-50 transition-colors">
                          <Settings className="h-5 w-5 text-gray-400" />
                          <span className="text-sm text-gray-700">Settings</span>
                        </button>
                        {user?.role === 'admin' && (
                          <button 
                            onClick={() => setView('admin')}
                            className="w-full flex items-center space-x-3 px-4 py-2 text-left hover:bg-purple-50 transition-colors"
                          >
                            <Shield className="h-5 w-5 text-purple-400" />
                            <span className="text-sm text-gray-700">Admin Panel</span>
                          </button>
                        )}
                      </div>
                      
                      <div className="border-t border-gray-100 py-2">
                        <button 
                          onClick={onLogout}
                          className="w-full flex items-center space-x-3 px-4 py-2 text-left hover:bg-red-50 transition-colors"
                        >
                          <LogOut className="h-5 w-5 text-red-400" />
                          <span className="text-sm text-red-600">Logout</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-4">
                <button 
                  onClick={() => setView('login')}
                  className="btn-ghost px-6 py-3"
                >
                  Login
                </button>
                <button 
                  onClick={() => setView('register')}
                  className="btn-primary px-6 py-3"
                >
                  Get Started
                </button>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="btn-ghost p-3"
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden pb-4">
          <form onSubmit={handleSearch}>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search skills, projects, or services..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-field pl-12 pr-4 py-3"
              />
            </div>
          </form>
        </div>

        {/* Mobile Navigation Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 pt-6 pb-6">
            <div className="space-y-4">
              {isAuthed ? (
                <>
                  <button 
                    onClick={() => {
                      setView('new')
                      setIsMobileMenuOpen(false)
                    }}
                    className="btn-primary w-full flex items-center justify-center space-x-3 py-4"
                  >
                    <Plus className="h-5 w-5" />
                    <span className="font-semibold">Post New Project</span>
                  </button>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => {
                        setView('messages')
                        setIsMobileMenuOpen(false)
                      }}
                      className="btn-outline flex items-center justify-center space-x-2 py-3"
                    >
                      <MessageSquare className="h-5 w-5" />
                      <span>Messages</span>
                    </button>
                    <button className="btn-outline flex items-center justify-center space-x-2 py-3">
                      <Bell className="h-5 w-5" />
                      <span>Alerts</span>
                    </button>
                  </div>
                  
                  <div className="bg-gray-50 rounded-2xl p-4">
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                        <User className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900">{user?.name || 'User'}</div>
                        <div className="text-sm text-gray-500">Level 5 Pro</div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2">
                      <button 
                        onClick={() => setView('dashboard')}
                        className="btn-ghost flex items-center space-x-2 py-2"
                      >
                        <Briefcase className="h-4 w-4" />
                        <span className="text-sm">Dashboard</span>
                      </button>
                      <button 
                        onClick={() => setView('profile')}
                        className="btn-ghost flex items-center space-x-2 py-2"
                      >
                        <User className="h-4 w-4" />
                        <span className="text-sm">Profile</span>
                      </button>
                      <button className="btn-ghost flex items-center space-x-2 py-2">
                        <Star className="h-4 w-4" />
                        <span className="text-sm">Reviews</span>
                      </button>
                      <button className="btn-ghost flex items-center space-x-2 py-2">
                        <Settings className="h-4 w-4" />
                        <span className="text-sm">Settings</span>
                      </button>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => {
                      onLogout()
                      setIsMobileMenuOpen(false)
                    }}
                    className="btn-outline w-full flex items-center justify-center space-x-2 py-3 text-red-600 border-red-200 hover:bg-red-50"
                  >
                    <LogOut className="h-5 w-5" />
                    <span>Logout</span>
                  </button>
                </>
              ) : (
                <div className="space-y-3">
                  <button 
                    onClick={() => {
                      setView('login')
                      setIsMobileMenuOpen(false)
                    }}
                    className="btn-outline w-full py-4"
                  >
                    Login
                  </button>
                  <button 
                    onClick={() => {
                      setView('register')
                      setIsMobileMenuOpen(false)
                    }}
                    className="btn-primary w-full py-4"
                  >
                    Get Started
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}
