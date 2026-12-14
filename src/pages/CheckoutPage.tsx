import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Truck,
  X,
} from 'lucide-react';
import { BotanicalImage } from '../components/BotanicalImage';
import { useStore } from '../context/StoreContext';
import {
  createSimulatedPrepaidResult,
  getResolvedPhonePeMerchantId,
  getResolvedRazorpayKey,
  launchRazorpaySdkIfConfigured,
} from '../services/paymentService';
import { placeOrder, updateCustomerProfile } from '../services/storeService';
import { DeliveryOption, Order, PaymentGateway, ShippingAddress } from '../types/store';

export const CheckoutPage: React.FC = () => {
  const {
    user,
    isAdmin,
    customerProfile,
    refreshCustomerProfile,
    setIsAuthModalOpen,
    cart,
    cartSubtotal,
    appliedCoupon,
    storeDiscountAmount,
    couponDiscountAmount,
    discountAmount,
    effectiveGstRate,
    storeSettings,
    updateLocalStoreSettings,
    persistStoreSettings,
    clearCart,
    navigate,
    pushToast,
  } = useStore();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [saveAddress, setSaveAddress] = useState(true);
  const [deliveryOption, setDeliveryOption] = useState<DeliveryOption>('standard');
  const [paymentGateway, setPaymentGateway] = useState<PaymentGateway>('razorpay');
  const [placing, setPlacing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [showPricingEditor, setShowPricingEditor] = useState(false);

  // Interactive Sandbox Prepaid Modal State
  const [sandboxModal, setSandboxModal] = useState<{
    open: boolean;
    gateway: 'razorpay' | 'phonepe';
    orderNumber: string;
    addressObj: ShippingAddress;
  } | null>(null);
  const [sandboxUpiId, setSandboxUpiId] = useState('customer@upi');

  useEffect(() => {
    if (storeSettings.razorpayEnabled) setPaymentGateway('razorpay');
    else if (storeSettings.phonepeEnabled) setPaymentGateway('phonepe');
    else setPaymentGateway('cod');
  }, [storeSettings.codEnabled, storeSettings.phonepeEnabled, storeSettings.razorpayEnabled]);

  useEffect(() => {
    if (user) {
      setFullName((prev) => prev || customerProfile?.displayName || user.displayName || '');
      setEmail((prev) => prev || customerProfile?.email || user.email || '');
      setPhone((prev) => prev || customerProfile?.phone || '');

      const savedAddr = customerProfile?.addresses?.[0];
      if (savedAddr && !line1) {
        setFullName(savedAddr.fullName || customerProfile?.displayName || '');
        setPhone(savedAddr.phone || customerProfile?.phone || '');
        setLine1(savedAddr.line1 || '');
        setLine2(savedAddr.line2 || '');
        setCity(savedAddr.city || '');
        setStateName(savedAddr.state || '');
        setPostalCode(savedAddr.postalCode || '');
      }
    }
  }, [customerProfile, line1, user]);

  const baseShipping =
    cartSubtotal >= storeSettings.freeShippingThreshold ? 0 : storeSettings.standardShippingFee;
  const shippingCost =
    deliveryOption === 'express' ? storeSettings.expressShippingFee : baseShipping;
  const taxable = Math.max(0, cartSubtotal - discountAmount);
  const taxAmount = Math.round((taxable * effectiveGstRate) / 100);
  const totalAmount = taxable + shippingCost + taxAmount;

  const finalizeFirestoreOrder = async (
    orderNumber: string,
    addressObj: ShippingAddress,
    gateway: PaymentGateway,
    paymentStatus: 'paid' | 'pending_cod',
    transactionId: string
  ) => {
    if (!user) return;
    setPlacing(true);
    try {
      const created = await placeOrder({
        orderNumber,
        userId: user.uid,
        customerName: fullName.trim().slice(0, 120),
        customerEmail: (email || user.email || '').trim().slice(0, 180),
        customerPhone: phone.trim().slice(0, 24),
        shippingAddress: addressObj,
        deliveryOption,
        paymentMethod: gateway,
        paymentGateway: gateway,
        transactionId: transactionId || '',
        paymentStatus,
        items: cart,
        subtotal: cartSubtotal,
        discountAmount,
        couponCode: appliedCoupon?.code || '',
        shippingCost,
        gstRate: effectiveGstRate,
        taxAmount,
        totalAmount,
        status: 'confirmed',
      });

      if (saveAddress) {
        const existingAddresses = customerProfile?.addresses || [];
        const hasDuplicate = existingAddresses.some(
          (a) => a.line1 === addressObj.line1 && a.postalCode === addressObj.postalCode
        );
        if (!hasDuplicate) {
          await updateCustomerProfile(user.uid, {
            displayName: fullName.trim(),
            phone: phone.trim(),
            addresses: [addressObj, ...existingAddresses].slice(0, 5),
            defaultAddressId: addressObj.id,
          }).catch(() => {});
          await refreshCustomerProfile().catch(() => {});
        }
      }

      clearCart();
      setSandboxModal(null);
      setConfirmedOrder(created);
      pushToast('Order confirmed', `Order #${orderNumber} has been placed.`);
    } catch {
      pushToast('Checkout failed', 'Please verify your connection and try again.', 'error');
    } finally {
      setPlacing(false);
    }
  };

  if (confirmedOrder) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-white rounded-2xl border border-[#232723]/10 p-8 sm:p-10 space-y-6 shadow-[0_12px_36px_rgba(30,63,46,0.06)]">
          <div className="flex items-center gap-3 text-[#1E3F2E]">
            <CheckCircle2 className="w-8 h-8 shrink-0" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest">Order Confirmed</p>
              <h1 className="font-display text-3xl font-semibold text-[#232723]">
                Order #{confirmedOrder.orderNumber} Confirmed — Preparing Shipment
              </h1>
            </div>
          </div>

          <p className="text-sm text-[#5E665E] leading-relaxed">
            Thank you, {confirmedOrder.customerName}. Your plants are being inspected and hydrated at our greenhouse prior to cushioned dispatch.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-[#FAF8F4] border border-[#232723]/8 text-xs">
            <div>
              <p className="font-semibold text-[#232723] mb-1">Delivery Address</p>
              <p className="text-[#5E665E]">{confirmedOrder.shippingAddress.fullName}</p>
              <p className="text-[#5E665E]">
                {confirmedOrder.shippingAddress.line1}
                {confirmedOrder.shippingAddress.line2 ? `, ${confirmedOrder.shippingAddress.line2}` : ''}
              </p>
              <p className="text-[#5E665E]">
                {confirmedOrder.shippingAddress.city}, {confirmedOrder.shippingAddress.state}{' '}
                {confirmedOrder.shippingAddress.postalCode}
              </p>
              <p className="text-[#5E665E] tabular-nums mt-0.5">{confirmedOrder.customerPhone}</p>
            </div>
            <div>
              <p className="font-semibold text-[#232723] mb-1">Payment &amp; Receipt</p>
              <p className="text-[#5E665E] uppercase">
                Gateway: {confirmedOrder.paymentGateway || confirmedOrder.paymentMethod}
              </p>
              {confirmedOrder.transactionId && (
                <p className="text-[#5E665E] font-mono text-[11px] truncate">
                  Txn: {confirmedOrder.transactionId}
                </p>
              )}
              <p className="text-[#5E665E] capitalize">
                {confirmedOrder.deliveryOption} Delivery · {confirmedOrder.paymentStatus.replace('_', ' ')}
              </p>
              <p className="text-sm font-semibold text-[#1E3F2E] tabular-nums mt-2">
                Total: ₹{confirmedOrder.totalAmount.toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div className="space-y-2 border-t border-[#232723]/10 pt-4">
            {confirmedOrder.items.map((item) => (
              <div key={item.productId} className="flex justify-between text-sm">
                <span className="text-[#232723]">
                  {item.name} × {item.quantity}
                </span>
                <span className="font-medium tabular-nums">
                  ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-4">
            <button
              type="button"
              onClick={() => navigate({ page: 'account' })}
              className="px-5 py-2.5 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-sm font-semibold"
            >
              View Order History
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'shop' })}
              className="px-5 py-2.5 rounded-lg border border-[#232723]/20 text-sm font-semibold text-[#232723]"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-4xl font-semibold text-[#232723]">Your bag is empty</h1>
        <p className="text-sm text-[#5E665E]">
          Add plants or ceramic planters before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop' })}
          className="px-6 py-3 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-sm font-semibold"
        >
          Browse Collection
        </button>
      </main>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setIsAuthModalOpen(true);
      pushToast('Sign in required', 'Please sign in with Google to place and track your order.', 'info');
      return;
    }
    if (
      !fullName.trim() ||
      !phone.trim() ||
      !line1.trim() ||
      !city.trim() ||
      !stateName.trim() ||
      !postalCode.trim()
    ) {
      pushToast('Missing shipping fields', 'Please complete all required delivery details.', 'error');
      return;
    }

    const addressObj: ShippingAddress = {
      id: `addr-${Date.now()}`,
      label: 'Primary',
      fullName: fullName.trim().slice(0, 120),
      phone: phone.trim().slice(0, 24),
      line1: line1.trim().slice(0, 200),
      line2: line2.trim().slice(0, 200),
      city: city.trim().slice(0, 80),
      state: stateName.trim().slice(0, 80),
      postalCode: postalCode.trim().slice(0, 20),
    };

    const orderNumber = `SC-${Math.floor(100000 + Math.random() * 900000)}`;

    // COD finishes immediately
    if (paymentGateway === 'cod') {
      await finalizeFirestoreOrder(orderNumber, addressObj, 'cod', 'pending_cod', '');
      return;
    }

    // Razorpay: use real Checkout SDK if rzp_ key is configured, else open interactive Sandbox Sheet
    if (paymentGateway === 'razorpay') {
      const sdkResult = await launchRazorpaySdkIfConfigured({
        orderNumber,
        amountInr: totalAmount,
        customerName: fullName.trim(),
        customerEmail: email || user.email || '',
        customerPhone: phone.trim(),
        gateway: 'razorpay',
        settings: storeSettings,
      });

      if (sdkResult) {
        if (!sdkResult.success) {
          pushToast('Payment incomplete', sdkResult.message, 'error');
          return;
        }
        await finalizeFirestoreOrder(
          orderNumber,
          addressObj,
          'razorpay',
          'paid',
          sdkResult.transactionId
        );
        return;
      }
    }

    // PhonePe or Razorpay Sandbox Prepaid Modal
    setSandboxModal({
      open: true,
      gateway: paymentGateway,
      orderNumber,
      addressObj,
    });
  };

  const handleConfirmSandboxPrepaid = async () => {
    if (!sandboxModal) return;
    const result = createSimulatedPrepaidResult(sandboxModal.gateway, storeSettings.paymentMode);
    await finalizeFirestoreOrder(
      sandboxModal.orderNumber,
      sandboxModal.addressObj,
      sandboxModal.gateway,
      'paid',
      result.transactionId
    );
  };

  const razorpayKeyConfigured = Boolean(getResolvedRazorpayKey(storeSettings));
  const phonepeConfigured = Boolean(getResolvedPhonePeMerchantId(storeSettings));

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div className="mb-8">
        <p className="text-xs font-medium tracking-widest uppercase text-[#5E665E] mb-1">
          Secure Checkout
        </p>
        <h1 className="font-display text-4xl font-semibold text-[#232723]">
          Complete Your Order
        </h1>
      </div>

      {!user && (
        <div className="mb-8 p-5 rounded-xl bg-white border border-[#1E3F2E]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#232723]">
              Sign in with Google to complete checkout
            </p>
            <p className="text-xs text-[#5E665E] mt-0.5">
              Secures your live order tracking, address book, and 14-day plant warranty.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            className="px-5 py-2.5 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-xs font-semibold whitespace-nowrap shrink-0"
          >
            Sign in with Google
          </button>
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Column: Shipping, Delivery & Payment */}
        <div className="lg:col-span-7 space-y-8">
          <section className="bg-white rounded-2xl border border-[#232723]/8 p-6 sm:p-8 space-y-5 shadow-[0_2px_12px_rgba(30,63,46,0.03)]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#232723]">
                Contact &amp; Shipping Address
              </h2>
              {customerProfile?.addresses && customerProfile.addresses.length > 0 && (
                <select
                  aria-label="Use saved address"
                  onChange={(e) => {
                    const chosen = customerProfile.addresses?.find((a) => a.id === e.target.value);
                    if (chosen) {
                      setFullName(chosen.fullName);
                      setPhone(chosen.phone);
                      setLine1(chosen.line1);
                      setLine2(chosen.line2 || '');
                      setCity(chosen.city);
                      setStateName(chosen.state);
                      setPostalCode(chosen.postalCode);
                    }
                  }}
                  className="text-xs px-3 py-1.5 rounded-lg border border-[#232723]/15 bg-[#FAF8F4]"
                >
                  <option value="">Saved addresses</option>
                  {customerProfile.addresses.map((a, idx) => (
                    <option key={a.id || idx} value={a.id}>
                      {a.line1}, {a.city}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#232723] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm text-[#232723] focus:outline-none focus:border-[#1E3F2E]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#232723] mb-1">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm text-[#232723] focus:outline-none focus:border-[#1E3F2E]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#232723] mb-1">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm text-[#232723] focus:outline-none focus:border-[#1E3F2E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#232723] mb-1">
                Street Address / House No. *
              </label>
              <input
                type="text"
                required
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm text-[#232723] focus:outline-none focus:border-[#1E3F2E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#232723] mb-1">
                Apartment, Landmark (Optional)
              </label>
              <input
                type="text"
                value={line2}
                onChange={(e) => setLine2(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm text-[#232723] focus:outline-none focus:border-[#1E3F2E]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#232723] mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm text-[#232723] focus:outline-none focus:border-[#1E3F2E]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#232723] mb-1">State *</label>
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm text-[#232723] focus:outline-none focus:border-[#1E3F2E]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#232723] mb-1">PIN Code *</label>
                <input
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="411001"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm text-[#232723] focus:outline-none focus:border-[#1E3F2E]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#5E665E] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={saveAddress}
                onChange={(e) => setSaveAddress(e.target.checked)}
                className="accent-[#1E3F2E]"
              />
              <span>Save this address to my account for faster future orders</span>
            </label>
          </section>

          {/* Delivery Speed */}
          <section className="bg-white rounded-2xl border border-[#232723]/8 p-6 sm:p-8 space-y-4 shadow-[0_2px_12px_rgba(30,63,46,0.03)]">
            <h2 className="font-display text-2xl font-semibold text-[#232723]">Delivery Speed</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setDeliveryOption('standard')}
                className={`p-4 rounded-xl border text-left transition-colors ${
                  deliveryOption === 'standard'
                    ? 'border-[#1E3F2E] bg-[#F2EDE4]/70'
                    : 'border-[#232723]/12 bg-white'
                }`}
              >
                <div className="flex items-center justify-between text-sm font-semibold text-[#232723]">
                  <span>Standard Botanical Courier</span>
                  <span className="tabular-nums">
                    {baseShipping === 0 ? 'Free' : `₹${baseShipping}`}
                  </span>
                </div>
                <p className="text-xs text-[#5E665E] mt-1">3–5 business days in ventilated crates</p>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryOption('express')}
                className={`p-4 rounded-xl border text-left transition-colors ${
                  deliveryOption === 'express'
                    ? 'border-[#1E3F2E] bg-[#F2EDE4]/70'
                    : 'border-[#232723]/12 bg-white'
                }`}
              >
                <div className="flex items-center justify-between text-sm font-semibold text-[#232723]">
                  <span>Priority Air Express</span>
                  <span className="tabular-nums">₹{storeSettings.expressShippingFee}</span>
                </div>
                <p className="text-xs text-[#5E665E] mt-1">1–2 business days · Metro cities</p>
              </button>
            </div>
          </section>

          {/* Prepaid & COD Payment Gateway Selector */}
          <section className="bg-white rounded-2xl border border-[#232723]/8 p-6 sm:p-8 space-y-4 shadow-[0_2px_12px_rgba(30,63,46,0.03)]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#232723]">
                Payment Gateway
              </h2>
              <span className="text-[11px] font-medium text-[#5E665E] uppercase tracking-wider">
                {storeSettings.paymentMode === 'live' ? 'Live Gateway' : 'Sandbox Ready'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {storeSettings.razorpayEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentGateway('razorpay')}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    paymentGateway === 'razorpay'
                      ? 'border-[#1E3F2E] bg-[#F2EDE4]/70'
                      : 'border-[#232723]/12 bg-white'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-[#1E3F2E] mb-2" />
                  <p className="text-xs font-semibold text-[#232723]">Razorpay Prepaid</p>
                  <p className="text-[11px] text-[#5E665E] mt-0.5">
                    UPI, Cards, Netbanking{razorpayKeyConfigured ? ' · Key Linked' : ' · Ready'}
                  </p>
                </button>
              )}

              {storeSettings.phonepeEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentGateway('phonepe')}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    paymentGateway === 'phonepe'
                      ? 'border-[#1E3F2E] bg-[#F2EDE4]/70'
                      : 'border-[#232723]/12 bg-white'
                  }`}
                >
                  <Smartphone className="w-4 h-4 text-[#1E3F2E] mb-2" />
                  <p className="text-xs font-semibold text-[#232723]">PhonePe Gateway</p>
                  <p className="text-[11px] text-[#5E665E] mt-0.5">
                    PhonePe UPI &amp; Wallets{phonepeConfigured ? ' · Linked' : ' · Ready'}
                  </p>
                </button>
              )}

              {storeSettings.codEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentGateway('cod')}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    paymentGateway === 'cod'
                      ? 'border-[#1E3F2E] bg-[#F2EDE4]/70'
                      : 'border-[#232723]/12 bg-white'
                  }`}
                >
                  <Truck className="w-4 h-4 text-[#1E3F2E] mb-2" />
                  <p className="text-xs font-semibold text-[#232723]">Cash on Delivery</p>
                  <p className="text-[11px] text-[#5E665E] mt-0.5">Pay upon doorstep arrival</p>
                </button>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Order Summary + Live GST & Discount Customizer */}
        <aside className="lg:col-span-5 bg-white rounded-2xl border border-[#232723]/8 p-6 sm:p-8 space-y-5 lg:sticky lg:top-24 shadow-[0_2px_12px_rgba(30,63,46,0.03)]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#232723]">Order Summary</h2>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowPricingEditor((p) => !p)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3F2E] hover:underline"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Admin: GST &amp; Discount</span>
              </button>
            )}
          </div>

          {isAdmin && showPricingEditor && (
            <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#232723]/10 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#5E665E] mb-1">
                    GST % (0–28%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={28}
                    value={storeSettings.gstEnabled ? storeSettings.gstRate : 0}
                    onChange={(e) => {
                      const val = Math.max(0, Math.min(28, Number(e.target.value) || 0));
                      updateLocalStoreSettings({ gstEnabled: val > 0, gstRate: val });
                    }}
                    className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#232723]/15 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#5E665E] mb-1">
                    Order Discount
                  </label>
                  <div className="flex gap-1">
                    <input
                      type="number"
                      min={0}
                      value={
                        storeSettings.storeDiscountEnabled ? storeSettings.storeDiscountValue : 0
                      }
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        updateLocalStoreSettings({
                          storeDiscountEnabled: val > 0,
                          storeDiscountValue: val,
                        });
                      }}
                      className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#232723]/15 tabular-nums"
                    />
                    <select
                      aria-label="Checkout discount type"
                      value={storeSettings.storeDiscountType}
                      onChange={(e) =>
                        updateLocalStoreSettings({
                          storeDiscountType: e.target.value as 'percentage' | 'fixed',
                        })
                      }
                      className="px-2 py-2 rounded-lg bg-white border border-[#232723]/15"
                    >
                      <option value="percentage">%</option>
                      <option value="fixed">₹</option>
                    </select>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  persistStoreSettings(storeSettings)
                    .then(() =>
                      pushToast('Store defaults updated', 'Saved GST & discount rules to Firestore.')
                    )
                    .catch(() => {})
                }
                className="text-[11px] font-semibold text-[#1E3F2E] underline"
              >
                Save as global store default
              </button>
            </div>
          )}

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div key={item.productId} className="flex items-center gap-3">
                <div className="w-14 h-12 rounded-lg overflow-hidden bg-[#F2EDE4] shrink-0">
                  <BotanicalImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#232723] truncate">{item.name}</p>
                  <p className="text-[11px] text-[#5E665E] tabular-nums">Qty {item.quantity}</p>
                </div>
                <span className="text-xs font-semibold text-[#232723] tabular-nums">
                  ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-[#232723]/10 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-[#5E665E]">
              <span>Subtotal</span>
              <span className="tabular-nums text-[#232723]">
                ₹{cartSubtotal.toLocaleString('en-IN')}
              </span>
            </div>
            {storeDiscountAmount > 0 && (
              <div className="flex justify-between text-[#1E3F2E]">
                <span>{storeSettings.storeDiscountLabel || 'Custom Discount'}</span>
                <span className="tabular-nums">−₹{storeDiscountAmount.toLocaleString('en-IN')}</span>
              </div>
            )}
            {couponDiscountAmount > 0 && (
              <div className="flex justify-between text-[#1E3F2E]">
                <span>Promo ({appliedCoupon?.code})</span>
                <span className="tabular-nums">−₹{couponDiscountAmount.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5E665E]">
              <span>Shipping</span>
              <span className="tabular-nums text-[#232723]">
                {shippingCost === 0 ? 'Free' : `₹${shippingCost}`}
              </span>
            </div>
            <div className="flex justify-between text-[#5E665E]">
              <span>
                {storeSettings.gstLabel || 'GST'} ({effectiveGstRate}%)
              </span>
              <span className="tabular-nums text-[#232723]">
                ₹{taxAmount.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#232723]/10 text-base font-semibold text-[#232723]">
              <span>Total Amount</span>
              <span className="tabular-nums">₹{totalAmount.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={placing}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#1E3F2E] text-[#FAF8F4] text-sm font-semibold hover:bg-[#163022] transition-colors disabled:opacity-60"
          >
            <Lock className="w-4 h-4" />
            <span>
              {placing
                ? 'Processing...'
                : paymentGateway === 'cod'
                  ? `Place COD Order · ₹${totalAmount.toLocaleString('en-IN')}`
                  : `Pay with ${paymentGateway === 'razorpay' ? 'Razorpay' : 'PhonePe'} · ₹${totalAmount.toLocaleString('en-IN')}`}
            </span>
          </button>

          <div className="flex items-center justify-center gap-2 text-[11px] text-[#5E665E]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1E3F2E]" />
            <span>Prepaid UPI / Razorpay / PhonePe ready · 14-day live arrival promise</span>
          </div>
        </aside>
      </form>

      {/* Interactive Razorpay / PhonePe Sandbox Prepaid Sheet */}
      {sandboxModal?.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#232723]/45 backdrop-blur-[2px]"
            onClick={() => setSandboxModal(null)}
          />
          <div className="relative w-full max-w-md bg-white rounded-2xl border border-[#232723]/12 shadow-2xl overflow-hidden">
            <div className="bg-[#1E3F2E] text-[#FAF8F4] px-6 py-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-[#A3B89C]">
                  {sandboxModal.gateway === 'razorpay' ? 'Razorpay Checkout' : 'PhonePe Payment Gateway'} · Sandbox
                </p>
                <h3 className="font-display text-2xl font-semibold mt-0.5">
                  Seeds Care · ₹{totalAmount.toLocaleString('en-IN')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSandboxModal(null)}
                aria-label="Close payment gateway"
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-[#5E665E] leading-relaxed">
                {isAdmin ? (
                  <>
                    Sandbox mode is active because no live{' '}
                    {sandboxModal.gateway === 'razorpay' ? 'Razorpay Key ID' : 'PhonePe Merchant ID'} is
                    configured yet. Add your credentials anytime in <strong>Admin Panel → Payments</strong>{' '}
                    to process live prepaid transactions.
                  </>
                ) : (
                  <>
                    Demo payment preview is active for{' '}
                    {sandboxModal.gateway === 'razorpay' ? 'Razorpay' : 'PhonePe'}. Enter a test UPI ID
                    below or choose Cash on Delivery to complete your order.
                  </>
                )}
              </p>

              <div>
                <label className="block text-xs font-medium text-[#232723] mb-1">
                  Enter UPI ID (Test Simulation)
                </label>
                <input
                  type="text"
                  value={sandboxUpiId}
                  onChange={(e) => setSandboxUpiId(e.target.value)}
                  placeholder="yourname@okaxis"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm text-[#232723]"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  disabled={placing}
                  onClick={handleConfirmSandboxPrepaid}
                  className="flex-1 py-3 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-sm font-semibold hover:bg-[#163022]"
                >
                  {placing ? 'Verifying...' : `Authorize ₹${totalAmount.toLocaleString('en-IN')}`}
                </button>
                <button
                  type="button"
                  onClick={() => setSandboxModal(null)}
                  className="px-4 py-3 rounded-lg border border-[#232723]/15 text-xs font-semibold text-[#232723]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
