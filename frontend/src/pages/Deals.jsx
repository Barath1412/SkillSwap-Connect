import React, { useState, useEffect, useCallback } from 'react';
import { 
  CheckCircle, 
  XCircle, 
  Play, 
  MessageSquare, 
  Ban, 
  Repeat, 
  DollarSign, 
  Clock, 
  Users, 
  ArrowRight,
  Sparkles,
  Layers,
  Star
} from 'lucide-react';
import { api } from '../lib/api';
import { Card, Badge, Avatar, Button, Skeleton, EmptyState, ErrorState, Modal, TextArea, useToast } from '../components/ui';

export default function Deals({ token, user, setView, setSelectedConversation }) {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('incoming'); // incoming | outgoing | completed
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState({});

  // Review Modal State
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewDeal, setReviewDeal] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchDeals = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let url = '/api/deals';
      if (activeTab === 'incoming') {
        url = '/api/deals?role=incoming';
      } else if (activeTab === 'outgoing') {
        url = '/api/deals?role=outgoing';
      } else if (activeTab === 'completed') {
        url = '/api/deals?status=completed';
      }

      const data = await api(url, { token });
      const dealItems = data.deals || data.items || [];
      setDeals(dealItems);
    } catch (err) {
      console.error('Failed to load deals:', err);
      setError(err.message || 'Failed to fetch deals');
    } finally {
      setLoading(false);
    }
  }, [activeTab, token]);

  useEffect(() => {
    if (token) {
      fetchDeals();
    }
  }, [token, fetchDeals]);

  // Handle deal status transitions with Optimistic UI & Rollback
  const handleStatusChange = async (dealId, targetStatus) => {
    const previousDeals = [...deals];

    // Optimistic UI update
    setDeals((prev) =>
      prev.map((d) => {
        if (d._id === dealId) {
          const updated = { ...d, status: targetStatus };
          if (user) {
            const isOwner = (d.seller?._id || d.seller) === user.id;
            const isRequester = (d.buyer?._id || d.buyer) === user.id;
            if (targetStatus === 'completed') {
              if (isRequester) updated.requesterConfirmed = true;
              if (isOwner) updated.ownerConfirmed = true;
              if (updated.requesterConfirmed && updated.ownerConfirmed) {
                updated.status = 'completed';
              }
            }
          }
          return updated;
        }
        return d;
      })
    );

    setActionLoading((prev) => ({ ...prev, [dealId]: true }));

    try {
      const res = await api(`/api/deals/${dealId}/status`, {
        method: 'PATCH',
        token,
        body: { status: targetStatus }
      });

      toast.success(res.message || `Deal status updated to ${targetStatus}`);

      if (res.deal) {
        setDeals((prev) => prev.map((d) => (d._id === dealId ? res.deal : d)));
      }
    } catch (err) {
      console.error('Deal action error:', err);
      toast.error(err.message || 'Failed to update deal status');
      setDeals(previousDeals);
    } finally {
      setActionLoading((prev) => ({ ...prev, [dealId]: false }));
    }
  };

  const handleOpenChat = async (deal) => {
    if (deal.conversation) {
      const conv = typeof deal.conversation === 'object' ? deal.conversation : { _id: deal.conversation };
      if (setSelectedConversation) setSelectedConversation(conv);
      if (setView) setView('messages');
      return;
    }

    try {
      const recipient = (deal.seller?._id || deal.seller) === user.id ? deal.buyer : deal.seller;
      const recipientId = recipient._id || recipient;

      const res = await api('/api/messages/conversation', {
        method: 'POST',
        token,
        body: { recipientId, dealId: deal._id }
      });

      if (res.conversation) {
        if (setSelectedConversation) setSelectedConversation(res.conversation);
        if (setView) setView('messages');
      }
    } catch (err) {
      toast.error(err.message || 'Could not open chat thread');
    }
  };

  const openReviewModal = (deal) => {
    setReviewDeal(deal);
    setReviewRating(5);
    setReviewComment('');
    setShowReviewModal(true);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewDeal) return;
    if (!reviewComment.trim()) {
      toast.error('Please enter a review comment');
      return;
    }

    try {
      setSubmittingReview(true);
      const res = await api('/api/reviews', {
        method: 'POST',
        token,
        body: {
          dealId: reviewDeal._id,
          rating: reviewRating,
          comment: reviewComment.trim()
        }
      });

      toast.success('Review submitted successfully!');
      setShowReviewModal(false);
      
      // Update local deal state to show review submitted
      const isOwner = (reviewDeal.seller?._id || reviewDeal.seller) === user?.id;
      setDeals((prev) =>
        prev.map((d) => {
          if (d._id === reviewDeal._id) {
            return {
              ...d,
              [isOwner ? 'sellerReview' : 'buyerReview']: res.review._id
            };
          }
          return d;
        })
      );
    } catch (err) {
      console.error('Failed to submit review:', err);
      toast.error(err.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return { variant: 'warning', label: '⏳ Pending Approval' };
      case 'accepted':
        return { variant: 'purple', label: '✅ Proposal Accepted' };
      case 'in_progress':
        return { variant: 'indigo', label: '⚡ In Progress' };
      case 'completed':
        return { variant: 'success', label: '🎉 Completed' };
      case 'rejected':
        return { variant: 'danger', label: '❌ Rejected' };
      case 'cancelled':
        return { variant: 'secondary', label: '🚫 Cancelled' };
      default:
        return { variant: 'secondary', label: status };
    }
  };

  if (!token) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <Card className="max-w-md mx-auto p-8">
          <h2 className="text-xl font-bold text-gray-900 mb-2">Login Required</h2>
          <p className="text-sm text-gray-600 mb-6">Please log in to manage your proposals and deals.</p>
          <Button variant="primary" onClick={() => setView?.('login')}>
            Log In Now
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50 pb-16">
      {/* Header Banner */}
      <div className="bg-white border-b border-gray-100 py-8 px-4 mb-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Skill Barter & Project Deals
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Track proposals, approve trades, manage active milestones, and mark projects complete.
            </p>
          </div>
          <Button variant="primary" icon={Repeat} onClick={() => setView?.('browse')}>
            Explore New Swaps
          </Button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Navigation Tabs */}
        <div className="bg-white rounded-2xl p-2 shadow-xs border border-gray-100 mb-8 flex flex-wrap gap-2">
          {[
            { id: 'incoming', label: 'Incoming Proposals', icon: Sparkles },
            { id: 'outgoing', label: 'Outgoing Proposals', icon: Repeat },
            { id: 'completed', label: 'Completed Deals', icon: CheckCircle }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Section */}
        {error ? (
          <ErrorState
            title="Could not load deals"
            description={error}
            onRetry={fetchDeals}
          />
        ) : loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} height="200px" className="rounded-2xl" />
            ))}
          </div>
        ) : deals.length === 0 ? (
          <EmptyState
            icon={Layers}
            title={`No ${activeTab} deals found`}
            description={
              activeTab === 'incoming'
                ? "You haven't received any swap proposals on your listings yet."
                : activeTab === 'outgoing'
                ? "You haven't submitted any swap proposals yet."
                : "No completed deals recorded in your account history."
            }
            action={
              <Button variant="primary" onClick={() => setView?.('browse')}>
                Browse Listings
              </Button>
            }
          />
        ) : (
          <div className="space-y-6">
            {deals.map((deal) => {
              const isOwner = (deal.seller?._id || deal.seller) === user?.id;
              const isRequester = (deal.buyer?._id || deal.buyer) === user?.id;
              const badge = getStatusBadge(deal.status);
              const isLoading = actionLoading[deal._id];

              const userConfirmed = isRequester ? deal.requesterConfirmed : deal.ownerConfirmed;
              const hasReviewed = isOwner ? !!deal.sellerReview : !!deal.buyerReview;

              return (
                <Card key={deal._id} className="p-6 sm:p-8 space-y-6">
                  {/* Card Header */}
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-gray-100">
                    <div className="flex items-center gap-2">
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                      <span className="text-xs text-gray-400 font-medium">
                        Created {new Date(deal.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-xs text-right">
                        <span className="text-gray-400 block font-medium">Role</span>
                        <span className="font-bold text-gray-800">
                          {isOwner ? 'Listing Owner' : 'Requester'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Swap Both Sides Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50/70 p-4 rounded-xl border border-gray-100">
                    {/* Requested Listing */}
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                        Requested Service
                      </span>
                      <h4 className="font-bold text-gray-900 text-sm sm:text-base">
                        {deal.listing?.title || deal.title}
                      </h4>
                      <p className="text-xs text-gray-600 line-clamp-2">
                        {deal.listing?.description || deal.description}
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <Avatar name={deal.seller?.name} src={deal.seller?.avatar} size="xs" />
                        <span className="text-xs text-gray-700 font-medium">
                          {deal.seller?.name || 'Owner'}
                        </span>
                      </div>
                    </div>

                    {/* Offered Listing / Terms */}
                    <div className="space-y-2 border-t md:border-t-0 md:border-l border-gray-200 pt-4 md:pt-0 md:pl-6">
                      <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                        Offered in Return
                      </span>
                      {deal.offeredListing ? (
                        <>
                          <h4 className="font-bold text-gray-900 text-sm sm:text-base">
                            {deal.offeredListing.title}
                          </h4>
                          <p className="text-xs text-gray-600 line-clamp-2">
                            {deal.offeredListing.description}
                          </p>
                        </>
                      ) : (
                        <p className="text-xs text-gray-600 italic">
                          No specific listing offered (Custom skills / cash proposal).
                        </p>
                      )}

                      {deal.cashDifference > 0 && (
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md mt-1 flex-wrap">
                          <div className="flex items-center gap-1">
                            <DollarSign className="w-3.5 h-3.5" />
                            <span>+${deal.cashDifference} Cash Adjustment</span>
                          </div>
                          <span className="text-[10px] bg-emerald-200/60 text-emerald-900 px-1.5 py-0.5 rounded font-semibold">
                            settled offline
                          </span>
                        </div>
                      )}

                      <div className="flex items-center gap-2 pt-1">
                        <Avatar name={deal.buyer?.name} src={deal.buyer?.avatar} size="xs" />
                        <span className="text-xs text-gray-700 font-medium">
                          {deal.buyer?.name || 'Requester'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Proposal Message */}
                  {deal.offerMessage && (
                    <div className="text-xs text-gray-700 bg-blue-50/50 p-3 rounded-xl border border-blue-100/60">
                      <strong className="text-blue-900 font-semibold block mb-1">Proposal Note:</strong>
                      <p className="leading-relaxed">{deal.offerMessage}</p>
                    </div>
                  )}

                  {/* Action Buttons Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-gray-100">
                    <div className="flex items-center gap-2">
                      {(deal.status === 'accepted' || deal.status === 'in_progress' || deal.status === 'completed') && (
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={MessageSquare}
                          onClick={() => handleOpenChat(deal)}
                        >
                          Open Chat
                        </Button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 ml-auto">
                      {/* PENDING ACTIONS */}
                      {deal.status === 'pending' && (
                        <>
                          {isOwner && (
                            <>
                              <Button
                                variant="primary"
                                size="sm"
                                icon={CheckCircle}
                                isLoading={isLoading}
                                onClick={() => handleStatusChange(deal._id, 'accepted')}
                              >
                                Accept Proposal
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                icon={XCircle}
                                isLoading={isLoading}
                                onClick={() => handleStatusChange(deal._id, 'rejected')}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={Ban}
                            isLoading={isLoading}
                            onClick={() => handleStatusChange(deal._id, 'cancelled')}
                          >
                            Cancel Proposal
                          </Button>
                        </>
                      )}

                      {/* ACCEPTED ACTIONS */}
                      {deal.status === 'accepted' && (
                        <>
                          <Button
                            variant="primary"
                            size="sm"
                            icon={Play}
                            isLoading={isLoading}
                            onClick={() => handleStatusChange(deal._id, 'in_progress')}
                          >
                            Start Project
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={Ban}
                            isLoading={isLoading}
                            onClick={() => handleStatusChange(deal._id, 'cancelled')}
                          >
                            Cancel Deal
                          </Button>
                        </>
                      )}

                      {/* IN_PROGRESS ACTIONS */}
                      {deal.status === 'in_progress' && (
                        <>
                          <Button
                            variant={userConfirmed ? 'secondary' : 'success'}
                            size="sm"
                            icon={CheckCircle}
                            isLoading={isLoading}
                            disabled={userConfirmed}
                            onClick={() => handleStatusChange(deal._id, 'completed')}
                          >
                            {userConfirmed ? 'Confirmed (Waiting for partner)' : 'Mark Completed'}
                          </Button>
                        </>
                      )}

                      {/* COMPLETED ACTIONS - LEAVE REVIEW */}
                      {deal.status === 'completed' && (
                        hasReviewed ? (
                          <Badge variant="success" size="sm" icon={CheckCircle}>
                            Review Submitted
                          </Badge>
                        ) : (
                          <Button
                            variant="primary"
                            size="sm"
                            icon={Star}
                            onClick={() => openReviewModal(deal)}
                          >
                            Leave a Review
                          </Button>
                        )
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Review Submission Modal */}
      <Modal
        isOpen={showReviewModal}
        onClose={() => setShowReviewModal(false)}
        title="Leave a Review"
      >
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <p className="text-sm text-gray-600">
            Rate your experience working with{' '}
            <strong className="text-gray-900 font-bold">
              {reviewDeal && ((reviewDeal.seller?._id || reviewDeal.seller) === user?.id ? reviewDeal.buyer?.name : reviewDeal.seller?.name) || 'Partner'}
            </strong>.
          </p>

          {/* 1-5 Star Rating Selector */}
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-gray-700">Rating *</label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className="p-1 text-2xl transition-transform hover:scale-125 focus:outline-none cursor-pointer"
                >
                  <Star
                    className={`w-8 h-8 ${
                      star <= reviewRating
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
              <span className="text-sm font-bold text-gray-700 ml-2">{reviewRating} / 5 Stars</span>
            </div>
          </div>

          <TextArea
            label="Review Comment *"
            required
            rows={4}
            maxLength={500}
            placeholder="Describe the quality of communication, timeliness, and skill delivery..."
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button variant="secondary" onClick={() => setShowReviewModal(false)} type="button">
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={submittingReview} icon={Star}>
              Submit Review
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
