import React, { useEffect, useState } from 'react'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import NewListing from './pages/NewListing.jsx'
import Profile from './pages/Profile.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Messages from './pages/Messages.jsx'
import Payment from './pages/Payment.jsx'
import Barter from './pages/Barter.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import NavBar from './components/NavBar.jsx'

export default function App() {
  const [view, setView] = useState('home')
  const [token, setToken] = useState(localStorage.getItem('token') || '')
  const [user, setUser] = useState(null)

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token)
      fetchUserData()
    } else {
      localStorage.removeItem('token')
      setUser(null)
    }
  },[token])

  const fetchUserData = async () => {
    try {
      // TODO: Implement user data fetching from API
      // For now, set a mock user
      setUser({ 
        name: 'Test User', 
        email: 'test@example.com',
        id: '1',
        role: 'admin',
        isVerified: true,
        rating: 4.9,
        reviewCount: 127,
        earnings: 2500,
        skillCredits: 150
      })
    } catch (error) {
      console.error('Failed to fetch user data:', error)
    }
  }

  const isAuthed = !!token

  const renderView = () => {
    switch (view) {
      case 'home':
        return <Home token={token} user={user} />
      case 'login':
        return <Login onLogin={setToken} />
      case 'register':
        return <Register onRegister={setToken} />
      case 'profile':
        return isAuthed ? <Profile token={token} user={user} setView={setView} /> : (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Authentication Required</h2>
              <p className="text-gray-600 mb-6">Please login to view your profile.</p>
              <button 
                onClick={() => setView('login')}
                className="btn-primary"
              >
                Login Now
              </button>
            </div>
          </div>
        )
      case 'dashboard':
        return isAuthed ? <Dashboard token={token} user={user} setView={setView} /> : (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Authentication Required</h2>
              <p className="text-gray-600 mb-6">Please login to view your dashboard.</p>
              <button 
                onClick={() => setView('login')}
                className="btn-primary"
              >
                Login Now
              </button>
            </div>
          </div>
        )
      case 'new':
        return isAuthed ? <NewListing token={token} /> : (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Authentication Required</h2>
              <p className="text-gray-600 mb-6">Please login to create a listing.</p>
              <button 
                onClick={() => setView('login')}
                className="btn-primary"
              >
                Login Now
              </button>
            </div>
          </div>
        )
      case 'messages':
        return isAuthed ? <Messages token={token} user={user} /> : (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Authentication Required</h2>
              <p className="text-gray-600 mb-6">Please login to view your messages.</p>
              <button 
                onClick={() => setView('login')}
                className="btn-primary"
              >
                Login Now
              </button>
            </div>
          </div>
        )
      case 'payment':
        return isAuthed ? <Payment token={token} dealId={window.dealId} onPaymentComplete={() => setView('dashboard')} /> : (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Authentication Required</h2>
              <p className="text-gray-600 mb-6">Please login to make a payment.</p>
              <button 
                onClick={() => setView('login')}
                className="btn-primary"
              >
                Login Now
              </button>
            </div>
          </div>
        )
      case 'barter':
        return isAuthed ? <Barter token={token} user={user} /> : (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Authentication Required</h2>
              <p className="text-gray-600 mb-6">Please login to access skill barter.</p>
              <button 
                onClick={() => setView('login')}
                className="btn-primary"
              >
                Login Now
              </button>
            </div>
          </div>
        )
      case 'admin':
        return isAuthed ? <AdminDashboard token={token} /> : (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Authentication Required</h2>
              <p className="text-gray-600 mb-6">Please login to access admin panel.</p>
              <button 
                onClick={() => setView('login')}
                className="btn-primary"
              >
                Login Now
              </button>
            </div>
          </div>
        )
      default:
        return <Home token={token} user={user} />
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <NavBar setView={setView} isAuthed={isAuthed} onLogout={() => setToken('')} user={user} />
      {renderView()}
    </div>
  )
}
