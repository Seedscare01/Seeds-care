import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Boxes,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Database,
  FolderTree,
  Globe,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  Percent,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Save,
  ShieldAlert,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { AdminSiteCmsPanel } from '../components/AdminSiteCmsPanel';
import { BotanicalImage } from '../components/BotanicalImage';
import { useStore } from '../context/StoreContext';
import { IMG } from '../data/seedCatalog';
import {
  sanitizeImageUrl,
  validateImageUploadFile,
  verifyImageMagicBytes,
} from '../lib/security';
import {
  adminDeleteCategory,
  adminDeleteCoupon,
  adminDeleteProduct,
  adminDeleteReview,
  adminFetchAllCoupons,
  adminFetchAllCustomers,
  adminFetchAllOrders,
  adminFetchAllReviews,
  adminUpdateInventory,
  adminUpdateOrderStatus,
  adminUpdateReviewStatus,
  adminUpsertCategory,
  adminUpsertCoupon,
  adminUpsertProduct,
  adminUpsertReview,
  seedCatalogToFirestore,
  uploadProductImage,
} from '../services/storeService';
import {
  Category,
  Coupon,
  Customer,
  InventoryRecord,
  LightRequirement,
  MaintenanceLevel,
  Order,
  OrderStatus,
  Product,
  Review,
  StoreSettings,
} from '../types/store';

type AdminTab =
  | 'overview'
  | 'cms'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'orders'
  | 'customers'
  | 'coupons'
  | 'reviews'
  | 'pricing'
  | 'payments';

export const AdminDashboardPage: React.FC = () => {
  const {
    user,
    isAdmin,
    setIsAuthModalOpen,
    products,
    categories,
    inventoryMap,
    removeProductLocally,
    restoreProductLocally,
    removeCategoryLocally,
    restoreCategoryLocally,
    removeCouponLocally,
    removeReviewLocally,
    storeSettings,
    siteContent,
    persistStoreSettings,
    navigate,
    pushToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('cms');
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(() => new Set());

  // Dedicated Product Editor State
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [productDiscountPct, setProductDiscountPct] = useState<number>(0);
  const [customImageUrl, setCustomImageUrl] = useState<string>('');
  const [uploadingImage, setUploadingImage] = useState(false);

  // Category, Coupon & Review Editors
  const [editingCategory, setEditingCategory] = useState<Partial<Category> | null>(null);
  const [editingCoupon, setEditingCoupon] = useState<Partial<Coupon> | null>(null);
  const [editingReview, setEditingReview] = useState<Partial<Review> | null>(null);

  // Inventory Drafts
  const [invDrafts, setInvDrafts] = useState<Record<string, number>>({});

  // Store Settings Draft (GST, Discount, Shipping, Razorpay/PhonePe)
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(storeSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  // Order Details & Printable Packaging Label
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [labelOrder, setLabelOrder] = useState<Order | null>(null);

  useEffect(() => {
    setSettingsDraft(storeSettings);
  }, [storeSettings]);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingAdmin(true);
    try {
      const [ordList, custList, coupList, revList] = await Promise.all([
        adminFetchAllOrders(),
        adminFetchAllCustomers(),
        adminFetchAllCoupons(),
        adminFetchAllReviews(),
      ]);
      setOrders(ordList);
      setCustomers(custList);
      setCoupons(coupList);
      setReviews(revList);
    } catch {
      pushToast('Partial data loaded', 'Some collections have not been populated yet.', 'info');
    } finally {
      setLoadingAdmin(false);
    }
  }, [isAdmin, pushToast]);

  useEffect(() => {
    if (isAdmin) {
      void loadAdminData();
    }
  }, [isAdmin, loadAdminData]);

  const openProductEditor = (prod?: Product) => {
    if (prod) {
      setEditingProduct({ ...prod });
      const mrp = prod.originalPrice || prod.price;
      const pct = mrp > prod.price ? Math.round(((mrp - prod.price) / mrp) * 100) : 0;
      setProductDiscountPct(pct);
    } else {
      setEditingProduct({
        name: '',
        slug: '',
        category: 'Indoor Plants',
        plantType: 'Air-Purifying',
        price: 1299,
        originalPrice: 1599,
        stockCount: 20,
        badge: 'New Arrival',
        shortDescription: '',
        description: '',
        images: [IMG.monstera],
        lightRequirement: 'Bright Indirect',
        maintenanceLevel: 'Easy',
        potMaterial: 'Ceramic',
        dimensions: 'Height 45–55 cm · Spread 30 cm',
        potDimensions: 'Diameter 18 cm · Height 18 cm',
        wateringGuide: 'Water once every 6–8 days when topsoil feels dry.',
        careTips: 'Place in bright indirect sunlight and wipe leaves gently each month.',
        petFriendly: false,
        featured: false,
        inStock: true,
      });
      setProductDiscountPct(19);
    }
    setCustomImageUrl('');
  };

  const handleMrpOrDiscountChange = (nextMrp: number, nextPct: number) => {
    const safeMrp = Math.max(1, nextMrp);
    const safePct = Math.max(0, Math.min(90, nextPct));
    const computedSale = Math.max(1, Math.round(safeMrp * (1 - safePct / 100)));
    setProductDiscountPct(safePct);
    setEditingProduct((prev) =>
      prev
        ? {
            ...prev,
            originalPrice: safePct > 0 ? safeMrp : null,
            price: computedSale,
          }
        : prev
    );
  };

  const handleSellingPriceChange = (nextPrice: number) => {
    const safePrice = Math.max(1, nextPrice);
    const mrp = editingProduct?.originalPrice || safePrice;
    const pct = mrp > safePrice ? Math.round(((mrp - safePrice) / mrp) * 100) : 0;
    setProductDiscountPct(pct);
    setEditingProduct((prev) =>
      prev
        ? {
            ...prev,
            price: safePrice,
            originalPrice: mrp > safePrice ? mrp : null,
          }
        : prev
    );
  };

  const totalRevenue = useMemo(
    () => orders.filter((o) => o.status !== 'cancelled').reduce((sum, o) => sum + o.totalAmount, 0),
    [orders]
  );

  const lowStockCount = useMemo(
    () => Object.values(inventoryMap).filter((inv) => inv.stockCount <= inv.reorderThreshold).length,
    [inventoryMap]
  );

  const revenueByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const ord of orders) {
      if (ord.status === 'cancelled') continue;
      for (const item of ord.items) {
        const prod = products.find((p) => p.id === item.productId);
        const cat = prod?.category || 'Botanicals';
        map[cat] = (map[cat] || 0) + item.price * item.quantity;
      }
    }
    const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) {
      return categories.slice(0, 5).map((c) => [c.name, 0] as [string, number]);
    }
    return entries.slice(0, 6);
  }, [categories, orders, products]);

  // Dedicated standalone Admin Panel Access Gate
  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex flex-col">
        <header className="bg-white border-b border-[#232723]/10 px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-display text-2xl font-semibold text-[#1E3F2E]">Seeds Care</span>
            <span className="text-xs text-[#5E665E]">· Admin Studio</span>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3F2E] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Storefront</span>
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-[#232723]/10 p-8 text-center space-y-4 shadow-[0_12px_32px_rgba(30,63,46,0.06)]">
            <div className="w-14 h-14 rounded-full bg-[#F2EDE4] text-[#1E3F2E] flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="font-display text-3xl font-semibold text-[#232723]">
              Store Admin Sign-In
            </h1>
            <p className="text-sm text-[#5E665E] leading-relaxed">
              Sign in with your authorized store administrator Google account to add plant products, configure GST &amp; discounts, and connect Razorpay or PhonePe gateways.
            </p>
            {!user ? (
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                className="w-full py-3 rounded-xl bg-[#1E3F2E] text-[#FAF8F4] text-sm font-semibold hover:bg-[#163022]"
              >
                Sign in with Google
              </button>
            ) : (
              <p className="text-xs text-[#C07452]">
                Signed in as {user.email}. This account does not have admin privileges.
              </p>
            )}
          </div>
        </main>
      </div>
    );
  }

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      await seedCatalogToFirestore();
      await loadAdminData();
      pushToast('Catalog synced to Firestore', 'All 24 products, categories, inventory, and coupons are live.');
    } catch {
      pushToast('Sync failed', 'Verify your admin session and Firestore rules.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editingProduct) return;

    const validation = validateImageUploadFile(file);
    if (!validation.ok) {
      pushToast('Invalid image file', validation.error, 'error');
      return;
    }

    const magicValid = await verifyImageMagicBytes(file);
    if (!magicValid) {
      pushToast(
        'Invalid image content',
        'The uploaded file does not match a valid JPG, PNG, WebP, or GIF image.',
        'error'
      );
      return;
    }

    setUploadingImage(true);
    try {
      const url = await uploadProductImage(file, editingProduct.id || `prod-${Date.now()}`);
      const safeUrl = sanitizeImageUrl(url);
      if (!safeUrl) {
        pushToast('Rejected image URL', 'Uploaded file returned an unsafe URL.', 'error');
        return;
      }
      setEditingProduct((prev) =>
        prev ? { ...prev, images: [safeUrl, ...(prev.images || [])].slice(0, 8) } : prev
      );
      pushToast('Image uploaded', 'Added to product gallery.');
    } catch {
      pushToast(
        'Free-tier tip',
        'Direct Storage upload is not enabled on the Spark plan. Paste a secure https:// image URL or choose a studio asset below.',
        'info'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = customImageUrl.trim();
    if (!trimmed || !editingProduct) return;
    const safeUrl = sanitizeImageUrl(trimmed);
    if (!safeUrl) {
      pushToast(
        'Invalid image URL',
        'Use a valid https:// image URL or a local studio asset path.',
        'error'
      );
      return;
    }
    setEditingProduct((prev) =>
      prev ? { ...prev, images: [safeUrl, ...(prev.images || [])].slice(0, 8) } : prev
    );
    setCustomImageUrl('');
  };

  const handleRemoveImage = (index: number) => {
    setEditingProduct((prev) => {
      if (!prev || !prev.images) return prev;
      const next = prev.images.filter((_, i) => i !== index);
      return { ...prev, images: next.length > 0 ? next : [IMG.monstera] };
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct?.name || !editingProduct.price) return;
    const isNew = !editingProduct.id;
    const fullProd: Product = {
      id: editingProduct.id || `prod-${Date.now()}`,
      slug:
        (editingProduct.slug || editingProduct.name)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || `plant-${Date.now()}`,
      name: editingProduct.name.trim(),
      category: editingProduct.category || 'Indoor Plants',
      plantType: editingProduct.plantType || 'Air-Purifying',
      price: Number(editingProduct.price),
      originalPrice:
        editingProduct.originalPrice && Number(editingProduct.originalPrice) > Number(editingProduct.price)
          ? Number(editingProduct.originalPrice)
          : null,
      rating: Number(editingProduct.rating || 4.8),
      reviewCount: Number(editingProduct.reviewCount || 0),
      badge: editingProduct.badge || '',
      shortDescription: editingProduct.shortDescription || editingProduct.name,
      description: editingProduct.description || editingProduct.shortDescription || editingProduct.name,
      images:
        editingProduct.images && editingProduct.images.length > 0
          ? editingProduct.images
          : [IMG.monstera],
      lightRequirement: (editingProduct.lightRequirement || 'Bright Indirect') as LightRequirement,
      maintenanceLevel: (editingProduct.maintenanceLevel || 'Easy') as MaintenanceLevel,
      potMaterial: editingProduct.potMaterial || 'Ceramic',
      dimensions: editingProduct.dimensions || 'Height 45 cm · Spread 30 cm',
      potDimensions: editingProduct.potDimensions || 'Diameter 18 cm',
      wateringGuide: editingProduct.wateringGuide || 'Water once weekly when topsoil feels dry.',
      careTips: editingProduct.careTips || 'Keep in bright indirect light.',
      petFriendly: Boolean(editingProduct.petFriendly),
      featured: Boolean(editingProduct.featured),
      inStock: editingProduct.inStock !== false && Number(editingProduct.stockCount ?? 15) > 0,
      stockCount: Math.max(0, Number(editingProduct.stockCount ?? 15)),
    };
    try {
      await adminUpsertProduct(fullProd, isNew);
      setEditingProduct(null);
      pushToast(isNew ? 'Product added to store' : 'Product updated', fullProd.name);
    } catch {
      pushToast('Failed to save product', 'Check required fields and try again.', 'error');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory?.name) return;
    const isNew = !editingCategory.id;
    const cat: Category = {
      id: editingCategory.id || `cat-${Date.now()}`,
      name: editingCategory.name,
      slug: editingCategory.slug || editingCategory.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: editingCategory.description || 'Curated botanical collection.',
      image: editingCategory.image || IMG.monstera,
      displayOrder: Number(editingCategory.displayOrder ?? categories.length + 1),
    };
    try {
      await adminUpsertCategory(cat, isNew);
      setEditingCategory(null);
      pushToast(isNew ? 'Category added' : 'Category updated', cat.name);
    } catch {
      pushToast('Failed to save category', undefined, 'error');
    }
  };

  const setItemDeleting = (key: string, active: boolean) => {
    setDeletingIds((prev) => {
      const next = new Set(prev);
      if (active) next.add(key);
      else next.delete(key);
      return next;
    });
  };

  const handleDeleteProduct = async (product: Product) => {
    const key = `product:${product.id}`;
    if (deletingIds.has(key)) return;
    setItemDeleting(key, true);
    removeProductLocally(product.id);
    try {
      await adminDeleteProduct(product.id);
      if (editingProduct?.id === product.id) setEditingProduct(null);
      pushToast('Product deleted', product.name, 'info');
    } catch (err) {
      restoreProductLocally(product);
      const detail = err instanceof Error ? err.message : 'Please try again.';
      pushToast('Delete failed', detail, 'error');
    } finally {
      setItemDeleting(key, false);
    }
  };

  const handleDeleteCategory = async (category: Category) => {
    const key = `category:${category.id}`;
    if (deletingIds.has(key)) return;
    setItemDeleting(key, true);
    removeCategoryLocally(category.id);
    try {
      await adminDeleteCategory(category.id);
      if (editingCategory?.id === category.id) setEditingCategory(null);
      pushToast('Category deleted', category.name, 'info');
    } catch (err) {
      restoreCategoryLocally(category);
      const detail = err instanceof Error ? err.message : 'Please try again.';
      pushToast('Delete failed', detail, 'error');
    } finally {
      setItemDeleting(key, false);
    }
  };

  const handleDeleteCoupon = async (coupon: Coupon) => {
    const key = `coupon:${coupon.id}`;
    if (deletingIds.has(key)) return;
    setItemDeleting(key, true);
    const snapshot = coupons;
    setCoupons((prev) => prev.filter((item) => item.id !== coupon.id));
    removeCouponLocally(coupon.id);
    try {
      await adminDeleteCoupon(coupon.id);
      if (editingCoupon?.id === coupon.id) setEditingCoupon(null);
      pushToast('Coupon deleted', coupon.code, 'info');
    } catch (err) {
      setCoupons(snapshot);
      const detail = err instanceof Error ? err.message : 'Please try again.';
      pushToast('Delete failed', detail, 'error');
    } finally {
      setItemDeleting(key, false);
    }
  };

  const handleDeleteReview = async (review: Review) => {
    const key = `review:${review.id}`;
    if (deletingIds.has(key)) return;
    setItemDeleting(key, true);
    const snapshot = reviews;
    setReviews((prev) => prev.filter((item) => item.id !== review.id));
    removeReviewLocally(review.id);
    try {
      await adminDeleteReview(review.id);
      if (editingReview?.id === review.id) setEditingReview(null);
      pushToast('Review deleted', review.title, 'info');
    } catch (err) {
      setReviews(snapshot);
      const detail = err instanceof Error ? err.message : 'Please try again.';
      pushToast('Delete failed', detail, 'error');
    } finally {
      setItemDeleting(key, false);
    }
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCoupon?.code || !editingCoupon.discountValue) return;
    const isNew = !editingCoupon.id;
    const coupon: Coupon = {
      id: editingCoupon.id || `coupon-${Date.now()}`,
      code: editingCoupon.code.toUpperCase(),
      description: editingCoupon.description || 'Store discount code',
      discountType: editingCoupon.discountType || 'percentage',
      discountValue: Number(editingCoupon.discountValue),
      minOrderAmount: Number(editingCoupon.minOrderAmount || 0),
      maxDiscountAmount: Number(editingCoupon.maxDiscountAmount || 1000),
      active: editingCoupon.active ?? true,
      usageCount: Number(editingCoupon.usageCount || 0),
    };
    try {
      await adminUpsertCoupon(coupon, isNew);
      setEditingCoupon(null);
      await loadAdminData();
      pushToast('Coupon saved', coupon.code);
    } catch {
      pushToast('Failed to save coupon', undefined, 'error');
    }
  };

  const handleSaveStoreSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await persistStoreSettings(settingsDraft);
      pushToast(
        'Store settings saved',
        'GST, discount rules, shipping, and payment gateways are live across Cart & Checkout.'
      );
    } catch {
      pushToast('Could not save settings', 'Please check your admin session and try again.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReview?.authorName || !editingReview?.title || !editingReview?.comment) return;
    const isNew = !editingReview.id;
    const rev: Review = {
      id: editingReview.id || `rev-${Date.now()}`,
      productId: editingReview.productId || products[0]?.id || 'monstera-deliciosa',
      userId: editingReview.userId || user?.uid || 'admin-curated',
      authorName: editingReview.authorName.trim(),
      authorLocation: (editingReview.authorLocation || '').trim(),
      rating: Number(editingReview.rating || 5),
      title: editingReview.title.trim(),
      comment: editingReview.comment.trim(),
      verifiedPurchase: editingReview.verifiedPurchase !== false,
      status: editingReview.status || 'approved',
      createdAt: editingReview.createdAt,
    };
    try {
      await adminUpsertReview(rev, isNew);
      setEditingReview(null);
      await loadAdminData();
      pushToast(isNew ? 'Review published' : 'Review updated', rev.authorName);
    } catch {
      pushToast('Failed to save review', 'Please check all fields and try again.', 'error');
    }
  };

  const navTabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'cms', label: 'Site CMS (A–Z)', icon: Globe },
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'products', label: 'Products & Add Plant', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'pricing', label: 'GST & Discounts', icon: Percent },
    { id: 'payments', label: 'Razorpay & PhonePe', icon: CreditCard },
    { id: 'orders', label: 'Orders', icon: RefreshCw },
    { id: 'inventory', label: 'Inventory', icon: Boxes },
    { id: 'coupons', label: 'Promo Coupons', icon: Tag },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'reviews', label: 'Reviews', icon: MessageSquare },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#232723] flex flex-col">
      {/* Standalone Admin Header */}
      <header className={`sticky top-0 z-30 bg-white border-b border-[#232723]/10 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 ${labelOrder ? 'print:hidden' : ''}`}>
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="font-display text-2xl font-semibold text-[#1E3F2E] whitespace-nowrap shrink-0"
          >
            {siteContent.brand.name}
          </button>
          <span className="hidden sm:inline text-xs text-[#5E665E] whitespace-nowrap">
            · Private Admin Studio
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleSeedCatalog}
            disabled={seeding}
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#1E3F2E]/25 text-xs font-semibold text-[#1E3F2E] hover:bg-[#F2EDE4] disabled:opacity-60 whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5" />
            <span>{seeding ? 'Syncing...' : 'Sync Seed Catalog'}</span>
          </button>
          <button
            type="button"
            onClick={loadAdminData}
            disabled={loadingAdmin}
            aria-label="Refresh admin data"
            className="w-9 h-9 rounded-lg border border-[#232723]/12 flex items-center justify-center text-[#232723] hover:bg-[#F2EDE4]"
          >
            <RefreshCw className={`w-4 h-4 ${loadingAdmin ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-xs font-semibold hover:bg-[#163022] whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Storefront</span>
          </button>
        </div>
      </header>

      <div className={`flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start ${labelOrder ? 'print:hidden' : ''}`}>
        {/* Left Sidebar Navigation */}
        <aside className="lg:col-span-3 xl:col-span-2 bg-white rounded-2xl border border-[#232723]/8 p-3 lg:sticky lg:top-24 shadow-[0_2px_10px_rgba(30,63,46,0.03)]">
          <p className="px-3 pt-2 pb-2.5 text-[11px] font-semibold uppercase tracking-widest text-[#5E665E]">
            Manage Store
          </p>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
            {navTabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors text-left ${
                    activeTab === t.id
                      ? 'bg-[#1E3F2E] text-[#FAF8F4]'
                      : 'text-[#5E665E] hover:bg-[#F2EDE4]/70 hover:text-[#232723]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Admin Workspace */}
        <section className="lg:col-span-9 xl:col-span-10 min-w-0">
          {activeTab === 'cms' && <AdminSiteCmsPanel />}

          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#232723]">
                  Store Overview
                </h1>
                <p className="text-sm text-[#5E665E] mt-1">
                  Live metrics synced from Firestore for Seeds Care.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                {[
                  {
                    label: 'Total Revenue',
                    val: `₹${totalRevenue.toLocaleString('en-IN')}`,
                    sub: `${orders.length} orders logged`,
                  },
                  {
                    label: 'Catalog SKUs',
                    val: String(products.length),
                    sub: `${categories.length} active categories`,
                  },
                  {
                    label: 'Active Tax Rate',
                    val: storeSettings.gstEnabled ? `${storeSettings.gstRate}%` : '0%',
                    sub: storeSettings.storeDiscountEnabled
                      ? `Auto-discount: ${
                          storeSettings.storeDiscountType === 'percentage'
                            ? `${storeSettings.storeDiscountValue}%`
                            : `₹${storeSettings.storeDiscountValue}`
                        }`
                      : 'No auto-discount active',
                  },
                  {
                    label: 'Low Stock Alerts',
                    val: String(lowStockCount),
                    sub: `${customers.length} registered customers`,
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white rounded-xl border border-[#232723]/8 p-6 shadow-[0_2px_10px_rgba(30,63,46,0.03)]"
                  >
                    <p className="text-xs font-medium text-[#5E665E]">{kpi.label}</p>
                    <p className="font-display text-3xl font-semibold text-[#232723] tabular-nums mt-2">
                      {kpi.val}
                    </p>
                    <p className="text-xs text-[#5E665E] mt-1">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white rounded-xl border border-[#232723]/8 p-6 space-y-4">
                  <h2 className="font-display text-2xl font-semibold text-[#232723]">
                    Revenue by Category
                  </h2>
                  <div className="space-y-3">
                    {revenueByCategory.map(([cat, amt]) => {
                      const maxVal = Math.max(...revenueByCategory.map((r) => r[1]), 1);
                      const pct = Math.round((amt / maxVal) * 100);
                      return (
                        <div key={cat} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-[#232723]">{cat}</span>
                            <span className="font-mono tabular-nums text-[#5E665E]">
                              ₹{amt.toLocaleString('en-IN')}
                            </span>
                          </div>
                          <div className="h-2 bg-[#F2EDE4] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#1E3F2E] rounded-full"
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white rounded-xl border border-[#232723]/8 p-6 space-y-4">
                  <h2 className="font-display text-2xl font-semibold text-[#232723]">
                    Recent Orders
                  </h2>
                  {orders.length === 0 ? (
                    <p className="text-sm text-[#5E665E]">
                      No live orders placed yet. Orders placed via Razorpay, PhonePe, or COD appear here automatically.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {orders.slice(0, 5).map((ord) => (
                        <div
                          key={ord.id}
                          className="flex items-center justify-between py-2 border-b border-[#232723]/6 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-[#232723]">
                              #{ord.orderNumber} · {ord.customerName}
                            </p>
                            <p className="text-[#5E665E] capitalize">
                              {ord.status} · {(ord.paymentGateway || ord.paymentMethod).toUpperCase()}
                            </p>
                          </div>
                          <span className="font-semibold text-[#1E3F2E] tabular-nums">
                            ₹{ord.totalAmount.toLocaleString('en-IN')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PRODUCTS & FULL E-COMMERCE ADD/EDIT PLANT FORM */}
          {activeTab === 'products' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#232723]">
                    Plants &amp; Planters ({products.length})
                  </h1>
                  <p className="text-sm text-[#5E665E] mt-0.5">
                    Add new plant listings with pricing, discounts, photos, stock, and care guides.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openProductEditor()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E3F2E] text-[#FAF8F4] text-xs font-semibold hover:bg-[#163022] whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Plant Product</span>
                </button>
              </div>

              {editingProduct && (
                <form
                  onSubmit={handleSaveProduct}
                  className="bg-white rounded-2xl border border-[#1E3F2E]/25 p-6 sm:p-8 space-y-6 shadow-[0_12px_36px_rgba(30,63,46,0.06)]"
                >
                  <div className="flex items-center justify-between pb-4 border-b border-[#232723]/10">
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-[#232723]">
                        {editingProduct.id ? 'Edit Plant Product' : 'Create New Plant Product'}
                      </h2>
                      <p className="text-xs text-[#5E665E]">
                        Complete product details, pricing, discount %, imagery, and botanical care guide.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      aria-label="Close editor"
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5E665E] hover:bg-[#F2EDE4]"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Section 1: Basic Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#232723] mb-1">
                        Product Title *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., Monstera Deliciosa in Ceramic Pot"
                        value={editingProduct.name || ''}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            name: e.target.value,
                            slug: editingProduct.id
                              ? editingProduct.slug
                              : e.target.value
                                  .toLowerCase()
                                  .replace(/[^a-z0-9]+/g, '-')
                                  .replace(/^-+|-+$/g, ''),
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm text-[#232723]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#232723] mb-1">
                        URL Slug
                      </label>
                      <input
                        type="text"
                        placeholder="monstera-deliciosa-ceramic"
                        value={editingProduct.slug || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, slug: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm font-mono text-[#232723]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#232723] mb-1">
                        Category *
                      </label>
                      <select
                        value={editingProduct.category || 'Indoor Plants'}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, category: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm text-[#232723]"
                      >
                        {Array.from(
                          new Set([
                            ...categories.map((c) => c.name),
                            'Indoor Plants',
                            'Outdoor Plants',
                            'Succulents',
                            'Hanging Planters',
                            'Ceramic Pots',
                            'Fiber Pots',
                            'Terracotta Pots',
                            'Cement Pots',
                            'Artificial Plants',
                            'Plant Accessories',
                            'Gift Sets',
                          ])
                        ).map((catName) => (
                          <option key={catName} value={catName}>
                            {catName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#232723] mb-1">
                        Botanical / Product Type
                      </label>
                      <input
                        type="text"
                        placeholder="Air-Purifying / Succulent / Planter"
                        value={editingProduct.plantType || ''}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, plantType: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm text-[#232723]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#232723] mb-1">
                        Highlight Label
                      </label>
                      <select
                        value={editingProduct.badge || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, badge: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm text-[#232723]"
                      >
                        <option value="">None</option>
                        <option value="Bestseller">Bestseller</option>
                        <option value="New Arrival">New Arrival</option>
                        <option value="Limited Edition">Limited Edition</option>
                      </select>
                    </div>
                  </div>

                  {/* Section 2: Pricing, MRP, Discount % & Stock */}
                  <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#232723]/10 space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#1E3F2E]">
                      Pricing, Discount &amp; Inventory
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#232723] mb-1">
                          Regular MRP (₹)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={editingProduct.originalPrice || editingProduct.price || 0}
                          onChange={(e) =>
                            handleMrpOrDiscountChange(Number(e.target.value), productDiscountPct)
                          }
                          className="w-full px-3 py-2 rounded-lg bg-white border border-[#232723]/15 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#232723] mb-1">
                          Discount (%)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={90}
                          value={productDiscountPct}
                          onChange={(e) =>
                            handleMrpOrDiscountChange(
                              editingProduct.originalPrice || editingProduct.price || 1000,
                              Number(e.target.value)
                            )
                          }
                          className="w-full px-3 py-2 rounded-lg bg-white border border-[#232723]/15 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#232723] mb-1">
                          Selling Price (₹) *
                        </label>
                        <input
                          type="number"
                          required
                          min={1}
                          value={editingProduct.price || ''}
                          onChange={(e) => handleSellingPriceChange(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-[#1E3F2E]/40 text-sm font-semibold text-[#1E3F2E] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#232723] mb-1">
                          Stock Quantity *
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editingProduct.stockCount ?? 20}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              stockCount: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-white border border-[#232723]/15 text-sm tabular-nums"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Descriptions */}
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#232723] mb-1">
                        Short Summary (shown under product title)
                      </label>
                      <input
                        type="text"
                        placeholder="One-line highlight of this plant and vessel..."
                        value={editingProduct.shortDescription || ''}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, shortDescription: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm text-[#232723]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#232723] mb-1">
                        Full Product Description
                      </label>
                      <textarea
                        rows={3}
                        placeholder="Detailed botanical story, greenhouse acclimation, pot craftsmanship..."
                        value={editingProduct.description || ''}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, description: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm text-[#232723]"
                      />
                    </div>
                  </div>

                  {/* Section 4: Product Images */}
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-[#232723]">
                      Product Images (Upload, URL, or Studio Preset)
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#1E3F2E] text-xs font-semibold text-[#1E3F2E] cursor-pointer hover:bg-[#F2EDE4]">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </label>

                      <div className="flex flex-1 min-w-[220px] gap-2">
                        <input
                          type="url"
                          placeholder="Paste image URL (https://...)"
                          value={customImageUrl}
                          onChange={(e) => setCustomImageUrl(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-xs"
                        />
                        <button
                          type="button"
                          onClick={handleAddImageUrl}
                          className="px-3 py-2 rounded-lg bg-[#F2EDE4] text-[#232723] text-xs font-semibold hover:bg-[#E8DDCA]"
                        >
                          Add URL
                        </button>
                      </div>

                      <select
                        aria-label="Add studio preset photo"
                        defaultValue=""
                        onChange={(e) => {
                          if (!e.target.value) return;
                          setEditingProduct((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  images: [e.target.value, ...(prev.images || [])].slice(0, 8),
                                }
                              : prev
                          );
                          e.target.value = '';
                        }}
                        className="px-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-xs"
                      >
                        <option value="">+ Studio Preset...</option>
                        {Object.entries(IMG).map(([k, path]) => (
                          <option key={k} value={path}>
                            Studio: {k}
                          </option>
                        ))}
                      </select>
                    </div>

                    {editingProduct.images && editingProduct.images.length > 0 && (
                      <div className="flex flex-wrap gap-3 pt-1">
                        {editingProduct.images.map((src, idx) => (
                          <div
                            key={`${src}-${idx}`}
                            className="relative w-20 h-20 rounded-xl overflow-hidden border border-[#232723]/12 bg-[#F2EDE4]"
                          >
                            <BotanicalImage src={src} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(idx)}
                              aria-label="Remove image"
                              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-white/90 text-[#232723] flex items-center justify-center shadow"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Section 5: Botanical Specifications & Care */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#232723] mb-1">
                        Light Requirement
                      </label>
                      <select
                        value={editingProduct.lightRequirement || 'Bright Indirect'}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            lightRequirement: e.target.value as LightRequirement,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-xs"
                      >
                        {['Bright Indirect', 'Direct Sun', 'Low Light', 'N/A'].map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#232723] mb-1">
                        Care Difficulty
                      </label>
                      <select
                        value={editingProduct.maintenanceLevel || 'Easy'}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            maintenanceLevel: e.target.value as MaintenanceLevel,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-xs"
                      >
                        {['Easy', 'Moderate', 'Expert', 'Zero Care'].map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#232723] mb-1">
                        Pot Material
                      </label>
                      <input
                        type="text"
                        placeholder="Ceramic / Terracotta / Concrete"
                        value={editingProduct.potMaterial || ''}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, potMaterial: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#232723] mb-1">
                        Plant Dimensions
                      </label>
                      <input
                        type="text"
                        placeholder="Height 55–65 cm · Spread 35 cm"
                        value={editingProduct.dimensions || ''}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, dimensions: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#232723] mb-1">
                        Pot Dimensions
                      </label>
                      <input
                        type="text"
                        placeholder="Diameter 20 cm · Height 19 cm"
                        value={editingProduct.potDimensions || ''}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, potDimensions: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#232723] mb-1">
                        Watering Instructions
                      </label>
                      <input
                        type="text"
                        value={editingProduct.wateringGuide || ''}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, wateringGuide: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#232723] mb-1">
                        Care Tips
                      </label>
                      <input
                        type="text"
                        value={editingProduct.careTips || ''}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, careTips: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-6 pt-1 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingProduct.featured)}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, featured: e.target.checked })
                        }
                        className="accent-[#1E3F2E]"
                      />
                      <span>Feature on Homepage</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingProduct.petFriendly)}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, petFriendly: e.target.checked })
                        }
                        className="accent-[#1E3F2E]"
                      />
                      <span>Pet-Friendly Plant</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingProduct.inStock !== false}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, inStock: e.target.checked })
                        }
                        className="accent-[#1E3F2E]"
                      />
                      <span>In Stock &amp; Active</span>
                    </label>
                  </div>

                  <div className="flex gap-3 pt-3 border-t border-[#232723]/10">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1E3F2E] text-[#FAF8F4] text-xs font-semibold hover:bg-[#163022]"
                    >
                      <Save className="w-4 h-4" />
                      <span>{editingProduct.id ? 'Update Product' : 'Publish Product'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="px-5 py-2.5 rounded-xl border border-[#232723]/15 text-xs font-semibold text-[#232723]"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white rounded-xl border border-[#232723]/8 overflow-x-auto shadow-[0_2px_10px_rgba(30,63,46,0.03)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F2EDE4]/70 text-[#5E665E] border-b border-[#232723]/8">
                    <tr>
                      <th className="py-3.5 px-4 font-semibold">Product</th>
                      <th className="py-3.5 px-4 font-semibold">Category</th>
                      <th className="py-3.5 px-4 font-semibold">Price / MRP</th>
                      <th className="py-3.5 px-4 font-semibold">Stock</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#232723]/6">
                    {products.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-12 px-4 text-center text-[#5E665E]">
                          <p className="font-medium text-[#232723]">No products found in Firestore.</p>
                          <p className="text-xs mt-1">
                            Click &ldquo;Add Product&rdquo; to create one or use &ldquo;Sync Seed Catalog&rdquo; in the top bar.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      products.map((p) => {
                        const isDeleting = deletingIds.has(`product:${p.id}`);
                        return (
                          <tr
                            key={p.id}
                            className={`hover:bg-[#FAF8F4]/70 transition-opacity ${
                              isDeleting ? 'opacity-50 pointer-events-none' : ''
                            }`}
                          >
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#F2EDE4] shrink-0">
                                  <BotanicalImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                                </div>
                                <div>
                                  <span className="font-semibold text-[#232723] block">{p.name}</span>
                                  <span className="text-[11px] text-[#5E665E]">{p.potMaterial}</span>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-[#5E665E]">{p.category}</td>
                            <td className="py-3 px-4 tabular-nums">
                              <span className="font-semibold text-[#232723]">
                                ₹{p.price.toLocaleString('en-IN')}
                              </span>
                              {p.originalPrice && p.originalPrice > p.price && (
                                <span className="ml-1.5 text-[#5E665E] line-through">
                                  ₹{p.originalPrice.toLocaleString('en-IN')}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 tabular-nums">
                              {inventoryMap[p.id]?.stockCount ?? p.stockCount}
                            </td>
                            <td className="py-3 px-4 text-right space-x-3">
                              <button
                                type="button"
                                onClick={() => openProductEditor(p)}
                                className="text-[#1E3F2E] font-semibold hover:underline"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => void handleDeleteProduct(p)}
                                className="text-[#C07452] font-semibold hover:underline disabled:opacity-50"
                              >
                                {isDeleting ? 'Deleting...' : 'Delete'}
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* GST, DISCOUNTS & SHIPPING SETTINGS */}
          {activeTab === 'pricing' && (
            <form onSubmit={handleSaveStoreSettings} className="space-y-6 max-w-3xl">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#232723]">
                  GST, Cart Discounts &amp; Shipping
                </h1>
                <p className="text-sm text-[#5E665E] mt-1">
                  Decide your exact GST percentage, store-wide automatic cart discount, and delivery fees. Changes sync instantly to the Cart Drawer and Checkout form.
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-[#232723]/8 p-6 sm:p-8 space-y-6 shadow-[0_2px_10px_rgba(30,63,46,0.03)]">
                {/* GST */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-[#232723]">
                        Tax / GST Rules
                      </h2>
                      <p className="text-xs text-[#5E665E]">
                        Set 0% for live-plant GST exemption or choose 5%, 12%, 18% for ceramic planters.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E3F2E] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settingsDraft.gstEnabled}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, gstEnabled: e.target.checked })
                        }
                        className="accent-[#1E3F2E] w-4 h-4"
                      />
                      <span>Enable GST</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#232723] mb-1">
                        GST Percentage (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={28}
                        step={0.5}
                        disabled={!settingsDraft.gstEnabled}
                        value={settingsDraft.gstRate}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, gstRate: Number(e.target.value) })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm tabular-nums disabled:opacity-50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#232723] mb-1">
                        Tax Label (shown on Cart &amp; Invoice)
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.gstLabel}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, gstLabel: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Store-wide Automatic Cart Discount */}
                <div className="pt-6 border-t border-[#232723]/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-[#232723]">
                        Automatic Cart Discount
                      </h2>
                      <p className="text-xs text-[#5E665E]">
                        Apply a direct percentage or flat ₹ discount automatically on every cart.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E3F2E] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settingsDraft.storeDiscountEnabled}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            storeDiscountEnabled: e.target.checked,
                          })
                        }
                        className="accent-[#1E3F2E] w-4 h-4"
                      />
                      <span>Enable Auto-Discount</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#232723] mb-1">
                        Discount Type
                      </label>
                      <select
                        value={settingsDraft.storeDiscountType}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            storeDiscountType: e.target.value as 'percentage' | 'fixed',
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm"
                      >
                        <option value="percentage">Percentage (%)</option>
                        <option value="fixed">Flat Amount (₹)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#232723] mb-1">
                        Value ({settingsDraft.storeDiscountType === 'percentage' ? '%' : '₹'})
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={settingsDraft.storeDiscountType === 'percentage' ? 90 : 50000}
                        value={settingsDraft.storeDiscountValue}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            storeDiscountValue: Number(e.target.value),
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#232723] mb-1">
                        Discount Label
                      </label>
                      <input
                        type="text"
                        placeholder="Seasonal Discount"
                        value={settingsDraft.storeDiscountLabel || ''}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            storeDiscountLabel: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Shipping Rules */}
                <div className="pt-6 border-t border-[#232723]/10 space-y-4">
                  <h2 className="font-display text-2xl font-semibold text-[#232723]">
                    Shipping Charges
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#232723] mb-1">
                        Free Shipping Above (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={settingsDraft.freeShippingThreshold}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            freeShippingThreshold: Number(e.target.value),
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#232723] mb-1">
                        Standard Delivery (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={settingsDraft.standardShippingFee}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            standardShippingFee: Number(e.target.value),
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#232723] mb-1">
                        Express Air Delivery (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={settingsDraft.expressShippingFee}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            expressShippingFee: Number(e.target.value),
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1E3F2E] text-[#FAF8F4] text-sm font-semibold hover:bg-[#163022]"
                  >
                    <Save className="w-4 h-4" />
                    <span>{savingSettings ? 'Saving...' : 'Save Tax & Discount Settings'}</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* PAYMENT GATEWAY INTEGRATION (RAZORPAY / PHONEPE / COD) */}
          {activeTab === 'payments' && (
            <form onSubmit={handleSaveStoreSettings} className="space-y-6 max-w-3xl">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#232723]">
                  Prepaid Payment Gateways
                </h1>
                <p className="text-sm text-[#5E665E] mt-1">
                  Configure Razorpay, PhonePe, and Cash on Delivery for your checkout. Test mode works immediately; add your public merchant IDs anytime to accept live prepaid orders.
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-[#232723]/8 p-6 sm:p-8 space-y-6 shadow-[0_2px_10px_rgba(30,63,46,0.03)]">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#232723]/10">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#232723]">
                      Gateway Mode
                    </h2>
                    <p className="text-xs text-[#5E665E]">
                      Keep Test/Sandbox active while developing, switch to Live once keys are verified.
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg bg-[#F2EDE4] p-1">
                    {(['test', 'live'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setSettingsDraft({ ...settingsDraft, paymentMode: m })}
                        className={`px-4 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors ${
                          settingsDraft.paymentMode === m
                            ? 'bg-[#1E3F2E] text-white'
                            : 'text-[#5E665E]'
                        }`}
                      >
                        {m} Mode
                      </button>
                    ))}
                  </div>
                </div>

                {/* Razorpay */}
                <div className="p-5 rounded-xl bg-[#FAF8F4] border border-[#232723]/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-[#232723]">Razorpay (UPI, Cards, Netbanking)</p>
                      <p className="text-xs text-[#5E665E]">
                        Automatically loads Razorpay Checkout SDK when a valid Key ID is entered.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      aria-label="Enable Razorpay"
                      checked={settingsDraft.razorpayEnabled}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, razorpayEnabled: e.target.checked })
                      }
                      className="accent-[#1E3F2E] w-4 h-4"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#232723] mb-1">
                      Razorpay Public Key ID (starts with rzp_test_ or rzp_live_)
                    </label>
                    <input
                      type="text"
                      placeholder="rzp_test_xxxxxxxxxxxxxx"
                      value={settingsDraft.razorpayKeyId || ''}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, razorpayKeyId: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#232723]/15 text-xs font-mono"
                    />
                    <p className="text-[11px] text-[#5E665E] mt-1">
                      Note: Never paste your Razorpay Key Secret on the frontend; keep secrets strictly on your backend webhook server.
                    </p>
                  </div>
                </div>

                {/* PhonePe */}
                <div className="p-5 rounded-xl bg-[#FAF8F4] border border-[#232723]/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-[#232723]">PhonePe Payment Gateway</p>
                      <p className="text-xs text-[#5E665E]">
                        Accept zero-MDR prepaid UPI &amp; PhonePe wallet payments.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      aria-label="Enable PhonePe"
                      checked={settingsDraft.phonepeEnabled}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, phonepeEnabled: e.target.checked })
                      }
                      className="accent-[#1E3F2E] w-4 h-4"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#232723] mb-1">
                      PhonePe Merchant ID
                    </label>
                    <input
                      type="text"
                      placeholder="PGTESTPAYUAT or LIVE_MERCHANT_ID"
                      value={settingsDraft.phonepeMerchantId || ''}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, phonepeMerchantId: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#232723]/15 text-xs font-mono"
                    />
                  </div>
                </div>

                {/* COD */}
                <div className="p-5 rounded-xl bg-[#FAF8F4] border border-[#232723]/10 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#232723]">Cash on Delivery (COD)</p>
                    <p className="text-xs text-[#5E665E]">Allow customers to pay in cash/UPI at delivery.</p>
                  </div>
                  <input
                    type="checkbox"
                    aria-label="Enable COD"
                    checked={settingsDraft.codEnabled}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, codEnabled: e.target.checked })
                    }
                    className="accent-[#1E3F2E] w-4 h-4"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1E3F2E] text-[#FAF8F4] text-sm font-semibold hover:bg-[#163022]"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingSettings ? 'Saving...' : 'Save Payment Settings'}</span>
                </button>
              </div>
            </form>
          )}

          {/* CATEGORIES */}
          {activeTab === 'categories' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h1 className="font-display text-3xl font-semibold text-[#232723]">
                  Categories ({categories.length})
                </h1>
                <button
                  type="button"
                  onClick={() =>
                    setEditingCategory({
                      name: '',
                      description: '',
                      image: IMG.monstera,
                      displayOrder: categories.length + 1,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Category</span>
                </button>
              </div>

              {editingCategory && (
                <form
                  onSubmit={handleSaveCategory}
                  className="bg-white rounded-xl border border-[#1E3F2E]/25 p-6 space-y-4 max-w-2xl"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-[#5E665E] mb-1">
                        Category Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Indoor Plants"
                        value={editingCategory.name || ''}
                        onChange={(e) =>
                          setEditingCategory({ ...editingCategory, name: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5E665E] mb-1">
                        Display Order
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={editingCategory.displayOrder ?? categories.length + 1}
                        onChange={(e) =>
                          setEditingCategory({
                            ...editingCategory,
                            displayOrder: Number(e.target.value),
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm tabular-nums"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5E665E] mb-1">
                      Short Description
                    </label>
                    <input
                      type="text"
                      placeholder="Lush air-purifying foliage for bright and low-light interiors."
                      value={editingCategory.description || ''}
                      onChange={(e) =>
                        setEditingCategory({ ...editingCategory, description: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5E665E] mb-1">
                      Category Cover Image URL
                    </label>
                    <input
                      type="text"
                      placeholder="https://... or /src/assets/images/..."
                      value={editingCategory.image || ''}
                      onChange={(e) =>
                        setEditingCategory({ ...editingCategory, image: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {[
                        { label: 'Monstera', src: IMG.monstera },
                        { label: 'Outdoor Palm', src: IMG.areca },
                        { label: 'Succulents', src: IMG.succulents },
                        { label: 'Ceramic Pots', src: IMG.ceramicPots },
                        { label: 'Hanging', src: IMG.hangingMacrame },
                        { label: 'Care Tools', src: IMG.careTools },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            setEditingCategory({ ...editingCategory, image: preset.src })
                          }
                          className="px-2 py-1 rounded text-[11px] bg-[#EFECE4] text-[#232723] hover:bg-[#1E3F2E] hover:text-white transition-colors"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-xs font-semibold"
                    >
                      Save Category
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCategory(null)}
                      className="px-5 py-2 rounded-lg border border-[#232723]/15 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {categories.length === 0 ? (
                  <div className="col-span-full bg-white rounded-xl border border-[#232723]/8 p-8 text-center text-xs text-[#5E665E]">
                    No categories yet. Add a category or sync the seed catalog.
                  </div>
                ) : (
                  categories.map((c) => {
                    const isDeleting = deletingIds.has(`category:${c.id}`);
                    return (
                      <div
                        key={c.id}
                        className={`bg-white rounded-xl border border-[#232723]/8 p-5 flex flex-col justify-between gap-4 transition-opacity ${
                          isDeleting ? 'opacity-50 pointer-events-none' : ''
                        }`}
                      >
                        <div>
                          <h3 className="font-display text-2xl font-semibold text-[#232723]">{c.name}</h3>
                          <p className="text-xs text-[#5E665E] mt-1">{c.description}</p>
                        </div>
                        <div className="flex items-center justify-between text-xs pt-3 border-t border-[#232723]/8">
                          <span className="text-[#5E665E] tabular-nums">Order #{c.displayOrder}</span>
                          <div className="space-x-3">
                            <button
                              type="button"
                              onClick={() => setEditingCategory(c)}
                              className="text-[#1E3F2E] font-semibold"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => void handleDeleteCategory(c)}
                              className="text-[#C07452] font-semibold disabled:opacity-50"
                            >
                              {isDeleting ? 'Deleting...' : 'Delete'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* INVENTORY */}
          {activeTab === 'inventory' && (
            <div className="bg-white rounded-xl border border-[#232723]/8 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F2EDE4]/70 text-[#5E665E] border-b border-[#232723]/8">
                  <tr>
                    <th className="py-3.5 px-4 font-semibold">SKU</th>
                    <th className="py-3.5 px-4 font-semibold">Product</th>
                    <th className="py-3.5 px-4 font-semibold">Hub</th>
                    <th className="py-3.5 px-4 font-semibold">Stock Level</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#232723]/6">
                  {products.map((p) => {
                    const inv: InventoryRecord = inventoryMap[p.id] || {
                      productId: p.id,
                      sku: `SC-${p.id.slice(-4).toUpperCase()}`,
                      stockCount: p.stockCount,
                      reorderThreshold: 8,
                      warehouseLocation: 'Pune Greenhouse A',
                    };
                    const draftVal = invDrafts[p.id] ?? inv.stockCount;
                    const low = draftVal <= inv.reorderThreshold;
                    return (
                      <tr key={p.id}>
                        <td className="py-3 px-4 font-mono text-[#5E665E]">{inv.sku}</td>
                        <td className="py-3 px-4 font-semibold text-[#232723]">{p.name}</td>
                        <td className="py-3 px-4 text-[#5E665E]">{inv.warehouseLocation}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={0}
                              value={draftVal}
                              onChange={(e) =>
                                setInvDrafts({ ...invDrafts, [p.id]: Number(e.target.value) })
                              }
                              className="w-20 px-2.5 py-1.5 rounded border border-[#232723]/15 tabular-nums bg-[#FAF8F4]"
                            />
                            {low && <span className="text-[11px] font-medium text-[#C07452]">Low</span>}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              adminUpdateInventory({ ...inv, stockCount: draftVal })
                                .then(() => pushToast('Inventory updated', `${p.name}: ${draftVal} units`))
                                .catch(() => pushToast('Update failed', undefined, 'error'))
                            }
                            className="px-3 py-1.5 rounded bg-[#1E3F2E] text-[#FAF8F4] font-semibold"
                          >
                            Save
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#232723]">
                  Order Management ({orders.length})
                </h1>
                <p className="text-xs text-[#5E665E] mt-1">
                  Click <strong>Address &amp; Items</strong> to view full delivery details or click <strong>Print Label</strong> to generate a ready-to-stick packaging label.
                </p>
              </div>
              {orders.length === 0 ? (
                <div className="bg-white rounded-xl border border-[#232723]/8 p-8 text-sm text-[#5E665E]">
                  No orders recorded yet.
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-[#232723]/8 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F2EDE4]/70 text-[#5E665E] border-b border-[#232723]/8">
                      <tr>
                        <th className="py-3.5 px-4 font-semibold">Order #</th>
                        <th className="py-3.5 px-4 font-semibold">Customer &amp; City</th>
                        <th className="py-3.5 px-4 font-semibold">Gateway / Txn</th>
                        <th className="py-3.5 px-4 font-semibold">Total</th>
                        <th className="py-3.5 px-4 font-semibold">Fulfillment Status</th>
                        <th className="py-3.5 px-4 font-semibold text-right">Details &amp; Label</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#232723]/6">
                      {orders.map((ord) => {
                        const isExpanded = expandedOrderId === ord.id;
                        const addr = ord.shippingAddress;
                        return (
                          <React.Fragment key={ord.id}>
                            <tr className={isExpanded ? 'bg-[#FAF8F4]' : ''}>
                              <td className="py-3 px-4 font-mono font-semibold text-[#232723] whitespace-nowrap">
                                #{ord.orderNumber}
                              </td>
                              <td className="py-3 px-4">
                                <p className="font-semibold text-[#232723]">{ord.customerName}</p>
                                <p className="text-[#5E665E]">
                                  {addr.city}{addr.state ? `, ${addr.state}` : ''} {addr.postalCode ? `— ${addr.postalCode}` : ''}
                                </p>
                                {(ord.customerPhone || addr.phone) && (
                                  <p className="text-[11px] text-[#5E665E] tabular-nums">
                                    {ord.customerPhone || addr.phone}
                                  </p>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                <p className="uppercase font-medium text-[#232723]">
                                  {ord.paymentGateway || ord.paymentMethod}{' '}
                                  <span className="text-[10px] font-semibold text-[#1E3F2E]">
                                    · {ord.paymentStatus === 'paid' ? 'PAID' : ord.paymentStatus === 'pending_cod' ? 'COD' : ord.paymentStatus.toUpperCase()}
                                  </span>
                                </p>
                                {ord.transactionId && (
                                  <p className="font-mono text-[10px] text-[#5E665E] truncate max-w-[140px]">
                                    {ord.transactionId}
                                  </p>
                                )}
                              </td>
                              <td className="py-3 px-4 font-semibold tabular-nums whitespace-nowrap">
                                ₹{ord.totalAmount.toLocaleString('en-IN')}
                              </td>
                              <td className="py-3 px-4">
                                <select
                                  value={ord.status}
                                  onChange={(e) => {
                                    const nextStatus = e.target.value as OrderStatus;
                                    adminUpdateOrderStatus(ord.id, nextStatus)
                                      .then(() => {
                                        setOrders((prev) =>
                                          prev.map((o) =>
                                            o.id === ord.id ? { ...o, status: nextStatus } : o
                                          )
                                        );
                                        pushToast('Order updated', `#${ord.orderNumber} → ${nextStatus}`);
                                      })
                                      .catch(() => pushToast('Status update failed', undefined, 'error'));
                                  }}
                                  className="px-2.5 py-1.5 rounded border border-[#232723]/15 bg-[#FAF8F4] capitalize"
                                >
                                  {['confirmed', 'packed', 'shipped', 'delivered', 'cancelled'].map((s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setExpandedOrderId(isExpanded ? null : ord.id)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#232723]/15 bg-white text-[#232723] font-semibold hover:bg-[#F2EDE4]"
                                  >
                                    <MapPin className="w-3.5 h-3.5 text-[#1E3F2E]" />
                                    <span>Address &amp; Items</span>
                                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setLabelOrder(ord)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] font-semibold hover:bg-[#163022]"
                                  >
                                    <Printer className="w-3.5 h-3.5" />
                                    <span>Print Label</span>
                                  </button>
                                </div>
                              </td>
                            </tr>

                            {isExpanded && (
                              <tr className="bg-[#FAF8F4]/70">
                                <td colSpan={6} className="px-5 py-4 border-t border-[#232723]/8">
                                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                                    {/* Full Delivery Address */}
                                    <div className="md:col-span-5 bg-white rounded-xl border border-[#232723]/10 p-4 space-y-2">
                                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1E3F2E] flex items-center gap-1.5">
                                        <MapPin className="w-3.5 h-3.5" />
                                        <span>Full Shipping Address</span>
                                      </p>
                                      <p className="text-sm font-semibold text-[#232723]">{addr.fullName || ord.customerName}</p>
                                      <p className="text-xs text-[#232723] leading-relaxed">
                                        {addr.line1}
                                        {addr.line2 ? <><br />{addr.line2}</> : null}
                                        <br />
                                        {addr.city}, {addr.state} — <strong className="tabular-nums">{addr.postalCode}</strong>
                                      </p>
                                      <div className="pt-2 border-t border-[#232723]/8 space-y-1 text-xs text-[#5E665E]">
                                        <p className="flex items-center gap-1.5 tabular-nums">
                                          <Phone className="w-3.5 h-3.5 text-[#1E3F2E]" />
                                          <span>{addr.phone || ord.customerPhone || '—'}</span>
                                        </p>
                                        <p className="flex items-center gap-1.5">
                                          <Mail className="w-3.5 h-3.5 text-[#1E3F2E]" />
                                          <span>{ord.customerEmail || '—'}</span>
                                        </p>
                                        <p className="capitalize">
                                          Delivery: <strong className="text-[#232723]">{ord.deliveryOption}</strong>
                                        </p>
                                      </div>
                                    </div>

                                    {/* Ordered Products Breakdown */}
                                    <div className="md:col-span-7 bg-white rounded-xl border border-[#232723]/10 p-4 space-y-2.5">
                                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1E3F2E] flex items-center gap-1.5">
                                        <Package className="w-3.5 h-3.5" />
                                        <span>Ordered Items ({ord.items.reduce((sum, i) => sum + i.quantity, 0)})</span>
                                      </p>
                                      <div className="divide-y divide-[#232723]/6">
                                        {ord.items.map((item) => (
                                          <div key={item.productId} className="py-2 flex items-center justify-between gap-3">
                                            <div className="min-w-0">
                                              <p className="font-semibold text-[#232723] truncate">{item.name}</p>
                                              <p className="text-[11px] text-[#5E665E]">
                                                Qty: <strong>{item.quantity}</strong>
                                                {item.potMaterial ? ` · ${item.potMaterial}` : ''}
                                                {' · '}₹{item.price.toLocaleString('en-IN')} each
                                              </p>
                                            </div>
                                            <span className="font-semibold text-[#232723] tabular-nums shrink-0">
                                              ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                      <div className="pt-2 border-t border-[#232723]/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5E665E]">
                                        <div className="space-x-3 tabular-nums">
                                          <span>Subtotal: ₹{ord.subtotal.toLocaleString('en-IN')}</span>
                                          {ord.discountAmount > 0 && (
                                            <span className="text-[#1E3F2E]">
                                              Discount: −₹{ord.discountAmount.toLocaleString('en-IN')}
                                              {ord.couponCode ? ` (${ord.couponCode})` : ''}
                                            </span>
                                          )}
                                          <span>Shipping: {ord.shippingCost === 0 ? 'Free' : `₹${ord.shippingCost}`}</span>
                                          <span>GST{ord.gstRate ? ` (${ord.gstRate}%)` : ''}: ₹{ord.taxAmount.toLocaleString('en-IN')}</span>
                                        </div>
                                        <span className="text-sm font-bold text-[#1E3F2E] tabular-nums">
                                          Total: ₹{ord.totalAmount.toLocaleString('en-IN')}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* CUSTOMERS */}
          {activeTab === 'customers' && (
            <div className="bg-white rounded-xl border border-[#232723]/8 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F2EDE4]/70 text-[#5E665E] border-b border-[#232723]/8">
                  <tr>
                    <th className="py-3.5 px-4 font-semibold">Customer</th>
                    <th className="py-3.5 px-4 font-semibold">Email</th>
                    <th className="py-3.5 px-4 font-semibold">Phone</th>
                    <th className="py-3.5 px-4 font-semibold">Saved Addresses</th>
                    <th className="py-3.5 px-4 font-semibold">Orders</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#232723]/6">
                  {customers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 px-4 text-center text-[#5E665E]">
                        No registered customer profiles loaded yet.
                      </td>
                    </tr>
                  ) : (
                    customers.map((c) => {
                      const ordCount = orders.filter((o) => o.userId === c.uid).length;
                      return (
                        <tr key={c.uid}>
                          <td className="py-3 px-4 font-semibold text-[#232723]">{c.displayName}</td>
                          <td className="py-3 px-4 text-[#5E665E]">{c.email}</td>
                          <td className="py-3 px-4 tabular-nums">{c.phone || '—'}</td>
                          <td className="py-3 px-4 tabular-nums">{c.addresses?.length || 0}</td>
                          <td className="py-3 px-4 tabular-nums font-medium">{ordCount}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* COUPONS */}
          {activeTab === 'coupons' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h1 className="font-display text-3xl font-semibold text-[#232723]">
                  Promo Coupons ({coupons.length})
                </h1>
                <button
                  type="button"
                  onClick={() =>
                    setEditingCoupon({
                      code: '',
                      description: '',
                      discountType: 'percentage',
                      discountValue: 10,
                      minOrderAmount: 999,
                      maxDiscountAmount: 1000,
                      active: true,
                      usageCount: 0,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Coupon</span>
                </button>
              </div>

              {editingCoupon && (
                <form
                  onSubmit={handleSaveCoupon}
                  className="bg-white rounded-xl border border-[#1E3F2E]/25 p-6 space-y-4 max-w-2xl"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <input
                      type="text"
                      required
                      placeholder="CODE (e.g. SPRING20)"
                      value={editingCoupon.code || ''}
                      onChange={(e) =>
                        setEditingCoupon({ ...editingCoupon, code: e.target.value.toUpperCase() })
                      }
                      className="px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm font-mono"
                    />
                    <select
                      value={editingCoupon.discountType || 'percentage'}
                      onChange={(e) =>
                        setEditingCoupon({
                          ...editingCoupon,
                          discountType: e.target.value as 'percentage' | 'fixed',
                        })
                      }
                      className="px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm"
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed Amount (₹)</option>
                    </select>
                    <input
                      type="number"
                      required
                      min={1}
                      placeholder="Value"
                      value={editingCoupon.discountValue || ''}
                      onChange={(e) =>
                        setEditingCoupon({ ...editingCoupon, discountValue: Number(e.target.value) })
                      }
                      className="px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Description"
                    value={editingCoupon.description || ''}
                    onChange={(e) =>
                      setEditingCoupon({ ...editingCoupon, description: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm"
                  />
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-xs font-semibold"
                    >
                      Save Coupon
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCoupon(null)}
                      className="px-5 py-2 rounded-lg border border-[#232723]/15 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {coupons.length === 0 ? (
                  <div className="col-span-full bg-white rounded-xl border border-[#232723]/8 p-8 text-center text-xs text-[#5E665E]">
                    No coupons created yet.
                  </div>
                ) : (
                  coupons.map((c) => {
                    const isDeleting = deletingIds.has(`coupon:${c.id}`);
                    return (
                      <div
                        key={c.id}
                        className={`bg-white rounded-xl border border-[#232723]/8 p-5 space-y-3 transition-opacity ${
                          isDeleting ? 'opacity-50 pointer-events-none' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-sm font-semibold text-[#1E3F2E]">{c.code}</span>
                          <span className="text-xs text-[#5E665E]">
                            {c.active ? 'Active' : 'Paused'}
                          </span>
                        </div>
                        <p className="text-xs text-[#5E665E]">{c.description}</p>
                        <div className="flex items-center justify-between pt-2 border-t border-[#232723]/8 text-xs">
                          <span className="tabular-nums text-[#232723] font-medium">
                            {c.discountType === 'percentage'
                              ? `${c.discountValue}% off`
                              : `₹${c.discountValue} off`}{' '}
                            · Used {c.usageCount}×
                          </span>
                          <div className="space-x-2">
                            <button
                              type="button"
                              onClick={() => {
                                const nextActive = !c.active;
                                setCoupons((prev) =>
                                  prev.map((item) =>
                                    item.id === c.id ? { ...item, active: nextActive } : item
                                  )
                                );
                                adminUpsertCoupon({ ...c, active: nextActive }, false).catch((err) => {
                                  setCoupons((prev) =>
                                    prev.map((item) =>
                                      item.id === c.id ? { ...item, active: c.active } : item
                                    )
                                  );
                                  pushToast(
                                    'Update failed',
                                    err instanceof Error ? err.message : undefined,
                                    'error'
                                  );
                                });
                              }}
                              className="text-[#1E3F2E] font-semibold"
                            >
                              {c.active ? 'Pause' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              aria-label={`Delete coupon ${c.code}`}
                              onClick={() => void handleDeleteCoupon(c)}
                              className="text-[#C07452] disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5 inline" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* REVIEWS */}
          {activeTab === 'reviews' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-3xl font-semibold text-[#232723]">
                    Customer Reviews ({reviews.length})
                  </h1>
                  <p className="text-xs text-[#5E665E] mt-1">
                    Add curated buyer testimonials, edit existing reviews, or approve/hide customer submissions.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditingReview({
                      authorName: '',
                      authorLocation: 'Mumbai',
                      productId: products[0]?.id || 'monstera-deliciosa',
                      rating: 5,
                      title: '',
                      comment: '',
                      verifiedPurchase: true,
                      status: 'approved',
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Review</span>
                </button>
              </div>

              {editingReview && (
                <form
                  onSubmit={handleSaveReview}
                  className="bg-white rounded-xl border border-[#1E3F2E]/25 p-6 space-y-4 max-w-2xl"
                >
                  <h2 className="font-display text-xl font-semibold text-[#232723]">
                    {editingReview.id ? 'Edit Review' : 'Add New Customer Review'}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#5E665E] mb-1">
                        Customer Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={editingReview.authorName || ''}
                        onChange={(e) =>
                          setEditingReview({ ...editingReview, authorName: e.target.value })
                        }
                        placeholder="Ananya Deshmukh"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5E665E] mb-1">
                        City / Location
                      </label>
                      <input
                        type="text"
                        value={editingReview.authorLocation || ''}
                        onChange={(e) =>
                          setEditingReview({ ...editingReview, authorLocation: e.target.value })
                        }
                        placeholder="Pune"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5E665E] mb-1">
                        Purchased Product
                      </label>
                      <select
                        value={editingReview.productId || products[0]?.id || ''}
                        onChange={(e) =>
                          setEditingReview({ ...editingReview, productId: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-[#5E665E] mb-1">
                          Star Rating
                        </label>
                        <select
                          value={editingReview.rating ?? 5}
                          onChange={(e) =>
                            setEditingReview({ ...editingReview, rating: Number(e.target.value) })
                          }
                          className="w-full px-3 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm tabular-nums"
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>
                              {n} Stars
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#5E665E] mb-1">
                          Status
                        </label>
                        <select
                          value={editingReview.status || 'approved'}
                          onChange={(e) =>
                            setEditingReview({
                              ...editingReview,
                              status: e.target.value as Review['status'],
                            })
                          }
                          className="w-full px-3 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm"
                        >
                          <option value="approved">Approved</option>
                          <option value="pending">Pending</option>
                          <option value="rejected">Hidden</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5E665E] mb-1">
                      Review Headline *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingReview.title || ''}
                      onChange={(e) =>
                        setEditingReview({ ...editingReview, title: e.target.value })
                      }
                      placeholder="Arrived lush and intact"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5E665E] mb-1">
                      Review Comment *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={editingReview.comment || ''}
                      onChange={(e) =>
                        setEditingReview({ ...editingReview, comment: e.target.value })
                      }
                      placeholder="Share what the customer loved about the plant and packaging..."
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-[#232723]/15 text-sm"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-xs font-semibold"
                    >
                      Save Review
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingReview(null)}
                      className="px-5 py-2 rounded-lg border border-[#232723]/15 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {reviews.length === 0 ? (
                  <div className="bg-white rounded-xl border border-[#232723]/8 p-8 text-center text-xs text-[#5E665E]">
                    No customer reviews found.
                  </div>
                ) : (
                  reviews.map((rev) => {
                    const isDeleting = deletingIds.has(`review:${rev.id}`);
                    return (
                      <div
                        key={rev.id}
                        className={`bg-white rounded-xl border border-[#232723]/8 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-opacity ${
                          isDeleting ? 'opacity-50 pointer-events-none' : ''
                        }`}
                      >
                        <div className="space-y-1">
                          <p className="text-xs text-[#5E665E]">
                            {rev.authorName}
                            {rev.authorLocation ? ` (${rev.authorLocation})` : ''} · {rev.rating}/5 stars ·
                            Status: <strong>{rev.status}</strong>
                          </p>
                          <h3 className="text-sm font-semibold text-[#232723]">{rev.title}</h3>
                          <p className="text-xs text-[#5E665E]">{rev.comment}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingReview(rev)}
                            className="px-3 py-1.5 rounded border border-[#1E3F2E]/25 text-[#1E3F2E] text-xs font-semibold"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReviews((prev) =>
                                prev.map((item) =>
                                  item.id === rev.id ? { ...item, status: 'approved' } : item
                                )
                              );
                              adminUpdateReviewStatus(rev.id, 'approved').catch((err) => {
                                setReviews((prev) =>
                                  prev.map((item) =>
                                    item.id === rev.id ? { ...item, status: rev.status } : item
                                  )
                                );
                                pushToast(
                                  'Update failed',
                                  err instanceof Error ? err.message : undefined,
                                  'error'
                                );
                              });
                            }}
                            className="px-3 py-1.5 rounded bg-[#1E3F2E] text-[#FAF8F4] text-xs font-semibold"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReviews((prev) =>
                                prev.map((item) =>
                                  item.id === rev.id ? { ...item, status: 'rejected' } : item
                                )
                              );
                              adminUpdateReviewStatus(rev.id, 'rejected').catch((err) => {
                                setReviews((prev) =>
                                  prev.map((item) =>
                                    item.id === rev.id ? { ...item, status: rev.status } : item
                                  )
                                );
                                pushToast(
                                  'Update failed',
                                  err instanceof Error ? err.message : undefined,
                                  'error'
                                );
                              });
                            }}
                            className="px-3 py-1.5 rounded border border-[#232723]/15 text-xs font-semibold"
                          >
                            Hide
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleDeleteReview(rev)}
                            className="px-3 py-1.5 rounded text-[#C07452] text-xs font-semibold disabled:opacity-50"
                          >
                            {isDeleting ? 'Deleting...' : 'Delete'}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Printable Packaging / Shipping Label Modal */}
      {labelOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#232723]/55 backdrop-blur-[2px] print:static print:inset-auto print:bg-white print:p-0 print:backdrop-blur-none">
          <div className="w-full max-w-xl bg-white rounded-2xl border border-[#232723]/15 shadow-2xl overflow-hidden print:max-w-none print:rounded-none print:border-2 print:border-black print:shadow-none">
            {/* Modal toolbar (hidden on print) */}
            <div className="px-5 py-3.5 bg-[#FAF8F4] border-b border-[#232723]/10 flex items-center justify-between print:hidden">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#232723]">
                <Printer className="w-4 h-4 text-[#1E3F2E]" />
                <span>Packaging Label Preview · #{labelOrder.orderNumber}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#1E3F2E] text-[#FAF8F4] text-xs font-semibold hover:bg-[#163022]"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Label</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLabelOrder(null)}
                  aria-label="Close label preview"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5E665E] hover:bg-[#F2EDE4]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Actual Label Content */}
            <div className="p-6 space-y-5 text-[#232723] print:p-6">
              {/* Top Header */}
              <div className="flex items-start justify-between gap-4 pb-4 border-b-2 border-[#232723]">
                <div>
                  <h2 className="font-display text-3xl font-bold text-[#1E3F2E] leading-none">
                    {siteContent.brand.name}
                  </h2>
                  <p className="text-[11px] font-medium text-[#5E665E] mt-1">
                    {siteContent.brand.legalName}
                  </p>
                </div>
                <div className="text-right">
                  <div className="inline-block px-3 py-1 border-2 border-[#232723] text-xs font-bold uppercase tracking-wider">
                    {labelOrder.paymentStatus === 'pending_cod'
                      ? `COD · ₹${labelOrder.totalAmount.toLocaleString('en-IN')}`
                      : 'PREPAID'}
                  </div>
                  <p className="font-mono text-xs font-semibold mt-1.5">
                    ORDER #{labelOrder.orderNumber}
                  </p>
                  <p className="text-[11px] uppercase font-medium text-[#5E665E]">
                    {labelOrder.deliveryOption} Delivery
                  </p>
                </div>
              </div>

              {/* Ship To */}
              <div className="p-4 border-2 border-[#232723] rounded-lg space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#5E665E]">
                  Deliver To (Customer Address)
                </p>
                <p className="text-lg font-bold text-[#232723]">
                  {labelOrder.shippingAddress.fullName || labelOrder.customerName}
                </p>
                <p className="text-sm leading-relaxed text-[#232723]">
                  {labelOrder.shippingAddress.line1}
                  {labelOrder.shippingAddress.line2 ? (
                    <>
                      <br />
                      {labelOrder.shippingAddress.line2}
                    </>
                  ) : null}
                  <br />
                  {labelOrder.shippingAddress.city}, {labelOrder.shippingAddress.state}
                </p>
                <p className="text-base font-bold font-mono pt-1">
                  PIN: {labelOrder.shippingAddress.postalCode}
                </p>
                <p className="text-sm font-semibold pt-1 tabular-nums">
                  Phone: {labelOrder.shippingAddress.phone || labelOrder.customerPhone || '—'}
                </p>
              </div>

              {/* Box Contents / Packing Slip */}
              <div className="space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#5E665E]">
                  Box Contents ({labelOrder.items.reduce((sum, i) => sum + i.quantity, 0)} items)
                </p>
                <table className="w-full text-xs border border-[#232723]/30">
                  <thead className="bg-[#F2EDE4] print:bg-neutral-100">
                    <tr>
                      <th className="py-2 px-3 text-left font-bold border-b border-[#232723]/30">Product</th>
                      <th className="py-2 px-3 text-center font-bold border-b border-[#232723]/30 w-16">Qty</th>
                      <th className="py-2 px-3 text-right font-bold border-b border-[#232723]/30 w-24">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {labelOrder.items.map((item) => (
                      <tr key={item.productId} className="border-b border-[#232723]/15 last:border-b-0">
                        <td className="py-2 px-3">
                          <span className="font-semibold">{item.name}</span>
                          {item.potMaterial ? (
                            <span className="text-[#5E665E]"> · {item.potMaterial}</span>
                          ) : null}
                        </td>
                        <td className="py-2 px-3 text-center font-bold tabular-nums">{item.quantity}</td>
                        <td className="py-2 px-3 text-right tabular-nums">
                          ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="flex items-center justify-between text-xs pt-1 tabular-nums">
                  <span className="text-[#5E665E]">
                    Payment: {(labelOrder.paymentGateway || labelOrder.paymentMethod).toUpperCase()}
                    {labelOrder.transactionId ? ` (${labelOrder.transactionId})` : ''}
                  </span>
                  <span className="font-bold text-sm">
                    Total: ₹{labelOrder.totalAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* From / Return Address + Fragile Banner */}
              <div className="pt-4 border-t border-dashed border-[#232723]/40 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="text-[11px] leading-relaxed text-[#5E665E]">
                  <p className="font-bold uppercase tracking-wider text-[#232723]">From (If Undelivered Return To)</p>
                  <p className="font-semibold text-[#232723]">{siteContent.brand.name}</p>
                  <p>{siteContent.contact.location}</p>
                  <p>{siteContent.contact.phone} · {siteContent.contact.email}</p>
                </div>
                <div className="px-3 py-2 border-2 border-[#C07452] text-[#C07452] rounded text-[10px] font-bold uppercase tracking-wider text-center shrink-0">
                  Live Plants Inside<br />Handle With Care · This Side Up
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
