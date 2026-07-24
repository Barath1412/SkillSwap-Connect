import React, { useState, useEffect } from 'react';
import { 
  Star, 
  MapPin, 
  Globe, 
  Mail, 
  Phone, 
  ArrowLeft, 
  Layers, 
  MessageSquare, 
  Repeat,
  CheckCircle,
  Briefcase
} from 'lucide-react';
import { api } from '../lib/api';
import ListingCard from '../components/ListingCard';
import { Button, Avatar, Card, Badge, Skeleton, EmptyState, ErrorState, useToast } from '../components/ui';

export default function UserProfile({ userId, token, user, setView, setSelectedListingId }) {
  const toast = useToast();
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('listings'); // listings | reviews

  useEffect(() => {
    if (userId) {
      loadUserProfile();
    }
  }, [userId]);

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await api(`/api/users/${userId}`);
      setProfileData(res);
    } catch (err) {
      console.error('Failed to load user profile:', err);
      setError(err.message || 'User not found');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectListing = (id) => {
    if (setSelectedListingId) setSelectedListingId(id);
    if (setView) setView('listing-detail', { id });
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

  if (error || !profileData || !profileData.user) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Button variant="ghost" icon={ArrowLeft} onClick={() => setView?.('browse')} className="mb-6">
          Back
        </Button>
        <ErrorState title="User Not Found" description={error || "User profile does not exist."} onRetry={loadUserProfile} />
      </div>
    );
  }

  const targetUser = profileData.user;
  const listings = profileData.listings || [];
  const reviews = profileData.reviews || [];

  return (
    <div className="min-h-screen bg-gray-50/50 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Navigation back */}
        <Button
          variant="ghost"
          size="sm"
          icon={ArrowLeft}
          onClick={() => setView?.('browse')}
        >
          Back
        </Button>

        {/* Public Header Banner */}
        <Card className="p-8 bg-white shadow-sm border border-gray-100">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center space-x-5">
              <Avatar
                name={targetUser.name}
                src={targetUser.avatar}
                size="xl"
                status="online"
              />
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                  {targetUser.name}
                </h1>
                <div className="flex items-center gap-3 mt-2">
                  <div className="flex items-center text-sm font-bold text-amber-500">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400 mr-1" />
                    <span>{targetUser.rating || '5.0'}</span>
                    <span className="text-gray-400 font-normal ml-1">({targetUser.reviewCount || reviews.length} reviews)</span>
                  </div>
                  <Badge variant="purple" size="sm" className="capitalize">
                    {targetUser.role || 'Member'}
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Profile Content Body */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Sidebar: About & Contact */}
          <div className="space-y-6">
            <Card className="p-6 space-y-4">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">About</h3>
              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                {targetUser.bio || 'No bio written.'}
              </p>

              <div className="pt-4 border-t border-gray-100 space-y-3 text-xs text-gray-600">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-blue-500 shrink-0" />
                  <span>{targetUser.location || 'Location not specified'}</span>
                </div>
                {targetUser.website && (
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-blue-500 shrink-0" />
                    <a href={targetUser.website} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline truncate">
                      {targetUser.website}
                    </a>
                  </div>
                )}
              </div>
            </Card>

            {/* Skills Card */}
            <Card className="p-6 space-y-3">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Skills & Expertise</h3>
              <div className="flex flex-wrap gap-1.5">
                {targetUser.skills && targetUser.skills.length > 0 ? (
                  targetUser.skills.map((skill, idx) => (
                    <Badge key={idx} variant="primary" size="sm">
                      {skill}
                    </Badge>
                  ))
                ) : (
                  <p className="text-xs text-gray-400 italic">No skills listed.</p>
                )}
              </div>
            </Card>
          </div>

          {/* Right Area: Listings & Reviews Tabs */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl p-2 shadow-xs border border-gray-100 flex gap-2">
              <button
                onClick={() => setActiveTab('listings')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  activeTab === 'listings' ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Briefcase className="w-4 h-4" />
                <span>Active Listings ({listings.length})</span>
              </button>
              <button
                onClick={() => setActiveTab('reviews')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  activeTab === 'reviews' ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Star className="w-4 h-4" />
                <span>Reviews ({reviews.length})</span>
              </button>
            </div>

            {activeTab === 'listings' && (
              listings.length === 0 ? (
                <EmptyState
                  icon={Layers}
                  title="No active listings"
                  description="This user has not posted any active listings yet."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {listings.map((item) => (
                    <ListingCard key={item._id} listing={item} onSelect={handleSelectListing} />
                  ))}
                </div>
              )
            )}

            {activeTab === 'reviews' && (
              reviews.length === 0 ? (
                <EmptyState
                  icon={Star}
                  title="No reviews yet"
                  description="This user has not received any reviews yet."
                />
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <Card key={rev._id} className="p-6 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Avatar name={rev.reviewer?.name} src={rev.reviewer?.avatar} size="md" />
                          <div>
                            <h4 className="text-sm font-bold text-gray-900">{rev.reviewer?.name || 'Reviewer'}</h4>
                            <p className="text-xs text-gray-400">For deal: {rev.deal?.title || 'Completed Deal'}</p>
                          </div>
                        </div>

                        <div className="flex items-center text-xs font-bold text-amber-500 bg-amber-50 px-2.5 py-1 rounded-full">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 mr-1" />
                          <span>{rev.rating}/5</span>
                        </div>
                      </div>

                      <p className="text-sm text-gray-700 leading-relaxed bg-gray-50/60 p-3 rounded-xl">
                        "{rev.comment}"
                      </p>

                      <div className="text-[11px] text-gray-400 text-right">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </div>
                    </Card>
                  ))}
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
