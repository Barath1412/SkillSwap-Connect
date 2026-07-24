import React, { useState, useEffect } from 'react';
import { 
  Star, 
  Clock, 
  Eye, 
  ArrowLeft, 
  MessageSquare, 
  Repeat, 
  Edit, 
  Trash2, 
  User, 
  CheckCircle, 
  Shield, 
  Tag, 
  Layers,
  DollarSign
} from 'lucide-react';
import { api } from '../lib/api';
import { Button, Badge, Avatar, Card, Skeleton, ErrorState, Modal, useToast, TextArea } from '../components/ui';

export default function ListingDetail({ listingId, token, user, setView, setSelectedConversation }) {
  const toast = useToast();
  const [listing, setListing] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Proposal modal state
  const [showProposalModal, setShowProposalModal] = useState(false);
  const [proposalMessage, setProposalMessage] = useState('');
  const [submittingProposal, setSubmittingProposal] = useState(false);

  // Active image gallery index
  const [selectedImage, setSelectedImage] = useState(0);

  useEffect(() => {
    if (listingId) {
      loadListing();
    }
  }, [listingId]);

  const loadListing = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api(`/api/listings/${listingId}`);
      setListing(data.listing);
      setRelated(data.relatedListings || []);
    } catch (err) {
      console.error('Error fetching listing detail:', err);
      setError(err.message || 'Failed to load listing details');
    } finally {
      setLoading(false);
    }
  };

  const isOwner = user && listing && (
    (listing.owner?._id && user.id === listing.owner._id) ||
    (listing.owner?.id && user.id === listing.owner.id) ||
    (typeof listing.owner === 'string' && user.id === listing.owner)
  );

  const handleMessageOwner = async () => {
    if (!token) {
      toast.error('Please login to message the listing owner');
      setView?.('login');
      return;
    }

    try {
      const recipientId = listing.owner?._id || listing.owner?.id || listing.owner;
      const res = await api('/api/messages/conversation', {
        method: 'POST',
        token,
        body: { recipientId, listingId: listing._id }
      });

      if (res.conversation) {
        if (setSelectedConversation) setSelectedConversation(res.conversation);
        setView?.('messages');
      }
    } catch (err) {
      console.error('Failed to create conversation:', err);
      toast.error(err.message || 'Could not start conversation');
    }
  };

  const handleProposeSwap = async () => {
    if (!token) {
      toast.error('Please login to propose a skill swap');
      setView?.('login');
      return;
    }
    setShowProposalModal(true);
  };

  const submitProposal = async (e) => {
    e.preventDefault();
    if (!proposalMessage.trim()) return;

    try {
      setSubmittingProposal(true);
      await api('/api/deals', {
        method: 'POST',
        token,
        body: {
          listingId: listing._id,
          pricingTier: 'basic',
          message: proposalMessage.trim()
        }
      });

      toast.success('Swap proposal submitted successfully!');
      setShowProposalModal(false);
      setProposalMessage('');
      setView?.('dashboard');
    } catch (err) {
      console.error('Failed to submit proposal:', err);
      toast.error(err.message || 'Failed to submit proposal');
    } finally {
      setSubmittingProposal(false);
    }
  };

  const handleDeleteListing = async () => {
    if (!window.confirm('Are you sure you want to delete this listing?')) return;

    try {
      await api(`/api/listings/${listing._id}`, {
        method: 'DELETE',
        token
      });
      toast.success('Listing deleted successfully');
      setView?.('dashboard');
    } catch (err) {
      toast.error(err.message || 'Failed to delete listing');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton height="350px" className="rounded-2xl" />
            <Skeleton width="60%" height="32px" />
            <Skeleton width="100%" height="100px" />
          </div>
          <div className="space-y-6">
            <Skeleton height="200px" className="rounded-2xl" />
            <Skeleton height="150px" className="rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Button variant="ghost" icon={ArrowLeft} onClick={() => setView?.('browse')} className="mb-6">
          Back to Browse
        </Button>
        <ErrorState title="Listing Not Found" description={error || "The requested listing does not exist."} onRetry={loadListing} />
      </div>
    );
  }

  const images = listing.images && listing.images.length > 0 ? listing.images : [];
  const skillsOffered = listing.skillsOffered || [];
  const skillsWanted = listing.skillsWanted || [];
  const tags = listing.tags || [];

  return (
    <div className="min-h-screen bg-gray-50/50 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation back */}
        <Button
          variant="ghost"
          size="sm"
          icon={ArrowLeft}
          onClick={() => setView?.('browse')}
          className="mb-6"
        >
          Back to Listings
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Detail Column */}
          <div className="lg:col-span-2 space-y-8">
            {/* Image Gallery */}
            {images.length > 0 && (
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-4">
                <div className="relative h-80 sm:h-96 w-full rounded-xl overflow-hidden bg-gray-100">
                  <img
                    src={images[selectedImage]}
                    alt={listing.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                {images.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {images.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedImage(idx)}
                        className={`w-20 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                          selectedImage === idx ? 'border-blue-600 ring-2 ring-blue-100' : 'border-transparent opacity-70'
                        }`}
                      >
                        <img src={img} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Title & Badges */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="capitalize">{listing.category}</Badge>
                  <Badge variant={listing.type === 'barter' ? 'success' : 'primary'} className="capitalize">
                    {listing.type === 'barter' ? '🤝 Skill Barter' : listing.type === 'credit' ? '⭐ Credit' : '💰 Paid'}
                  </Badge>
                </div>
                <div className="flex items-center text-xs text-gray-400 gap-1">
                  <Eye className="w-4 h-4" />
                  <span>{listing.views || 0} views</span>
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 leading-tight">
                {listing.title}
              </h1>

              {/* Description */}
              <div className="pt-4 border-t border-gray-100">
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-2">Service Description</h3>
                <p className="text-gray-700 whitespace-pre-line leading-relaxed text-sm sm:text-base">
                  {listing.description}
                </p>
              </div>

              {/* Skills Offered & Wanted */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-gray-100">
                {skillsOffered.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Skills Offered</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {skillsOffered.map((sk, idx) => (
                        <Badge key={idx} variant="primary" size="sm">{sk}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                {skillsWanted.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Skills Wanted in Return</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {skillsWanted.map((sk, idx) => (
                        <Badge key={idx} variant="success" size="sm">{sk}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Tags */}
              {tags.length > 0 && (
                <div className="pt-4 border-t border-gray-100 flex items-center gap-2 flex-wrap">
                  <Tag className="w-4 h-4 text-gray-400" />
                  {tags.map((t, idx) => (
                    <span key={idx} className="text-xs text-gray-500 hover:text-blue-600 cursor-pointer">
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar Area: Action Card & Owner Profile Card */}
          <div className="space-y-6">
            {/* Primary Action Card */}
            <Card className="p-6 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <span className="text-sm font-medium text-gray-500">Price / Exchange</span>
                <span className="text-2xl font-extrabold text-gray-900">
                  {listing.type === 'paid' && (listing.price ? `$${listing.price}` : 'Paid Service')}
                  {listing.type === 'barter' && 'Skill Barter'}
                  {listing.type === 'credit' && 'Skill Credits'}
                </span>
              </div>

              {isOwner ? (
                /* Owner controls */
                <div className="space-y-3">
                  <Badge variant="warning" className="w-full justify-center py-1.5">You own this listing</Badge>
                  <Button
                    variant="outline"
                    icon={Edit}
                    className="w-full justify-center"
                    onClick={() => toast.info('Listing edit functionality active')}
                  >
                    Edit Listing
                  </Button>
                  <Button
                    variant="danger"
                    icon={Trash2}
                    className="w-full justify-center"
                    onClick={handleDeleteListing}
                  >
                    Delete Listing
                  </Button>
                </div>
              ) : (
                /* Buyer / Swapper Actions */
                <div className="space-y-3">
                  <Button
                    variant="primary"
                    size="lg"
                    icon={Repeat}
                    className="w-full justify-center"
                    onClick={handleProposeSwap}
                  >
                    Propose a Swap
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    icon={MessageSquare}
                    className="w-full justify-center"
                    onClick={handleMessageOwner}
                  >
                    Message Owner
                  </Button>
                </div>
              )}
            </Card>

            {/* Owner Information Card */}
            <Card className="p-6 space-y-4">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Listing Created By</h3>
              <div className="flex items-center space-x-3">
                <Avatar
                  name={listing.owner?.name}
                  src={listing.owner?.avatar}
                  size="lg"
                  status="online"
                />
                <div>
                  <h4 className="font-bold text-gray-900 text-base">{listing.owner?.name || 'SkillSwapper'}</h4>
                  <div className="flex items-center text-xs text-gray-500 gap-1 mt-0.5">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    <span className="font-semibold text-gray-700">{listing.owner?.rating || '5.0'}</span>
                    <span>({listing.owner?.reviewCount || 0} reviews)</span>
                  </div>
                </div>
              </div>

              {listing.owner?.bio && (
                <p className="text-xs text-gray-600 leading-relaxed italic border-l-2 border-blue-500 pl-3 py-1">
                  "{listing.owner.bio}"
                </p>
              )}

              {listing.owner?.skills && listing.owner.skills.length > 0 && (
                <div>
                  <span className="text-[11px] font-bold text-gray-400 block mb-1">User Expertise</span>
                  <div className="flex flex-wrap gap-1">
                    {listing.owner.skills.slice(0, 4).map((sk, idx) => (
                      <span key={idx} className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-medium">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <Button
                variant="ghost"
                size="sm"
                icon={User}
                className="w-full justify-center mt-2 text-xs"
                onClick={() => setView?.('profile')}
              >
                View Owner Profile
              </Button>
            </Card>
          </div>
        </div>
      </div>

      {/* Propose Swap Modal */}
      <Modal
        isOpen={showProposalModal}
        onClose={() => setShowProposalModal(false)}
        title="Propose a Skill Swap"
      >
        <form onSubmit={submitProposal} className="space-y-4">
          <p className="text-sm text-gray-600">
            Explain what skills or services you would like to trade for <strong className="text-gray-900">"{listing.title}"</strong>.
          </p>
          <TextArea
            label="Proposal Details"
            required
            placeholder="Hi! I saw your listing and I can offer web design / React development in exchange..."
            value={proposalMessage}
            onChange={(e) => setProposalMessage(e.target.value)}
            rows={4}
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button variant="secondary" onClick={() => setShowProposalModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={submittingProposal}>
              Submit Proposal
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
