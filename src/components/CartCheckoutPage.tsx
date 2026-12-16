import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Minus, Plus, Receipt, ShoppingBag, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { User } from 'firebase/auth';
import { CartItem, DiscountRule, Order } from '../types';
import { formatCurrency } from '../utils/imageHelpers';
import { ResilientImage } from './ResilientImage';
import { AddressAutocompleteInput } from './AddressAutocompleteInput';

export interface ActiveDiscountPreview {
  rule: DiscountRule;
  amount: number;
  label: string;
}

interface CartCheckoutPageProps {
  items: CartItem[];
  activeDiscount?: ActiveDiscountPreview | null;
  onBack: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  currentUser: User | null;
  defaultAddress?: string;
  defaultPhone?: string;
  onGoToAuth: (mode?: 'login' | 'register') => void;
  onSubmitOrder: (details: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: string;
  }) => Promise<Order>;
  onViewMyOrders: () => void;
  onViewReceipt?: (order: Order) => void;
}

export const CartCheckoutPage: React.FC<CartCheckoutPageProps> = ({
  items,
  activeDiscount: _activeDiscount = null,
  onBack,
  onUpdateQty,
  onRemoveItem,
  currentUser,
  defaultAddress = '',
  defaultPhone = '',
  onGoToAuth,
  onSubmitOrder,
  onViewMyOrders,
  onViewReceipt,
}) => {
  const [checkoutMode, setCheckoutMode] = useState(false);
  const [customerName, setCustomerName] = useState(currentUser?.displayName || '');
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email || '');
  const [customerPhone, setCustomerPhone] = useState(defaultPhone);
  const [shippingAddress, setShippingAddress] = useState(defaultAddress);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (currentUser?.displayName && !customerName) {
      setCustomerName(currentUser.displayName);
    }
    if (currentUser?.email && !customerEmail) {
      setCustomerEmail(currentUser.email);
    }
  }, [currentUser, customerName, customerEmail]);

  useEffect(() => {
    if (defaultAddress && !shippingAddress) {
      setShippingAddress(defaultAddress);
    }
    if (defaultPhone && !customerPhone) {
      setCustomerPhone(defaultPhone);
    }
  }, [defaultAddress, defaultPhone, shippingAddress, customerPhone]);

  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const shippingCost = subtotal >= 500 || subtotal === 0 ? 0 : 28;
  const total = subtotal + shippingCost;

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanEmail = customerEmail.trim();
    if (!customerName.trim() || shippingAddress.trim().length < 5) {
      setErrorMsg('Please provide your full name and complete worldwide shipping address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 160) {
      setErrorMsg('Please enter a valid email address for your order confirmation receipt.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await onSubmitOrder({
        customerName: customerName.trim(),
        customerEmail: cleanEmail,
        customerPhone: customerPhone.trim(),
        shippingAddress: shippingAddress.trim(),
      });
      setConfirmedOrder(order);
      setCheckoutMode(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to place order right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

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
            Continue Browsing
          </button>
          <span className="text-xs text-[#6E5863] truncate">
            {confirmedOrder
              ? `Order ${confirmedOrder.orderNumber}`
              : `${items.reduce((s, i) => s + i.quantity, 0)} doll(s) in Adoption Bag`}
          </span>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12"
      >
        <div className="mb-8">
          <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A] mb-1">
            Nursery Adoption Bag
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#23141D]">
            {confirmedOrder
              ? 'Adoption Order Confirmed'
              : checkoutMode
              ? 'Worldwide Delivery Details'
              : 'Your Selected Reborn Children'}
          </h1>
        </div>

        {confirmedOrder ? (
          <div className="max-w-2xl bg-white border border-[#E6D9D5] rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs">
            <div className="flex items-center gap-3 text-[#5E2347]">
              <CheckCircle2 className="w-6 h-6 shrink-0" />
              <div>
                <p className="text-sm font-semibold">
                  Order {confirmedOrder.orderNumber} Confirmed
                </p>
                <p className="text-xs text-[#6E5863]">Preparing nursery wrap &amp; signed COA</p>
              </div>
            </div>
            <p className="text-sm text-[#4A3842] leading-relaxed">
              {currentUser
                ? `Thank you, ${confirmedOrder.customerName}. Your reborn doll order has been saved to your collector account and sent to our nursery team.`
                : `Thank you, ${confirmedOrder.customerName}. Your guest order has been received by our nursery team—no account was required, and a copy is saved on this browser.`}
            </p>
            <div className="border-t border-[#E6D9D5] pt-4 text-xs space-y-2 text-[#6E5863]">
              <div className="flex justify-between gap-4">
                <span>Order Email</span>
                <span className="text-[#23141D] font-medium text-right break-words">
                  {confirmedOrder.customerEmail}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Shipping To</span>
                <span className="text-[#23141D] font-medium text-right break-words">
                  {confirmedOrder.shippingAddress}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Total Paid</span>
                <span className="text-[#5E2347] font-semibold tabular-nums">
                  {formatCurrency(confirmedOrder.totalAmount)}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5 pt-2">
              {onViewReceipt && (
                <button
                  type="button"
                  onClick={() => onViewReceipt(confirmedOrder)}
                  className="btn-shine px-4 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] inline-flex items-center gap-1.5"
                >
                  <Receipt className="w-3.5 h-3.5 text-[#E7C896]" />
                  View Purchase Receipt
                </button>
              )}
              <button
                type="button"
                onClick={onViewMyOrders}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-[#5E2347] text-[#5E2347] hover:bg-[#FAF3F5]"
              >
                Track My Orders
              </button>
              <button
                type="button"
                onClick={onBack}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] text-[#23141D] hover:bg-[#F4ECE9]"
              >
                Return to Catalog
              </button>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white border border-[#E6D9D5] rounded-2xl py-14 px-6 text-center space-y-4">
            <ShoppingBag className="w-9 h-9 text-[#B88B4A] mx-auto" />
            <p className="font-display text-2xl text-[#23141D]">Your adoption bag is empty</p>
            <p className="text-sm text-[#6E5863] max-w-md mx-auto">
              Browse our hand-painted sculpted babies, full-body silicone newborns, toddlers, and
              nursery accessories, or commission a bespoke reborn doll.
            </p>
            <button
              type="button"
              onClick={onBack}
              className="btn-shine px-4 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835]"
            >
              Browse Store
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 min-w-0">
              {checkoutMode ? (
                <form
                  id="cart-checkout-page-form"
                  onSubmit={handleCheckoutSubmit}
                  className="bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-7 space-y-4 shadow-xs"
                >
                  {!currentUser && (
                    <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-[#4A3842]">
                        <strong>Express Guest Checkout</strong> — No sign-up or sign-in required.
                      </p>
                      <button
                        type="button"
                        onClick={() => onGoToAuth('login')}
                        className="text-xs font-medium text-[#5E2347] hover:underline shrink-0"
                      >
                        Sign in (optional)
                      </button>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                      Full Recipient Name
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Clara Bennett"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                      Email Address (Order Receipt &amp; Tracking)
                    </label>
                    <input
                      type="email"
                      required
                      maxLength={160}
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="clara@example.com"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                      Phone Number (Delivery Updates)
                    </label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+1 (555) 234-8910"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                      Worldwide Shipping Address
                    </label>
                    <AddressAutocompleteInput
                      required
                      value={shippingAddress}
                      onChange={setShippingAddress}
                      placeholder="Start typing street, city, or country..."
                    />
                  </div>

                  {errorMsg && (
                    <p className="text-xs text-[#9B3B4E] bg-[#FAF3F5] border border-[#9B3B4E]/30 rounded-lg p-3">
                      {errorMsg}
                    </p>
                  )}
                </form>
              ) : (
                <div className="space-y-3.5">
                  {items.map(({ product, quantity }) => (
                    <div
                      key={product.id}
                      className="bg-white border border-[#E6D9D5] rounded-2xl p-4 flex gap-3.5 items-center"
                    >
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#F4ECE9] shrink-0">
                        <ResilientImage
                          src={product.images[0]}
                          alt={product.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-semibold text-[#23141D] truncate">
                          {product.title}
                        </h3>
                        <p className="text-xs text-[#6E5863] mt-0.5 truncate">
                          {product.sizeInches}&quot; · {product.weightLbs} lbs
                        </p>
                        <p className="text-sm font-semibold text-[#5E2347] tabular-nums mt-1">
                          {formatCurrency(product.price)}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id)}
                          aria-label={`Remove ${product.title}`}
                          className="text-[#6E5863] hover:text-[#9B3B4E] p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <div className="flex items-center border border-[#E6D9D5] rounded-lg bg-[#FAF7F5]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, -1)}
                            aria-label="Decrease quantity"
                            className="w-7 h-7 flex items-center justify-center text-[#23141D] hover:bg-[#F4ECE9]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center text-xs font-medium tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            disabled={quantity >= product.stock}
                            onClick={() => onUpdateQty(product.id, 1)}
                            aria-label="Increase quantity"
                            className="w-7 h-7 flex items-center justify-center text-[#23141D] hover:bg-[#F4ECE9] disabled:opacity-40"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white border border-[#E6D9D5] rounded-2xl p-6 space-y-4 shadow-xs lg:sticky lg:top-24">
              <h2 className="font-display text-2xl font-semibold text-[#23141D]">Order Summary</h2>
              <div className="space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between text-[#6E5863]">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-[#23141D]">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#6E5863]">
                  <span>Insured Nursery Courier</span>
                  <span className="tabular-nums text-[#23141D]">
                    {shippingCost === 0 ? 'Complimentary' : formatCurrency(shippingCost)}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-base text-[#23141D] pt-3 border-t border-[#E6D9D5]">
                  <span>Total</span>
                  <span className="tabular-nums text-[#5E2347]">{formatCurrency(total)}</span>
                </div>
              </div>

              {checkoutMode ? (
                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setCheckoutMode(false)}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] text-[#23141D] hover:bg-[#F4ECE9]"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    form="cart-checkout-page-form"
                    disabled={submitting}
                    className="btn-shine flex-1 py-2 px-4 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-60 transition-colors"
                  >
                    {submitting ? 'Confirming Order...' : 'Place Adoption Order'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setCheckoutMode(true)}
                  className="btn-shine w-full py-2.5 px-4 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  Proceed to Checkout
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
