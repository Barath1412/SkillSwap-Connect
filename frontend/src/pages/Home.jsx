import React, { useEffect, useState } from 'react'
import { Search, Filter, Star, Clock, DollarSign, Users, ArrowRight, Sparkles, TrendingUp, Award, Zap, Heart, Eye } from 'lucide-react'
import { api } from '../lib/api'

export default function Home({ token, user }) {
  const [items, setItems] = useState([])
  const [featuredItems, setFeaturedItems] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedType, setSelectedType] = useState('all')
  const [loading, setLoading] = useState(true)
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    load()
  }, [])

  async function load(query = '', category = 'all', type = 'all') {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (query) params.append('q', query)
      if (category !== 'all') params.append('category', category)
      if (type !== 'all') params.append('type', type)
      
      const qs = params.toString() ? `?${params.toString()}` : ''
      const data = await api(`/api/listings${qs}`)
      setItems(data)
      
      // Load featured items
      const featured = await api('/api/listings?featured=true')
      setFeaturedItems(featured)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (e) => {
    e.preventDefault()
    load(searchQuery, selectedCategory, selectedType)
  }

  const categories = [
    { id: 'all', name: 'All Categories', icon: '🔍', color: 'bg-gray-100 text-gray-600' },
    { id: 'design', name: 'Design & Creative', icon: '🎨', color: 'bg-pink-100 text-pink-600' },
    { id: 'development', name: 'Development', icon: '💻', color: 'bg-blue-100 text-blue-600' },
    { id: 'marketing', name: 'Marketing', icon: '📈', color: 'bg-green-100 text-green-600' },
    { id: 'writing', name: 'Writing & Translation', icon: '✍️', color: 'bg-purple-100 text-purple-600' },
    { id: 'business', name: 'Business', icon: '💼', color: 'bg-yellow-100 text-yellow-600' },
    { id: 'other', name: 'Other', icon: '🔧', color: 'bg-indigo-100 text-indigo-600' }
  ]

  const getTypeBadge = (type) => {
    const badges = {
      paid: { class: 'badge-primary', text: '💰 Paid', icon: DollarSign },
      barter: { class: 'badge-success', text: '🤝 Barter', icon: Users },
      credit: { class: 'badge-warning', text: '⭐ Credit', icon: Star }
    }
    return badges[type] || badges.paid
  }

  const getSkillsDisplay = (skills) => {
    if (!skills || skills.length === 0) return 'No skills specified'
    return skills.slice(0, 3).join(', ') + (skills.length > 3 ? '...' : '')
  }

  const getPricingDisplay = (listing) => {
    if (listing.type === 'paid' && listing.pricing) {
      const prices = [listing.pricing.basic?.price, listing.pricing.standard?.price, listing.pricing.premium?.price].filter(Boolean)
      if (prices.length > 0) {
        const min = Math.min(...prices)
        const max = Math.max(...prices)
        return min === max ? `$${min}` : `$${min} - $${max}`
      }
    }
    if (listing.type === 'paid' && listing.price > 0) {
      return `$${listing.price}`
    }
    if (listing.type === 'barter') {
      return 'Skill Exchange'
    }
    if (listing.type === 'credit') {
      return 'Credit Points'
    }
    return 'Contact for Price'
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="hero-section relative">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <div className="mb-6">
              <span className="inline-flex items-center px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm text-white text-sm font-medium mb-4">
                <Sparkles className="h-4 w-4 mr-2" />
                Join 10,000+ skilled professionals
              </span>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold mb-8 leading-tight">
              Connect, Collaborate, 
              <span className="block bg-gradient-to-r from-yellow-300 to-orange-300 bg-clip-text text-transparent">
                Create Together
              </span>
            </h1>
            
            <p className="text-xl md:text-2xl mb-12 text-blue-100 max-w-4xl mx-auto leading-relaxed">
              The ultimate platform for freelancing and skill bartering. 
              Get paid for your expertise, trade skills for what you need, or build lasting professional relationships.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-6 justify-center mb-16">
              <button className="btn-primary bg-white text-blue-600 hover:bg-gray-100 px-10 py-4 text-lg font-semibold shadow-xl">
                <TrendingUp className="h-5 w-5 mr-2" />
                Start Earning Today
              </button>
              <button className="btn-outline border-2 border-white text-white hover:bg-white hover:text-blue-600 px-10 py-4 text-lg font-semibold">
                <Eye className="h-5 w-5 mr-2" />
                Browse Services
              </button>
            </div>

            {/* Trust Indicators */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-white mb-2">10K+</div>
                <div className="text-blue-200 text-sm">Active Users</div>
              </div>
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-white mb-2">5K+</div>
                <div className="text-blue-200 text-sm">Projects Completed</div>
              </div>
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-white mb-2">$2M+</div>
                <div className="text-blue-200 text-sm">Total Earnings</div>
              </div>
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-white mb-2">4.9★</div>
                <div className="text-blue-200 text-sm">Average Rating</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filter Section */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <form onSubmit={handleSearch} className="space-y-6">
            {/* Main Search Bar */}
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1 relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Search className="h-6 w-6 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search for skills, projects, or services..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input-field pl-14 pr-4 py-4 text-lg"
                />
              </div>
              
              <button type="submit" className="btn-primary px-8 py-4 text-lg">
                <Search className="h-5 w-5 mr-2" />
                Search
              </button>
              
              <button 
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className="btn-outline px-6 py-4"
              >
                <Filter className="h-5 w-5 mr-2" />
                Filters
              </button>
            </div>

            {/* Advanced Filters */}
            {showFilters && (
              <div className="bg-gray-50 rounded-2xl p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Category Filter */}
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="select-field"
                    >
                      {categories.map(cat => (
                        <option key={cat.id} value={cat.id}>
                          {cat.icon} {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Type Filter */}
                  <div className="form-group">
                    <label className="form-label">Service Type</label>
                    <select
                      value={selectedType}
                      onChange={(e) => setSelectedType(e.target.value)}
                      className="select-field"
                    >
                      <option value="all">All Types</option>
                      <option value="paid">💰 Paid Services</option>
                      <option value="barter">🤝 Skill Barter</option>
                      <option value="credit">⭐ Credit Exchange</option>
                    </select>
                  </div>

                  {/* Price Range */}
                  <div className="form-group">
                    <label className="form-label">Price Range</label>
                    <select className="select-field">
                      <option value="">Any Price</option>
                      <option value="0-50">$0 - $50</option>
                      <option value="50-200">$50 - $200</option>
                      <option value="200-500">$200 - $500</option>
                      <option value="500+">$500+</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </form>
        </div>
      </div>

      {/* Categories Section */}
      <div className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Explore by Category
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Find the perfect service or showcase your skills across different categories
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            {categories.slice(1).map(category => (
              <button
                key={category.id}
                onClick={() => {
                  setSelectedCategory(category.id)
                  load(searchQuery, category.id, selectedType)
                }}
                className={`p-6 rounded-2xl text-center transition-all duration-300 hover:scale-105 ${
                  selectedCategory === category.id 
                    ? category.color + ' shadow-lg' 
                    : 'bg-gray-50 hover:bg-gray-100'
                }`}
              >
                <div className="text-4xl mb-3">{category.icon}</div>
                <div className="text-sm font-semibold">{category.name}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Featured Listings */}
      {featuredItems.length > 0 && (
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center mb-12">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                  Featured Services
                </h2>
                <p className="text-xl text-gray-600">
                  Handpicked high-quality services from our top-rated professionals
                </p>
              </div>
              <button className="btn-outline flex items-center space-x-2">
                <span>View All Featured</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {featuredItems.slice(0, 3).map(listing => (
                <div key={listing._id} className="listing-card relative">
                  <div className="absolute top-4 right-4">
                    <span className="badge-warning flex items-center space-x-1">
                      <Award className="h-3 w-3" />
                      <span>Featured</span>
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                      {listing.title}
                    </h3>
                    <span className={`badge ${getTypeBadge(listing.type).class}`}>
                      {getTypeBadge(listing.type).text}
                    </span>
                  </div>
                  
                  <p className="text-gray-600 mb-6 line-clamp-3">
                    {listing.description}
                  </p>

                  <div className="space-y-3 mb-6">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-gray-700">Skills Offered:</span>
                      <span className="text-sm text-gray-600">{getSkillsDisplay(listing.skillsOffered)}</span>
                    </div>
                    {listing.skillsWanted && listing.skillsWanted.length > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-gray-700">Skills Wanted:</span>
                        <span className="text-sm text-gray-600">{getSkillsDisplay(listing.skillsWanted)}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                        <Users className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900">{listing.owner?.name || 'Unknown'}</div>
                        <div className="flex items-center text-sm text-gray-500">
                          <Star className="h-4 w-4 text-yellow-400 mr-1" />
                          <span>4.9 (127 reviews)</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className="text-2xl font-bold text-green-600">
                        {getPricingDisplay(listing)}
                      </div>
                      <div className="flex items-center text-sm text-gray-500">
                        <Clock className="h-4 w-4 mr-1" />
                        <span>3 days delivery</span>
                      </div>
                    </div>
                  </div>

                  <button className="btn-primary w-full">
                    View Details
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Listings Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex justify-between items-center mb-12">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              All Services
            </h2>
            <p className="text-xl text-gray-600">
              Discover amazing services from talented professionals around the world
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <button className="btn-ghost flex items-center space-x-2">
              <Heart className="h-5 w-5" />
              <span>Save Search</span>
            </button>
            <button className="btn-outline flex items-center space-x-2">
              <span>View All</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="listing-card animate-pulse">
                <div className="h-6 bg-gray-200 rounded w-3/4 mb-4"></div>
                <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-2/3 mb-6"></div>
                <div className="flex justify-between items-center mb-4">
                  <div className="h-8 bg-gray-200 rounded-full w-8"></div>
                  <div className="h-6 bg-gray-200 rounded w-20"></div>
                </div>
                <div className="h-12 bg-gray-200 rounded w-full"></div>
              </div>
            ))}
          </div>
        ) : items.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {items.map(listing => (
              <div key={listing._id} className="listing-card group">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                    {listing.title}
                  </h3>
                  <span className={`badge ${getTypeBadge(listing.type).class}`}>
                    {getTypeBadge(listing.type).text}
                  </span>
                </div>
                
                <p className="text-gray-600 mb-6 line-clamp-3">
                  {listing.description}
                </p>

                <div className="space-y-3 mb-6">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-gray-700">Skills Offered:</span>
                    <span className="text-sm text-gray-600">{getSkillsDisplay(listing.skillsOffered)}</span>
                  </div>
                  {listing.skillsWanted && listing.skillsWanted.length > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-gray-700">Skills Wanted:</span>
                      <span className="text-sm text-gray-600">{getSkillsDisplay(listing.skillsWanted)}</span>
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                      <Users className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <div className="font-semibold text-gray-900">{listing.owner?.name || 'Unknown'}</div>
                      <div className="flex items-center text-sm text-gray-500">
                        <Star className="h-4 w-4 text-yellow-400 mr-1" />
                        <span>4.9 (127 reviews)</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-2xl font-bold text-green-600">
                      {getPricingDisplay(listing)}
                    </div>
                    <div className="flex items-center text-sm text-gray-500">
                      <Clock className="h-4 w-4 mr-1" />
                      <span>3 days delivery</span>
                    </div>
                  </div>
                </div>

                <button className="btn-primary w-full opacity-0 group-hover:opacity-100 transition-opacity">
                  View Details
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="w-32 h-32 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-8">
              <Search className="h-16 w-16 text-gray-400" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">No listings found</h3>
            <p className="text-xl text-gray-600 mb-8 max-w-md mx-auto">
              We couldn't find any services matching your criteria. Try adjusting your search or browse all categories.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button 
                onClick={() => {
                  setSearchQuery('')
                  setSelectedCategory('all')
                  setSelectedType('all')
                  load()
                }}
                className="btn-primary"
              >
                View All Listings
              </button>
              <button className="btn-outline">
                Clear Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CTA Section */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Ready to Get Started?
          </h2>
          <p className="text-xl text-blue-100 mb-12 max-w-3xl mx-auto">
            Join thousands of professionals who are already earning and learning on SkillSwap Connect
          </p>
          <div className="flex flex-col sm:flex-row gap-6 justify-center">
            <button className="btn-primary bg-white text-blue-600 hover:bg-gray-100 px-10 py-4 text-lg font-semibold shadow-xl">
              <Zap className="h-5 w-5 mr-2" />
              Start Your Journey
            </button>
            <button className="btn-outline border-2 border-white text-white hover:bg-white hover:text-blue-600 px-10 py-4 text-lg font-semibold">
              <Users className="h-5 w-5 mr-2" />
              Learn More
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
