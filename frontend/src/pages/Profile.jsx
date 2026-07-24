import React, { useState, useEffect } from 'react'
import { User, Mail, MapPin, Globe, Camera, Edit, Save, X, Star, Award, Clock, DollarSign, Users, Plus, Upload } from 'lucide-react'
import { api } from '../lib/api'

export default function Profile({ token, user, setView }) {
  const [profile, setProfile] = useState(null)
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    location: '',
    website: '',
    skills: []
  })

  useEffect(() => {
    if (user) {
      loadProfile()
    }
  }, [user])

  const loadProfile = async () => {
    try {
      setLoading(true)
      const data = await api(`/api/users/profile`, { token })
      setProfile(data)
      setFormData({
        name: data.name || '',
        bio: data.bio || '',
        location: data.location || '',
        website: data.website || '',
        skills: data.skills || []
      })
    } catch (error) {
      console.error('Failed to load profile:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      const updatedProfile = await api(`/api/users/profile`, {
        method: 'PUT',
        body: formData,
        token
      })
      setProfile(updatedProfile)
      setIsEditing(false)
    } catch (error) {
      console.error('Failed to update profile:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleSkillAdd = (skill) => {
    if (skill && !formData.skills.includes(skill)) {
      setFormData({
        ...formData,
        skills: [...formData.skills, skill]
      })
    }
  }

  const handleSkillRemove = (skillToRemove) => {
    setFormData({
      ...formData,
      skills: formData.skills.filter(skill => skill !== skillToRemove)
    })
  }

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
            <div className="flex items-center space-x-6">
              <div className="relative">
                <div className="w-24 h-24 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                  {profile?.avatar ? (
                    <img src={profile.avatar} alt="Profile" className="w-24 h-24 rounded-full object-cover" />
                  ) : (
                    <User className="h-12 w-12 text-white" />
                  )}
                </div>
                <button className="absolute -bottom-2 -right-2 bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-full shadow-lg transition-colors">
                  <Camera className="h-4 w-4" />
                </button>
              </div>
              
              <div>
                <div className="flex items-center space-x-3 mb-2">
                  <h1 className="text-3xl font-bold text-gray-900">
                    {isEditing ? (
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="input-field text-3xl font-bold bg-transparent border-none p-0 focus:ring-0"
                      />
                    ) : (
                      profile?.name || 'User'
                    )}
                  </h1>
                  {profile?.isVerified && (
                    <span className="badge-success flex items-center space-x-1">
                      <Award className="h-3 w-3" />
                      <span>Verified</span>
                    </span>
                  )}
                </div>
                
                <div className="flex items-center space-x-6 text-gray-600">
                  <div className="flex items-center space-x-2">
                    <Mail className="h-4 w-4" />
                    <span>{profile?.email}</span>
                  </div>
                  {profile?.location && (
                    <div className="flex items-center space-x-2">
                      <MapPin className="h-4 w-4" />
                      <span>{profile.location}</span>
                    </div>
                  )}
                  {profile?.website && (
                    <div className="flex items-center space-x-2">
                      <Globe className="h-4 w-4" />
                      <a href={profile.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                        Website
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-3 mt-6 md:mt-0">
              {isEditing ? (
                <>
                  <button
                    onClick={() => setIsEditing(false)}
                    className="btn-outline flex items-center space-x-2"
                  >
                    <X className="h-4 w-4" />
                    <span>Cancel</span>
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="btn-primary flex items-center space-x-2"
                  >
                    {saving ? (
                      <div className="loading-spinner h-4 w-4"></div>
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    <span>Save Changes</span>
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setIsEditing(true)}
                  className="btn-primary flex items-center space-x-2"
                >
                  <Edit className="h-4 w-4" />
                  <span>Edit Profile</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Bio Section */}
            <div className="card">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">About</h2>
              {isEditing ? (
                <textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  placeholder="Tell us about yourself, your experience, and what you do..."
                  className="textarea-field h-32"
                />
              ) : (
                <p className="text-gray-700 leading-relaxed">
                  {profile?.bio || 'No bio available. Click edit to add one.'}
                </p>
              )}
            </div>

            {/* Skills Section */}
            <div className="card">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Skills</h2>
              <div className="flex flex-wrap gap-3">
                {isEditing ? (
                  <>
                    {formData.skills.map((skill, index) => (
                      <span key={index} className="badge-primary flex items-center space-x-2">
                        <span>{skill}</span>
                        <button
                          onClick={() => handleSkillRemove(skill)}
                          className="hover:text-red-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        placeholder="Add skill..."
                        className="input-field w-32"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            handleSkillAdd(e.target.value.trim())
                            e.target.value = ''
                          }
                        }}
                      />
                      <button
                        onClick={(e) => {
                          const input = e.target.previousSibling
                          handleSkillAdd(input.value.trim())
                          input.value = ''
                        }}
                        className="btn-ghost p-2"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </>
                ) : (
                  profile?.skills?.map((skill, index) => (
                    <span key={index} className="badge-primary">
                      {skill}
                    </span>
                  )) || <p className="text-gray-500">No skills added yet.</p>
                )}
              </div>
            </div>

            {/* Portfolio Section */}
            <div className="card">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Portfolio</h2>
                <button className="btn-outline flex items-center space-x-2">
                  <Plus className="h-4 w-4" />
                  <span>Add Project</span>
                </button>
              </div>
              
              {profile?.portfolio?.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {profile.portfolio.map((project, index) => (
                    <div key={index} className="border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow">
                      {project.imageUrl && (
                        <img src={project.imageUrl} alt={project.title} className="w-full h-48 object-cover rounded-lg mb-4" />
                      )}
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">{project.title}</h3>
                      <p className="text-gray-600 mb-4">{project.description}</p>
                      <div className="flex flex-wrap gap-2">
                        {project.skills?.map((skill, skillIndex) => (
                          <span key={skillIndex} className="badge-primary text-xs">
                            {skill}
                          </span>
                        ))}
                      </div>
                      {project.projectUrl && (
                        <a
                          href={project.projectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline text-sm mt-3 block"
                        >
                          View Project →
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No portfolio projects yet</h3>
                  <p className="text-gray-600 mb-6">Showcase your work by adding portfolio projects</p>
                  <button className="btn-primary">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Your First Project
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            {/* Stats */}
            <div className="card">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Statistics</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <div className="flex items-center space-x-3">
                    <Star className="h-5 w-5 text-yellow-500" />
                    <span className="text-gray-700">Rating</span>
                  </div>
                  <span className="font-semibold text-gray-900">{profile?.rating || 0}/5</span>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center space-x-3">
                    <Users className="h-5 w-5 text-blue-500" />
                    <span className="text-gray-700">Reviews</span>
                  </div>
                  <span className="font-semibold text-gray-900">{profile?.reviewCount || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center space-x-3">
                    <Clock className="h-5 w-5 text-green-500" />
                    <span className="text-gray-700">Projects</span>
                  </div>
                  <span className="font-semibold text-gray-900">{profile?.portfolio?.length || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center space-x-3">
                    <DollarSign className="h-5 w-5 text-purple-500" />
                    <span className="text-gray-700">Earnings</span>
                  </div>
                  <span className="font-semibold text-gray-900">${profile?.earnings || 0}</span>
                </div>
              </div>
            </div>

            {/* Account Status */}
            <div className="card">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Account Status</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-700">Email Verified</span>
                  <span className={`badge ${profile?.isVerified ? 'badge-success' : 'badge-warning'}`}>
                    {profile?.isVerified ? 'Verified' : 'Pending'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-700">Profile Complete</span>
                  <span className={`badge ${(profile?.bio && profile?.skills?.length > 0) ? 'badge-success' : 'badge-warning'}`}>
                    {(profile?.bio && profile?.skills?.length > 0) ? 'Complete' : 'Incomplete'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-700">Skill Credits</span>
                  <span className="font-semibold text-gray-900">{profile?.skillCredits || 0}</span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="card">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Quick Actions</h3>
              <div className="space-y-3">
                <button className="btn-outline w-full justify-start">
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Profile
                </button>
                <button className="btn-outline w-full justify-start">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Listing
                </button>
                <button className="btn-outline w-full justify-start">
                  <Users className="h-4 w-4 mr-2" />
                  View Messages
                </button>
                <button className="btn-outline w-full justify-start">
                  <Star className="h-4 w-4 mr-2" />
                  View Reviews
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
