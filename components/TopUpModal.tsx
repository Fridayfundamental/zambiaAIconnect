import React, { useState } from 'react';
import { PricingPackage, PaymentProvider } from '../types';
import { Loader2, CheckCircle, Smartphone, Wifi, CreditCard, X, ShieldCheck } from 'lucide-react';

interface TopUpModalProps {
  onClose: () => void;
  onSuccess: (credits: number) => void;
}

const PACKAGES: PricingPackage[] = [
  {
    id: 'starter',
    name: 'Starter',
    price: 2,
    credits: 5,
    description: 'Quick answers',
    color: 'bg-white border-slate-200 text-slate-700'
  },
  {
    id: 'standard',
    name: 'Value Pack',
    price: 5,
    credits: 15,
    description: 'Most Popular',
    color: 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200 text-emerald-800'
  },
  {
    id: 'pro',
    name: 'Power User',
    price: 20,
    credits: 80,
    description: 'Best Value',
    color: 'bg-slate-900 border-slate-900 text-white'
  }
];

const TopUpModal: React.FC<TopUpModalProps> = ({ onClose, onSuccess }) => {
  const [selectedPkg, setSelectedPkg] = useState<PricingPackage | null>(null);
  const [provider, setProvider] = useState<PaymentProvider | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handlePayment = () => {
    if (!selectedPkg || !provider || phoneNumber.length < 9) return;

    setIsProcessing(true);

    // Simulate network request delay
    setTimeout(() => {
      setIsProcessing(false);
      setIsSuccess(true);
      
      // Wait a moment to show success state before closing
      setTimeout(() => {
        onSuccess(selectedPkg.credits);
      }, 1500);
    }, 2500);
  };

  if (isSuccess) {
    return (
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-300">
        <div className="bg-white rounded-3xl w-full max-w-sm p-10 flex flex-col items-center shadow-2xl scale-100 animate-in zoom-in-95 duration-200">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6 text-green-600 animate-bounce">
            <CheckCircle size={40} className="fill-current text-white" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Payment Successful!</h2>
          <p className="text-slate-500 text-center mb-6">
            Your account has been topped up with <strong className="text-slate-900">{selectedPkg?.credits} tokens</strong>.
          </p>
          <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden">
             <div className="h-full bg-green-500 animate-[pulse_1s_ease-in-out_infinite]"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center sm:p-4 animate-in fade-in duration-200">
      <div 
        className="bg-white w-full max-w-lg sm:rounded-3xl rounded-t-3xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white/95 backdrop-blur-md z-10">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Add Credits</h2>
            <p className="text-xs text-slate-500">Secure Mobile Money Payment</p>
          </div>
          <button onClick={onClose} className="bg-slate-100 hover:bg-slate-200 p-2 rounded-full text-slate-500 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-8">
          
          {/* Step 1: Select Package */}
          <section>
            <div className="flex items-center gap-2 mb-4">
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">1</div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Select Bundle</h3>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PACKAGES.map((pkg) => (
                <button
                  key={pkg.id}
                  onClick={() => setSelectedPkg(pkg)}
                  className={`relative p-4 rounded-2xl border text-left transition-all duration-200 group ${
                    selectedPkg?.id === pkg.id 
                      ? 'ring-2 ring-emerald-500 ring-offset-2 scale-[1.02] shadow-lg' 
                      : 'hover:border-slate-300 hover:shadow-md'
                  } ${pkg.color} ${selectedPkg?.id === pkg.id && pkg.id === 'pro' ? 'bg-slate-800' : ''}`}
                >
                  {pkg.id === 'standard' && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                          POPULAR
                      </div>
                  )}
                   {pkg.id === 'pro' && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                          BEST VALUE
                      </div>
                  )}

                  <div className="flex flex-col h-full justify-between gap-2">
                    <div>
                        <span className="block text-xs font-medium opacity-70 uppercase">{pkg.name}</span>
                        <div className="flex items-baseline gap-0.5">
                            <span className="text-lg font-bold">K</span>
                            <span className="text-3xl font-extrabold">{pkg.price}</span>
                        </div>
                    </div>
                    <div className="pt-2 border-t border-black/5 mt-1">
                         <span className="font-bold flex items-center gap-1">
                            <Wifi size={14} />
                            {pkg.credits} Tokens
                        </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Step 2: Payment Method */}
          <section className={`transition-opacity duration-300 ${selectedPkg ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
             <div className="flex items-center gap-2 mb-4">
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">2</div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Network Provider</h3>
            </div>
            
            <div className="grid grid-cols-3 gap-3 mb-6">
              {(['AIRTEL', 'MTN', 'ZAMTEL'] as PaymentProvider[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setProvider(p)}
                  className={`py-4 px-2 rounded-xl border text-sm font-bold transition-all flex flex-col items-center gap-2 ${
                    provider === p 
                      ? `bg-slate-50 border-emerald-500 text-emerald-700 ring-1 ring-emerald-500` 
                      : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Smartphone size={20} className={provider === p ? 'text-emerald-600' : 'text-slate-400'} />
                  {p}
                </button>
              ))}
            </div>

            <div className={`transition-all duration-300 overflow-hidden ${provider ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'}`}>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
                Mobile Number
                </label>
                <div className="flex gap-3">
                    <div className="flex items-center px-4 border border-slate-200 rounded-xl bg-slate-50 text-slate-500 font-medium select-none">
                    +260
                    </div>
                    <input
                    type="tel"
                    placeholder="977 123 456"
                    autoFocus={!!provider}
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                    className="flex-1 p-4 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none w-full font-mono text-lg text-slate-900 placeholder:text-slate-300 transition-all"
                />
                </div>
            </div>
          </section>
        </div>

        {/* Footer Action */}
        <div className="p-5 border-t border-slate-100 bg-slate-50/80 backdrop-blur mt-auto sticky bottom-0 rounded-b-3xl">
           {selectedPkg && (
             <div className="flex justify-between items-center mb-4 px-1">
                <span className="text-sm text-slate-500">Total to pay</span>
                <span className="text-xl font-extrabold text-slate-900">K{selectedPkg.price}.00</span>
             </div>
           )}
          
          <button
            onClick={handlePayment}
            disabled={!selectedPkg || !provider || phoneNumber.length < 9 || isProcessing}
            className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg active:scale-[0.98] ${
              !selectedPkg || !provider || phoneNumber.length < 9 || isProcessing
                ? 'bg-slate-200 text-slate-400 shadow-none cursor-not-allowed'
                : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-300 hover:shadow-slate-400'
            }`}
          >
            {isProcessing ? (
              <>
                <Loader2 className="animate-spin" /> Processing Payment...
              </>
            ) : (
              <>
                 <CreditCard size={20} />
                 Confirm Payment
              </>
            )}
          </button>
          
          <div className="flex items-center justify-center gap-1.5 mt-3 text-[10px] text-slate-400 uppercase tracking-wider font-medium">
             <ShieldCheck size={12} className="text-emerald-500" />
             Secure Transaction via {provider || 'Mobile Money'}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopUpModal;