import React, { useEffect, useState } from 'react';
import { LogOut, MapPin, Package, Plus, Trash2, User as UserIcon } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  cancelCustomerOrder,
  fetchUserOrders,
  updateCustomerProfile,
} from '../services/storeService';
import { Order, ShippingAddress } from '../types/store';

export const AccountPage: React.FC = () => {
  const {
    user,
    customerProfile,
    refreshCustomerProfile,
    setIsAuthModalOpen,
    signOutUser,
    navigate,
    pushToast,
  } = useStore();

  const [tab, setTab] = useState<'orders' | 'addresses' | 'profile'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // New Address Form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPin, setAddrPin] = useState('');

  useEffect(() => {
    if (customerProfile) {
      setDisplayName(customerProfile.displayName || '');
      setPhone(customerProfile.phone || '');
    } else if (user) {
      setDisplayName(user.displayName || '');
    }
  }, [customerProfile, user]);

  useEffect(() => {
    if (!user) return;
    setLoadingOrders(true);
    fetchUserOrders(user.uid)
      .then((list) => setOrders(list))
      .catch(() => {})
      .finally(() => setLoadingOrders(false));
  }, [user]);

  if (!user) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-14 h-14 rounded-full bg-[#EFECE4] text-[#244B37] flex items-center justify-center mx-auto">
          <UserIcon className="w-6 h-6" />
        </div>
        <h1 className="font-display text-4xl font-semibold text-[#282C28]">Customer Account</h1>
        <p className="text-sm text-[#5C645C] max-w-md mx-auto">
          Sign in with Google to view your plant order history, manage saved delivery addresses, and sync your bag.
        </p>
        <button
          type="button"
          onClick={() => setIsAuthModalOpen(true)}
          className="px-6 py-3 rounded-lg bg-[#244B37] text-[#F7F5EF] text-sm font-semibold"
        >
          Sign in with Google
        </button>
      </main>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateCustomerProfile(user.uid, {
        displayName: displayName || user.displayName || 'Customer',
        phone,
        addresses: customerProfile?.addresses || [],
        defaultAddressId: customerProfile?.defaultAddressId || '',
      });
      await refreshCustomerProfile();
      pushToast('Profile updated', 'Your contact details have been saved.');
    } catch {
      pushToast('Update failed', 'Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const newAddr: ShippingAddress = {
      id: `addr-${Date.now()}`,
      label: addrLabel,
      fullName: addrName || displayName,
      phone: addrPhone || phone,
      line1: addrLine1,
      city: addrCity,
      state: addrState,
      postalCode: addrPin,
    };
    const nextList = [newAddr, ...(customerProfile?.addresses || [])].slice(0, 5);
    try {
      await updateCustomerProfile(user.uid, {
        displayName: displayName || user.displayName || 'Customer',
        phone,
        addresses: nextList,
        defaultAddressId: newAddr.id,
      });
      await refreshCustomerProfile();
      setShowAddrForm(false);
      setAddrLine1('');
      setAddrCity('');
      setAddrState('');
      setAddrPin('');
      pushToast('Address saved', 'Your delivery address is ready for checkout.');
    } catch {
      pushToast('Could not save address', 'Please try again.', 'error');
    }
  };

  const handleDeleteAddress = async (addrId?: string) => {
    if (!addrId) return;
    const nextList = (customerProfile?.addresses || []).filter((a) => a.id !== addrId);
    try {
      await updateCustomerProfile(user.uid, {
        displayName: displayName || user.displayName || 'Customer',
        phone,
        addresses: nextList,
        defaultAddressId: nextList[0]?.id || '',
      });
      await refreshCustomerProfile();
      pushToast('Address removed', undefined, 'info');
    } catch {
      pushToast('Could not remove address', 'Please try again.', 'error');
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      await cancelCustomerOrder(orderId);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o))
      );
      pushToast('Order cancelled', 'Your order status has been updated.', 'info');
    } catch {
      pushToast('Unable to cancel', 'Only newly confirmed orders can be cancelled directly.', 'error');
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#282C28]/10">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#5C645C] mb-1">
            Customer Dashboard
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#282C28]">
            Hello, {customerProfile?.displayName || user.displayName || 'Plant Lover'}
          </h1>
          <p className="text-xs text-[#5C645C] mt-1">{user.email}</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={signOutUser}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#282C28]/15 text-xs font-semibold text-[#282C28] hover:bg-[#EFECE4]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mt-6 mb-8">
        {[
          { id: 'orders', label: 'Order History', icon: Package },
          { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
          { id: 'profile', label: 'Profile Settings', icon: UserIcon },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                tab === item.id
                  ? 'bg-[#244B37] text-[#F7F5EF]'
                  : 'bg-white border border-[#282C28]/10 text-[#5C645C] hover:text-[#282C28]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {loadingOrders ? (
            <div className="space-y-4">
              {Array.from({ length: 2 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-xl border border-[#282C28]/8 p-6 space-y-4 animate-pulse"
                >
                  <div className="flex justify-between items-center border-b border-[#282C28]/8 pb-4">
                    <div className="space-y-2">
                      <div className="h-3 w-32 bg-[#EFECE4] rounded" />
                      <div className="h-4 w-48 bg-[#EFECE4] rounded" />
                    </div>
                    <div className="h-5 w-20 bg-[#EFECE4] rounded" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="h-4 w-3/4 bg-[#EFECE4] rounded" />
                    <div className="h-4 w-2/3 bg-[#EFECE4] rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#282C28]/8 p-10 text-center space-y-3">
              <Package className="w-8 h-8 text-[#5C645C] mx-auto stroke-[1.5]" />
              <h2 className="font-display text-2xl font-semibold text-[#282C28]">No orders yet</h2>
              <p className="text-sm text-[#5C645C]">
                Once you order plants or planters, live tracking and receipts appear here.
              </p>
              <button
                type="button"
                onClick={() => navigate({ page: 'shop' })}
                className="px-5 py-2.5 rounded-lg bg-[#244B37] text-[#F7F5EF] text-xs font-semibold"
              >
                Explore Store
              </button>
            </div>
          ) : (
            orders.map((ord) => (
              <div
                key={ord.id}
                className="bg-white rounded-xl border border-[#282C28]/8 p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#282C28]/8 pb-4">
                  <div>
                    <p className="text-xs text-[#5C645C] font-mono">Order #{ord.orderNumber}</p>
                    <p className="text-sm font-semibold text-[#282C28] capitalize mt-0.5">
                      Status: {ord.status} · Payment: {ord.paymentMethod.toUpperCase()}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-base font-semibold text-[#244B37] tabular-nums">
                      ₹{ord.totalAmount.toLocaleString('en-IN')}
                    </span>
                    {ord.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => handleCancelOrder(ord.id)}
                        className="px-3 py-1.5 rounded-lg border border-[#C47B59]/40 text-xs font-medium text-[#C47B59] hover:bg-[#C47B59]/10"
                      >
                        Cancel Order
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#5C645C]">
                  <div>
                    <p className="font-semibold text-[#282C28] mb-1">Items</p>
                    {ord.items.map((it) => (
                      <p key={it.productId}>
                        {it.name} × {it.quantity}
                      </p>
                    ))}
                  </div>
                  <div>
                    <p className="font-semibold text-[#282C28] mb-1">Shipping To</p>
                    <p>
                      {ord.shippingAddress.line1}, {ord.shippingAddress.city},{' '}
                      {ord.shippingAddress.state} {ord.shippingAddress.postalCode}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#282C28]">
              Saved Shipping Addresses
            </h2>
            <button
              type="button"
              onClick={() => setShowAddrForm((s) => !s)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#244B37] text-[#F7F5EF] text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Address</span>
            </button>
          </div>

          {showAddrForm && (
            <form
              onSubmit={handleAddAddress}
              className="bg-white rounded-xl border border-[#282C28]/10 p-6 space-y-4 max-w-2xl"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  placeholder="Label (Home / Studio)"
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  className="px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] border border-[#282C28]/15 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Recipient Full Name"
                  value={addrName}
                  onChange={(e) => setAddrName(e.target.value)}
                  className="px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] border border-[#282C28]/15 text-sm"
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone Number"
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  className="px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] border border-[#282C28]/15 text-sm"
                />
              </div>
              <input
                type="text"
                required
                placeholder="Street Address, Building, Apartment"
                value={addrLine1}
                onChange={(e) => setAddrLine1(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] border border-[#282C28]/15 text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  required
                  placeholder="City"
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  className="px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] border border-[#282C28]/15 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="State"
                  value={addrState}
                  onChange={(e) => setAddrState(e.target.value)}
                  className="px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] border border-[#282C28]/15 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="PIN Code"
                  value={addrPin}
                  onChange={(e) => setAddrPin(e.target.value)}
                  className="px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] border border-[#282C28]/15 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#244B37] text-[#F7F5EF] text-xs font-semibold"
              >
                Save Address
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(customerProfile?.addresses || []).length === 0 ? (
              <p className="text-sm text-[#5C645C]">No saved addresses yet.</p>
            ) : (
              customerProfile?.addresses?.map((addr, i) => (
                <div
                  key={addr.id || i}
                  className="p-5 bg-white rounded-xl border border-[#282C28]/8 flex items-start justify-between gap-4"
                >
                  <div className="text-sm space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#244B37]">
                      {addr.label || 'Saved Address'}
                    </p>
                    <p className="font-semibold text-[#282C28]">{addr.fullName}</p>
                    <p className="text-[#5C645C]">
                      {addr.line1}, {addr.city}, {addr.state} {addr.postalCode}
                    </p>
                    <p className="text-xs text-[#5C645C] tabular-nums">{addr.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    aria-label="Remove address"
                    className="p-2 text-[#5C645C] hover:text-[#C47B59]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white rounded-xl border border-[#282C28]/8 p-6 sm:p-8 max-w-xl space-y-4"
        >
          <h2 className="font-display text-2xl font-semibold text-[#282C28]">Profile Settings</h2>
          <div>
            <label className="block text-xs font-medium text-[#282C28] mb-1">Display Name</label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] border border-[#282C28]/15 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#282C28] mb-1">Email</label>
            <input
              type="email"
              disabled
              value={user.email || ''}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#EFECE4] border border-[#282C28]/10 text-sm text-[#5C645C]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#282C28] mb-1">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F5EF] border border-[#282C28]/15 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="px-6 py-2.5 rounded-lg bg-[#244B37] text-[#F7F5EF] text-sm font-semibold"
          >
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}
    </main>
  );
};
