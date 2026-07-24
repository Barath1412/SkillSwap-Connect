import React, { useState, useEffect } from 'react'
import { CreditCard, Shield, CheckCircle, AlertCircle, Clock, DollarSign, Users, Calendar } from 'lucide-react'
import { api } from '../lib/api'

export default function Payment({ token, dealId, onPaymentComplete }) {
  const [deal, setDeal] = useState(null)
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [paymentStep, setPaymentStep] = useState('details') // details, processing, success, error
  const [clientSecret, setClientSecret] = useState('')
  const [paymentId, setPaymentId] = useState('')

  useEffect(() => {
    if (dealId) {
      loadDeal()
    }
  }, [dealId])

  const loadDeal = async () => {
    try {
      setLoading(true)
      const data = await api(`/api/deals/${dealId}`, { token })
      setDeal(data)
    } catch (error) {
      console.error('Failed to load deal:', error)
    } finally {
      setLoading(false)
    }
  }

  const createPaymentIntent = async () => {
    try {
      setProcessing(true)
      const response = await api('/api/payments/create-intent', {
        method: 'POST',
        body: {
          dealId: dealId,
          pricingTier: deal.pricingTier || 'basic'
        },
        token
      })
      
      setClientSecret(response.clientSecret)
      setPaymentId(response.paymentId)
      setPaymentStep('processing')
    } catch (error) {
      console.error('Failed to create payment intent:', error)
      setPaymentStep('error')
    } finally {
      setProcessing(false)
    }
  }

  const handlePaymentSuccess = async () => {
    try {
      await api('/api/payments/confirm', {
        method: 'POST',
        body: { paymentId },
        token
      })
      
      setPaymentStep('success')
      if (onPaymentComplete) {
        onPaymentComplete()
      }
    } catch (error) {
      console.error('Failed to confirm payment:', error)
      setPaymentStep('error')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    )
  }

  if (!deal) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Deal not found</h2>
          <p className="text-gray-600">The deal you're looking for doesn't exist or you don't have access to it.</p>
        </div>
      </div>
    )
  }

  const getAmount = () => {
    if (deal.listing?.pricing && deal.listing.pricing[deal.pricingTier]) {
      return deal.listing.pricing[deal.pricingTier].price
    }
    return deal.amount || deal.listing?.price || 0
  }

  const getCommission = () => {
    const amount = getAmount()
    return Math.round(amount * 0.05 * 100) / 100 // 5% commission
  }

  const getNetAmount = () => {
    return getAmount() - getCommission()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <CreditCard className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Complete Payment</h1>
              <p className="text-gray-600">Secure payment for your project</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Payment Form */}
          <div className="lg:col-span-2">
            {paymentStep === 'details' && (
              <div className="bg-white rounded-2xl shadow-lg p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Payment Details</h2>
                
                <div className="space-y-6">
                  {/* Project Summary */}
                  <div className="bg-gray-50 rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Project Summary</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Service:</span>
                        <span className="font-semibold">{deal.listing?.title}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Provider:</span>
                        <span className="font-semibold">{deal.seller?.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Package:</span>
                        <span className="font-semibold capitalize">{deal.pricingTier || 'Basic'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Delivery:</span>
                        <span className="font-semibold">
                          {deal.listing?.pricing?.[deal.pricingTier]?.deliveryTime || '3 days'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Security Notice */}
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
                    <div className="flex items-start space-x-3">
                      <Shield className="h-6 w-6 text-blue-600 mt-1" />
                      <div>
                        <h4 className="text-lg font-semibold text-blue-900 mb-2">Secure Payment Protection</h4>
                        <p className="text-blue-800 mb-3">
                          Your payment is protected by our secure escrow system. Funds are held safely until project completion.
                        </p>
                        <ul className="text-sm text-blue-700 space-y-1">
                          <li>• Payment held in secure escrow</li>
                          <li>• Released only after project completion</li>
                          <li>• Full refund if project doesn't meet requirements</li>
                          <li>• 24/7 dispute resolution support</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Payment Button */}
                  <button
                    onClick={createPaymentIntent}
                    disabled={processing}
                    className="btn-primary w-full py-4 text-lg font-semibold"
                  >
                    {processing ? (
                      <div className="flex items-center justify-center space-x-2">
                        <div className="loading-spinner h-5 w-5"></div>
                        <span>Processing...</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center space-x-2">
                        <CreditCard className="h-5 w-5" />
                        <span>Pay ${getAmount()} Securely</span>
                      </div>
                    )}
                  </button>
                </div>
              </div>
            )}

            {paymentStep === 'processing' && (
              <div className="bg-white rounded-2xl shadow-lg p-8">
                <div className="text-center">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Clock className="h-8 w-8 text-blue-600 animate-pulse" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">Processing Payment</h2>
                  <p className="text-gray-600 mb-8">
                    Please wait while we process your payment securely...
                  </p>
                  
                  {/* Stripe Elements would be integrated here */}
                  <div className="bg-gray-100 rounded-xl p-8 mb-6">
                    <p className="text-gray-500">Stripe payment form will be integrated here</p>
                    <button
                      onClick={handlePaymentSuccess}
                      className="btn-primary mt-4"
                    >
                      Simulate Payment Success
                    </button>
                  </div>
                </div>
              </div>
            )}

            {paymentStep === 'success' && (
              <div className="bg-white rounded-2xl shadow-lg p-8">
                <div className="text-center">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle className="h-8 w-8 text-green-600" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">Payment Successful!</h2>
                  <p className="text-gray-600 mb-8">
                    Your payment has been processed and is now held securely in escrow.
                  </p>
                  
                  <div className="bg-green-50 border border-green-200 rounded-xl p-6 mb-6">
                    <h4 className="font-semibold text-green-900 mb-2">What happens next?</h4>
                    <ul className="text-sm text-green-800 space-y-1 text-left">
                      <li>• Your project will start immediately</li>
                      <li>• You'll receive updates as work progresses</li>
                      <li>• Funds will be released after project completion</li>
                      <li>• You can track progress in your dashboard</li>
                    </ul>
                  </div>
                  
                  <button
                    onClick={() => onPaymentComplete && onPaymentComplete()}
                    className="btn-primary"
                  >
                    Continue to Dashboard
                  </button>
                </div>
              </div>
            )}

            {paymentStep === 'error' && (
              <div className="bg-white rounded-2xl shadow-lg p-8">
                <div className="text-center">
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <AlertCircle className="h-8 w-8 text-red-600" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">Payment Failed</h2>
                  <p className="text-gray-600 mb-8">
                    There was an error processing your payment. Please try again.
                  </p>
                  
                  <button
                    onClick={() => setPaymentStep('details')}
                    className="btn-primary"
                  >
                    Try Again
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Payment Summary */}
          <div className="space-y-6">
            {/* Order Summary */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Order Summary</h3>
              
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Service Fee</span>
                  <span className="font-semibold">${getAmount()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Platform Commission (5%)</span>
                  <span className="font-semibold">${getCommission()}</span>
                </div>
                <div className="border-t border-gray-200 pt-4">
                  <div className="flex justify-between">
                    <span className="text-lg font-bold text-gray-900">Total</span>
                    <span className="text-lg font-bold text-gray-900">${getAmount()}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-500 mt-1">
                    <span>Provider receives:</span>
                    <span>${getNetAmount()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Project Timeline */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Project Timeline</h3>
              
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Payment Confirmed</p>
                    <p className="text-sm text-gray-500">Funds secured in escrow</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <Users className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Project Started</p>
                    <p className="text-sm text-gray-500">Work begins immediately</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                    <Calendar className="h-4 w-4 text-gray-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Delivery Expected</p>
                    <p className="text-sm text-gray-500">
                      {deal.listing?.pricing?.[deal.pricingTier]?.deliveryTime || '3 days'}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                    <DollarSign className="h-4 w-4 text-gray-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Payment Released</p>
                    <p className="text-sm text-gray-500">After project completion</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Security Badges */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Security & Protection</h3>
              
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <Shield className="h-5 w-5 text-green-600" />
                  <span className="text-sm text-gray-700">SSL Encrypted</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Shield className="h-5 w-5 text-blue-600" />
                  <span className="text-sm text-gray-700">Escrow Protection</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Shield className="h-5 w-5 text-purple-600" />
                  <span className="text-sm text-gray-700">Dispute Resolution</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Shield className="h-5 w-5 text-orange-600" />
                  <span className="text-sm text-gray-700">Money Back Guarantee</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
