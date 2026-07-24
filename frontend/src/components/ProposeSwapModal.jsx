import React, { useState, useEffect } from 'react';
import { Repeat, DollarSign, Info } from 'lucide-react';
import { api } from '../lib/api';
import { Modal, Select, Input, TextArea, Button, useToast, Skeleton } from './ui';

export default function ProposeSwapModal({
  isOpen,
  onClose,
  listing,
  token,
  onSuccess
}) {
  const toast = useToast();
  const [myListings, setMyListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(false);

  const [selectedOfferedId, setSelectedOfferedId] = useState('');
  const [offerMessage, setOfferMessage] = useState('');
  const [cashDifference, setCashDifference] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const paymentsEnabled = import.meta.env.VITE_PAYMENTS_ENABLED === 'true';

  useEffect(() => {
    if (isOpen && token) {
      fetchMyListings();
    }
  }, [isOpen, token]);

  const fetchMyListings = async () => {
    try {
      setLoadingListings(true);
      const data = await api('/api/listings/mine', { token });
      const items = data.items || data.listings || [];
      setMyListings(items);
      if (items.length > 0) {
        setSelectedOfferedId(items[0]._id);
      }
    } catch (err) {
      console.error('Failed to load user listings:', err);
    } finally {
      setLoadingListings(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!listing || !listing._id) return;
    if (!offerMessage.trim()) {
      toast.error('Please write an offer message detailing your proposal.');
      return;
    }

    try {
      setSubmitting(true);
      const body = {
        listingId: listing._id,
        offeredListingId: selectedOfferedId || null,
        offerMessage: offerMessage.trim(),
        cashDifference: cashDifference ? Number(cashDifference) : 0
      };

      const createdDeal = await api('/api/deals', {
        method: 'POST',
        token,
        body
      });

      toast.success('Skill swap proposal sent successfully!');
      if (onSuccess) onSuccess(createdDeal);
      onClose();
    } catch (err) {
      console.error('Failed to propose swap:', err);
      toast.error(err.message || 'Failed to submit proposal');
    } finally {
      setSubmitting(false);
    }
  };

  if (!listing) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Propose a Skill Swap"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="bg-blue-50/70 p-4 rounded-xl border border-blue-100 flex items-start gap-3">
          <Repeat className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="text-xs text-blue-900 leading-relaxed">
            You are proposing a swap for <strong className="font-bold text-blue-950">"{listing.title}"</strong> owned by{' '}
            <strong>{listing.owner?.name || 'Seller'}</strong>.
          </div>
        </div>

        {/* Payments Notice Banner */}
        {!paymentsEnabled && (
          <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
            <Info className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Payments coming soon — this swap is barter-only. Cash adjustments can be settled offline.</span>
          </div>
        )}

        {/* Offer Listing Selection */}
        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-gray-700">
            Which of your listings are you offering in return?
          </label>
          {loadingListings ? (
            <Skeleton height="40px" className="rounded-xl" />
          ) : (
            <Select
              value={selectedOfferedId}
              onChange={(e) => setSelectedOfferedId(e.target.value)}
            >
              <option value="">-- Cash / Custom Services Only --</option>
              {myListings.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.title} ({item.type === 'barter' ? 'Barter' : `$${item.price || 0}`})
                </option>
              ))}
            </Select>
          )}
          {myListings.length === 0 && !loadingListings && (
            <p className="text-xs text-amber-600 font-medium mt-1">
              Tip: You have no active listings. You can offer cash or describe custom skills below.
            </p>
          )}
        </div>

        {/* Cash Difference Input */}
        <Input
          label="Cash Adjustment / Difference (Optional)"
          type="number"
          min="0"
          placeholder="0"
          value={cashDifference}
          onChange={(e) => setCashDifference(e.target.value)}
          icon={DollarSign}
          helperText="Cash adjustment to balance trade value (settled offline)."
        />

        {/* Offer Message */}
        <TextArea
          label="Proposal Message & Details *"
          required
          rows={4}
          placeholder="Explain how you would like to structure the trade, your deliverables, timeline, or scope..."
          value={offerMessage}
          onChange={(e) => setOfferMessage(e.target.value)}
        />

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
          <Button variant="secondary" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button variant="primary" type="submit" isLoading={submitting} icon={Repeat}>
            Send Proposal
          </Button>
        </div>
      </form>
    </Modal>
  );
}
