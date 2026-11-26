import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  User, Package, Heart, ChevronDown, ChevronUp, Mail, Pencil, Check, X, 
  Image as ImageIcon, MapPin, CreditCard, Bell, Moon, Globe, HelpCircle, 
  Shield, Plus, Trash2, Settings, Lock, ExternalLink, MessageSquare, Send, CheckCircle2, Phone
} from 'lucide-react';

import { useAuth } from '../contexts/AuthContext';
import { ROUTES } from '../config/routes.constants';
import { toast } from 'react-toastify';
import { orderService } from '../services/orderService';
import { OrderRowSkeleton } from '../components/ui/Skeleton';
import { productService } from '../services/productService';
import ProductCard from '../components/ProductCard';
import type { Product } from '../types/product';
import { addWishlistListener, getWishlist } from '../utils/wishlist';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import Input from '../components/ui/Input';
import UserAPI from '../api/users';
import Button from '../components/ui/Button';

type Tab = 'profile' | 'addresses' | 'payment' | 'orders' | 'wishlist' | 'preferences' | 'support';

const TAB_META: Record<Tab, { icon: typeof User; label: string; group: 'account' | 'shopping' | 'settings' }> = {
  profile: { icon: User, label: 'Profile', group: 'account' },
  addresses: { icon: MapPin, label: 'Addresses', group: 'account' },
  payment: { icon: CreditCard, label: 'Payment Methods', group: 'account' },
  orders: { icon: Package, label: 'My Orders', group: 'shopping' },
  wishlist: { icon: Heart, label: 'Wishlist', group: 'shopping' },
  preferences: { icon: Settings, label: 'Preferences', group: 'settings' },
  support: { icon: HelpCircle, label: 'Help & Legal', group: 'settings' },
};

const ORDER_STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  processing: 'bg-primary-50 text-primary-700 border-primary-200',
  shipped: 'bg-blue-50 text-blue-700 border-blue-200',
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

const INDIA_STATE_CITY_OPTIONS: Record<string, string[]> = {
  'Andhra Pradesh': ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Tirupati', 'Other'],
  'Arunachal Pradesh': ['Itanagar', 'Naharlagun', 'Tawang', 'Pasighat', 'Other'],
  Assam: ['Guwahati', 'Silchar', 'Dibrugarh', 'Jorhat', 'Other'],
  Bihar: ['Patna', 'Gaya', 'Muzaffarpur', 'Bhagalpur', 'Other'],
  Chhattisgarh: ['Raipur', 'Bilaspur', 'Durg', 'Bhilai', 'Other'],
  Goa: ['Panaji', 'Margao', 'Mapusa', 'Vasco da Gama', 'Other'],
  Gujarat: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Other'],
  Haryana: ['Gurugram', 'Faridabad', 'Panipat', 'Ambala', 'Other'],
  'Himachal Pradesh': ['Shimla', 'Dharamshala', 'Solan', 'Mandi', 'Other'],
  Jharkhand: ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Other'],
  Karnataka: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi', 'Other'],
  Kerala: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Other'],
  'Madhya Pradesh': ['Indore', 'Bhopal', 'Jabalpur', 'Gwalior', 'Other'],
  Maharashtra: ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Other'],
  Manipur: ['Imphal', 'Thoubal', 'Bishnupur', 'Churachandpur', 'Other'],
  Meghalaya: ['Shillong', 'Tura', 'Jowai', 'Nongpoh', 'Other'],
  Mizoram: ['Aizawl', 'Lunglei', 'Champhai', 'Serchhip', 'Other'],
  Nagaland: ['Kohima', 'Dimapur', 'Mokokchung', 'Tuensang', 'Other'],
  Odisha: ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Puri', 'Other'],
  Punjab: ['Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Other'],
  Rajasthan: ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Other'],
  Sikkim: ['Gangtok', 'Namchi', 'Gyalshing', 'Mangan', 'Other'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Other'],
  Telangana: ['Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar', 'Other'],
  Tripura: ['Agartala', 'Udaipur', 'Dharmanagar', 'Kailasahar', 'Other'],
  'Uttar Pradesh': ['Lucknow', 'Noida', 'Kanpur', 'Varanasi', 'Other'],
  Uttarakhand: ['Dehradun', 'Haridwar', 'Haldwani', 'Roorkee', 'Other'],
  'West Bengal': ['Kolkata', 'Howrah', 'Siliguri', 'Durgapur', 'Other'],
};

const DEFAULT_ADDRESSES = [
  {
    id: '1',
    type: 'Home',
    name: 'Stark',
    street: '123 Maple Avenue',
    city: 'San Francisco',
    state: 'California',
    zip: '94105',
    isDefault: true,
  },
  {
    id: '2',
    type: 'Work',
    name: 'Stark',
    street: '456 Market Street, Suite 200',
    city: 'San Francisco',
    state: 'California',
    zip: '94103',
    isDefault: false,
  },
];

const DEFAULT_PAYMENTS = [
  { id: '1', type: 'master', name: 'Mastercard', last4: '5678', expiry: '12/28', isDefault: true },
  { id: '2', type: 'upi', name: 'UPI', upiId: 'stark@upi', expiry: '', isDefault: false },
];

const getOrderItemImage = (item: any) => {
  const images = item?.product?.images;
  if (Array.isArray(images) && images.length > 0) {
    return images[0]?.url || images[0]?.image_url || images[0];
  }
  return null;
};

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const getTabFromSearchParams = (): Tab => {
    const tab = searchParams.get('tab');
    return tab && tab in TAB_META ? (tab as Tab) : 'profile';
  };

  const initialTab = getTabFromSearchParams();
  const [activeTab, setActiveTab] = useState<Tab>(initialTab);

  // General States
  const [orders, setOrders] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [expandedOrders, setExpandedOrders] = useState<number[]>([]);

  // Cancel order modal
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [orderToCancel, setOrderToCancel] = useState<number | null>(null);

  // Edit profile info
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', email: '' });
  const [profileErrors, setProfileErrors] = useState<{ name?: string; email?: string }>({});

  // 🏠 Address management states
  const [addresses, setAddresses] = useState<any[]>(() => {
    try {
      const stored = localStorage.getItem('addresses');
      return stored ? JSON.parse(stored) : DEFAULT_ADDRESSES;
    } catch {
      return DEFAULT_ADDRESSES;
    }
  });
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressForm, setAddressForm] = useState({
    type: 'Home',
    name: '',
    street: '',
    city: '',
    state: '',
    zip: '',
    isDefault: false
  });
  const [addressErrors, setAddressErrors] = useState<Record<string, string>>({});

  // 💳 Payment Methods states
  const [payments, setPayments] = useState<any[]>(() => {
    try {
      const stored = localStorage.getItem('payment_methods');
      return stored ? JSON.parse(stored) : DEFAULT_PAYMENTS;
    } catch {
      return DEFAULT_PAYMENTS;
    }
  });
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentFormType, setPaymentFormType] = useState<'card' | 'upi'>('card');
  const [paymentForm, setPaymentForm] = useState({
    type: 'visa',
    name: '',
    cardNumber: '',
    expiry: '',
    cvv: '',
    upiId: '',
    isDefault: false
  });
  const [paymentErrors, setPaymentErrors] = useState<Record<string, string>>({});

  // ⚙️ Preferences states
  const [notifications, setNotifications] = useState(() => {
    try {
      const stored = localStorage.getItem('preferences_notifications');
      return stored ? JSON.parse(stored) : { push: true, email: true, sms: false };
    } catch {
      return { push: true, email: true, sms: false };
    }
  });
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('preferences_dark_mode') === 'true';
  });
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem('preferences_language') || 'en';
  });

  // 💬 Support states
  const [supportMessage, setSupportMessage] = useState({ subject: '', message: '' });
  const [isSendingSupport, setIsSendingSupport] = useState(false);
  const [supportSubmitted, setSupportSubmitted] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  // Sync state items to localStorage on change
  useEffect(() => {
    localStorage.setItem('addresses', JSON.stringify(addresses));
  }, [addresses]);

  useEffect(() => {
    localStorage.setItem('payment_methods', JSON.stringify(payments));
  }, [payments]);

  useEffect(() => {
    localStorage.setItem('preferences_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('preferences_dark_mode', String(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('preferences_language', language);
  }, [language]);

  useEffect(() => {
    setSearchParams({ tab: activeTab });
  }, [activeTab, setSearchParams]);

  useEffect(() => {
    const nextTab = getTabFromSearchParams();
    setActiveTab((current) => (current === nextTab ? current : nextTab));
  }, [searchParams]);

  const fetchOrders = async () => {
    setOrdersLoading(true);
    try {
      const res = await orderService.getOrders();
      if (res.success) {
        setOrders(res.data?.data || []);
      }
    } catch {
      toast.error("Failed to load orders");
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "orders") {
      fetchOrders();
    }
    if (activeTab === "wishlist") {
      fetchWishlist();
    }
  }, [activeTab]);

  const fetchWishlist = async () => {
    setWishlistLoading(true);
    try {
      const ids: string[] = [...getWishlist()];
      if (ids.length === 0) {
        setWishlistProducts([]);
        return;
      }
      const results = await Promise.all(ids.map((id) => productService.getProduct(id)));
      const products = results
        .filter((res) => res.success && res.data)
        .map((res) => res.data as Product);
      setWishlistProducts(products);
    } catch {
      toast.error("Failed to load wishlist");
    } finally {
      setWishlistLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab !== "wishlist") return;
    return addWishlistListener(fetchWishlist);
  }, [activeTab]);

  useEffect(() => {
    if (!user) return;
    setProfileForm({
      name: user.name || '',
      email: user.email || '',
    });
    setProfileErrors({});
  }, [user]);

  if (!user) return null;

  const validateProfileForm = () => {
    const nextErrors: { name?: string; email?: string } = {};
    if (!profileForm.name.trim()) {
      nextErrors.name = 'Name is required';
    }
    setProfileErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const resetProfileEdit = () => {
    setProfileForm({
      name: user.name || '',
      email: user.email || '',
    });
    setProfileErrors({});
    setIsEditingProfile(false);
  };

  const handleProfileSave = async () => {
    if (!validateProfileForm()) return;
    setIsSavingProfile(true);
    try {
      const response = await UserAPI.update(Number(user.id), {
        name: profileForm.name.trim(),
      });
      if (!response.success || !response.data) {
        toast.error(response.message || 'Failed to update profile');
        return;
      }
      updateUser({
        ...user,
        name: response.data.name || profileForm.name.trim(),
        email: response.data.email_address || user.email,
        phone: (response.data as any).phone_number || user.phone,
        role: response.data.role || user.role,
        createdAt: response.data.created_at || user.createdAt,
      });
      setIsEditingProfile(false);
      setProfileErrors({});
      toast.success('Profile updated successfully');
    } catch (error: any) {
      toast.error(error?.message || 'Failed to update profile');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleCancelOrder = (orderId: number) => {
    setOrderToCancel(orderId);
    setIsConfirmModalOpen(true);
  };

  const confirmCancelOrder = async () => {
    if (!orderToCancel) return;
    setCancellingId(orderToCancel);
    try {
      const res = await orderService.cancelOrder(orderToCancel);
      if (res.success) {
        toast.success("Order cancelled successfully");
        setIsConfirmModalOpen(false);
        fetchOrders();
      } else {
        toast.error(res.message || "Failed to cancel order");
        setIsConfirmModalOpen(false);
      }
    } catch (error: any) {
      toast.error(error?.message || error?.error?.error || "Failed to cancel order");
    } finally {
      setCancellingId(null);
      setOrderToCancel(null);
    }
  };

  const toggleOrderDetails = (orderId: number) => {
    setExpandedOrders((current) =>
      current.includes(orderId)
        ? current.filter((id) => id !== orderId)
        : [...current, orderId]
    );
  };

  // 🏠 Address management handlers
  const openAddAddress = () => {
    setEditingAddressId(null);
    setAddressForm({
      type: 'Home',
      name: user.name || '',
      street: '',
      city: '',
      state: '',
      zip: '',
      isDefault: false
    });
    setAddressErrors({});
    setIsAddressModalOpen(true);
  };

  const openEditAddress = (addr: any) => {
    setEditingAddressId(addr.id);
    setAddressForm({
      type: addr.type,
      name: addr.name,
      street: addr.street,
      city: addr.city,
      state: addr.state,
      zip: addr.zip,
      isDefault: addr.isDefault
    });
    setAddressErrors({});
    setIsAddressModalOpen(true);
  };

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!addressForm.name.trim()) errors.name = 'Name is required';
    if (!addressForm.street.trim()) errors.street = 'Street address is required';
    if (!addressForm.city.trim()) errors.city = 'City is required';
    if (!addressForm.state.trim()) errors.state = 'State is required';
    if (!addressForm.zip.trim() || !/^\d{5,6}$/.test(addressForm.zip)) errors.zip = 'Enter a valid ZIP code';

    if (Object.keys(errors).length > 0) {
      setAddressErrors(errors);
      return;
    }

    let updatedAddresses = [...addresses];

    // If marked as default, unset others
    if (addressForm.isDefault) {
      updatedAddresses = updatedAddresses.map(a => ({ ...a, isDefault: false }));
    }

    if (editingAddressId) {
      // Edit mode
      updatedAddresses = updatedAddresses.map(addr =>
        addr.id === editingAddressId ? { ...addressForm, id: editingAddressId } : addr
      );
      toast.success('Address updated successfully');
    } else {
      // Add mode
      const newAddress = {
        ...addressForm,
        id: String(Date.now()),
        // Force default if it's the first address
        isDefault: updatedAddresses.length === 0 ? true : addressForm.isDefault
      };
      updatedAddresses.push(newAddress);
      toast.success('Address added successfully');
    }

    setAddresses(updatedAddresses);
    setIsAddressModalOpen(false);
  };

  const handleDeleteAddress = (id: string) => {
    const toDelete = addresses.find(a => a.id === id);
    let updated = addresses.filter(a => a.id !== id);

    // If we deleted the default address, make the first remaining address the default
    if (toDelete?.isDefault && updated.length > 0) {
      updated[0].isDefault = true;
    }

    setAddresses(updated);
    toast.success('Address removed successfully');
  };

  const handleMakeDefaultAddress = (id: string) => {
    const updated = addresses.map(addr => ({
      ...addr,
      isDefault: addr.id === id
    }));
    setAddresses(updated);
    toast.info('Default address updated');
  };

  // 💳 Payment methods handlers
  const openAddPayment = () => {
    setPaymentForm({
      type: 'visa',
      name: user.name || '',
      cardNumber: '',
      expiry: '',
      cvv: '',
      upiId: '',
      isDefault: false
    });
    setPaymentErrors({});
    setIsPaymentModalOpen(true);
  };

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (paymentFormType === 'card') {
      if (!paymentForm.name.trim()) errors.name = 'Cardholder name is required';
      const cleanCard = paymentForm.cardNumber.replace(/\s+/g, '');
      if (cleanCard.length < 13 || cleanCard.length > 19 || !/^\d+$/.test(cleanCard)) {
        errors.cardNumber = 'Enter a valid card number';
      }
      if (!/^\d{2}\/\d{2}$/.test(paymentForm.expiry)) {
        errors.expiry = 'Use MM/YY format';
      }
      if (!/^\d{3,4}$/.test(paymentForm.cvv)) {
        errors.cvv = 'CVV must be 3 or 4 digits';
      }
    } else {
      if (!paymentForm.upiId.trim() || !paymentForm.upiId.includes('@')) {
        errors.upiId = 'Enter a valid UPI ID (e.g. name@bank)';
      }
    }

    if (Object.keys(errors).length > 0) {
      setPaymentErrors(errors);
      return;
    }

    let updated = [...payments];
    if (paymentForm.isDefault) {
      updated = updated.map(p => ({ ...p, isDefault: false }));
    }

    const last4 = paymentFormType === 'card' 
      ? paymentForm.cardNumber.replace(/\s+/g, '').slice(-4) 
      : '';

    const newPayment = {
      id: String(Date.now()),
      type: paymentFormType === 'card' ? paymentForm.type : 'upi',
      name: paymentFormType === 'card' 
        ? (paymentForm.type === 'master' ? 'Mastercard' : 'Visa') 
        : 'UPI',
      last4,
      upiId: paymentFormType === 'upi' ? paymentForm.upiId : '',
      expiry: paymentFormType === 'card' ? paymentForm.expiry : '',
      isDefault: updated.length === 0 ? true : paymentForm.isDefault
    };

    updated.push(newPayment);
    setPayments(updated);
    setIsPaymentModalOpen(false);
    toast.success('Payment method saved successfully');
  };

  const handleDeletePayment = (id: string) => {
    const toDelete = payments.find(p => p.id === id);
    let updated = payments.filter(p => p.id !== id);

    if (toDelete?.isDefault && updated.length > 0) {
      updated[0].isDefault = true;
    }

    setPayments(updated);
    toast.success('Payment method removed');
  };

  const handleMakeDefaultPayment = (id: string) => {
    const updated = payments.map(p => ({
      ...p,
      isDefault: p.id === id
    }));
    setPayments(updated);
    toast.info('Default payment method updated');
  };

  // 💬 Support Handlers
  const handleSupportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportMessage.subject.trim() || !supportMessage.message.trim()) {
      toast.error("Please fill in both fields.");
      return;
    }

    setIsSendingSupport(true);
    setTimeout(() => {
      setIsSendingSupport(false);
      setSupportSubmitted(true);
      setSupportMessage({ subject: '', message: '' });
      toast.success("Support ticket created!");
    }, 1500);
  };

  const faqs = [
    { q: "How do I track my order?", a: "You can track your order status in real-time under the 'My Orders' tab on this page. Clicking on any order displays item details and cancellation options." },
    { q: "What is the return policy?", a: "We offer a 30-day return window on all unused items in original packaging. To initiate a return, contact support through the ticket form below." },
    { q: "How do I update default shipping?", a: "Go to the 'Addresses' tab, click 'Make Default' on any address, or add a new one. These addresses will be available during checkout." },
    { q: "Is payment card storage secure?", a: "Absolutely. All mock payments are securely saved on your local device. We never transmit complete card numbers or CVV values to external servers." },
  ];

  return (
    <div className="min-h-screen bg-gray-50 pb-20 transition-colors duration-300 dark:bg-neutral-950">

      {/* ── Hero / Header ── */}
      <div className="relative overflow-hidden bg-gradient-to-br from-neutral-900 via-primary-950 to-neutral-900 text-white shadow-md">
        <div className="absolute -top-16 -right-16 w-80 h-80 bg-primary-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-64 h-64 bg-accent-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative max-w-[1400px] mx-auto px-6 lg:px-8 py-10 sm:py-14">
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="w-14 h-14 sm:w-20 sm:h-20 bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl sm:rounded-3xl flex items-center justify-center text-2xl sm:text-4xl font-display font-bold text-white shadow-inner">
              {user.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div>
              <h1 className="text-3xl sm:text-5xl font-display font-bold tracking-tight text-white mb-1">
                My Account
              </h1>
              <p className="text-primary-100/80 text-sm sm:text-lg font-medium">{user.email}</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Mobile Horizontal Tab Navigation (Visible only on Mobile/Tablet) ── */}
      <div className="block lg:hidden bg-white border-b border-neutral-200 sticky top-16 z-40 shadow-sm overflow-x-auto hide-scrollbar dark:bg-neutral-900 dark:border-neutral-800">
        <div className="px-4">
          <div className="flex gap-6 py-1 min-w-max">
            {(Object.keys(TAB_META) as Tab[]).map((tabKey) => {
              const { icon: TabIcon, label } = TAB_META[tabKey];
              const isActive = activeTab === tabKey;
              return (
                <button
                  key={tabKey}
                  onClick={() => setActiveTab(tabKey)}
                  className={`flex items-center gap-2 py-4 border-b-2 font-bold text-xs sm:text-sm transition-all whitespace-nowrap ${isActive
                    ? 'border-primary-600 text-primary-700 dark:text-primary-400 dark:border-primary-400'
                    : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200'
                    }`}
                >
                  <TabIcon className={`w-4 h-4 ${isActive ? 'text-primary-600 dark:text-primary-400' : 'text-neutral-400'}`} />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Main Workspace Grid ── */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* ── Left Sidebar Navigation (Desktop only) ── */}
          <div className="hidden lg:block lg:col-span-1 space-y-6">
            <div className="bg-white border border-neutral-200 rounded-3xl p-5 shadow-sm space-y-6 sticky top-24 dark:bg-neutral-900 dark:border-neutral-800 space-y-6">
              
              <div>
                <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-widest mb-3 px-2">Account Settings</h3>
                <div className="space-y-1">
                  {(Object.keys(TAB_META) as Tab[])
                    .filter(t => TAB_META[t].group === 'account')
                    .map(tabKey => {
                      const { icon: Icon, label } = TAB_META[tabKey];
                      const active = activeTab === tabKey;
                      return (
                        <button
                          key={tabKey}
                          onClick={() => setActiveTab(tabKey)}
                          className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
                            active
                              ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-400'
                              : 'text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800/50'
                          }`}
                        >
                          <Icon className={`w-4 h-4 ${active ? 'text-primary-600 dark:text-primary-400' : 'text-neutral-400'}`} />
                          {label}
                        </button>
                      );
                    })}
                </div>
              </div>

              <div className="border-t border-neutral-100 pt-4 dark:border-neutral-800">
                <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-widest mb-3 px-2">Shopping</h3>
                <div className="space-y-1">
                  {(Object.keys(TAB_META) as Tab[])
                    .filter(t => TAB_META[t].group === 'shopping')
                    .map(tabKey => {
                      const { icon: Icon, label } = TAB_META[tabKey];
                      const active = activeTab === tabKey;
                      return (
                        <button
                          key={tabKey}
                          onClick={() => setActiveTab(tabKey)}
                          className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
                            active
                              ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-400'
                              : 'text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800/50'
                          }`}
                        >
                          <Icon className={`w-4 h-4 ${active ? 'text-primary-600 dark:text-primary-400' : 'text-neutral-400'}`} />
                          {label}
                        </button>
                      );
                    })}
                </div>
              </div>

              <div className="border-t border-neutral-100 pt-4 dark:border-neutral-800">
                <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-widest mb-3 px-2">App Settings</h3>
                <div className="space-y-1">
                  {(Object.keys(TAB_META) as Tab[])
                    .filter(t => TAB_META[t].group === 'settings')
                    .map(tabKey => {
                      const { icon: Icon, label } = TAB_META[tabKey];
                      const active = activeTab === tabKey;
                      return (
                        <button
                          key={tabKey}
                          onClick={() => setActiveTab(tabKey)}
                          className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
                            active
                              ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-400'
                              : 'text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800/50'
                          }`}
                        >
                          <Icon className={`w-4 h-4 ${active ? 'text-primary-600 dark:text-primary-400' : 'text-neutral-400'}`} />
                          {label}
                        </button>
                      );
                    })}
                </div>
              </div>

            </div>
          </div>

          {/* ── Right Content Panel ── */}
          <div className="lg:col-span-3 min-w-0">
            
            {/* T1: PROFILE INFO */}
            {activeTab === "profile" && (
              <div className="bg-white border border-neutral-100 rounded-3xl shadow-lg shadow-neutral-200/40 overflow-hidden animate-fade-in dark:bg-neutral-900 dark:border-neutral-800 dark:shadow-none">
                <div className="px-6 sm:px-8 py-8 border-b border-neutral-100 bg-neutral-50/50 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between dark:border-neutral-800 dark:bg-neutral-800/30">
                  <div>
                    <h2 className="text-2xl font-display font-bold text-neutral-900 dark:text-white">Personal Information</h2>
                    <p className="text-sm text-neutral-500 mt-1">
                      Manage your account details and profile information.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {isEditingProfile ? (
                      <>
                        <button
                          type="button"
                          onClick={resetProfileEdit}
                          disabled={isSavingProfile}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-bold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-neutral-800 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-750"
                        >
                          <X className="w-4 h-4" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleProfileSave}
                          disabled={isSavingProfile}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 px-4 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:from-primary-500 hover:to-accent-500 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <Check className="w-4 h-4" />
                          {isSavingProfile ? 'Saving...' : 'Save changes'}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsEditingProfile(true)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-primary-200 bg-white px-4 py-2.5 text-sm font-bold text-primary-700 transition-colors hover:bg-primary-50 dark:bg-neutral-800 dark:border-primary-800 dark:text-primary-400 dark:hover:bg-neutral-850"
                      >
                        <Pencil className="w-4 h-4" />
                        Edit profile
                      </button>
                    )}
                  </div>
                </div>

                <div className="px-6 sm:px-8 py-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="rounded-2xl border border-neutral-100 bg-white shadow-sm px-6 py-5 hover:border-primary-200 transition-colors dark:bg-neutral-900 dark:border-neutral-800 dark:hover:border-primary-900">
                    <p className="text-xs font-bold uppercase tracking-widest text-primary-600/60 mb-1 flex items-center gap-2 dark:text-primary-400/80">
                      <User className="w-4 h-4" /> Full Name
                    </p>
                    {isEditingProfile ? (
                      <Input
                        value={profileForm.name}
                        onChange={(e) => {
                          setProfileForm((current) => ({ ...current, name: e.target.value }));
                          setProfileErrors((current) => ({ ...current, name: undefined }));
                        }}
                        error={profileErrors.name}
                        placeholder="Enter your full name"
                        leftIcon={<User className="w-4 h-4" />}
                        className="mt-2 h-12 rounded-xl border-neutral-200 bg-neutral-50/60 font-medium text-neutral-900 dark:bg-neutral-850 dark:border-neutral-750 dark:text-white"
                      />
                    ) : (
                      <p className="text-lg font-bold text-neutral-900 dark:text-white">{user.name || 'Not provided'}</p>
                    )}
                  </div>
                  <div className={`rounded-2xl border border-neutral-100 bg-white shadow-sm px-6 py-5 transition-colors dark:bg-neutral-900 dark:border-neutral-800 ${isEditingProfile ? 'opacity-80 bg-neutral-50/50' : 'hover:border-primary-200 dark:hover:border-primary-900'}`}>
                    <p className="text-xs font-bold uppercase tracking-widest text-primary-600/60 mb-1 dark:text-primary-400/80">
                      Email Address {isEditingProfile && <span className="text-neutral-400 capitalize normal-case text-[10px] ml-1">(Read-only)</span>}
                    </p>
                    <p className="text-lg font-bold text-neutral-900 flex items-center gap-2 dark:text-white">
                      <Mail className="w-4 h-4 text-neutral-400" />
                      {user.email || 'Not provided'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-neutral-100 bg-white shadow-sm px-6 py-5 hover:border-primary-200 transition-colors dark:bg-neutral-900 dark:border-neutral-800 dark:hover:border-primary-900">
                    <p className="text-xs font-bold uppercase tracking-widest text-primary-600/60 mb-1 dark:text-primary-400/80">Phone Number</p>
                    <p className="text-lg font-bold text-neutral-900 dark:text-white">{user.phone || 'Not provided'}</p>
                  </div>
                  <div className="rounded-2xl border border-neutral-100 bg-white shadow-sm px-6 py-5 hover:border-primary-200 transition-colors dark:bg-neutral-900 dark:border-neutral-800 dark:hover:border-primary-900">
                    <p className="text-xs font-bold uppercase tracking-widest text-primary-600/60 mb-1 dark:text-primary-400/80">Account Role</p>
                    <p className="text-lg font-bold text-neutral-900 capitalize dark:text-white">{user.role}</p>
                  </div>
                  <div className="rounded-2xl border border-neutral-100 bg-neutral-900 px-6 py-5 md:col-span-2 dark:border-neutral-800">
                    <p className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-1">Member Since</p>
                    <p className="text-xl font-display font-bold text-white">
                      {new Date(user.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* T2: ADDRESSES */}
            {activeTab === "addresses" && (
              <div className="space-y-6 animate-fade-in">
                <div className="bg-white border border-neutral-100 rounded-3xl p-6 sm:p-8 shadow-lg shadow-neutral-200/40 dark:bg-neutral-900 dark:border-neutral-800 dark:shadow-none">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                    <div>
                      <h2 className="text-2xl font-display font-bold text-neutral-900 dark:text-white">Delivery Addresses</h2>
                      <p className="text-sm text-neutral-500 mt-1">Manage where your catalog orders are delivered.</p>
                    </div>
                    <button
                      onClick={openAddAddress}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 px-5 py-3 text-sm font-bold text-white shadow-md hover:from-primary-500 hover:to-accent-500 transition-all"
                    >
                      <Plus className="w-4 h-4" /> Add Address
                    </button>
                  </div>

                  {addresses.length === 0 ? (
                    <div className="text-center py-16 bg-neutral-50 rounded-2xl border border-dashed border-neutral-200 dark:bg-neutral-850 dark:border-neutral-850">
                      <MapPin className="w-12 h-12 text-neutral-400 mx-auto mb-3" />
                      <h3 className="text-lg font-bold text-neutral-800 dark:text-white mb-1">No Addresses Saved</h3>
                      <p className="text-sm text-neutral-500 max-w-xs mx-auto mb-6">Please add an address to speed up your checkout flow.</p>
                      <button
                        onClick={openAddAddress}
                        className="px-6 py-2.5 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-500 text-sm transition-all"
                      >
                        Add Address Now
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {addresses.map((addr: any) => (
                        <div
                          key={addr.id}
                          className={`relative border rounded-3xl p-6 transition-all duration-300 flex flex-col justify-between ${
                            addr.isDefault
                              ? 'border-primary-500 bg-primary-50/20 shadow-md dark:bg-primary-950/10'
                              : 'border-neutral-100 hover:border-neutral-200 bg-white shadow-sm dark:bg-neutral-850/40 dark:border-neutral-800'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-4">
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-neutral-200 rounded-full text-xs font-bold text-neutral-700 shadow-sm dark:bg-neutral-800 dark:border-neutral-700 dark:text-neutral-300">
                                <MapPin className="w-3.5 h-3.5 text-primary-500" />
                                {addr.type}
                              </span>
                              {addr.isDefault && (
                                <span className="text-[10px] uppercase font-bold tracking-wider text-primary-700 bg-primary-100 px-2 py-0.5 rounded-md dark:bg-primary-900 dark:text-primary-300">
                                  Default
                                </span>
                              )}
                            </div>
                            <h3 className="text-base font-bold text-neutral-905 dark:text-white mb-1">{addr.name}</h3>
                            <p className="text-sm text-neutral-600 dark:text-neutral-400">{addr.street}</p>
                            <p className="text-sm text-neutral-500 dark:text-neutral-450">{addr.city}, {addr.state} {addr.zip}</p>
                          </div>

                          <div className="flex items-center justify-between border-t border-neutral-100 pt-4 mt-6 dark:border-neutral-800">
                            <div className="flex gap-2">
                              <button
                                onClick={() => openEditAddress(addr)}
                                className="p-2 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50 rounded-xl transition-all dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white"
                                title="Edit Address"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteAddress(addr.id)}
                                className="p-2 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all dark:hover:bg-red-955/30"
                                title="Delete Address"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                            {!addr.isDefault && (
                              <button
                                onClick={() => handleMakeDefaultAddress(addr.id)}
                                className="text-xs font-bold text-primary-600 hover:text-primary-700 dark:text-primary-400"
                              >
                                Set as Default
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* T3: PAYMENT METHODS */}
            {activeTab === "payment" && (
              <div className="space-y-6 animate-fade-in">
                <div className="bg-white border border-neutral-100 rounded-3xl p-6 sm:p-8 shadow-lg shadow-neutral-200/40 dark:bg-neutral-900 dark:border-neutral-800">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                    <div>
                      <h2 className="text-2xl font-display font-bold text-neutral-900 dark:text-white">Payment Methods</h2>
                      <p className="text-sm text-neutral-500 mt-1">Manage your cards and digital wallets.</p>
                    </div>
                    <button
                      onClick={openAddPayment}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 px-5 py-3 text-sm font-bold text-white shadow-md hover:from-primary-500 hover:to-accent-500 transition-all"
                    >
                      <Plus className="w-4 h-4" /> Add Payment Method
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    {payments.map((pay: any) => (
                      <div
                        key={pay.id}
                        className={`relative border rounded-3xl p-6 transition-all duration-300 flex flex-col justify-between overflow-hidden ${
                          pay.isDefault
                            ? 'border-indigo-505 bg-indigo-50/15 shadow-md dark:bg-indigo-950/10'
                            : 'border-neutral-100 hover:border-neutral-200 bg-white shadow-sm dark:bg-neutral-850/40 dark:border-neutral-800'
                        }`}
                      >
                        {/* Background decor */}
                        <div className="absolute right-0 bottom-0 opacity-[0.03] text-neutral-900 pointer-events-none -mr-4 -mb-4">
                          <CreditCard className="w-32 h-32" />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-6">
                            <span className="font-display font-black text-xl uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                              {pay.type === 'upi' ? 'UPI Wallet' : pay.name}
                            </span>
                            {pay.isDefault && (
                              <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-md dark:bg-indigo-900 dark:text-indigo-300">
                                Default
                              </span>
                            )}
                          </div>

                          {pay.type === 'upi' ? (
                            <div className="mb-4">
                              <p className="text-base font-bold text-neutral-800 dark:text-white">{pay.upiId}</p>
                              <p className="text-xs text-neutral-400 mt-1">Virtual Payment Address</p>
                            </div>
                          ) : (
                            <div className="space-y-4 mb-4">
                              <p className="text-lg font-mono font-bold tracking-widest text-neutral-800 dark:text-white">
                                •••• •••• •••• {pay.last4}
                              </p>
                              <div className="flex gap-10">
                                <div>
                                  <p className="text-[9px] uppercase tracking-wider text-neutral-450">Cardholder</p>
                                  <p className="text-sm font-bold text-neutral-700 dark:text-neutral-200">{user.name}</p>
                                </div>
                                <div>
                                  <p className="text-[9px] uppercase tracking-wider text-neutral-450">Expires</p>
                                  <p className="text-sm font-bold text-neutral-700 dark:text-neutral-200">{pay.expiry}</p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between border-t border-neutral-100 pt-4 mt-2 dark:border-neutral-800">
                          <button
                            onClick={() => handleDeletePayment(pay.id)}
                            className="p-2 text-neutral-450 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all dark:hover:bg-red-950/30"
                            title="Delete Payment Method"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          {!pay.isDefault && (
                            <button
                              onClick={() => handleMakeDefaultPayment(pay.id)}
                              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                            >
                              Set as Default
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Security Policy Panel */}
                  <div className="bg-emerald-50/50 border border-emerald-100 rounded-3xl p-5 flex gap-4 items-start dark:bg-emerald-950/10 dark:border-emerald-900/30">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400">
                      <Shield className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-400">Bank-Grade Encryption Protection</h4>
                      <p className="text-xs text-emerald-600/90 dark:text-emerald-500/80 mt-0.5 leading-relaxed">
                        Your payment details are encrypted using tokenized local vaults. We do not store raw card numbers on our transaction servers, complying with global standards.
                      </p>
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* T4: ORDERS */}
            {activeTab === "orders" && (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-white border border-neutral-100 rounded-3xl shadow-lg shadow-neutral-200/40 overflow-hidden dark:bg-neutral-900 dark:border-neutral-800">
                  <div className="px-4 sm:px-6 lg:px-8 py-6">

                    {ordersLoading ? (
                      <div className="space-y-4">
                        {[0, 1, 2].map(i => (
                          <OrderRowSkeleton key={i} />
                        ))}
                      </div>
                    ) : orders.length === 0 ? (
                      <div className="text-center py-20 px-4">
                        <div className="w-20 h-20 bg-primary-50 rounded-full flex items-center justify-center mx-auto mb-6 dark:bg-primary-955/30">
                          <Package className="w-10 h-10 text-primary-400 dark:text-primary-505" />
                        </div>
                        <h4 className="text-2xl font-display font-bold text-neutral-900 dark:text-white mb-3">
                          No orders yet
                        </h4>
                        <p className="text-neutral-500 mb-8 max-w-sm mx-auto dark:text-neutral-400">
                          When you place an order, it will appear here so you can track its progress securely.
                        </p>
                        <Link to={ROUTES.PRODUCTS}>
                          <button className="px-8 py-3.5 bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-500 hover:to-accent-500 text-white rounded-2xl font-bold transition-all shadow-md">
                            Start Shopping
                          </button>
                        </Link>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {orders.map((order: any) => {
                          const statusClass =
                            ORDER_STATUS_COLORS[order.status?.toLowerCase?.()] ??
                            "bg-neutral-50 text-neutral-600 border-neutral-200 dark:bg-neutral-800 dark:border-neutral-700 dark:text-neutral-300";
                          const isExpanded = expandedOrders.includes(order.id);
                          const firstItem = order.order_items?.[0];
                          const previewImage = getOrderItemImage(firstItem);

                          return (
                            <div
                              key={order.id}
                              className={`border rounded-3xl p-5 sm:p-6 transition-all duration-305 ${
                                isExpanded 
                                  ? 'border-primary-200 shadow-md bg-white dark:bg-neutral-900 dark:border-primary-900/60' 
                                  : 'border-neutral-100 bg-white hover:border-primary-100 hover:shadow-sm dark:bg-neutral-900/30 dark:border-neutral-800 dark:hover:border-primary-900/30'
                              }`}
                            >

                              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
                                <button
                                  type="button"
                                  onClick={() => toggleOrderDetails(order.id)}
                                  className="flex flex-1 items-start gap-4 text-left sm:pr-4"
                                >
                                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-50 shadow-sm flex items-center justify-center shrink-0 dark:border-neutral-800 dark:bg-neutral-800">
                                    {previewImage ? (
                                      <img
                                        src={previewImage}
                                        alt={firstItem?.product_name || 'Ordered product'}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <ImageIcon className="w-7 h-7 text-neutral-300 dark:text-neutral-600" />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-display font-bold text-lg text-neutral-900 dark:text-white break-words">
                                      Order #{order.order_number}
                                    </p>
                                    {firstItem?.product_name && (
                                      <p className="mt-1 text-sm font-medium text-neutral-500 dark:text-neutral-400 truncate">
                                        {firstItem.product_name}
                                        {order.order_items?.length > 1 ? ` +${order.order_items.length - 1} more item${order.order_items.length - 1 > 1 ? 's' : ''}` : ''}
                                      </p>
                                    )}
                                    <p className="mt-2 flex items-center gap-1.5 text-xs text-primary-600 font-bold bg-primary-50 w-fit px-2.5 py-1 rounded-lg dark:bg-primary-950/40 dark:text-primary-400">
                                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                      {isExpanded ? 'Hide items' : 'View structured items'}
                                    </p>
                                  </div>
                                </button>

                                <div className="flex items-center gap-3 self-start sm:self-auto">
                                  <span className={`inline-flex items-center px-3 py-1 text-xs font-bold rounded-xl border uppercase tracking-wider ${statusClass}`}>
                                    {order.status}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center justify-between border-t border-neutral-100 pt-4 mt-2 dark:border-neutral-800">
                                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                                  <span className="text-base text-neutral-900 dark:text-neutral-200">
                                    Total: <span className="font-bold text-xl ml-1 text-neutral-900 dark:text-white">₹{parseFloat(order.total).toLocaleString("en-IN")}</span>
                                  </span>
                                  {order.created_at && (
                                    <span className="sm:border-l sm:border-neutral-200 sm:pl-4 dark:border-neutral-705">
                                      {new Date(order.created_at).toLocaleDateString("en-IN", {
                                        day: "numeric",
                                        month: "long",
                                        year: "numeric"
                                      })}
                                    </span>
                                  )}
                                </div>

                                {order.status === "pending" && (
                                  <button
                                    disabled={cancellingId === order.id}
                                    onClick={() => handleCancelOrder(order.id)}
                                    className="text-xs font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-4 py-2 rounded-xl transition-colors disabled:opacity-50 dark:bg-red-950/10 dark:text-red-400"
                                  >
                                    {cancellingId === order.id
                                      ? "Cancelling..."
                                      : "Cancel Order"}
                                  </button>
                                )}
                              </div>

                              {isExpanded && (
                                <div className="mt-5 border-t border-neutral-100 pt-5 animate-fade-in dark:border-neutral-800">
                                  <p className="text-xs font-bold uppercase tracking-widest text-neutral-400 dark:text-neutral-505 mb-4 px-2">
                                    Items Shipped
                                  </p>
                                  <div className="space-y-3">
                                    {(order.order_items || []).map((item: any) => (
                                      <div
                                        key={item.id}
                                        className="flex items-center justify-between gap-4 rounded-2xl bg-neutral-50 border border-neutral-100 px-5 py-4 dark:bg-neutral-850 dark:border-neutral-800"
                                      >
                                        <div className="min-w-0">
                                          <p className="text-sm font-bold text-neutral-900 dark:text-white">
                                            {item.product_name}
                                          </p>
                                          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mt-1">
                                            Qty: {item.quantity} · Rate: ₹{Number(item.price).toLocaleString("en-IN")}
                                          </p>
                                        </div>
                                        <p className="text-lg font-bold text-neutral-900 dark:text-white whitespace-nowrap">
                                          ₹{Number(item.total).toLocaleString("en-IN")}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                            </div>

                          );
                        })}
                      </div>
                    )}

                  </div>
                </div>
              </div>
            )}

            {/* T5: WISHLIST */}
            {activeTab === "wishlist" && (
              <div className="bg-white border border-neutral-100 rounded-3xl shadow-lg shadow-neutral-200/40 overflow-hidden animate-fade-in dark:bg-neutral-900 dark:border-neutral-800">
                <div className="px-6 sm:px-8 py-8">
                  {wishlistLoading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                      {[0, 1, 2, 3].map((i) => (
                        <OrderRowSkeleton key={i} />
                      ))}
                    </div>
                  ) : wishlistProducts.length === 0 ? (
                    <div className="text-center py-20 px-4">
                      <div className="w-20 h-20 bg-pink-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner dark:bg-pink-950/10">
                        <Heart className="w-10 h-10 text-pink-400" />
                      </div>
                      <h4 className="text-2xl font-display font-bold text-neutral-900 dark:text-white mb-3">
                        No favorites yet
                      </h4>
                      <p className="text-neutral-500 mb-8 max-w-sm mx-auto font-medium dark:text-neutral-400">
                        Your wishlist is empty. Discover items you love and add them here to save for later.
                      </p>
                      <Link to={ROUTES.PRODUCTS}>
                        <button className="px-8 py-3.5 bg-gradient-to-r from-primary-600 to-accent-600 hover:from-primary-500 hover:to-accent-500 text-white font-bold rounded-2xl shadow-md transition-all">
                          Explore Products
                        </button>
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                      {wishlistProducts.map((product) => (
                        <ProductCard
                          key={String(product.id)}
                          id={String(product.id)}
                          variantId={product.variants?.[0]?.id}
                          name={product.name}
                          price={product.variants?.[0]?.price ?? product.price ?? 0}
                          stock={product.variants?.[0]?.stock ?? 0}
                          images={product.images as any}
                          category={product.category?.name ?? 'Uncategorized'}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* T6: PREFERENCES */}
            {activeTab === "preferences" && (
              <div className="space-y-6 animate-fade-in">
                <div className="bg-white border border-neutral-100 rounded-3xl p-6 sm:p-8 shadow-lg shadow-neutral-200/40 dark:bg-neutral-900 dark:border-neutral-800">
                  <h2 className="text-2xl font-display font-bold text-neutral-900 dark:text-white mb-1">Preferences</h2>
                  <p className="text-sm text-neutral-500 mb-8">Personalize your application settings and user interfaces.</p>

                  <div className="space-y-6">
                    {/* Dark mode */}
                    <div className="flex items-center justify-between p-4 bg-neutral-50 rounded-2xl dark:bg-neutral-850">
                      <div className="flex gap-4 items-center">
                        <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center dark:bg-violet-950/40 dark:text-violet-400">
                          <Moon className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-neutral-800 dark:text-white">Dark Theme Interface</h4>
                          <p className="text-xs text-neutral-500">Toggle website interface to dark styling</p>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setDarkMode(!darkMode);
                          toast.success(`Theme updated to ${!darkMode ? 'Dark' : 'Light'} Mode`);
                        }}
                        className={`w-12 h-6 flex items-center rounded-full p-1 transition-all ${
                          darkMode ? 'bg-primary-600' : 'bg-neutral-300'
                        }`}
                      >
                        <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-all ${
                          darkMode ? 'translate-x-6' : ''
                        }`} />
                      </button>
                    </div>

                    {/* Language selector */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 bg-neutral-50 rounded-2xl dark:bg-neutral-850">
                      <div className="flex gap-4 items-center">
                        <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center dark:bg-blue-950/40 dark:text-blue-400">
                          <Globe className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-neutral-800 dark:text-white">Preferred Language</h4>
                          <p className="text-xs text-neutral-500">Choose translation dictionary</p>
                        </div>
                      </div>
                      <select
                        value={language}
                        onChange={(e) => {
                          setLanguage(e.target.value);
                          toast.success(`Language changed to ${e.target.value === 'en' ? 'English (US)' : e.target.value === 'es' ? 'Spanish' : 'French'}`);
                        }}
                        className="rounded-xl border border-neutral-300 bg-white py-2 px-4 text-sm font-bold focus:outline-none dark:bg-neutral-800 dark:border-neutral-700 dark:text-white"
                      >
                        <option value="en">English (US)</option>
                        <option value="es">Español (ES)</option>
                        <option value="fr">Français (FR)</option>
                        <option value="hi">हिन्दी (IN)</option>
                      </select>
                    </div>

                    {/* Notifications section */}
                    <div className="border-t border-neutral-100 pt-6 mt-6 dark:border-neutral-800">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-400 mb-4">Notification Channels</h3>
                      <div className="space-y-4">
                        
                        <div className="flex items-center justify-between">
                          <div className="flex gap-3 items-center">
                            <Bell className="w-4 h-4 text-neutral-400" />
                            <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Push App Notifications</span>
                          </div>
                          <button
                            onClick={() => setNotifications({ ...notifications, push: !notifications.push })}
                            className={`w-12 h-6 flex items-center rounded-full p-1 transition-all ${
                              notifications.push ? 'bg-primary-600' : 'bg-neutral-300'
                            }`}
                          >
                            <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-all ${
                              notifications.push ? 'translate-x-6' : ''
                            }`} />
                          </button>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex gap-3 items-center">
                            <Mail className="w-4 h-4 text-neutral-400" />
                            <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Email Marketing & Offers</span>
                          </div>
                          <button
                            onClick={() => setNotifications({ ...notifications, email: !notifications.email })}
                            className={`w-12 h-6 flex items-center rounded-full p-1 transition-all ${
                              notifications.email ? 'bg-primary-600' : 'bg-neutral-300'
                            }`}
                          >
                            <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-all ${
                              notifications.email ? 'translate-x-6' : ''
                            }`} />
                          </button>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex gap-3 items-center">
                            <Phone className="w-4 h-4 text-neutral-400" />
                            <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">SMS Tracking Alerts</span>
                          </div>
                          <button
                            onClick={() => setNotifications({ ...notifications, sms: !notifications.sms })}
                            className={`w-12 h-6 flex items-center rounded-full p-1 transition-all ${
                              notifications.sms ? 'bg-primary-600' : 'bg-neutral-300'
                            }`}
                          >
                            <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-all ${
                              notifications.sms ? 'translate-x-6' : ''
                            }`} />
                          </button>
                        </div>

                      </div>
                    </div>

                  </div>
                </div>
              </div>
            )}

            {/* T7: SUPPORT */}
            {activeTab === "support" && (
              <div className="space-y-6 animate-fade-in">
                <div className="bg-white border border-neutral-100 rounded-3xl p-6 sm:p-8 shadow-lg shadow-neutral-200/40 dark:bg-neutral-900 dark:border-neutral-800">
                  <h2 className="text-2xl font-display font-bold text-neutral-900 dark:text-white mb-1">Help Center & FAQ</h2>
                  <p className="text-sm text-neutral-500 mb-8">Got a question? Browse common topics or contact support directly.</p>

                  <div className="space-y-4 mb-10">
                    {faqs.map((faq, index) => {
                      const active = activeFaq === index;
                      return (
                        <div
                          key={index}
                          className="border border-neutral-100 rounded-2xl overflow-hidden bg-neutral-50/50 dark:border-neutral-800 dark:bg-neutral-850"
                        >
                          <button
                            type="button"
                            onClick={() => setActiveFaq(active ? null : index)}
                            className="w-full flex items-center justify-between p-5 text-left font-bold text-sm sm:text-base text-neutral-800 dark:text-white"
                          >
                            <span>{faq.q}</span>
                            <ChevronDown className={`w-4 h-4 transition-all ${active ? 'transform rotate-180' : ''}`} />
                          </button>
                          {active && (
                            <div className="p-5 pt-0 text-xs sm:text-sm text-neutral-650 dark:text-neutral-400 border-t border-neutral-100/50 dark:border-neutral-800 leading-relaxed animate-fade-in">
                              {faq.a}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="border-t border-neutral-100 pt-8 dark:border-neutral-800">
                    <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-1 flex items-center gap-2">
                      <MessageSquare className="w-5 h-5 text-primary-500" />
                      Submit a Help Ticket
                    </h3>
                    <p className="text-xs text-neutral-400 mb-6">Our agents respond to custom requests within 24 hours.</p>

                    {supportSubmitted ? (
                      <div className="p-6 bg-emerald-50 border border-emerald-100 rounded-3xl text-center flex flex-col items-center gap-3 dark:bg-emerald-950/10 dark:border-emerald-900/30 animate-fade-in">
                        <CheckCircle2 className="w-12 h-12 text-emerald-600 dark:text-emerald-400" />
                        <h4 className="text-base font-bold text-emerald-800 dark:text-emerald-400">Help Ticket Created Successfully</h4>
                        <p className="text-xs text-emerald-605 max-w-sm dark:text-emerald-500">
                          We have recorded your issue under ID #{Math.floor(100000 + Math.random() * 900000)}. A response will be dispatched to <strong>{user.email}</strong> soon.
                        </p>
                        <button
                          onClick={() => setSupportSubmitted(false)}
                          className="mt-2 text-xs font-bold text-emerald-850 bg-white border border-emerald-250 px-4 py-2 rounded-xl hover:bg-emerald-50"
                        >
                          Submit another query
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleSupportSubmit} className="space-y-4">
                        <Input
                          label="Subject"
                          placeholder="e.g. Refund Request / Delivery Delay"
                          value={supportMessage.subject}
                          onChange={(e) => setSupportMessage({ ...supportMessage, subject: e.target.value })}
                          required
                          className="bg-neutral-50/50 border-neutral-200 dark:bg-neutral-850 dark:border-neutral-750 dark:text-white"
                        />
                        <div>
                          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                            Describe Your Problem
                          </label>
                          <textarea
                            rows={4}
                            required
                            placeholder="Enter the full description of your issue..."
                            value={supportMessage.message}
                            onChange={(e) => setSupportMessage({ ...supportMessage, message: e.target.value })}
                            className="w-full px-4 py-3 border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 bg-neutral-50/50 dark:bg-neutral-850 dark:border-neutral-750 dark:text-white"
                          />
                        </div>
                        <Button
                          type="submit"
                          isLoading={isSendingSupport}
                          fullWidth
                          className="rounded-xl py-3 shadow-md"
                        >
                          <Send className="w-4 h-4" />
                          Send Help Request
                        </Button>
                      </form>
                    )}
                  </div>

                  <div className="border-t border-neutral-100 pt-8 mt-10 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <p className="text-xs text-neutral-400 flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-neutral-450" />
                      We value data safety. View our terms.
                    </p>
                    <div className="flex gap-4 text-xs font-bold text-primary-600 hover:text-primary-700 dark:text-primary-400">
                      <a href="#" className="hover:underline flex items-center gap-1">
                        Privacy Policy <ExternalLink className="w-3 h-3" />
                      </a>
                      <a href="#" className="hover:underline flex items-center gap-1">
                        Terms of Service <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>

                </div>
              </div>
            )}

          </div>
          
        </div>
      </div>

      {/* ── 🏠 ADD / EDIT ADDRESS MODAL ── */}
      {isAddressModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-neutral-950/40 backdrop-blur-sm" onClick={() => setIsAddressModalOpen(false)} />
          <div className="relative bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-neutral-100 dark:bg-neutral-900 dark:border-neutral-800">
            <div className="h-2 w-full bg-gradient-to-r from-primary-500 to-accent-505" />
            <form onSubmit={handleSaveAddress} className="p-6 space-y-4">
              <div className="flex items-center justify-between pb-2">
                <h3 className="text-xl font-display font-bold text-neutral-900 dark:text-white">
                  {editingAddressId ? 'Edit Delivery Address' : 'Add New Address'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsAddressModalOpen(false)}
                  className="p-2 text-neutral-400 hover:bg-neutral-50 rounded-xl dark:hover:bg-neutral-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Label Type
                  </label>
                  <select
                    value={addressForm.type}
                    onChange={(e) => setAddressForm({ ...addressForm, type: e.target.value })}
                    className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 px-3.5 text-neutral-900 dark:bg-neutral-850 dark:border-neutral-750 dark:text-white"
                  >
                    <option value="Home">🏠 Home</option>
                    <option value="Work">💼 Work</option>
                    <option value="Other">📍 Other</option>
                  </select>
                </div>
                <Input
                  label="Receiver Name"
                  placeholder="e.g. John Doe"
                  value={addressForm.name}
                  onChange={(e) => setAddressForm({ ...addressForm, name: e.target.value })}
                  error={addressErrors.name}
                  required
                  className="bg-neutral-50/50 border-neutral-200 dark:bg-neutral-850 dark:border-neutral-750 dark:text-white"
                />
              </div>

              <Input
                label="Street Address"
                placeholder="Apartment, unit, suite, building, street, etc."
                value={addressForm.street}
                onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })}
                error={addressErrors.street}
                required
                className="bg-neutral-50/50 border-neutral-200 dark:bg-neutral-850 dark:border-neutral-750 dark:text-white"
              />

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    State
                  </label>
                  <select
                    value={addressForm.state}
                    onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value, city: '' })}
                    className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 px-3.5 text-neutral-950 dark:bg-neutral-855 dark:border-neutral-750 dark:text-white"
                    required
                  >
                    <option value="">Select State</option>
                    {Object.keys(INDIA_STATE_CITY_OPTIONS).map(state => (
                      <option key={state} value={state}>{state}</option>
                    ))}
                  </select>
                  {addressErrors.state && <p className="mt-1 text-xs text-red-500">{addressErrors.state}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    City
                  </label>
                  <select
                    value={addressForm.city}
                    onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                    disabled={!addressForm.state}
                    className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 px-3.5 text-neutral-950 dark:bg-neutral-850 dark:border-neutral-750 dark:text-white disabled:bg-neutral-100 disabled:text-neutral-400"
                    required
                  >
                    <option value="">Select City</option>
                    {(INDIA_STATE_CITY_OPTIONS[addressForm.state] || []).map(city => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                  {addressErrors.city && <p className="mt-1 text-xs text-red-500">{addressErrors.city}</p>}
                </div>

                <Input
                  label="Zip/Postal"
                  placeholder="e.g. 400001"
                  value={addressForm.zip}
                  onChange={(e) => setAddressForm({ ...addressForm, zip: e.target.value })}
                  error={addressErrors.zip}
                  required
                  maxLength={6}
                  className="bg-neutral-50/50 border-neutral-200 dark:bg-neutral-850 dark:border-neutral-750 dark:text-white"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="default-address-cb"
                  checked={addressForm.isDefault}
                  onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                  className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                />
                <label htmlFor="default-address-cb" className="text-sm font-medium text-neutral-700 dark:text-neutral-300 select-none">
                  Set this address as default shipping
                </label>
              </div>

              <div className="flex gap-4 pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <Button
                  type="button"
                  variant="outline"
                  fullWidth
                  onClick={() => setIsAddressModalOpen(false)}
                  className="rounded-xl border-neutral-200 py-3 text-neutral-600"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  fullWidth
                  className="rounded-xl py-3 shadow-md"
                >
                  Save Address
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 💳 ADD PAYMENT METHOD MODAL (With Virtual Credit Card Visualizer) ── */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-neutral-950/40 backdrop-blur-sm" onClick={() => setIsPaymentModalOpen(false)} />
          <div className="relative bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-neutral-100 dark:bg-neutral-900 dark:border-neutral-800">
            <div className="h-2 w-full bg-gradient-to-r from-primary-500 to-accent-500" />
            
            <form onSubmit={handleSavePayment} className="p-6 space-y-6">
              
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-display font-bold text-neutral-900 dark:text-white">
                  Add Payment Method
                </h3>
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="p-2 text-neutral-400 hover:bg-neutral-50 rounded-xl dark:hover:bg-neutral-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Selector Tabs for Card vs UPI */}
              <div className="flex border-b border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setPaymentFormType('card')}
                  className={`flex-1 pb-2.5 text-sm font-bold border-b-2 transition-all ${
                    paymentFormType === 'card' 
                      ? 'border-indigo-600 text-indigo-700 dark:text-indigo-400 dark:border-indigo-400' 
                      : 'border-transparent text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  Credit/Debit Card
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentFormType('upi')}
                  className={`flex-1 pb-2.5 text-sm font-bold border-b-2 transition-all ${
                    paymentFormType === 'upi' 
                      ? 'border-indigo-600 text-indigo-700 dark:text-indigo-400 dark:border-indigo-400' 
                      : 'border-transparent text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  UPI Address
                </button>
              </div>

              {/* Card visualizer - displayed dynamically */}
              {paymentFormType === 'card' && (
                <div className={`w-full h-44 rounded-2xl p-6 text-white relative shadow-xl overflow-hidden transition-all duration-500 bg-gradient-to-br ${
                  paymentForm.type === 'master' ? 'from-purple-600 via-indigo-700 to-indigo-900' : 'from-blue-600 via-slate-800 to-slate-900'
                }`}>
                  <div className="absolute right-0 bottom-0 opacity-[0.04] text-neutral-100 pointer-events-none -mr-10 -mb-10">
                    <CreditCard className="w-48 h-48" />
                  </div>
                  
                  <div className="flex justify-between items-start mb-6">
                    <span className="text-[10px] uppercase font-bold tracking-widest bg-white/20 px-2 py-0.5 rounded">
                      Local Vault Secured
                    </span>
                    <span className="font-display font-black text-xl italic uppercase tracking-wider">
                      {paymentForm.type === 'master' ? 'Mastercard' : 'Visa'}
                    </span>
                  </div>

                  <p className="text-xl font-mono tracking-widest font-bold mb-4">
                    {paymentForm.cardNumber || '•••• •••• •••• ••••'}
                  </p>

                  <div className="flex justify-between items-end mt-4">
                    <div>
                      <p className="text-[9px] uppercase tracking-wider opacity-60">Cardholder</p>
                      <p className="text-sm font-semibold truncate max-w-[200px]">{paymentForm.name || 'FULL NAME'}</p>
                    </div>
                    <div className="flex gap-4">
                      <div>
                        <p className="text-[9px] uppercase tracking-wider opacity-60">Expires</p>
                        <p className="text-sm font-semibold">{paymentForm.expiry || 'MM/YY'}</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-wider opacity-60">CVV</p>
                        <p className="text-sm font-semibold">{paymentForm.cvv || '•••'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Inputs based on type */}
              {paymentFormType === 'card' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
                        Card Type
                      </label>
                      <select
                        value={paymentForm.type}
                        onChange={(e) => setPaymentForm({ ...paymentForm, type: e.target.value })}
                        className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 px-3.5 text-neutral-900 dark:bg-neutral-850 dark:border-neutral-750 dark:text-white"
                      >
                        <option value="visa">Visa</option>
                        <option value="master">Mastercard</option>
                      </select>
                    </div>
                    <Input
                      label="Cardholder Name"
                      placeholder="e.g. Stark"
                      value={paymentForm.name}
                      onChange={(e) => setPaymentForm({ ...paymentForm, name: e.target.value })}
                      error={paymentErrors.name}
                      required
                      className="bg-neutral-50/50 border-neutral-200 dark:bg-neutral-850 dark:border-neutral-750 dark:text-white"
                    />
                  </div>

                  <Input
                    label="Card Number"
                    placeholder="1234 5678 1234 5678"
                    value={paymentForm.cardNumber}
                    onChange={(e) => {
                      const v = e.target.value.replace(/\D/g, '');
                      const formatted = v.match(/.{1,4}/g)?.join(' ') || v;
                      setPaymentForm({ ...paymentForm, cardNumber: formatted.slice(0, 19) });
                    }}
                    error={paymentErrors.cardNumber}
                    required
                    className="bg-neutral-50/50 border-neutral-200 dark:bg-neutral-850 dark:border-neutral-750 dark:text-white font-mono"
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      label="Expiry (MM/YY)"
                      placeholder="12/28"
                      value={paymentForm.expiry}
                      onChange={(e) => {
                        const v = e.target.value.replace(/\D/g, '');
                        let formatted = v;
                        if (v.length > 2) {
                          formatted = v.slice(0, 2) + '/' + v.slice(2, 4);
                        }
                        setPaymentForm({ ...paymentForm, expiry: formatted.slice(0, 5) });
                      }}
                      error={paymentErrors.expiry}
                      required
                      maxLength={5}
                      className="bg-neutral-50/50 border-neutral-200 dark:bg-neutral-850 dark:border-neutral-750 dark:text-white"
                    />
                    <Input
                      label="CVV"
                      placeholder="123"
                      type="password"
                      value={paymentForm.cvv}
                      onChange={(e) => setPaymentForm({ ...paymentForm, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                      error={paymentErrors.cvv}
                      required
                      maxLength={4}
                      className="bg-neutral-50/50 border-neutral-200 dark:bg-neutral-850 dark:border-neutral-750 dark:text-white"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <Input
                    label="UPI ID / VPA Address"
                    placeholder="name@upi / name@okhdfc"
                    value={paymentForm.upiId}
                    onChange={(e) => setPaymentForm({ ...paymentForm, upiId: e.target.value.trim().toLowerCase() })}
                    error={paymentErrors.upiId}
                    leftIcon={<Lock className="w-4 h-4 text-indigo-500" />}
                    required
                    className="bg-neutral-50/50 border-neutral-200 dark:bg-neutral-850 dark:border-neutral-750 dark:text-white"
                  />
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    Enter the Virtual Payment Address registered with your Google Pay, PhonePe, Paytm, or BHIM apps. A validation request is simulated locally.
                  </p>
                </div>
              )}

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="default-payment-cb"
                  checked={paymentForm.isDefault}
                  onChange={(e) => setPaymentForm({ ...paymentForm, isDefault: e.target.checked })}
                  className="w-4 h-4 rounded border-neutral-300 text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="default-payment-cb" className="text-sm font-medium text-neutral-700 dark:text-neutral-300 select-none">
                  Set this payment method as default
                </label>
              </div>

              <div className="flex gap-4 pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <Button
                  type="button"
                  variant="outline"
                  fullWidth
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="rounded-xl border-neutral-200 py-3 text-neutral-600"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  fullWidth
                  className="rounded-xl py-3 shadow-md"
                >
                  Save Method
                </Button>
              </div>

            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={isConfirmModalOpen}
        onClose={() => {
          setIsConfirmModalOpen(false);
          setOrderToCancel(null);
        }}
        onConfirm={confirmCancelOrder}
        title="Cancel Order"
        message="Are you sure you want to cancel this order? This action cannot be undone."
        confirmText="Cancel Order"
        cancelText="Keep Order"
        variant="danger"
        isLoading={cancellingId !== null}
      />
    </div>
  );
}