import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  KeyRound,
  Mail,
  Package,
  Palette,
  Receipt,
  RefreshCw,
  Truck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { User } from 'firebase/auth';
import { DispatchedEmail, Order, UserProfile } from '../types';
import { formatCurrency } from '../utils/imageHelpers';
import { ResilientImage } from './ResilientImage';
import { AddressAutocompleteInput } from './AddressAutocompleteInput';

interface CollectorAccountPageProps {
  currentUser: User | null;
  userProfile: UserProfile | null;
  orders: Order[];
  guestOrders?: Order[];
  dispatchedEmails: DispatchedEmail[];
  getIdToken: () => Promise<string>;
  onBack: () => void;
  onGoToAuth: (mode?: 'login' | 'register') => void;
  onCancelOrder: (orderId: string) => Promise<void>;
  onUpdateProfile: (updates: {
    displayName: string;
    phone: string;
    shippingAddress: string;
  }) => Promise<void>;
  onViewReceipt?: (order: Order) => void;
  onOpenProduct?: (productId: string) => void;
}

export const CollectorAccountPage: React.FC<CollectorAccountPageProps> = ({
  currentUser,
  userProfile,
  orders,
  guestOrders = [],
  dispatchedEmails,
  getIdToken,
  onBack,
  onGoToAuth,
  onCancelOrder,
  onUpdateProfile,
  onViewReceipt,
  onOpenProduct,
}) => {
  const apiEnabled = userProfile?.apiAccessEnabled === true;

  const [activeTab, setActiveTab] = useState<'orders' | 'profile' | 'emails' | 'api'>('orders');
  const [displayName, setDisplayName] = useState(
    userProfile?.displayName || currentUser?.displayName || ''
  );
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(userProfile?.shippingAddress || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);

  // Reseller API state (only active when Admin explicitly enables apiAccessEnabled === true)
  const [partnerStatusLoaded, setPartnerStatusLoaded] = useState(false);
  const [keyPrefix, setKeyPrefix] = useState<string>('');
  const [issuedApiKey, setIssuedApiKey] = useState<string>('');
  const [apiBusy, setApiBusy] = useState(false);
  const [apiError, setApiError] = useState('');
  const [copiedKey, setCopiedKey] = useState(false);
  const [sampleCatalogCount, setSampleCatalogCount] = useState<number | null>(null);

  useEffect(() => {
    if (!apiEnabled && activeTab === 'api') {
      setActiveTab('orders');
    }
  }, [apiEnabled, activeTab]);

  useEffect(() => {
    if (dispatchedEmails.length > 0 && !selectedEmailId) {
      setSelectedEmailId(dispatchedEmails[0].id);
    }
  }, [dispatchedEmails, selectedEmailId]);

  useEffect(() => {
    if (!apiEnabled || activeTab !== 'api' || !currentUser || !currentUser.emailVerified) return;
    let cancelled = false;
    (async () => {
      try {
        const token = await getIdToken();
        const res = await fetch('/api/partner/status', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          setKeyPrefix(data.apiKeyPrefix || '');
          setPartnerStatusLoaded(true);
        }
      } catch {
        if (!cancelled) setPartnerStatusLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiEnabled, activeTab, currentUser, getIdToken]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await onUpdateProfile({
        displayName: displayName.trim() || currentUser?.displayName || 'Collector',
        phone: phone.trim(),
        shippingAddress: shippingAddress.trim(),
      });
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2000);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleMintPartnerKey = async () => {
    setApiBusy(true);
    setApiError('');
    try {
      const token = await getIdToken();
      const res = await fetch('/api/partner/key', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not generate reseller API key.');
      }
      setIssuedApiKey(data.apiKey || '');
      setKeyPrefix(data.apiKeyPrefix || '');
      setPartnerStatusLoaded(true);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to generate API key.');
    } finally {
      setApiBusy(false);
    }
  };

  const handleTestResellerFeed = async () => {
    if (!issuedApiKey) {
      setApiError('Generate a reseller key above first to live-test the catalog feed.');
      return;
    }
    setApiBusy(true);
    setApiError('');
    try {
      const res = await fetch('/api/v1/reseller/catalog', {
        headers: { 'x-api-key': issuedApiKey },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Catalog feed test failed.');
      }
      setSampleCatalogCount(Array.isArray(data.products) ? data.products.length : 0);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Catalog feed request failed.');
    } finally {
      setApiBusy(false);
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 1800);
    } catch {
      // Clipboard blocked in strict sandbox; ignore silently
    }
  };

  const selectedEmail =
    dispatchedEmails.find((e) => e.id === selectedEmailId) || dispatchedEmails[0] || null;
  const originUrl = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FAF7F5] text-[#23141D]">
      <div className="bg-white/80 border-b border-[#E6D9D5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-3.5 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E2347] hover:text-[#471835]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Storefront
          </button>
          <span className="text-xs text-[#6E5863] truncate">
            {currentUser ? currentUser.email : 'Collector Portal'}
          </span>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12 space-y-6"
      >
        <div>
          <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A] mb-1">
            Collector Account &amp; Orders
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#23141D]">
            Your adoptions &amp; delivery profile
          </h1>
        </div>

        {!currentUser ? (
          <div className="space-y-6">
            {guestOrders.length > 0 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                    Guest Orders Saved on This Browser ({guestOrders.length})
                  </h2>
                  <span className="text-xs text-[#6E5863]">
                    Purchased without an account
                  </span>
                </div>
                {guestOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white border border-[#E6D9D5] rounded-2xl p-5 space-y-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6D9D5] pb-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-medium text-[#23141D]">
                          {order.orderNumber}
                        </span>
                        <span aria-hidden="true" className="text-[#6E5863]">
                          ·
                        </span>
                        <span className="text-[#6E5863]">
                          {order.orderType === 'custom'
                            ? 'Custom Commission'
                            : 'Guest Order'}
                        </span>
                        <span aria-hidden="true" className="text-[#6E5863]">
                          ·
                        </span>
                        <span className="font-medium text-[#5E2347]">{order.status}</span>
                      </div>
                      <span className="text-sm font-semibold tabular-nums text-[#5E2347]">
                        {formatCurrency(order.totalAmount)}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {order.items.map((item, idx) => (
                        <div key={`${item.productId}-${idx}`} className="flex items-center gap-3.5">
                          <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#F4ECE9] shrink-0">
                            <ResilientImage
                              src={item.image}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            {onOpenProduct && item.productId && !item.isCustom ? (
                              <button
                                type="button"
                                onClick={() => onOpenProduct(item.productId)}
                                className="text-sm font-medium text-[#5E2347] hover:underline truncate block text-left max-w-full"
                              >
                                {item.title}
                              </button>
                            ) : (
                              <p className="text-sm font-medium text-[#23141D] truncate">
                                {item.title}
                              </p>
                            )}
                            <p className="text-xs text-[#6E5863]">
                              Qty {item.quantity} · {formatCurrency(item.price)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-[#E6D9D5] text-xs text-[#6E5863] flex flex-wrap items-center justify-between gap-2">
                      <span>Ship to: {order.shippingAddress}</span>
                      <div className="flex items-center gap-3">
                        <span>Receipt email: {order.customerEmail}</span>
                        {onViewReceipt && (
                          <button
                            type="button"
                            onClick={() => onViewReceipt(order)}
                            className="inline-flex items-center gap-1 font-medium text-[#5E2347] hover:underline"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            Purchase Receipt
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="bg-white border border-[#E6D9D5] rounded-2xl p-8 sm:p-10 text-center space-y-4">
              <p className="font-display text-2xl text-[#23141D]">
                {guestOrders.length > 0
                  ? 'Optional Collector Account'
                  : 'Track orders or shop without an account'}
              </p>
              <p className="text-sm text-[#6E5863] max-w-md mx-auto">
                You can adopt dolls and submit custom orders as a guest anytime, or sign in to
                sync your shipping profile across devices.
              </p>
              <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onGoToAuth('login')}
                  className="btn-shine px-4 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835]"
                >
                  Sign In with Email
                </button>
                <button
                  type="button"
                  onClick={() => onGoToAuth('register')}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] text-[#23141D] hover:bg-[#F4ECE9]"
                >
                  Create Account
                </button>
              </div>
            </div>
          </div>
        ) : !currentUser.emailVerified ? (
          <div className="space-y-6">
            {guestOrders.length > 0 && (
              <div className="space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                  Recent Orders on This Browser ({guestOrders.length})
                </h2>
                {guestOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white border border-[#E6D9D5] rounded-2xl p-5 space-y-3 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6D9D5] pb-3">
                      <span className="font-mono text-xs font-medium text-[#23141D]">
                        {order.orderNumber} · {order.status}
                      </span>
                      <span className="text-sm font-semibold tabular-nums text-[#5E2347]">
                        {formatCurrency(order.totalAmount)}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E5863]">
                      {order.items.map((i) => `${i.quantity}x ${i.title}`).join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            )}
            <div className="bg-white border border-[#E6D9D5] rounded-2xl p-8 text-center space-y-4">
              <p className="font-display text-2xl text-[#23141D]">Verify your email address</p>
              <p className="text-sm text-[#6E5863] max-w-md mx-auto">
                Confirm the verification link sent to <strong>{currentUser.email}</strong> to unlock
                your saved delivery profile and full collector order history.
              </p>
              <button
                type="button"
                onClick={() => onGoToAuth('login')}
                className="btn-shine px-4 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835]"
              >
                Open Verification Status
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-5 sm:gap-7 border-b border-[#E6D9D5]">
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={`pb-3 text-xs sm:text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'orders'
                    ? 'border-[#5E2347] text-[#5E2347]'
                    : 'border-transparent text-[#6E5863] hover:text-[#23141D]'
                }`}
              >
                My Orders ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setDisplayName(userProfile?.displayName || currentUser.displayName || '');
                  setPhone(userProfile?.phone || '');
                  setShippingAddress(userProfile?.shippingAddress || '');
                  setActiveTab('profile');
                }}
                className={`pb-3 text-xs sm:text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'profile'
                    ? 'border-[#5E2347] text-[#5E2347]'
                    : 'border-transparent text-[#6E5863] hover:text-[#23141D]'
                }`}
              >
                Home &amp; Delivery Profile
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('emails')}
                className={`pb-3 text-xs sm:text-sm font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 ${
                  activeTab === 'emails'
                    ? 'border-[#5E2347] text-[#5E2347]'
                    : 'border-transparent text-[#6E5863] hover:text-[#23141D]'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                Studio Emails ({dispatchedEmails.length})
              </button>
              {apiEnabled && (
                <button
                  type="button"
                  onClick={() => setActiveTab('api')}
                  className={`pb-3 text-xs sm:text-sm font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 ${
                    activeTab === 'api'
                      ? 'border-[#5E2347] text-[#5E2347]'
                      : 'border-transparent text-[#6E5863] hover:text-[#23141D]'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  Partner Feed
                </button>
              )}
            </div>

            {activeTab === 'orders' &&
              (orders.length === 0 ? (
                <div className="text-center py-12 px-6 space-y-3 bg-white border border-[#E6D9D5] rounded-2xl">
                  <Package className="w-8 h-8 text-[#6E5863] mx-auto" />
                  <p className="font-display text-xl text-[#23141D]">No orders placed yet</p>
                  <p className="text-xs text-[#6E5863]">
                    Your ready-to-adopt dolls and custom commissions will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-white border border-[#E6D9D5] rounded-2xl p-5 space-y-4 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6D9D5] pb-3">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-medium text-[#23141D]">
                            {order.orderNumber}
                          </span>
                          <span aria-hidden="true" className="text-[#6E5863]">
                            ·
                          </span>
                          <span className="text-[#6E5863]">
                            {order.orderType === 'custom'
                              ? 'Custom Commission'
                              : 'Standard Adoption'}
                          </span>
                          <span aria-hidden="true" className="text-[#6E5863]">
                            ·
                          </span>
                          <span className="font-medium text-[#5E2347]">{order.status}</span>
                        </div>
                        <span className="text-sm font-semibold tabular-nums text-[#5E2347]">
                          {formatCurrency(order.totalAmount)}
                        </span>
                      </div>

                      <div className="space-y-3">
                        {order.items.map((item, idx) => (
                          <div key={`${item.productId}-${idx}`} className="flex items-center gap-3.5">
                            <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#F4ECE9] shrink-0">
                              <ResilientImage
                                src={item.image}
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              {onOpenProduct && item.productId && !item.isCustom ? (
                                <button
                                  type="button"
                                  onClick={() => onOpenProduct(item.productId)}
                                  className="text-sm font-medium text-[#5E2347] hover:underline truncate block text-left max-w-full"
                                >
                                  {item.title}
                                </button>
                              ) : (
                                <p className="text-sm font-medium text-[#23141D] truncate">
                                  {item.title}
                                </p>
                              )}
                              <p className="text-xs text-[#6E5863]">
                                Qty {item.quantity} · {formatCurrency(item.price)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>

                      {(order.discountApplied ?? 0) > 0 && (
                        <div className="text-xs text-[#5E2347] bg-[#FAF3F5] border border-[#E6D9D5] rounded-lg px-3 py-2 flex justify-between">
                          <span>Discount ({order.discountCode || 'PRIVILEGE'})</span>
                          <span className="font-semibold tabular-nums">
                            -{formatCurrency(order.discountApplied || 0)}
                          </span>
                        </div>
                      )}

                      {order.customSpecs && (
                        <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl p-3.5 text-xs space-y-1 text-[#4A3842]">
                          <div className="flex items-center gap-1.5 font-semibold text-[#23141D]">
                            <Palette className="w-3.5 h-3.5 text-[#B88B4A]" />
                            Custom Nursery Specs
                          </div>
                          <p>
                            {order.customSpecs.baseSculpt} · {order.customSpecs.sizeInches}&quot; ·{' '}
                            {order.customSpecs.weightLbs} lbs · {order.customSpecs.material}
                          </p>
                          <p>
                            {order.customSpecs.skinTone} · {order.customSpecs.hairColor} (
                            {order.customSpecs.hairStyle}) · {order.customSpecs.eyeColor}
                          </p>
                          <p>
                            Outfit: {order.customSpecs.outfitStyle} · Certificate Name:{' '}
                            {order.customSpecs.birthCertificateName}
                          </p>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[#6E5863]">
                        <div className="flex items-start gap-2 min-w-0">
                          <Truck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span className="break-words">
                            {order.trackingNumber
                              ? `Tracking: ${order.trackingNumber}`
                              : `Ship to: ${order.shippingAddress}`}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          {onViewReceipt && (
                            <button
                              type="button"
                              onClick={() => onViewReceipt(order)}
                              className="inline-flex items-center gap-1 text-[#5E2347] hover:underline font-medium"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              Purchase Receipt
                            </button>
                          )}
                          {order.status === 'Pending Review' && (
                            <button
                              type="button"
                              onClick={() => onCancelOrder(order.id)}
                              className="text-[#9B3B4E] hover:underline font-medium"
                            >
                              Cancel Order
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}

            {activeTab === 'profile' && (
              <form
                onSubmit={handleSaveProfile}
                className="max-w-2xl bg-white border border-[#E6D9D5] rounded-2xl p-6 space-y-4 shadow-xs"
              >
                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                    Display Name
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                    Worldwide Home &amp; Delivery Address
                  </label>
                  <AddressAutocompleteInput
                    value={shippingAddress}
                    onChange={setShippingAddress}
                    placeholder="Start typing street, city, or country..."
                  />
                </div>
                <div className="flex items-center gap-4 pt-1">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="btn-shine px-4 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-60"
                  >
                    {savingProfile ? 'Saving...' : 'Save Profile'}
                  </button>
                  {profileSaved && (
                    <span className="text-xs font-medium text-[#5E2347]">Profile saved</span>
                  )}
                </div>
              </form>
            )}

            {activeTab === 'emails' &&
              (dispatchedEmails.length === 0 ? (
                <div className="text-center py-12 px-6 space-y-3 bg-white border border-[#E6D9D5] rounded-2xl">
                  <Mail className="w-8 h-8 text-[#B88B4A] mx-auto" />
                  <p className="font-display text-xl text-[#23141D]">No studio emails yet</p>
                  <p className="text-xs text-[#6E5863] max-w-md mx-auto">
                    Your automatic adoption confirmations, custom commission receipts, cart reminders,
                    and discount notices appear here with full studio formatting.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-5 space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                    {dispatchedEmails.map((em) => {
                      const active = selectedEmail?.id === em.id;
                      return (
                        <button
                          key={em.id}
                          type="button"
                          onClick={() => setSelectedEmailId(em.id)}
                          className={`w-full text-left rounded-xl p-4 border transition-colors ${
                            active
                              ? 'bg-[#FAF3F5] border-[#5E2347]'
                              : 'bg-white border-[#E6D9D5] hover:bg-[#FAF7F5]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                            <span className="uppercase tracking-wider font-semibold text-[#9E7334]">
                              {em.eventType}
                            </span>
                            <span className="text-[#6E5863] truncate">{em.createdAtLabel}</span>
                          </div>
                          <p className="text-xs sm:text-sm font-semibold text-[#23141D] line-clamp-1">
                            {em.subject}
                          </p>
                          <p className="text-xs text-[#6E5863] line-clamp-2 mt-0.5">
                            {em.previewText}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                  <div className="lg:col-span-7 bg-white border border-[#E6D9D5] rounded-2xl p-4 space-y-3 shadow-xs">
                    {selectedEmail && (
                      <>
                        <div className="border-b border-[#E6D9D5] pb-3 space-y-1 text-xs">
                          <p className="font-semibold text-sm text-[#23141D]">
                            {selectedEmail.subject}
                          </p>
                          <p className="text-[#6E5863]">
                            To: {selectedEmail.recipientEmail} · {selectedEmail.createdAtLabel}
                          </p>
                        </div>
                        <iframe
                          title="Studio Email Preview"
                          sandbox="allow-same-origin"
                          srcDoc={selectedEmail.htmlBody}
                          className="w-full h-[500px] rounded-xl border border-[#E6D9D5] bg-[#FAF7F5]"
                        />
                      </>
                    )}
                  </div>
                </div>
              ))}

            {apiEnabled && activeTab === 'api' && (
              <div className="bg-white border border-[#E6D9D5] rounded-2xl p-6 sm:p-7 space-y-6 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6D9D5] pb-4">
                  <div className="space-y-1">
                    <p className="text-[11px] font-medium uppercase tracking-widest text-[#9E7334]">
                      Partner Reseller Feed Enabled
                    </p>
                    <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                      Storefront Partner Feed Credentials
                    </h2>
                    <p className="text-xs text-[#5A4651] max-w-xl">
                      Pull real-time ready-to-adopt dolls &amp; accessories into your own boutique
                      website and submit partner fulfillment orders securely.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={apiBusy}
                    onClick={handleMintPartnerKey}
                    className="btn-shine px-4 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-60 inline-flex items-center gap-1.5"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#E7C896]" />
                    {apiBusy
                      ? 'Generating...'
                      : keyPrefix || userProfile?.apiKeyPrefix
                      ? 'Rotate Partner Key'
                      : 'Generate Partner Key'}
                  </button>
                </div>

                {(keyPrefix || userProfile?.apiKeyPrefix) && (
                  <div className="text-xs text-[#4A3842] bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl px-4 py-3">
                    Active Key Prefix:{' '}
                    <span className="font-mono font-semibold text-[#23141D]">
                      {keyPrefix || userProfile?.apiKeyPrefix}...
                    </span>
                    {!partnerStatusLoaded && ' (Checking status...)'}
                  </div>
                )}

                {issuedApiKey && (
                  <div className="bg-[#FAF3F5] border border-[#B88B4A] rounded-xl p-4 space-y-2">
                    <p className="text-xs font-semibold text-[#5E2347]">
                      Save Your Partner Feed Key Now (Shown Once)
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="flex-1 min-w-0 font-mono text-xs bg-white border border-[#E6D9D5] rounded-lg px-3 py-2 text-[#23141D] break-all">
                        {issuedApiKey}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy(issuedApiKey)}
                        className="px-3 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white inline-flex items-center gap-1"
                      >
                        {copiedKey ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedKey ? 'Copied' : 'Copy Key'}
                      </button>
                    </div>
                  </div>
                )}

                {apiError && (
                  <p className="text-xs text-[#9B3B4E] bg-[#FAF3F5] border border-[#9B3B4E]/30 rounded-lg p-3">
                    {apiError}
                  </p>
                )}

                <div className="space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-[#23141D]">Available Partner Endpoints</p>
                    <button
                      type="button"
                      disabled={apiBusy || !issuedApiKey}
                      onClick={handleTestResellerFeed}
                      className="px-3 py-1.5 rounded-lg border border-[#E6D9D5] bg-[#FAF7F5] hover:bg-[#F4ECE9] text-xs font-medium text-[#5E2347] disabled:opacity-50 inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Test Live Feed
                    </button>
                  </div>

                  {sampleCatalogCount !== null && (
                    <p className="text-xs font-medium text-[#5E2347]">
                      Live feed verified: {sampleCatalogCount} active catalog item(s) returned.
                    </p>
                  )}

                  <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl p-4 space-y-2 font-mono text-[11px] text-[#23141D] overflow-x-auto">
                    <p>
                      <span className="font-bold text-[#5E2347]">GET</span>{' '}
                      {originUrl}/api/v1/reseller/catalog
                    </p>
                    <p className="text-[#6E5863]">Header: x-api-key: wb_live_...</p>
                    <hr className="border-[#E6D9D5]" />
                    <p>
                      <span className="font-bold text-[#5E2347]">POST</span>{' '}
                      {originUrl}/api/v1/reseller/orders
                    </p>
                    <p className="text-[#6E5863]">
                      Header: x-api-key: wb_live_... · Body: &#123; customerName, customerEmail,
                      shippingAddress, items: [&#123; productId, quantity &#125;] &#125;
                    </p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </motion.div>
    </div>
  );
};
