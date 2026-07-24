import React, { useState, useEffect } from 'react';
import { CreditCard, Shield, CheckCircle, AlertCircle, Clock, DollarSign, ArrowLeft, Repeat } from 'lucide-react';
import { api } from '../lib/api';
import { Card, Badge, Button, EmptyState, Skeleton, useToast } from '../components/ui';

export default function Payment({ token, dealId, onPaymentComplete, setView }) {
  const toast = useToast();
  const [deal, setDeal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [paymentStep, setPaymentStep] = useState('details');

  const [paymentsEnabled, setPaymentsEnabled] = useState(
    import.meta.env.VITE_PAYMENTS_ENABLED === 'true' || import.meta.env.VITE_PAYMENTS_ENABLED === true
  );

  useEffect(() => {
    checkPaymentStatus();
    if (dealId) {
      loadDeal();
    }
  }, [dealId]);

  const checkPaymentStatus = async () => {
    try {
      const res = await api('/api/payments/status');
      setPaymentsEnabled(res.enabled !== false);
    } catch {
      setPaymentsEnabled(false);
    }
  };

  const loadDeal = async () => {
    try {
      setLoading(true);
      const data = await api(`/api/deals/${dealId}`, { token });
      setDeal(data);
    } catch (error) {
      console.error('Failed to load deal:', error);
    } finally {
      setLoading(false);
    }
  };

  const createPaymentIntent = async () => {
    if (!paymentsEnabled) {
      toast.info('Payments are coming soon! This swap is barter-only.');
      return;
    }

    try {
      setProcessing(true);
      const response = await api('/api/payments/create-intent', {
        method: 'POST',
        body: {
          dealId: dealId,
          pricingTier: deal?.pricingTier || 'basic'
        },
        token
      });

      if (response.error || response.enabled === false) {
        setPaymentsEnabled(false);
        return;
      }
      
      setPaymentStep('processing');
    } catch (error) {
      console.error('Failed to create payment intent:', error);
      if (error.message && error.message.includes('503')) {
        setPaymentsEnabled(false);
      } else {
        setPaymentStep('error');
      }
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <Skeleton height="300px" className="rounded-2xl" />
      </div>
    );
  }

  if (!deal && dealId) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <Card className="p-8">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Deal Not Found</h2>
          <p className="text-sm text-gray-600 mb-6">The deal you requested does not exist or has expired.</p>
          <Button variant="primary" onClick={() => setView?.('deals')}>
            Back to Deals
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50 pb-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => setView?.('deals')} className="mb-6">
          Back to Deals
        </Button>

        <div className="space-y-6">
          {/* Main Card */}
          <Card className="p-8 space-y-6">
            <div className="flex items-center justify-between pb-6 border-b border-gray-100">
              <div>
                <h1 className="text-2xl font-extrabold text-gray-900">Secure Payment Escrow</h1>
                <p className="text-sm text-gray-500 mt-1">SkillSwap Connect Payment Services</p>
              </div>
              <Badge variant="purple" size="md">
                <Shield className="w-4 h-4 mr-1" /> Protected
              </Badge>
            </div>

            {/* Payments Coming Soon Notice */}
            {!paymentsEnabled ? (
              <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-6 text-center space-y-4">
                <div className="w-12 h-12 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center mx-auto">
                  <Repeat className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-amber-900 mb-1">
                    Payments Coming Soon — This Swap is Barter-Only
                  </h3>
                  <p className="text-sm text-amber-800 max-w-lg mx-auto leading-relaxed">
                    Stripe credit card processing is currently offline. You can still propose skill swaps, exchange services, and settle any cash adjustments offline directly with your partner.
                  </p>
                </div>
                <div className="pt-2">
                  <Button variant="primary" onClick={() => setView?.('deals')}>
                    Go to Barter Deals
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="bg-blue-50/60 p-4 rounded-xl border border-blue-100">
                  <div className="flex justify-between items-center text-sm font-bold text-gray-900">
                    <span>{deal?.title || 'Skill Swap Service'}</span>
                    <span className="text-lg">${deal?.amount || deal?.price || 0}</span>
                  </div>
                </div>

                <Button
                  variant="primary"
                  size="lg"
                  icon={CreditCard}
                  className="w-full justify-center"
                  isLoading={processing}
                  onClick={createPaymentIntent}
                >
                  Pay Now via Stripe
                </Button>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
