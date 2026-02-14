import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { initiateSTKPush, checkTransactionStatus } from '../services/mockPayHero';
import { MOCK_LISTINGS, MPESA_COLOR } from '../constants';
import { CheckCircle, Loader2, Smartphone } from 'lucide-react';

export const Checkout: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const listing = MOCK_LISTINGS.find(l => l.id === id);

  const [step, setStep] = useState<'details' | 'processing' | 'success'>('details');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  if (!listing) return <div>Listing not found</div>;

  const totalCost = listing.pricePerKg * 100; // Mock buying 100kg fixed for demo

  const handlePayment = async () => {
    if (!phoneNumber.startsWith('254')) {
      alert("Please use format 2547...");
      return;
    }

    setStep('processing');
    setStatusMessage("Sending STK Push to your phone...");

    try {
      // 1. Initiate STK Push
      const response = await initiateSTKPush(phoneNumber, totalCost);
      
      if (response.success && response.transactionId) {
        setStatusMessage("Enter M-Pesa PIN on your phone...");
        
        // 2. Poll for status (Simulating Webhook/Callback)
        // In real app: Server waits for callback, Client polls server status
        const pollResult = await checkTransactionStatus(response.transactionId);
        
        if (pollResult.status === 'SUCCESS') {
          setStep('success');
        } else {
          setStep('details');
          alert("Payment failed or timed out.");
        }
      }
    } catch (e) {
      console.error(e);
      setStep('details');
      alert("System error. Try again.");
    }
  };

  return (
    <div className="p-4 max-w-md mx-auto h-screen flex flex-col justify-center">
      {step === 'details' && (
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <h2 className="text-xl font-bold mb-4">Confirm Order</h2>
          
          <div className="bg-gray-50 p-4 rounded-lg mb-4">
            <div className="flex justify-between mb-2">
              <span className="text-gray-600">Product</span>
              <span className="font-medium">{listing.cropType} (Grade {listing.grade})</span>
            </div>
            <div className="flex justify-between mb-2">
              <span className="text-gray-600">Quantity</span>
              <span className="font-medium">100 KG</span>
            </div>
            <div className="flex justify-between border-t pt-2 mt-2">
              <span className="font-bold">Total (Escrow)</span>
              <span className="font-bold text-mpesa">KES {totalCost.toLocaleString()}</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Funds are held in Escrow by Pay Hero until you scan the farmer's QR code.
            </p>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">M-Pesa Number</label>
            <div className="relative">
              <Smartphone className="absolute left-3 top-3 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="254712345678" 
                className="w-full pl-10 p-3 border border-gray-300 rounded-lg"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
              />
            </div>
          </div>

          <button 
            onClick={handlePayment}
            className="w-full bg-mpesa text-white font-bold py-3 rounded-lg shadow-md hover:bg-green-600 transition-colors"
          >
            Pay Securely with M-Pesa
          </button>
        </div>
      )}

      {step === 'processing' && (
        <div className="text-center p-8 bg-white rounded-xl shadow-lg">
          <Loader2 size={48} className="animate-spin text-mpesa mx-auto mb-4" />
          <h3 className="text-lg font-bold mb-2">Check your phone</h3>
          <p className="text-gray-600">{statusMessage}</p>
        </div>
      )}

      {step === 'success' && (
        <div className="text-center p-8 bg-white rounded-xl shadow-lg border-t-4 border-mpesa">
          <CheckCircle size={64} className="text-mpesa mx-auto mb-4" />
          <h3 className="text-xl font-bold mb-2">Payment Secured!</h3>
          <p className="text-gray-600 mb-6">Funds are now in Escrow. Proceed to the farmer and scan their QR code to release payment.</p>
          <button 
            onClick={() => navigate('/handshake')}
            className="w-full bg-gray-900 text-white font-bold py-3 rounded-lg"
          >
            Go to Handshake
          </button>
        </div>
      )}
    </div>
  );
};