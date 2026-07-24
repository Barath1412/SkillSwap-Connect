import React, { useState } from 'react'
import { 
  Upload, 
  Plus, 
  X, 
  DollarSign, 
  Users, 
  Star, 
  Clock, 
  Tag, 
  Image, 
  File, 
  Save,
  Eye,
  ArrowLeft,
  CheckCircle,
  AlertCircle
} from 'lucide-react'
import { api } from '../lib/api'

export default function NewListing({ token }) {
  const [currentStep, setCurrentStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [previewMode, setPreviewMode] = useState(false)
  
  // Basic Information
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'other',
    type: 'paid',
    skillsOffered: [],
    skillsWanted: [],
    tags: []
  })
  
  // Pricing
  const [pricing, setPricing] = useState({
    basic: { price: 0, deliveryTime: '3 days', description: '', features: [] },
    standard: { price: 0, deliveryTime: '5 days', description: '', features: [] },
    premium: { price: 0, deliveryTime: '7 days', description: '', features: [] }
  })
  
  // Legacy single price
  const [singlePrice, setSinglePrice] = useState(0)
  
  // Media
  const [images, setImages] = useState([])
  const [attachments, setAttachments] = useState([])
  
  // Temporary inputs
  const [tempSkill, setTempSkill] = useState('')
  const [tempTag, setTempTag] = useState('')
  const [tempFeature, setTempFeature] = useState('')
  const [selectedTier, setSelectedTier] = useState('basic')

  const categories = [
    { id: 'design', name: 'Design & Creative', icon: '🎨' },
    { id: 'development', name: 'Development', icon: '💻' },
    { id: 'marketing', name: 'Marketing', icon: '📈' },
    { id: 'writing', name: 'Writing & Translation', icon: '✍️' },
    { id: 'business', name: 'Business', icon: '💼' },
    { id: 'other', name: 'Other', icon: '🔧' }
  ]

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handlePricingChange = (tier, field, value) => {
    setPricing(prev => ({
      ...prev,
      [tier]: { ...prev[tier], [field]: value }
    }))
  }

  const addSkill = (type) => {
    const skill = type === 'offered' ? tempSkill : tempSkill
    if (skill && !formData[type === 'offered' ? 'skillsOffered' : 'skillsWanted'].includes(skill)) {
      setFormData(prev => ({
        ...prev,
        [type === 'offered' ? 'skillsOffered' : 'skillsWanted']: [...prev[type === 'offered' ? 'skillsOffered' : 'skillsWanted'], skill]
      }))
      setTempSkill('')
    }
  }

  const removeSkill = (type, skill) => {
    setFormData(prev => ({
      ...prev,
      [type]: prev[type].filter(s => s !== skill)
    }))
  }

  const addTag = () => {
    if (tempTag && !formData.tags.includes(tempTag)) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tempTag]
      }))
      setTempTag('')
    }
  }

  const removeTag = (tag) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag)
    }))
  }

  const addFeature = (tier) => {
    if (tempFeature) {
      setPricing(prev => ({
        ...prev,
        [tier]: {
          ...prev[tier],
          features: [...prev[tier].features, tempFeature]
        }
      }))
      setTempFeature('')
    }
  }

  const removeFeature = (tier, feature) => {
    setPricing(prev => ({
      ...prev,
      [tier]: {
        ...prev[tier],
        features: prev[tier].features.filter(f => f !== feature)
      }
    }))
  }

  const handleFileUpload = (type, files) => {
    // In a real implementation, you would upload to cloud storage
    const fileList = Array.from(files)
    fileList.forEach(file => {
      const fileObj = {
        id: Date.now() + Math.random(),
        name: file.name,
        size: file.size,
        type: file.type,
        url: URL.createObjectURL(file) // Temporary URL for preview
      }
      
      if (type === 'images') {
        setImages(prev => [...prev, fileObj])
      } else {
        setAttachments(prev => [...prev, fileObj])
      }
    })
  }

  const removeFile = (type, id) => {
    if (type === 'images') {
      setImages(prev => prev.filter(img => img.id !== id))
    } else {
      setAttachments(prev => prev.filter(att => att.id !== id))
    }
  }

  const validateStep = (step) => {
    switch (step) {
      case 1:
        return formData.title && formData.description
      case 2:
        if (formData.type === 'paid') {
          return Object.values(pricing).some(tier => tier.price > 0)
        }
        return true
      case 3:
        return true
      default:
        return true
    }
  }

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, 3))
    }
  }

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1))
  }

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      const listingData = {
        ...formData,
        pricing: formData.type === 'paid' ? pricing : undefined,
        price: formData.type === 'paid' ? singlePrice : 0,
        images: images.map(img => ({ name: img.name, url: img.url, size: img.size, type: img.type })),
        attachments: attachments.map(att => ({ name: att.name, url: att.url, size: att.size, type: att.type }))
      }

      const created = await api('/api/listings', {
        method: 'POST',
        token,
        body: listingData
      })

      setMessage({ type: 'success', text: `Listing "${created.title}" created successfully!` })
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        category: 'other',
        type: 'paid',
        skillsOffered: [],
        skillsWanted: [],
        tags: []
      })
      setPricing({
        basic: { price: 0, deliveryTime: '3 days', description: '', features: [] },
        standard: { price: 0, deliveryTime: '5 days', description: '', features: [] },
        premium: { price: 0, deliveryTime: '7 days', description: '', features: [] }
      })
      setImages([])
      setAttachments([])
      setCurrentStep(1)
      
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setLoading(false)
    }
  }

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {[1, 2, 3].map((step) => (
        <div key={step} className="flex items-center">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
            step <= currentStep 
              ? 'bg-blue-600 text-white' 
              : 'bg-gray-200 text-gray-600'
          }`}>
            {step < currentStep ? <CheckCircle className="h-5 w-5" /> : step}
          </div>
          {step < 3 && (
            <div className={`w-16 h-1 mx-2 ${
              step < currentStep ? 'bg-blue-600' : 'bg-gray-200'
            }`} />
          )}
        </div>
      ))}
    </div>
  )

  const renderBasicInfo = () => (
    <div className="space-y-6">
      <div className="form-group">
        <label className="form-label">Service Title *</label>
        <input
          type="text"
          value={formData.title}
          onChange={(e) => handleInputChange('title', e.target.value)}
          placeholder="What service are you offering?"
          className="input-field"
          maxLength={80}
        />
        <div className="form-help">{formData.title.length}/80 characters</div>
      </div>

      <div className="form-group">
        <label className="form-label">Category *</label>
        <select
          value={formData.category}
          onChange={(e) => handleInputChange('category', e.target.value)}
          className="select-field"
        >
          {categories.map(cat => (
            <option key={cat.id} value={cat.id}>
              {cat.icon} {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label className="form-label">Service Description *</label>
        <textarea
          value={formData.description}
          onChange={(e) => handleInputChange('description', e.target.value)}
          placeholder="Describe your service in detail..."
          className="textarea-field h-32"
          maxLength={1200}
        />
        <div className="form-help">{formData.description.length}/1200 characters</div>
      </div>

      <div className="form-group">
        <label className="form-label">Service Type</label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { value: 'paid', label: 'Paid Service', icon: DollarSign, desc: 'Charge money for your service' },
            { value: 'barter', label: 'Skill Barter', icon: Users, desc: 'Exchange skills with others' },
            { value: 'credit', label: 'Credit Points', icon: Star, desc: 'Use platform credits' }
          ].map(type => (
            <button
              key={type.value}
              type="button"
              onClick={() => handleInputChange('type', type.value)}
              className={`p-4 rounded-xl border-2 text-left transition-all ${
                formData.type === type.value
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <type.icon className={`h-6 w-6 mb-2 ${
                formData.type === type.value ? 'text-blue-600' : 'text-gray-400'
              }`} />
              <div className="font-semibold">{type.label}</div>
              <div className="text-sm text-gray-600">{type.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="form-group">
          <label className="form-label">Skills You Offer</label>
          <div className="flex space-x-2 mb-2">
            <input
              type="text"
              value={tempSkill}
              onChange={(e) => setTempSkill(e.target.value)}
              placeholder="Add a skill..."
              className="input-field flex-1"
              onKeyPress={(e) => e.key === 'Enter' && addSkill('offered')}
            />
            <button
              type="button"
              onClick={() => addSkill('offered')}
              className="btn-primary px-4"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {formData.skillsOffered.map((skill, index) => (
              <span key={index} className="badge-primary flex items-center space-x-1">
                <span>{skill}</span>
                <button
                  type="button"
                  onClick={() => removeSkill('skillsOffered', skill)}
                  className="hover:text-red-600"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Skills You Want (for barter)</label>
          <div className="flex space-x-2 mb-2">
            <input
              type="text"
              value={tempSkill}
              onChange={(e) => setTempSkill(e.target.value)}
              placeholder="Add a skill..."
              className="input-field flex-1"
              onKeyPress={(e) => e.key === 'Enter' && addSkill('wanted')}
            />
            <button
              type="button"
              onClick={() => addSkill('wanted')}
              className="btn-primary px-4"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {formData.skillsWanted.map((skill, index) => (
              <span key={index} className="badge-success flex items-center space-x-1">
                <span>{skill}</span>
                <button
                  type="button"
                  onClick={() => removeSkill('skillsWanted', skill)}
                  className="hover:text-red-600"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Tags</label>
        <div className="flex space-x-2 mb-2">
          <input
            type="text"
            value={tempTag}
            onChange={(e) => setTempTag(e.target.value)}
            placeholder="Add a tag..."
            className="input-field flex-1"
            onKeyPress={(e) => e.key === 'Enter' && addTag()}
          />
          <button
            type="button"
            onClick={addTag}
            className="btn-primary px-4"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {formData.tags.map((tag, index) => (
            <span key={index} className="badge-warning flex items-center space-x-1">
              <Tag className="h-3 w-3" />
              <span>{tag}</span>
              <button
                type="button"
                onClick={() => removeTag(tag)}
                className="hover:text-red-600"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      </div>
    </div>
  )

  const renderPricing = () => (
    <div className="space-y-6">
      {formData.type === 'paid' ? (
        <>
          <div className="text-center mb-8">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Set Your Pricing</h3>
            <p className="text-gray-600">Create up to 3 pricing tiers to give clients options</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {['basic', 'standard', 'premium'].map(tier => (
              <div key={tier} className="pricing-card">
                <div className="text-center mb-6">
                  <h4 className="text-lg font-bold text-gray-900 capitalize mb-2">{tier} Package</h4>
                  <div className="flex items-center justify-center space-x-2">
                    <DollarSign className="h-5 w-5 text-gray-400" />
                    <input
                      type="number"
                      value={pricing[tier].price}
                      onChange={(e) => handlePricingChange(tier, 'price', Number(e.target.value))}
                      placeholder="0"
                      className="text-2xl font-bold text-center w-20 bg-transparent border-none focus:outline-none"
                      min="0"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="form-group">
                    <label className="form-label">Delivery Time</label>
                    <select
                      value={pricing[tier].deliveryTime}
                      onChange={(e) => handlePricingChange(tier, 'deliveryTime', e.target.value)}
                      className="select-field"
                    >
                      <option value="1 day">1 day</option>
                      <option value="2 days">2 days</option>
                      <option value="3 days">3 days</option>
                      <option value="5 days">5 days</option>
                      <option value="7 days">7 days</option>
                      <option value="14 days">14 days</option>
                      <option value="30 days">30 days</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Package Description</label>
                    <textarea
                      value={pricing[tier].description}
                      onChange={(e) => handlePricingChange(tier, 'description', e.target.value)}
                      placeholder="What's included in this package?"
                      className="textarea-field h-20"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Features</label>
                    <div className="flex space-x-2 mb-2">
                      <input
                        type="text"
                        value={tempFeature}
                        onChange={(e) => setTempFeature(e.target.value)}
                        placeholder="Add feature..."
                        className="input-field flex-1"
                        onKeyPress={(e) => e.key === 'Enter' && addFeature(tier)}
                      />
                      <button
                        type="button"
                        onClick={() => addFeature(tier)}
                        className="btn-primary px-3"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="space-y-1">
                      {pricing[tier].features.map((feature, index) => (
                        <div key={index} className="flex items-center space-x-2 text-sm">
                          <CheckCircle className="h-4 w-4 text-green-500" />
                          <span>{feature}</span>
                          <button
                            type="button"
                            onClick={() => removeFeature(tier, feature)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="text-center py-12">
          <Users className="h-16 w-16 text-blue-500 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">Skill Exchange Setup</h3>
          <p className="text-gray-600">
            Your service will be available for skill bartering. Users can exchange their skills for yours.
          </p>
        </div>
      )}
    </div>
  )

  const renderMedia = () => (
    <div className="space-y-8">
      <div>
        <h3 className="text-xl font-bold text-gray-900 mb-6">Add Media & Files</h3>
        <p className="text-gray-600 mb-6">Showcase your work with images and provide relevant files</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h4 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
            <Image className="h-5 w-5" />
            <span>Images</span>
          </h4>
          
          <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center">
            <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 mb-4">Upload images to showcase your work</p>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => handleFileUpload('images', e.target.files)}
              className="hidden"
              id="image-upload"
            />
            <label htmlFor="image-upload" className="btn-primary cursor-pointer">
              Choose Images
            </label>
          </div>

          {images.length > 0 && (
            <div className="grid grid-cols-2 gap-4">
              {images.map(img => (
                <div key={img.id} className="relative">
                  <img src={img.url} alt={img.name} className="w-full h-32 object-cover rounded-lg" />
                  <button
                    type="button"
                    onClick={() => removeFile('images', img.id)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <p className="text-xs text-gray-500 mt-1 truncate">{img.name}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <h4 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
            <File className="h-5 w-5" />
            <span>Attachments</span>
          </h4>
          
          <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center">
            <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 mb-4">Upload documents, templates, or other files</p>
            <input
              type="file"
              multiple
              onChange={(e) => handleFileUpload('attachments', e.target.files)}
              className="hidden"
              id="file-upload"
            />
            <label htmlFor="file-upload" className="btn-primary cursor-pointer">
              Choose Files
            </label>
          </div>

          {attachments.length > 0 && (
            <div className="space-y-2">
              {attachments.map(att => (
                <div key={att.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <File className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="font-medium text-gray-900">{att.name}</p>
                      <p className="text-sm text-gray-500">{(att.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile('attachments', att.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Create New Listing</h1>
              <p className="text-gray-600">Share your skills and start earning</p>
            </div>
            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={() => setPreviewMode(!previewMode)}
                className="btn-outline flex items-center space-x-2"
              >
                <Eye className="h-4 w-4" />
                <span>{previewMode ? 'Edit' : 'Preview'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Step Indicator */}
        {renderStepIndicator()}

        {/* Form */}
        <form onSubmit={submit}>
          <div className="bg-white rounded-2xl shadow-lg p-8">
            {message && (
              <div className={`mb-6 p-4 rounded-xl flex items-center space-x-3 ${
                message.type === 'success' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
              }`}>
                {message.type === 'success' ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-red-600" />
                )}
                <span className={message.type === 'success' ? 'text-green-800' : 'text-red-800'}>
                  {message.text}
                </span>
              </div>
            )}

            {currentStep === 1 && renderBasicInfo()}
            {currentStep === 2 && renderPricing()}
            {currentStep === 3 && renderMedia()}

            {/* Navigation */}
            <div className="flex justify-between items-center mt-12 pt-8 border-t border-gray-200">
              <button
                type="button"
                onClick={prevStep}
                disabled={currentStep === 1}
                className="btn-outline flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>

              <div className="flex items-center space-x-3">
                <span className="text-sm text-gray-500">Step {currentStep} of 3</span>
                {currentStep < 3 ? (
                  <button
                    type="button"
                    onClick={nextStep}
                    disabled={!validateStep(currentStep)}
                    className="btn-primary flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span>Next</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={loading || !validateStep(currentStep)}
                    className="btn-primary flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <div className="loading-spinner h-4 w-4"></div>
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    <span>{loading ? 'Creating...' : 'Create Listing'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
