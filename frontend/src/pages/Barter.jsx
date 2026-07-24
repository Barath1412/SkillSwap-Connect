import React, { useState, useEffect } from 'react'
import { 
  Users, 
  Search, 
  Filter, 
  Star, 
  Clock, 
  ArrowRight, 
  Plus,
  MessageSquare,
  Target,
  TrendingUp,
  Award,
  CheckCircle,
  X,
  Tag
} from 'lucide-react'
import { api } from '../lib/api'

export default function Barter({ token, user }) {
  const [matches, setMatches] = useState([])
  const [categories, setCategories] = useState([])
  const [popularSkills, setPopularSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [showProposalModal, setShowProposalModal] = useState(false)
  const [selectedListing, setSelectedListing] = useState(null)
  const [proposalData, setProposalData] = useState({
    skills: [],
    message: ''
  })

  useEffect(() => {
    if (user) {
      loadData()
    }
  }, [user, selectedCategory])

  const loadData = async () => {
    try {
      setLoading(true)
      const [matchesData, categoriesData, skillsData] = await Promise.all([
        api(`/api/barter/matches?category=${selectedCategory}`, { token }),
        api('/api/barter/skills/categories', { token }),
        api('/api/barter/skills/popular', { token })
      ])
      
      setMatches(matchesData.matches)
      setCategories(categoriesData.categories)
      setPopularSkills(skillsData.skills)
    } catch (error) {
      console.error('Failed to load barter data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleProposeBarter = (listing) => {
    setSelectedListing(listing)
    setProposalData({
      skills: [],
      message: ''
    })
    setShowProposalModal(true)
  }

  const submitProposal = async () => {
    try {
      await api('/api/barter/proposal', {
        method: 'POST',
        body: {
          listingId: selectedListing.listing._id,
          proposedSkills: proposalData.skills,
          message: proposalData.message
        },
        token
      })
      
      setShowProposalModal(false)
      // Show success message
      alert('Barter proposal sent successfully!')
    } catch (error) {
      console.error('Failed to send proposal:', error)
      alert('Failed to send proposal. Please try again.')
    }
  }

  const addSkillToProposal = (skill) => {
    if (!proposalData.skills.includes(skill)) {
      setProposalData(prev => ({
        ...prev,
        skills: [...prev.skills, skill]
      }))
    }
  }

  const removeSkillFromProposal = (skill) => {
    setProposalData(prev => ({
      ...prev,
      skills: prev.skills.filter(s => s !== skill)
    }))
  }

  const getMatchColor = (score) => {
    if (score >= 80) return 'text-green-600 bg-green-100'
    if (score >= 60) return 'text-blue-600 bg-blue-100'
    if (score >= 40) return 'text-yellow-600 bg-yellow-100'
    return 'text-gray-600 bg-gray-100'
  }

  const filteredMatches = matches.filter(match => 
    !searchQuery || 
    match.listing.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    match.listing.owner.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    match.listing.skillsOffered?.some(skill => skill.toLowerCase().includes(searchQuery.toLowerCase()))
  )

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
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Skill Barter</h1>
              <p className="text-gray-600">Exchange your skills with other professionals</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{matches.length}</div>
                <div className="text-sm text-gray-500">Matches Found</div>
              </div>
              <button className="btn-primary flex items-center space-x-2">
                <Plus className="h-4 w-4" />
                <span>Create Barter Listing</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Search */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Search & Filter</h3>
              <div className="space-y-4">
                <div className="relative">
                  <Search className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search skills or users..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="input-field pl-10"
                  />
                </div>
                
                <div>
                  <label className="form-label">Category</label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="select-field"
                  >
                    <option value="all">All Categories</option>
                    {categories.map(cat => (
                      <option key={cat.name} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Popular Skills */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Popular Skills</h3>
              <div className="space-y-2">
                {popularSkills.slice(0, 10).map((skill, index) => (
                  <button
                    key={index}
                    onClick={() => setSearchQuery(skill.skill)}
                    className="w-full text-left p-2 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-700">{skill.skill}</span>
                      <span className="text-xs text-gray-500">{skill.count}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Your Skills */}
            {matches.length > 0 && matches[0].userSkills && (
              <div className="bg-white rounded-2xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Skills</h3>
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Skills You Offer</h4>
                    <div className="flex flex-wrap gap-1">
                      {matches[0].userSkills.offered.slice(0, 5).map((skill, index) => (
                        <span key={index} className="badge-primary text-xs">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Skills You Want</h4>
                    <div className="flex flex-wrap gap-1">
                      {matches[0].userSkills.wanted.slice(0, 5).map((skill, index) => (
                        <span key={index} className="badge-success text-xs">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {filteredMatches.length > 0 ? (
              <div className="space-y-6">
                {filteredMatches.map((match, index) => (
                  <div key={index} className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-shadow">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                          <Users className="h-6 w-6 text-white" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-900">{match.listing.title}</h3>
                          <p className="text-gray-600">by {match.listing.owner.name}</p>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${getMatchColor(match.score)}`}>
                          <Target className="h-4 w-4 mr-1" />
                          {match.score}% Match
                        </div>
                        <p className="text-xs text-gray-500 mt-1">Match Score</p>
                      </div>
                    </div>

                    <p className="text-gray-700 mb-4">{match.listing.description}</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
                          <CheckCircle className="h-4 w-4 text-green-500 mr-1" />
                          They Offer
                        </h4>
                        <div className="flex flex-wrap gap-1">
                          {match.listing.skillsOffered?.slice(0, 5).map((skill, skillIndex) => (
                            <span key={skillIndex} className="badge-primary text-xs">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
                          <Target className="h-4 w-4 text-blue-500 mr-1" />
                          They Want
                        </h4>
                        <div className="flex flex-wrap gap-1">
                          {match.listing.skillsWanted?.slice(0, 5).map((skill, skillIndex) => (
                            <span key={skillIndex} className="badge-success text-xs">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4">
                      <div className="flex items-start space-x-3">
                        <TrendingUp className="h-5 w-5 text-blue-600 mt-0.5" />
                        <div>
                          <h4 className="font-semibold text-blue-900 mb-1">Why This Match?</h4>
                          <p className="text-blue-800 text-sm">{match.matchReason}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center">
                      <div className="flex items-center space-x-6 text-sm text-gray-600">
                        <div className="flex items-center space-x-1">
                          <Star className="h-4 w-4 text-yellow-400" />
                          <span>{match.listing.owner.rating || 4.5}/5</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Award className="h-4 w-4 text-purple-500" />
                          <span>{match.listing.owner.reviewCount || 0} reviews</span>
                        </div>
                      </div>
                      
                      <button
                        onClick={() => handleProposeBarter(match)}
                        className="btn-primary flex items-center space-x-2"
                      >
                        <MessageSquare className="h-4 w-4" />
                        <span>Propose Barter</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                <Users className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No matches found</h3>
                <p className="text-gray-600 mb-6">
                  Try adjusting your search criteria or create a barter listing to find skill exchanges.
                </p>
                <button className="btn-primary">
                  Create Barter Listing
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Proposal Modal */}
      {showProposalModal && (
        <div className="modal-overlay">
          <div className="modal-content max-w-2xl">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Propose Skill Barter</h2>
                <button
                  onClick={() => setShowProposalModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="bg-gray-50 rounded-xl p-4">
                  <h3 className="font-semibold text-gray-900 mb-2">You're proposing to:</h3>
                  <p className="text-gray-700">{selectedListing?.listing.title} by {selectedListing?.listing.owner.name}</p>
                </div>

                <div>
                  <label className="form-label">Skills You Can Offer</label>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {proposalData.skills.map((skill, index) => (
                      <span key={index} className="badge-primary flex items-center space-x-1">
                        <span>{skill}</span>
                        <button
                          onClick={() => removeSkillFromProposal(skill)}
                          className="hover:text-red-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    {popularSkills.slice(0, 10).map((skill, index) => (
                      <button
                        key={index}
                        onClick={() => addSkillToProposal(skill.skill)}
                        disabled={proposalData.skills.includes(skill.skill)}
                        className="p-2 text-left text-sm bg-gray-100 hover:bg-gray-200 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {skill.skill}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="form-label">Message (Optional)</label>
                  <textarea
                    value={proposalData.message}
                    onChange={(e) => setProposalData(prev => ({ ...prev, message: e.target.value }))}
                    placeholder="Explain how you can help with their project..."
                    className="textarea-field h-24"
                  />
                </div>

                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => setShowProposalModal(false)}
                    className="btn-outline"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={submitProposal}
                    disabled={proposalData.skills.length === 0}
                    className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Send Proposal
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
