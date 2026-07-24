import React, { useState, useEffect } from 'react';
import { 
  User, 
  Mail, 
  MapPin, 
  Globe, 
  Edit3, 
  Save, 
  X, 
  Star, 
  Plus, 
  Briefcase, 
  Phone, 
  Award,
  CheckCircle
} from 'lucide-react';
import { api } from '../lib/api';
import { Button, Input, TextArea, Avatar, Card, Badge, Skeleton, useToast } from '../components/ui';

export default function Profile({ token, user, setView }) {
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    location: '',
    website: '',
    experience: '',
    contact: '',
    avatarUrl: '',
    skills: []
  });

  const [newSkillInput, setNewSkillInput] = useState('');
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    if (token) {
      loadProfile();
    }
  }, [token]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const data = await api('/api/auth/me', { token });
      setProfile(data);
      setFormData({
        name: data.name || '',
        bio: data.bio || '',
        location: data.location || '',
        website: data.website || '',
        experience: data.experience || '',
        contact: data.contact || '',
        avatarUrl: data.avatar || '',
        skills: data.skills || []
      });
    } catch (error) {
      console.error('Failed to load profile:', error);
      toast.error('Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const validate = () => {
    const errors = {};
    if (!formData.name.trim()) {
      errors.name = 'Full name is required';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e) => {
    e?.preventDefault();
    if (!validate()) return;

    try {
      setSaving(true);
      const updatedUser = await api('/api/auth/profile', {
        method: 'PUT',
        token,
        body: formData
      });
      setProfile(updatedUser);
      setIsEditing(false);
      toast.success('Profile updated successfully!');
    } catch (error) {
      console.error('Failed to update profile:', error);
      toast.error(error.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = (e) => {
    e?.preventDefault();
    const skill = newSkillInput.trim();
    if (skill && !formData.skills.includes(skill)) {
      setFormData((prev) => ({
        ...prev,
        skills: [...prev.skills, skill]
      }));
      setNewSkillInput('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove)
    }));
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <Skeleton height="200px" className="rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton height="300px" className="rounded-2xl" />
          <Skeleton height="300px" className="rounded-2xl md:col-span-2" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header Profile Banner */}
        <Card className="p-8 bg-white shadow-sm border border-gray-100">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center space-x-5">
              <Avatar
                name={profile?.name}
                src={isEditing ? formData.avatarUrl : profile?.avatar}
                size="xl"
                status="online"
              />
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                  {profile?.name || 'User Profile'}
                </h1>
                <p className="text-sm text-gray-500 flex items-center gap-2 mt-1">
                  <Mail className="w-4 h-4 text-gray-400" />
                  <span>{profile?.email}</span>
                </p>
                <div className="flex items-center gap-3 mt-2">
                  <div className="flex items-center text-xs font-bold text-amber-500">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400 mr-1" />
                    <span>{profile?.rating || '5.0'}</span>
                    <span className="text-gray-400 font-normal ml-1">({profile?.reviewCount || 0} reviews)</span>
                  </div>
                  <Badge variant="purple" size="sm" className="capitalize">
                    {profile?.role || 'Member'}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="flex gap-3 w-full md:w-auto">
              {!isEditing ? (
                <Button
                  variant="primary"
                  icon={Edit3}
                  onClick={() => setIsEditing(true)}
                  className="w-full md:w-auto"
                >
                  Edit Profile
                </Button>
              ) : (
                <>
                  <Button
                    variant="secondary"
                    icon={X}
                    onClick={() => {
                      setIsEditing(false);
                      setFormData({
                        name: profile?.name || '',
                        bio: profile?.bio || '',
                        location: profile?.location || '',
                        website: profile?.website || '',
                        experience: profile?.experience || '',
                        contact: profile?.contact || '',
                        avatarUrl: profile?.avatar || '',
                        skills: profile?.skills || []
                      });
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="success"
                    icon={Save}
                    isLoading={saving}
                    onClick={handleSave}
                  >
                    Save Changes
                  </Button>
                </>
              )}
            </div>
          </div>
        </Card>

        {/* Profile Content Body */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Personal Info / Quick Details */}
          <div className="space-y-6">
            <Card className="p-6 space-y-4">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Contact & Location</h3>

              {isEditing ? (
                <div className="space-y-4">
                  <Input
                    label="Location"
                    placeholder="City, Country"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    icon={MapPin}
                  />
                  <Input
                    label="Website"
                    placeholder="https://yourportfolio.com"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    icon={Globe}
                  />
                  <Input
                    label="Contact Info"
                    placeholder="Phone or preferred handle"
                    value={formData.contact}
                    onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                    icon={Phone}
                  />
                  <Input
                    label="Avatar Image URL"
                    placeholder="https://..."
                    value={formData.avatarUrl}
                    onChange={(e) => setFormData({ ...formData, avatarUrl: e.target.value })}
                  />
                </div>
              ) : (
                <div className="space-y-3 text-sm">
                  <div className="flex items-center text-gray-700 gap-2.5">
                    <MapPin className="w-4 h-4 text-blue-500 shrink-0" />
                    <span>{profile?.location || 'Location not specified'}</span>
                  </div>
                  <div className="flex items-center text-gray-700 gap-2.5">
                    <Globe className="w-4 h-4 text-blue-500 shrink-0" />
                    {profile?.website ? (
                      <a href={profile.website} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline truncate">
                        {profile.website}
                      </a>
                    ) : (
                      <span>No website provided</span>
                    )}
                  </div>
                  <div className="flex items-center text-gray-700 gap-2.5">
                    <Phone className="w-4 h-4 text-blue-500 shrink-0" />
                    <span>{profile?.contact || 'No contact provided'}</span>
                  </div>
                </div>
              )}
            </Card>

            {/* Experience Card */}
            <Card className="p-6 space-y-3">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Experience Level</h3>
              {isEditing ? (
                <Input
                  placeholder="e.g. 5+ years Senior Developer"
                  value={formData.experience}
                  onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                />
              ) : (
                <p className="text-sm font-medium text-gray-800">
                  {profile?.experience || 'Professional Freelancer / Skill Swapper'}
                </p>
              )}
            </Card>
          </div>

          {/* Right Column: Bio & Skills */}
          <div className="lg:col-span-2 space-y-6">
            {/* Bio Card */}
            <Card className="p-6 space-y-4">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">About / Bio</h3>

              {isEditing ? (
                <div className="space-y-4">
                  <Input
                    label="Full Name *"
                    required
                    value={formData.name}
                    error={formErrors.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                  <TextArea
                    label="Bio / Introduction"
                    rows={4}
                    maxLength={500}
                    placeholder="Write a brief introduction about your skills, background, and what services or swaps you offer..."
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  />
                </div>
              ) : (
                <p className="text-sm sm:text-base text-gray-700 leading-relaxed whitespace-pre-line">
                  {profile?.bio || 'No bio written yet. Click Edit Profile to add your introduction!'}
                </p>
              )}
            </Card>

            {/* Skills & Expertise Card */}
            <Card className="p-6 space-y-4">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Skills & Expertise</h3>

              {isEditing ? (
                <div className="space-y-4">
                  <form onSubmit={handleAddSkill} className="flex gap-2">
                    <Input
                      placeholder="Add a new skill (e.g. React, UI/UX, Copywriting)"
                      value={newSkillInput}
                      onChange={(e) => setNewSkillInput(e.target.value)}
                    />
                    <Button type="submit" variant="primary" icon={Plus}>
                      Add
                    </Button>
                  </form>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {formData.skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/60"
                      >
                        <span>{skill}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(skill)}
                          className="hover:text-red-600 transition-colors p-0.5"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {profile?.skills && profile.skills.length > 0 ? (
                    profile.skills.map((skill, idx) => (
                      <Badge key={idx} variant="primary" size="md">
                        {skill}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-xs text-gray-400 italic">No skills added yet.</p>
                  )}
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
