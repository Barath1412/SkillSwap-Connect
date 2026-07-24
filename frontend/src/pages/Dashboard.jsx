import React, { useState, useEffect } from 'react'
import { 
  Briefcase, 
  DollarSign, 
  Users, 
  Star, 
  TrendingUp, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  Plus,
  Eye,
  Edit,
  MoreVertical,
  MessageSquare,
  Calendar,
  Target,
  Award
} from 'lucide-react'
import { api } from '../lib/api'

export default function Dashboard({ token, user, setView }) {
  const [activeTab, setActiveTab] = useState('overview')
  const [stats, setStats] = useState({
    totalEarnings: 0,
    activeProjects: 0,
    completedProjects: 0,
    totalReviews: 0,
    rating: 0
  })
  const [recentListings, setRecentListings] = useState([])
  const [recentDeals, setRecentDeals] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) {
      loadDashboardData()
    }
  }, [user])

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      const [statsData, listingsData, dealsData] = await Promise.all([
        api('/api/users/dashboard/stats', { token }),
        api('/api/users/listings?limit=5', { token }),
        api('/api/users/deals?limit=5', { token })
      ])
      
      setStats(statsData)
      setRecentListings(listingsData)
      setRecentDeals(dealsData)
    } catch (error) {
      console.error('Failed to load dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status) => {
    const badges = {
      active: { class: 'badge-success', text: 'Active' },
      pending: { class: 'badge-warning', text: 'Pending' },
      completed: { class: 'badge-primary', text: 'Completed' },
      cancelled: { class: 'badge-danger', text: 'Cancelled' },
      in_progress: { class: 'badge-indigo', text: 'In Progress' }
    }
    return badges[status] || badges.pending
  }

  const tabs = [
    { id: 'overview', name: 'Overview', icon: Target },
    { id: 'listings', name: 'My Listings', icon: Briefcase },
    { id: 'deals', name: 'Projects', icon: Users },
    { id: 'analytics', name: 'Analytics', icon: TrendingUp }
  ]

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
              <p className="text-gray-600">Welcome back, {user?.name}! Here's what's happening with your account.</p>
            </div>
            <div className="flex items-center space-x-4 mt-6 md:mt-0">
              <button 
                onClick={() => setView('new')}
                className="btn-primary flex items-center space-x-2"
              >
                <Plus className="h-4 w-4" />
                <span>New Listing</span>
              </button>
              <button className="btn-outline flex items-center space-x-2">
                <Eye className="h-4 w-4" />
                <span>View Profile</span>
              </button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <div className="stats-card">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-green-600" />
              </div>
              <span className="text-sm text-green-600 font-semibold">+12%</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">${stats.totalEarnings}</div>
            <div className="text-sm text-gray-600">Total Earnings</div>
          </div>

          <div className="stats-card">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
              <span className="text-sm text-blue-600 font-semibold">+3</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">{stats.activeProjects}</div>
            <div className="text-sm text-gray-600">Active Projects</div>
          </div>

          <div className="stats-card">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-purple-600" />
              </div>
              <span className="text-sm text-purple-600 font-semibold">+5</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">{stats.completedProjects}</div>
            <div className="text-sm text-gray-600">Completed</div>
          </div>

          <div className="stats-card">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                <Star className="h-6 w-6 text-yellow-600" />
              </div>
              <span className="text-sm text-yellow-600 font-semibold">+0.2</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">{stats.rating}/5</div>
            <div className="text-sm text-gray-600">Rating</div>
          </div>

          <div className="stats-card">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
                <MessageSquare className="h-6 w-6 text-indigo-600" />
              </div>
              <span className="text-sm text-indigo-600 font-semibold">+8</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">{stats.totalReviews}</div>
            <div className="text-sm text-gray-600">Reviews</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-2xl shadow-lg mb-8">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-8">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-6 px-1 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <tab.icon className="h-5 w-5" />
                    <span>{tab.name}</span>
                  </div>
                </button>
              ))}
            </nav>
          </div>

          <div className="p-8">
            {activeTab === 'overview' && (
              <div className="space-y-8">
                {/* Recent Activity */}
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-6">Recent Activity</h3>
                  <div className="space-y-4">
                    {recentDeals.slice(0, 5).map(deal => (
                      <div key={deal._id} className="flex items-center space-x-4 p-4 bg-gray-50 rounded-xl">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <Users className="h-5 w-5 text-blue-600" />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900">{deal.title}</p>
                          <p className="text-sm text-gray-600">
                            {deal.status === 'completed' ? 'Project completed' : 
                             deal.status === 'in_progress' ? 'Project in progress' :
                             'New project started'}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className={`badge ${getStatusBadge(deal.status).class}`}>
                            {getStatusBadge(deal.status).text}
                          </span>
                          <p className="text-sm text-gray-500 mt-1">
                            {new Date(deal.updatedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Actions */}
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-6">Quick Actions</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <button className="card-hover text-left">
                      <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mb-4">
                        <Plus className="h-6 w-6 text-blue-600" />
                      </div>
                      <h4 className="text-lg font-semibold text-gray-900 mb-2">Create New Listing</h4>
                      <p className="text-gray-600">Post a new service or project to start earning</p>
                    </button>

                    <button className="card-hover text-left">
                      <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mb-4">
                        <MessageSquare className="h-6 w-6 text-green-600" />
                      </div>
                      <h4 className="text-lg font-semibold text-gray-900 mb-2">View Messages</h4>
                      <p className="text-gray-600">Check your conversations with clients</p>
                    </button>

                    <button className="card-hover text-left">
                      <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mb-4">
                        <TrendingUp className="h-6 w-6 text-purple-600" />
                      </div>
                      <h4 className="text-lg font-semibold text-gray-900 mb-2">View Analytics</h4>
                      <p className="text-gray-600">Track your performance and earnings</p>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'listings' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-bold text-gray-900">My Listings</h3>
                  <button 
                    onClick={() => setView('new')}
                    className="btn-primary flex items-center space-x-2"
                  >
                    <Plus className="h-4 w-4" />
                    <span>New Listing</span>
                  </button>
                </div>

                {recentListings.length > 0 ? (
                  <div className="space-y-4">
                    {recentListings.map(listing => (
                      <div key={listing._id} className="border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h4 className="text-lg font-semibold text-gray-900">{listing.title}</h4>
                            <p className="text-gray-600 mt-1">{listing.description}</p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className={`badge ${getStatusBadge(listing.status).class}`}>
                              {getStatusBadge(listing.status).text}
                            </span>
                            <button className="btn-ghost p-2">
                              <MoreVertical className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                        
                        <div className="flex justify-between items-center">
                          <div className="flex items-center space-x-6 text-sm text-gray-600">
                            <div className="flex items-center space-x-1">
                              <Eye className="h-4 w-4" />
                              <span>{listing.views || 0} views</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Users className="h-4 w-4" />
                              <span>{listing.orders || 0} orders</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Star className="h-4 w-4" />
                              <span>{listing.likes || 0} likes</span>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-3">
                            <button className="btn-outline flex items-center space-x-2">
                              <Edit className="h-4 w-4" />
                              <span>Edit</span>
                            </button>
                            <button className="btn-primary flex items-center space-x-2">
                              <Eye className="h-4 w-4" />
                              <span>View</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Briefcase className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No listings yet</h3>
                    <p className="text-gray-600 mb-6">Create your first listing to start earning</p>
                    <button 
                      onClick={() => setView('new')}
                      className="btn-primary"
                    >
                      Create Your First Listing
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'deals' && (
              <div className="space-y-6">
                <h3 className="text-xl font-bold text-gray-900">Recent Projects</h3>
                
                {recentDeals.length > 0 ? (
                  <div className="space-y-4">
                    {recentDeals.map(deal => (
                      <div key={deal._id} className="border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h4 className="text-lg font-semibold text-gray-900">{deal.title}</h4>
                            <p className="text-gray-600 mt-1">{deal.description}</p>
                          </div>
                          <span className={`badge ${getStatusBadge(deal.status).class}`}>
                            {getStatusBadge(deal.status).text}
                          </span>
                        </div>
                        
                        <div className="flex justify-between items-center">
                          <div className="flex items-center space-x-6 text-sm text-gray-600">
                            <div className="flex items-center space-x-1">
                              <Calendar className="h-4 w-4" />
                              <span>Due: {new Date(deal.dueDate).toLocaleDateString()}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <DollarSign className="h-4 w-4" />
                              <span>${deal.amount}</span>
                            </div>
                          </div>
                          
                          <button className="btn-outline flex items-center space-x-2">
                            <MessageSquare className="h-4 w-4" />
                            <span>Message</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No projects yet</h3>
                    <p className="text-gray-600 mb-6">Projects will appear here once you start working with clients</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'analytics' && (
              <div className="space-y-8">
                <h3 className="text-xl font-bold text-gray-900">Performance Analytics</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="card">
                    <h4 className="text-lg font-semibold text-gray-900 mb-4">Earnings Trend</h4>
                    <div className="h-64 bg-gray-100 rounded-lg flex items-center justify-center">
                      <p className="text-gray-500">Chart will be implemented here</p>
                    </div>
                  </div>
                  
                  <div className="card">
                    <h4 className="text-lg font-semibold text-gray-900 mb-4">Project Completion</h4>
                    <div className="h-64 bg-gray-100 rounded-lg flex items-center justify-center">
                      <p className="text-gray-500">Chart will be implemented here</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
