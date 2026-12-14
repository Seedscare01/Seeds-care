import React, { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, SlidersHorizontal, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BotanicalImage } from './BotanicalImage';

export const CartDrawer: React.FC = () => {
  const {
    isCartOpen,
    setIsCartOpen,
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
    isAdmin,
    updateCartQuantity,
    removeFromCart,
    applyCouponCode,
    removeCoupon,
    navigate,
    pushToast,
  } = useStore();

  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [showPricingControls, setShowPricingControls] = useState(false);
  const [savingDefaults, setSavingDefaults] = useState(false);

  if (!isCartOpen) return null;

  const freeShippingThreshold = storeSettings.freeShippingThreshold;
  const remainingForFree = Math.max(0, freeShippingThreshold - cartSubtotal);
  const shippingCost =
    cartSubtotal === 0 || cartSubtotal >= freeShippingThreshold
      ? 0
      : storeSettings.standardShippingFee;
  const taxable = Math.max(0, cartSubtotal - discountAmount);
  const estimatedTax = Math.round((taxable * effectiveGstRate) / 100);
  const total = taxable + shippingCost + estimatedTax;

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCouponCode(promoInput);
    setPromoFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) setPromoInput('');
  };

  const handleSaveAsDefault = async () => {
    if (!isAdmin) return;
    setSavingDefaults(true);
    try {
      await persistStoreSettings(storeSettings);
      pushToast(
        'Saved to store settings',
        `GST ${effectiveGstRate}% & discount preferences synced for all customers.`
      );
    } catch {
      pushToast('Save failed', 'Could not sync store settings to Firestore.', 'error');
    } finally {
      setSavingDefaults(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#232723]/40 backdrop-blur-[2px]"
        onClick={() => setIsCartOpen(false)}
      />

      <aside
        className="relative w-full max-w-md bg-[#FAF8F4] h-full flex flex-col shadow-2xl border-l border-[#232723]/10"
        aria-label="Shopping bag"
      >
        <div className="px-6 py-5 border-b border-[#232723]/10 flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#1E3F2E]" />
            <h2 className="font-display text-2xl font-semibold text-[#232723]">Your Bag</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close bag"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5E665E] hover:bg-[#F2EDE4] hover:text-[#232723]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#F2EDE4] border-b border-[#232723]/8 text-xs text-[#232723]">
            {remainingForFree === 0 ? (
              <p className="font-medium text-[#1E3F2E]">
                Complimentary cushioned pan-India delivery unlocked.
              </p>
            ) : (
              <p>
                Add{' '}
                <span className="font-semibold tabular-nums">
                  ₹{remainingForFree.toLocaleString('en-IN')}
                </span>{' '}
                more for complimentary shipping.
              </p>
            )}
            <div className="mt-1.5 h-1.5 bg-[#232723]/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1E3F2E] transition-all duration-300"
                style={{
                  width: `${
                    freeShippingThreshold > 0
                      ? Math.min(100, (cartSubtotal / freeShippingThreshold) * 100)
                      : 100
                  }%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-full bg-[#F2EDE4] flex items-center justify-center text-[#1E3F2E] mb-4">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="font-display text-2xl font-semibold text-[#232723]">Your bag is empty</h3>
              <p className="text-sm text-[#5E665E] mt-1.5 max-w-xs">
                Explore nursery-grown indoor plants, ceramic planters, and botanical gift sets.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate({ page: 'shop' });
                }}
                className="mt-6 px-5 py-2.5 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-sm font-medium hover:bg-[#163022] transition-colors"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.productId}
                className="flex gap-4 p-3.5 bg-white rounded-xl border border-[#232723]/8 shadow-[0_1px_4px_rgba(30,63,46,0.03)]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    navigate({ page: 'product', slug: item.slug });
                  }}
                  className="w-20 h-20 rounded-lg overflow-hidden bg-[#F2EDE4] shrink-0"
                >
                  <BotanicalImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </button>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCartOpen(false);
                          navigate({ page: 'product', slug: item.slug });
                        }}
                        className="text-sm font-semibold text-[#232723] hover:text-[#1E3F2E] text-left truncate block w-full"
                      >
                        {item.name}
                      </button>
                      {item.potMaterial && (
                        <p className="text-xs text-[#5E665E] mt-0.5">{item.potMaterial}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      aria-label={`Remove ${item.name}`}
                      className="text-[#5E665E] hover:text-[#C07452] p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#232723]/15 rounded-lg bg-[#FAF8F4]">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-8 h-8 flex items-center justify-center text-[#232723] hover:bg-[#F2EDE4] rounded-l-lg"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-8 h-8 flex items-center justify-center text-[#232723] hover:bg-[#F2EDE4] rounded-r-lg"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="text-sm font-semibold text-[#232723] tabular-nums">
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-[#232723]/10 bg-white px-6 py-4 space-y-3.5">
            {/* Promo Code */}
            <form onSubmit={handleApplyPromo} className="space-y-1.5">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-[#5E665E] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="Promo code (e.g. WELCOME10)"
                    className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-[#232723]/15 bg-[#FAF8F4] text-[#232723] focus:outline-none focus:border-[#1E3F2E]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg border border-[#1E3F2E] text-[#1E3F2E] text-xs font-semibold hover:bg-[#1E3F2E] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Apply
                </button>
              </div>
              {promoFeedback && (
                <p className={`text-xs ${promoFeedback.ok ? 'text-[#1E3F2E]' : 'text-[#C07452]'}`}>
                  {promoFeedback.msg}
                </p>
              )}
              {appliedCoupon && (
                <div className="flex items-center justify-between text-xs text-[#1E3F2E] bg-[#F2EDE4] px-2.5 py-1.5 rounded-md">
                  <span>
                    Code <strong>{appliedCoupon.code}</strong> active
                  </span>
                  <button type="button" onClick={removeCoupon} className="underline">
                    Remove
                  </button>
                </div>
              )}
            </form>

            {/* Admin-only GST & Discount Control Panel */}
            {isAdmin && (
              <div className="rounded-xl border border-[#232723]/10 bg-[#FAF8F4] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowPricingControls((prev) => !prev)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-[#1E3F2E] hover:bg-[#F2EDE4]/70 transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Admin: GST &amp; Store Discount</span>
                  </span>
                  <span className="text-[11px] font-medium text-[#5E665E]">
                    {showPricingControls ? 'Hide' : 'Edit'}
                  </span>
                </button>

                {showPricingControls && (
                  <div className="px-3.5 pb-3.5 pt-2 border-t border-[#232723]/8 space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-[#5E665E] mb-1">
                          GST Rate (%)
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            max={28}
                            step={1}
                            value={storeSettings.gstEnabled ? storeSettings.gstRate : 0}
                            onChange={(e) => {
                              const val = Math.max(0, Math.min(28, Number(e.target.value) || 0));
                              updateLocalStoreSettings({ gstEnabled: val > 0, gstRate: val });
                            }}
                            className="w-full px-2.5 py-1.5 rounded-md bg-white border border-[#232723]/15 text-[#232723] tabular-nums"
                          />
                          <span className="text-[#5E665E]">%</span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-[#5E665E] mb-1">
                          Custom Discount
                        </label>
                        <div className="flex gap-1">
                          <input
                            type="number"
                            min={0}
                            max={storeSettings.storeDiscountType === 'percentage' ? 90 : 50000}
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
                            className="w-full px-2 py-1.5 rounded-md bg-white border border-[#232723]/15 text-[#232723] tabular-nums"
                          />
                          <select
                            aria-label="Discount type"
                            value={storeSettings.storeDiscountType}
                            onChange={(e) =>
                              updateLocalStoreSettings({
                                storeDiscountType: e.target.value as 'percentage' | 'fixed',
                              })
                            }
                            className="px-1.5 py-1.5 rounded-md bg-white border border-[#232723]/15 text-[#232723]"
                          >
                            <option value="percentage">%</option>
                            <option value="fixed">₹</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex gap-1">
                        {[0, 5, 12, 18].map((rate) => (
                          <button
                            key={rate}
                            type="button"
                            onClick={() =>
                              updateLocalStoreSettings({ gstEnabled: rate > 0, gstRate: rate })
                            }
                            className={`px-2 py-1 rounded text-[11px] font-medium border ${
                              effectiveGstRate === rate
                                ? 'bg-[#1E3F2E] text-white border-[#1E3F2E]'
                                : 'bg-white text-[#5E665E] border-[#232723]/12'
                            }`}
                          >
                            {rate}%
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={savingDefaults}
                        onClick={handleSaveAsDefault}
                        className="text-[11px] font-semibold text-[#1E3F2E] underline whitespace-nowrap"
                      >
                        {savingDefaults ? 'Saving...' : 'Save Default'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Totals */}
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5E665E]">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#232723]">
                  ₹{cartSubtotal.toLocaleString('en-IN')}
                </span>
              </div>
              {storeDiscountAmount > 0 && (
                <div className="flex justify-between text-[#1E3F2E]">
                  <span>
                    {storeSettings.storeDiscountLabel || 'Custom Discount'} (
                    {storeSettings.storeDiscountType === 'percentage'
                      ? `${storeSettings.storeDiscountValue}%`
                      : `₹${storeSettings.storeDiscountValue}`}
                    )
                  </span>
                  <span className="tabular-nums">
                    −₹{storeDiscountAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              )}
              {couponDiscountAmount > 0 && (
                <div className="flex justify-between text-[#1E3F2E]">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span className="tabular-nums">
                    −₹{couponDiscountAmount.toLocaleString('en-IN')}
                  </span>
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
                  {estimatedTax === 0 ? '₹0' : `₹${estimatedTax.toLocaleString('en-IN')}`}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#232723]/10 text-base font-semibold text-[#232723]">
                <span>Total</span>
                <span className="tabular-nums">₹{total.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsCartOpen(false);
                navigate({ page: 'checkout' });
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-sm font-semibold hover:bg-[#163022] transition-colors"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
