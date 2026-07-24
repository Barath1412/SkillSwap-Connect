import React, { useEffect, useState } from 'react'
import Home from './pages/Home.jsx'
import Browse from './pages/Browse.jsx'
import ListingDetail from './pages/ListingDetail.jsx'
import Deals from './pages/Deals.jsx'
import UserProfile from './pages/UserProfile.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import NewListing from './pages/NewListing.jsx'
import Profile from './pages/Profile.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Messages from './pages/Messages.jsx'
import Payment from './pages/Payment.jsx'
import Barter from './pages/Barter.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import Layout from './components/Layout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { ToastProvider } from './components/ui/ToastContext.jsx'
import { setUnauthorizedListener, api } from './lib/api.js'

export default function App() {
  const [view, setView] = useState('home')
  const [selectedListingId, setSelectedListingId] = useState(null)
  const [targetUserId, setTargetUserId] = useState(null)
  const [selectedConversation, setSelectedConversation] = useState(null)
  const [browseParams, setBrowseParams] = useState({ q: '', category: 'all' })

  const [token, setToken] = useState(localStorage.getItem('token') || '')
  const [user, setUser] = useState(null)

  useEffect(() => {
    setUnauthorizedListener(() => {
      setToken('')
      localStorage.removeItem('token')
      setUser(null)
      setView('login')
    })
  }, [])

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token)
      fetchUserData()
    } else {
      localStorage.removeItem('token')
      setUser(null)
    }
  }, [token])

  const fetchUserData = async () => {
    try {
      const data = await api('/api/auth/me', { token })
      // Normalize Mongoose _id to id for frontend consistency
      setUser({
        ...data,
        id: data._id || data.id
      })
    } catch (err) {
      console.error('Failed to fetch user — logging out:', err)
      setToken('')
      localStorage.removeItem('token')
      setUser(null)
    }
  }

  const handleNavigate = (targetView, params = {}) => {
    if (params.id) {
      setSelectedListingId(params.id)
    }
    if (params.userId) {
      setTargetUserId(params.userId)
    }
    if (params.q !== undefined || params.category !== undefined) {
      setBrowseParams(prev => ({
        ...prev,
        q: params.q !== undefined ? params.q : prev.q,
        category: params.category !== undefined ? params.category : prev.category
      }))
    }
    setView(targetView)
  }

  const handleLogin = (newToken) => {
    setToken(newToken)
    setView('home')
  }

  const isAuthed = !!token

  const renderView = () => {
    switch (view) {
      case 'home':
        return (
          <Home
            setView={handleNavigate}
            setSelectedListingId={setSelectedListingId}
            token={token}
            user={user}
          />
        )
      case 'browse':
        return (
          <Browse
            setView={handleNavigate}
            setSelectedListingId={setSelectedListingId}
            initialQuery={browseParams.q}
            initialCategory={browseParams.category}
          />
        )
      case 'listing-detail':
        return (
          <ListingDetail
            listingId={selectedListingId}
            token={token}
            user={user}
            setView={handleNavigate}
            setSelectedConversation={setSelectedConversation}
          />
        )
      case 'deals':
        return (
          <ProtectedRoute isAuthed={isAuthed} setView={handleNavigate} message="Please log in to manage your proposals and deals.">
            <Deals
              token={token}
              user={user}
              setView={handleNavigate}
              setSelectedConversation={setSelectedConversation}
            />
          </ProtectedRoute>
        )
      case 'user-profile':
        return (
          <UserProfile
            userId={targetUserId}
            token={token}
            user={user}
            setView={handleNavigate}
            setSelectedListingId={setSelectedListingId}
          />
        )
      case 'login':
        return <Login onLogin={handleLogin} />
      case 'register':
        return <Register onRegister={handleLogin} />
      case 'profile':
        return (
          <ProtectedRoute isAuthed={isAuthed} setView={handleNavigate} message="Please log in to view and edit your profile.">
            <Profile token={token} user={user} setView={handleNavigate} />
          </ProtectedRoute>
        )
      case 'dashboard':
        return (
          <ProtectedRoute isAuthed={isAuthed} setView={handleNavigate} message="Please log in to view your dashboard.">
            <Dashboard token={token} user={user} setView={handleNavigate} />
          </ProtectedRoute>
        )
      case 'new':
        return (
          <ProtectedRoute isAuthed={isAuthed} setView={handleNavigate} message="Please log in to post a new project or listing.">
            <NewListing token={token} setView={handleNavigate} />
          </ProtectedRoute>
        )
      case 'messages':
        return (
          <ProtectedRoute isAuthed={isAuthed} setView={handleNavigate} message="Please log in to view your messages.">
            <Messages token={token} user={user} setView={handleNavigate} initialConversation={selectedConversation} />
          </ProtectedRoute>
        )
      case 'payment':
        return (
          <ProtectedRoute isAuthed={isAuthed} setView={handleNavigate} message="Please log in to view payment escrow.">
            <Payment token={token} dealId={window.dealId} setView={handleNavigate} />
          </ProtectedRoute>
        )
      case 'barter':
        return (
          <ProtectedRoute isAuthed={isAuthed} setView={handleNavigate} message="Please log in to access skill barter matching.">
            <Barter token={token} user={user} setView={handleNavigate} />
          </ProtectedRoute>
        )
      case 'admin':
        return (
          <ProtectedRoute isAuthed={isAuthed} setView={handleNavigate} message="Please log in as an administrator.">
            <AdminDashboard token={token} setView={handleNavigate} />
          </ProtectedRoute>
        )
      default:
        return (
          <Home
            setView={handleNavigate}
            setSelectedListingId={setSelectedListingId}
            token={token}
            user={user}
          />
        )
    }
  }

  return (
    <ToastProvider>
      <ErrorBoundary>
        <Layout
          setView={handleNavigate}
          currentView={view}
          isAuthed={isAuthed}
          token={token}
          onLogout={() => {
            setToken('')
            localStorage.removeItem('token')
            handleNavigate('home')
          }}
          user={user}
        >
          {renderView()}
        </Layout>
      </ErrorBoundary>
    </ToastProvider>
  )
}
