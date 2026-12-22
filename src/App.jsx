import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  Sparkles,
  Heart,
  ShoppingBag,
  Menu,
  X,
  Eye,
  EyeOff,
  Mail,
  Lock,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Truck,
  RotateCcw,
  MapPin,
  Send,
  Plus,
  Minus,
  Trash2,
  ChevronDown,
  ChevronRight,
  Globe,
  KeyRound,
  LogOut,
  Copy,
  Check,
  RefreshCw,
  SlidersHorizontal,
  Wand2,
  Upload,
  Users,
  User,
  Package,
  Clock,
  Activity,
  Info,
  ArrowRight,
  Code2,
  Link2,
  ShieldAlert,
  Sun,
  Moon,
  MessageSquare,
} from 'lucide-react';

// ============================================================================
// 1. CORE CONSTANTS, STORAGE, CURRENCY, CRYPTO & PASSWORD HELPERS
// ============================================================================

const BDT_PER_USD = 120;
const FREE_SHIPPING_BDT = 15000; // $125.00 USD
const DEFAULT_VERCEL_API = 'https://sutra-digital-commerce.vercel.app/api/atlassian';

const STORAGE_KEYS = {
  lang: 'sutra_lang_v3',
  theme: 'sutra_theme_v3',
  accounts: 'sutra_accounts_v3',
  session: 'sutra_session_v3',
  cart: 'sutra_cart_v3',
  wishlist: 'sutra_wishlist_v3',
  orders: 'sutra_orders_v3',
  shipments: 'sutra_shipments_v3',
  jira: 'sutra_jira_v3',
  audit: 'sutra_audit_v3',
  products: 'sutra_products_v4',
};

const loadStorage = (key, fallback) => {
  try {
    if (typeof window === 'undefined') return fallback;
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const saveStorage = (key, value) => {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors safely.
  }
};

const formatUSD = (bdtAmount) => {
  const num = Number(bdtAmount) || 0;
  const usd = num / BDT_PER_USD;
  return `$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatBDT = (bdtAmount) => formatUSD(bdtAmount);

const generateOtpCode = () => String(Math.floor(100000 + Math.random() * 900000));

const generateBase32Secret = () => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let out = '';
  for (let i = 0; i < 16; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
};

const sha256Hex = async (input) => {
  const text = String(input || '');
  try {
    if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
      const data = new TextEncoder().encode(text);
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fall back to deterministic non-WebCrypto hash when running on insecure origins.
  }
  let h1 = 0xdeadbeef ^ text.length;
  let h2 = 0x41c6ce57 ^ text.length;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
};

const getPasswordStrength = (pw = '') => {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  const labels = {
    en: ['Very Weak', 'Weak', 'Fair', 'Strong', 'Vault Grade'],
    bn: ['অত্যন্ত দুর্বল', 'দুর্বল', 'মাঝারি', 'শক্তিশালী', 'সর্বোচ্চ নিরাপদ'],
  };
  const colors = ['bg-rose-500', 'bg-rose-400', 'bg-amber-400', 'bg-emerald-400', 'bg-emerald-300'];
  return { score, labels, color: colors[score] || colors[0] };
};

const localizeText = (dict, key, lang) => {
  if (lang === 'bn' && dict && dict[key]) return dict[key];
  return key;
};

// ============================================================================
// 2. FULL BILINGUAL DICTIONARY (ENGLISH / বাংলা)
// ============================================================================

const ROLE_BN = {
  buyer: 'ক্রেতা',
  seller: 'বিক্রেতা',
  admin: 'অ্যাডমিন',
};

const CATEGORY_BN = {
  All: 'সবগুলো',
  Saree: 'শাড়ি',
  'Salwar & Three-Piece': 'সালোয়ার ও থ্রি-পিস',
  Kurti: 'কুর্তি',
  Panjabi: 'পাঞ্জাবি',
  'Shirts & Couture': 'শার্ট ও কুটিউর',
};

const OCCASION_BN = {
  All: 'সব উপলক্ষ',
  Bridal: 'বিয়ে ও ব্রাইডাল',
  Festive: 'উৎসব',
  Editorial: 'এডিটোরিয়াল',
  Heritage: 'ঐতিহ্যবাহী',
};

const STAGE_LABELS = [
  'Order Confirmed',
  'Artisan QC',
  'Dispatched',
  'In Transit Hub',
  'Out for Delivery',
  'Delivered',
];

const STAGE_BN = {
  'Order Confirmed': 'অর্ডার নিশ্চিত',
  'Artisan QC': 'কারিগর মান যাচাই',
  Dispatched: 'পাঠানো হয়েছে',
  'In Transit Hub': 'ট্রানজিট হাবে',
  'Out for Delivery': 'ডেলিভারির পথে',
  Delivered: 'ডেলিভারি সম্পন্ন',
};

const STATUS_BN = {
  'In Transit': 'চলমান',
  'Reach Down': 'বিলম্ব অ্যালার্ট',
  'Return Pickup': 'রিটার্ন পিকআপ',
  Delivered: 'ডেলিভারি সম্পন্ন',
  'To Do': 'করতে হবে',
  'In Progress': 'চলছে',
  Resolved: 'সমাধান হয়েছে',
  Done: 'সম্পন্ন',
  Closed: 'বন্ধ',
  High: 'জরুরি',
  Medium: 'মাঝারি',
  Low: 'সাধারণ',
  Critical: 'অতি জরুরি',
};

const CITY_BN = {
  Dhaka: 'ঢাকা',
  Chattogram: 'চট্টগ্রাম',
  Sylhet: 'সিলেট',
  Rajshahi: 'রাজশাহী',
  Khulna: 'খুলনা',
  Barishal: 'বরিশাল',
  Rangpur: 'রংপুর',
  Mymensingh: 'ময়মনসিংহ',
  Narayanganj: 'নারায়ণগঞ্জ',
  Gazipur: 'গাজীপুর',
  Cumilla: 'কুমিল্লা',
  Tangail: 'টাঙ্গাইল',
  Bogura: 'বগুড়া',
  "Cox's Bazar": 'কক্সবাজার',
  Jashore: 'যশোর',
};

const PRODUCT_BN = {
  'STR-001': {
    name: 'রয়্যাল মিডনাইট ঢাকাই জামদানি',
    origin: 'রূপগঞ্জ, নারায়ণগঞ্জ',
    fabric: 'খাঁটি হাতে বোনা ১০০-কাউন্ট মসলিন জামদানি',
    description: 'রুপালি ও শ্যাম্পেইন জরির জ্যামিতিক বুটিতে হাতে বোনা রাজকীয় ঢাকাই জামদানি—সম্পন্ন করতে একজন ওস্তাদ কারিগরের প্রায় ৪৫ দিন সময় লাগে।',
  },
  'STR-002': {
    name: 'ক্রিমসন ব্রাইডাল মিরপুর কাতান',
    origin: 'মিরপুর বেনারসি পল্লী, ঢাকা',
    fabric: 'খাঁটি মিরপুর কাতান সিল্ক ও গোল্ড জরি',
    description: 'বিয়ের আসরের জন্য তৈরি গাঢ় লাল মিরপুর কাতান সিল্ক শাড়ি, যাতে রয়েছে প্রাচীন মোগল আঁচল ও সূক্ষ্ম সোনালি জরি পাড়।',
  },
  'STR-003': {
    name: 'মুনলিট আইভরি টাঙ্গাইল মসলিন',
    origin: 'পাথরাইল, টাঙ্গাইল',
    fabric: 'টাঙ্গাইল মসলিন কটন-সিল্ক ব্লেন্ড',
    description: 'হালকা আইভরি রঙের বাতাস চলাচল উপযোগী মসলিন শাড়ি—দিনের অনুষ্ঠান ও আভিজাত্যপূর্ণ উৎসবের জন্য অনন্য।',
  },
  'STR-004': {
    name: 'এমেরাল্ড জারদৌসি আনারকলি',
    origin: 'বনানী আতেলিয়ার, ঢাকা',
    fabric: 'সিল্ক জর্জেট ও অ্যান্টিক জারদৌসি কাজ',
    description: 'গাঢ় পান্না সবুজ আনারকলি ও সূক্ষ্ম হ্যান্ড-এমব্রয়ডারি ওড়না, যা বিয়ের হলুদ-সন্ধ্যা বা অভ্যর্থনার জন্য উপযুক্ত।',
  },
  'STR-005': {
    name: 'শ্যাম্পেইন টিস্যু থ্রি-পিস',
    origin: 'গুলশান কুটিউর হাউস, ঢাকা',
    fabric: 'ক্রাশড টিস্যু অর্গানজা ও সিল্ক',
    description: 'ঈদ ও বিশেষ নৈশভোজের জন্য নরম শ্যাম্পেইন আভায় তৈরি তিন-পার্টের আধুনিক ও ঐতিহ্যবাহী থ্রি-পিস।',
  },
  'STR-006': {
    name: 'ইন্ডিগো নকশিকাঁথা কুর্তি',
    origin: 'যশোর ও ময়মনসিংহ',
    fabric: 'হ্যান্ডলুম ভয়েল কটন ও নকশিকাঁথা স্টিচ',
    description: 'নীল রঙে হাতে করা নকশিকাঁথা ফোঁড়ে সজ্জিত আরামদায়ক কুর্তি—প্রতিদিনের এলিগ্যান্ট স্টাইলের জন্য সেরা।',
  },
  'STR-007': {
    name: 'নবাব অবসিডিয়ান ভেলভেট পাঞ্জাবি',
    origin: 'পুরান ঢাকা আতেলিয়ার',
    fabric: 'মাইক্রো-সিল্ক ভেলভেট ও হ্যান্ড কাফ',
    description: 'রাজকীয় কালো রঙের ভেলভেট পাঞ্জাবি, কলার ও হাতে রয়েছে সূক্ষ্ম অ্যান্টিক সোনালি কাজের ছোঁয়া।',
  },
  'STR-008': {
    name: 'আইভরি রাজশাহী সিল্ক পাঞ্জাবি',
    origin: 'রাজশাহী সিল্ক সিটি',
    fabric: 'খাঁটি মালবেরি রাজশাহী সিল্ক',
    description: 'ঐতিহ্যবাহী আইভরি রাজশাহী সিল্ক পাঞ্জাবি—সকালের উৎসব ও বিয়ের অনুষ্ঠানের জন্য পরিশীলিত পছন্দ।',
  },
  'STR-009': {
    name: 'টেরাকোটা কুমিল্লা খাদি শার্ট',
    origin: 'চান্দিনা, কুমিল্লা',
    fabric: 'হাতে কাটা খাঁটি খাদি কটন',
    description: 'শ্বাসপ্রশ্বাসযোগ্য খাঁটি কুমিল্লা খাদি শার্ট, যা আধুনিক কাটিং ও দেশীয় ঐতিহ্যের চমৎকার মেলবন্ধন।',
  },
  'STR-010': {
    name: 'অ্যামেথিস্ট ড্রেপড মসলিন গাউন',
    origin: 'ধানমন্ডি স্টুডিও, ঢাকা',
    fabric: 'লেয়ার্ড ডাইড মসলিন ও সিল্ক লাইনিং',
    description: 'আধুনিক সিলুয়েট ও বেগুনি মসলিন ড্রেপিংয়ের এক অনন্য গাউন—এডিটোরিয়াল ও ককটেল সন্ধ্যার জন্য তৈরি।',
  },
};

const COPY = {
  en: {
    brandWordmark: 'SUTRA',
    brandSub: 'DHAKA COUTURE',
    announcement:
      'SUTRA — Tradition, Reimagined • Complimentary Delivery Above $125.00 • bKash • Nagad • SSLCommerz • COD',
    searchPlaceholder: 'Search Jamdani, Katan, Panjabi, SKUs...',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    signedOutToast: 'Signed out cleanly.',
    twoFaProtected: '2FA Protected',
    switchOps: 'Active Role View',
    twoFaVault: '2FA Security Vault',
    activeSessionTitle: 'Signed In',
    activeSessionSub: 'Your patronage account is active and 2FA verified.',
    continueStoreBtn: 'Continue to Collection',
    signOutBtnFull: 'Sign Out of Account',
    menuTitle: 'NAVIGATION',
    menuStore: 'Heritage Collection',
    menuTryOn: 'AI Virtual Try-On',
    menuShipments: 'Live Shipments',
    menuAtlassian: 'Atlassian Jira Ops',
    menuAuth: 'Sign In / Join',
    menuAccount: 'My Account',
    heroBadge: 'DHAKA ATELIER • 2026 EDIT',
    heroTitle: 'Tradition, Reimagined.',
    heroSub:
      'Authentic Bangladeshi handloom Jamdani, Mirpur Katan, Muslin & Royal Panjabi—paired with AI Virtual Try-On, live tri-party logistics, and Atlassian Jira operations.',
    heroExplore: 'Explore Collection',
    heroTryOn: 'Launch AI Try-On',
    statWeaves: 'Heritage Weaves',
    statDistricts: 'Districts Delivered',
    statTryOn: 'Solo & Duo VTON',
    statJira: 'Jira Cloud Sync',
    filterCategory: 'Category',
    filterOccasion: 'Occasion',
    showingCount: (n) => `Showing ${n} curated pieces`,
    inStock: (n) => `${n} in stock`,
    lowStock: (n) => `Only ${n} left`,
    outOfStock: 'Sold Out',
    tryOnBtn: 'Try On',
    addToBag: 'Add to Bag',
    addedToBag: 'Added to bag',
    wishlistSaved: 'Saved to wishlist',
    wishlistRemoved: 'Removed from wishlist',
    welcomeBack: 'Welcome Back',
    signInSub: 'Sign in to your SUTRA patronage account',
    createTitle: 'Create Account',
    createSub: 'Join SUTRA with mandatory 2FA protection',
    forgotTitle: 'Reset Password',
    forgotSub: 'Verify your identity with a 6-digit 2FA code',
    googleBtn: 'Continue with Google',
    orEmail: 'OR CONTINUE WITH EMAIL',
    emailLabel: 'Email Address',
    nameLabel: 'Full Name',
    passwordLabel: 'Password',
    newPasswordLabel: 'New Password',
    forgotLink: 'Forgot password?',
    createBtn: 'Create Account & Verify 2FA',
    sendResetBtn: 'Send 2FA Verification Code',
    noAccount: "Don't have an account?",
    createOne: 'Create one',
    haveAccount: 'Already have an account?',
    guestLink: 'Continue browsing storefront as guest',
    bagTitle: 'Your Bag',
    emptyBag: 'Your couture bag is currently empty.',
    subtotal: 'Subtotal',
    delivery: 'Delivery',
    free: 'Complimentary',
    total: 'Total',
    district: 'Delivery District (64 Districts)',
    address: 'Full Street Address',
    phone: 'Mobile Number',
    paymentMethod: 'Payment Gateway',
    placeOrder: 'Place Order',
    orderSuccess: 'Order confirmed & dispatched to Live Shipments!',
    stylistPill: 'SUTRA AI Stylist',
    stylistTitle: 'SUTRA AI Stylist',
    stylistSub: 'Live Inventory NLU • EN / বাংলা',
    stylistPlaceholder: 'Ask about sarees, budget ($200), stock, shipping...',
    tryOnHeading: 'AI Virtual Try-On Studio',
    tryOnSub: 'Preview how authentic Bangladeshi couture looks solo or paired as a duo look.',
    soloMode: 'Solo Try-On',
    duoMode: 'Duo / Couple Look',
    selectModelLabel: 'Select Model or Upload Photo',
    uploadPortrait: 'Or Upload Your Own Portrait',
    selectPartner: 'Partner Model / Upload',
    generateTryOn: 'Generate AI Try-On',
    generatingTryOn: 'Synthesizing Drape & Fit...',
    shipHeading: 'Tri-Party Live Shipments',
    shipSub: 'Real-time Buyer ↔ Seller ↔ Admin logistics & reverse return tracking across Bangladesh.',
    newShipmentBtn: 'New Shipment',
    reachDownBtn: 'Reach Down Alert',
    returnPickupBtn: 'Return Pickup',
    advanceStage: 'Advance Stage',
    atlassianHeading: 'Atlassian Forge & Jira Ops',
    atlassianSub: 'Synchronize low-stock alerts, shipments & returns with Jira Cloud STR.',
    doneBtn: 'Done',
    lightMode: 'Muslin Light',
    darkMode: 'Obsidian Dark',
  },
  bn: {
    brandWordmark: 'সূত্র',
    brandSub: 'ঢাকা কুটিউর',
    announcement:
      'সূত্র — ঐতিহ্যের নতুন রূপ • $125.00 এর উপরে ফ্রি ডেলিভারি • বিকাশ • নগদ • SSLCommerz • ক্যাশ অন ডেলিভারি',
    searchPlaceholder: 'জামদানি, কাতান, পাঞ্জাবি বা SKU খুঁজুন...',
    signIn: 'সাইন ইন',
    signOut: 'সাইন আউট',
    signedOutToast: 'সফলভাবে সাইন আউট হয়েছে।',
    twoFaProtected: '2FA সুরক্ষিত',
    switchOps: 'অ্যাক্টিভ রোল পরিবর্তন',
    twoFaVault: '2FA সিকিউরিটি ভল্ট',
    activeSessionTitle: 'সাইন ইন করা আছে',
    activeSessionSub: 'আপনার অ্যাকাউন্টটি সক্রিয় এবং 2FA দ্বারা সুরক্ষিত।',
    continueStoreBtn: 'কালেকশনে ফিরে যান',
    signOutBtnFull: 'অ্যাকাউন্ট থেকে সাইন আউট করুন',
    menuTitle: 'মেনু নেভিগেশন',
    menuStore: 'ঐতিহ্যবাহী কালেকশন',
    menuTryOn: 'AI ভার্চুয়াল ট্রাই-অন',
    menuShipments: 'লাইভ শিপমেন্ট',
    menuAtlassian: 'অ্যাটলাসিয়ান জিরা অপস',
    menuAuth: 'সাইন ইন / যুক্ত হন',
    menuAccount: 'আমার অ্যাকাউন্ট',
    heroBadge: 'ঢাকা আতেলিয়ার • ২০২৬ কালেকশন',
    heroTitle: 'ঐতিহ্যের নতুন রূপ।',
    heroSub:
      'খাঁটি ঢাকাই জামদানি, মিরপুর কাতান, মসলিন ও রাজকীয় পাঞ্জাবি—সাথে AI ভার্চুয়াল ট্রাই-অন, লাইভ ট্রাই-পার্টি শিপমেন্ট ও অ্যাটলাসিয়ান জিরা ইন্টিগ্রেশন।',
    heroExplore: 'কালেকশন দেখুন',
    heroTryOn: 'AI ট্রাই-অন শুরু করুন',
    statWeaves: 'ঐতিহ্যবাহী বুনন',
    statDistricts: 'জেলায় ডেলিভারি',
    statTryOn: 'একক ও কাপল VTON',
    statJira: 'জিরা ক্লাউড সিঙ্ক',
    filterCategory: 'ক্যাটাগরি',
    filterOccasion: 'উপলক্ষ',
    showingCount: (n) => `${n}টি বাছাইকৃত পোশাক দেখানো হচ্ছে`,
    inStock: (n) => `${n}টি স্টকে আছে`,
    lowStock: (n) => `মাত্র ${n}টি বাকি`,
    outOfStock: 'স্টক শেষ',
    tryOnBtn: 'ট্রাই-অন',
    addToBag: 'ব্যাগে যোগ করুন',
    addedToBag: 'ব্যাগে যোগ করা হয়েছে',
    wishlistSaved: 'উইশলিস্টে সেভ হয়েছে',
    wishlistRemoved: 'উইশলিস্ট থেকে সরানো হয়েছে',
    welcomeBack: 'স্বাগতম',
    signInSub: 'আপনার সূত্র অ্যাকাউন্টে সাইন ইন করুন',
    createTitle: 'নতুন অ্যাকাউন্ট খুলুন',
    createSub: 'বাধ্যতামূলক 2FA সুরক্ষাসহ যুক্ত হন',
    forgotTitle: 'পাসওয়ার্ড রিসেট করুন',
    forgotSub: '৬-সংখ্যার 2FA কোড দিয়ে পরিচয় যাচাই করুন',
    googleBtn: 'গুগল দিয়ে চালিয়ে যান',
    orEmail: 'অথবা ইমেইল দিয়ে চালিয়ে যান',
    emailLabel: 'ইমেইল ঠিকানা',
    nameLabel: 'পূর্ণ নাম',
    passwordLabel: 'পাসওয়ার্ড',
    newPasswordLabel: 'নতুন পাসওয়ার্ড',
    forgotLink: 'পাসওয়ার্ড ভুলে গেছেন?',
    createBtn: 'অ্যাকাউন্ট খুলুন ও 2FA যাচাই করুন',
    sendResetBtn: '2FA ভেরিফিকেশন কোড পাঠান',
    noAccount: 'অ্যাকাউন্ট নেই?',
    createOne: 'তৈরি করুন',
    haveAccount: 'আগে থেকেই অ্যাকাউন্ট আছে?',
    guestLink: 'অতিথি হিসেবে স্টোর ঘুরে দেখুন',
    bagTitle: 'আপনার ব্যাগ',
    emptyBag: 'আপনার শপিং ব্যাগ এখন খালি।',
    subtotal: 'উপমোট',
    delivery: 'ডেলিভারি চার্জ',
    free: 'ফ্রি',
    total: 'মোট',
    district: 'ডেলিভারি জেলা (৬৪ জেলা)',
    address: 'সম্পূর্ণ ঠিকানা',
    phone: 'মোবাইল নম্বর',
    paymentMethod: 'পেমেন্ট মাধ্যম',
    placeOrder: 'অর্ডার কনফার্ম করুন',
    orderSuccess: 'অর্ডার নিশ্চিত হয়েছে ও লাইভ শিপমেন্টে যুক্ত হয়েছে!',
    stylistPill: 'সূত্র AI স্টাইলিস্ট',
    stylistTitle: 'সূত্র AI স্টাইলিস্ট',
    stylistSub: 'লাইভ ইনভেন্টরি NLU • বাংলা / EN',
    stylistPlaceholder: 'শাড়ি, বাজেট ($200), স্টক বা শিপমেন্ট সম্পর্কে লিখুন...',
    tryOnHeading: 'AI ভার্চুয়াল ট্রাই-অন স্টুডিও',
    tryOnSub: 'একক বা কাপল লুকে বাংলাদেশের ঐতিহ্যবাহী পোশাক পরলে কেমন লাগবে তা দেখুন।',
    soloMode: 'একক ট্রাই-অন',
    duoMode: 'কাপল / ডুও লুক',
    selectModelLabel: 'মডেল বেছে নিন বা নিজের ছবি আপলোড করুন',
    uploadPortrait: 'অথবা নিজের ছবি আপলোড করুন',
    selectPartner: 'সঙ্গীর মডেল / ছবি আপলোড',
    generateTryOn: 'AI ট্রাই-অন জেনারেট করুন',
    generatingTryOn: 'পোশাক ও ফিট তৈরি হচ্ছে...',
    shipHeading: 'ট্রাই-পার্টি লাইভ শিপমেন্ট',
    shipSub: 'সারা বাংলাদেশে ক্রেতা ↔ বিক্রেতা ↔ অ্যাডমিন রিয়েল-টাইম শিপমেন্ট ও রিটার্ন ট্র্যাকিং।',
    newShipmentBtn: 'নতুন শিপমেন্ট',
    reachDownBtn: 'বিলম্ব অ্যালার্ট',
    returnPickupBtn: 'রিটার্ন পিকআপ',
    advanceStage: 'পরবর্তী ধাপে নিন',
    atlassianHeading: 'অ্যাটলাসিয়ান ফোর্জ ও জিরা অপস',
    atlassianSub: 'কম স্টক, শিপমেন্ট ও রিটার্ন অ্যালার্ট সরাসরি জিরা ক্লাউড STR-এ সিঙ্ক করুন।',
    doneBtn: 'সম্পন্ন',
    lightMode: 'মসলিন লাইট',
    darkMode: 'অবসিডিয়ান ডার্ক',
  },
};

// ============================================================================
// 3. BANGLADESH 64 DISTRICTS, LOGISTICS & VERCEL PROXY SNIPPET
// ============================================================================

const BANGLADESH_DISTRICTS = [
  'Dhaka', 'Gazipur', 'Narayanganj', 'Tangail', 'Munshiganj', 'Manikganj', 'Narsingdi',
  'Faridpur', 'Gopalganj', 'Madaripur', 'Rajbari', 'Shariatpur', 'Kishoreganj',
  'Chattogram', "Cox's Bazar", 'Cumilla', 'Feni', 'Brahmanbaria', 'Chandpur', 'Lakshmipur',
  'Noakhali', 'Khagrachhari', 'Rangamati', 'Bandarban',
  'Sylhet', 'Moulvibazar', 'Habiganj', 'Sunamganj',
  'Rajshahi', 'Bogura', 'Pabna', 'Sirajganj', 'Natore', 'Naogaon', 'Chapainawabganj', 'Joypurhat',
  'Khulna', 'Jashore', 'Satkhira', 'Bagerhat', 'Kushtia', 'Jhenaidah', 'Chuadanga', 'Magura', 'Meherpur', 'Narail',
  'Barishal', 'Bhola', 'Patuakhali', 'Pirojpur', 'Jhalokati', 'Barguna',
  'Rangpur', 'Dinajpur', 'Kurigram', 'Gaibandha', 'Lalmonirhat', 'Nilphamari', 'Panchagarh', 'Thakurgaon',
  'Mymensingh', 'Jamalpur', 'Netrokona', 'Sherpur',
];

const DISTRICT_COORDS = {
  Dhaka: { x: 162, y: 175 },
  Gazipur: { x: 164, y: 156 },
  Narayanganj: { x: 173, y: 186 },
  Tangail: { x: 138, y: 142 },
  Chattogram: { x: 245, y: 242 },
  "Cox's Bazar": { x: 256, y: 294 },
  Cumilla: { x: 204, y: 194 },
  Sylhet: { x: 236, y: 108 },
  Rajshahi: { x: 88, y: 136 },
  Bogura: { x: 120, y: 106 },
  Khulna: { x: 112, y: 238 },
  Jashore: { x: 96, y: 214 },
  Barishal: { x: 162, y: 248 },
  Rangpur: { x: 108, y: 66 },
  Mymensingh: { x: 168, y: 116 },
};

const getDistrictPoint = (name) => DISTRICT_COORDS[name] || { x: 162, y: 175 };

const getDeliveryFeeBDT = (district, subtotalBDT) => {
  if (subtotalBDT >= FREE_SHIPPING_BDT) return 0;
  if (district === 'Dhaka') return 80;
  if (['Gazipur', 'Narayanganj', 'Munshiganj', 'Manikganj', 'Narsingdi'].includes(district)) return 120;
  return 150;
};

const VERCEL_PROXY_SNIPPET = `// api/atlassian.ts — Deploy at root of sutra-digital-commerce
// Required Vercel Environment Variables:
//   ATLASSIAN_DOMAIN=your-site.atlassian.net
//   ATLASSIAN_EMAIL=you@domain.com
//   ATLASSIAN_API_TOKEN=your-rotated-token
//   JIRA_DEFAULT_PROJECT_KEY=STR
export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).json({ ok: true });

  const domain = (process.env.ATLASSIAN_DOMAIN || '').replace(/^https?:\\/\\//, '').replace(/\\/$/, '');
  const email = process.env.ATLASSIAN_EMAIL || '';
  const token = process.env.ATLASSIAN_API_TOKEN || '';
  const projectKey = process.env.JIRA_DEFAULT_PROJECT_KEY || 'STR';
  if (!domain || !email || !token) {
    return res.status(500).json({ ok: false, error: 'Missing Atlassian env vars in Vercel.' });
  }
  const auth = 'Basic ' + Buffer.from(email + ':' + token).toString('base64');
  const base = 'https://' + domain + '/rest/api/3';

  if (req.method === 'GET') {
    const r = await fetch(base + '/search/jql', {
      method: 'POST',
      headers: { Authorization: auth, Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jql: 'project = "' + projectKey + '" ORDER BY created DESC',
        maxResults: 25,
        fields: ['summary', 'status', 'priority', 'issuetype', 'created'],
      }),
    });
    const d = await r.json();
    return res.status(r.ok ? 200 : r.status).json({ ok: r.ok, issues: d.issues || [], error: r.ok ? undefined : d });
  }

  if (req.method === 'POST') {
    const { summary, description = 'SUTRA Event', priority = 'Medium', labels = ['sutra'] } = req.body || {};
    const r = await fetch(base + '/issue', {
      method: 'POST',
      headers: { Authorization: auth, Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          project: { key: projectKey },
          summary,
          issuetype: { name: 'Task' },
          priority: { name: priority },
          labels,
          description: { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: String(description) }] }] },
        },
      }),
    });
    const d = await r.json();
    return res.status(r.ok ? 201 : r.status).json({ ok: r.ok, issue: d, error: r.ok ? undefined : d });
  }

  if (req.method === 'PATCH') {
    const { issueKey, targetStatus } = req.body || {};
    const tr = await fetch(base + '/issue/' + encodeURIComponent(issueKey) + '/transitions', {
      headers: { Authorization: auth, Accept: 'application/json' },
    });
    const td = await tr.json();
    const match = (td.transitions || []).find((t: any) => (t.to?.name || t.name || '').toLowerCase() === String(targetStatus || '').toLowerCase())
      || (td.transitions || [])[0];
    if (!match) return res.status(404).json({ ok: false, error: 'Transition not found' });
    const pr = await fetch(base + '/issue/' + encodeURIComponent(issueKey) + '/transitions', {
      method: 'POST',
      headers: { Authorization: auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ transition: { id: match.id } }),
    });
    return res.status(pr.ok ? 200 : pr.status).json({ ok: pr.ok, issueKey, transition: match.name });
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}`;

// ============================================================================
// 4. VERIFIED HUMAN-WORN PORTRAIT CATALOGUE, MODELS & INITIAL OPS DATA
// ============================================================================

const pexels = (id, w = 800) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

const INITIAL_PRODUCTS = [
  {
    id: 'STR-001',
    name: 'Royal Midnight Dhakai Jamdani',
    category: 'Saree',
    occasion: 'Editorial',
    gender: 'women',
    priceBDT: 28500,
    stock: 4,
    color: 'Midnight Blue',
    accent: '#2B3A67',
    origin: 'Rupganj, Narayanganj',
    fabric: 'Handloom 100-Count Muslin Jamdani',
    description:
      'Handwoven geometric buti Jamdani accented with silver and champagne zari. Each drape takes a master weaver roughly 45 days on a traditional pit loom.',
    image: pexels('34324402'),
    fallbackImage: pexels('19556887'),
    sizes: ['Free Size (5.5m + Blouse)'],
  },
  {
    id: 'STR-002',
    name: 'Crimson Bridal Mirpur Katan',
    category: 'Saree',
    occasion: 'Bridal',
    gender: 'women',
    priceBDT: 42000,
    stock: 3,
    color: 'Crimson Red',
    accent: '#8B1E3F',
    origin: 'Mirpur Benarashi Palli, Dhaka',
    fabric: 'Pure Mirpur Katan Silk & Gold Zari',
    description:
      'Heirloom bridal Benarashi Katan woven with Mughal floral pallu motifs and antique gold borders for grand wedding ceremonies.',
    image: pexels('9418783'),
    fallbackImage: pexels('30656951'),
    sizes: ['Free Size (5.5m + Blouse)'],
  },
  {
    id: 'STR-003',
    name: 'Moonlit Ivory Tangail Jamdani Muslin',
    category: 'Saree',
    occasion: 'Heritage',
    gender: 'women',
    priceBDT: 21500,
    stock: 7,
    color: 'Moonlit Ivory',
    accent: '#C9B79C',
    origin: 'Pathrail, Tangail',
    fabric: 'Featherlight Muslin Cotton-Silk Blend',
    description:
      'Airy ivory Tangail muslin saree framed by delicate red-and-gold borders—effortless elegance for daytime celebrations and cultural gatherings.',
    image: pexels('30656951'),
    fallbackImage: pexels('36640487'),
    sizes: ['Free Size (5.5m + Blouse)'],
  },
  {
    id: 'STR-004',
    name: 'Emerald Zardozi Anarkali',
    category: 'Salwar & Three-Piece',
    occasion: 'Bridal',
    gender: 'women',
    priceBDT: 24000,
    stock: 5,
    color: 'Emerald Green',
    accent: '#14532D',
    origin: 'Banani Atelier, Dhaka',
    fabric: 'Silk Georgette & Antique Zardozi',
    description:
      'Floor-grazing emerald Anarkali paired with a hand-embroidered organza dupatta crafted for Mehendi evenings and formal receptions.',
    image: pexels('22064201'),
    fallbackImage: pexels('14950052'),
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    id: 'STR-005',
    name: 'Champagne Tissue Three-Piece',
    category: 'Salwar & Three-Piece',
    occasion: 'Festive',
    gender: 'women',
    priceBDT: 16500,
    stock: 8,
    color: 'Champagne Gold',
    accent: '#B0894F',
    origin: 'Gulshan Couture House, Dhaka',
    fabric: 'Crushed Tissue Organza & Raw Silk',
    description:
      'Luminous champagne three-piece ensemble with subtle pearl detailing designed for Eid soirées and evening dinners.',
    image: pexels('12089493'),
    fallbackImage: pexels('18344179'),
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    id: 'STR-006',
    name: 'Indigo Nakshi Kantha Kurti',
    category: 'Kurti',
    occasion: 'Heritage',
    gender: 'women',
    priceBDT: 5800,
    stock: 14,
    color: 'Indigo Blue',
    accent: '#312E81',
    origin: 'Jashore & Mymensingh',
    fabric: 'Handloom Voile Cotton & Kantha Stitch',
    description:
      'Breathable indigo kurti finished with artisan Nakshi Kantha threadwork along the yoke and cuffs—ideal for modern everyday poise.',
    image: pexels('19556879'),
    fallbackImage: pexels('20690516'),
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
  },
  {
    id: 'STR-007',
    name: 'Nawab Obsidian Velvet Panjabi',
    category: 'Panjabi',
    occasion: 'Bridal',
    gender: 'men',
    priceBDT: 14500,
    stock: 2,
    color: 'Obsidian Black',
    accent: '#2D243A',
    origin: 'Old Dhaka Atelier',
    fabric: 'Micro-Silk Velvet & Hand-Crafted Collar',
    description:
      'Regal obsidian velvet Panjabi with muted antique gold embroidery at the Mandarin collar and cuffs for royal evening wear.',
    image: pexels('28332599'),
    fallbackImage: pexels('33261959'),
    sizes: ['38', '40', '42', '44'],
  },
  {
    id: 'STR-008',
    name: 'Ivory Rajshahi Silk Panjabi',
    category: 'Panjabi',
    occasion: 'Festive',
    gender: 'men',
    priceBDT: 11800,
    stock: 9,
    color: 'Ivory Cream',
    accent: '#C4B69F',
    origin: 'Rajshahi Silk City',
    fabric: 'Pure Mulberry Rajshahi Silk',
    description:
      'Crisp mulberry silk Panjabi woven in Rajshahi with tonal placket embroidery—tailored for festive mornings and wedding vows.',
    image: pexels('3998071'),
    fallbackImage: pexels('35542190'),
    sizes: ['38', '40', '42', '44'],
  },
  {
    id: 'STR-009',
    name: 'Terracotta Comilla Khadi Shirt',
    category: 'Shirts & Couture',
    occasion: 'Heritage',
    gender: 'men',
    priceBDT: 4200,
    stock: 11,
    color: 'Charcoal Earth',
    accent: '#6B4226',
    origin: 'Chandina, Cumilla',
    fabric: 'Hand-Spun Pure Khadi Cotton',
    description:
      'Contemporary relaxed-fit shirt tailored from authentic hand-spun Comilla khadi cotton—breathable in Dhaka summers.',
    image: pexels('13195846'),
    fallbackImage: pexels('33261959'),
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    id: 'STR-010',
    name: 'Amethyst Draped Muslin Gown',
    category: 'Shirts & Couture',
    occasion: 'Editorial',
    gender: 'women',
    priceBDT: 31200,
    stock: 3,
    color: 'Royal Amethyst',
    accent: '#6D28D9',
    origin: 'Dhanmondi Studio, Dhaka',
    fabric: 'Layered Dyed Muslin & Silk Lining',
    description:
      'Sculpted editorial gown combining contemporary draping with translucent Dhaka muslin for statement receptions and galas.',
    image: pexels('21837288'),
    fallbackImage: pexels('30106356'),
    sizes: ['S', 'M', 'L'],
  },
];

const STUDIO_MODEL_PRESETS = [
  {
    id: 'mod-f1',
    label: 'Dhaka Editorial Model',
    labelBn: 'ঢাকা এডিটোরিয়াল মডেল',
    gender: 'women',
    url: pexels('30656951'),
    fallbackUrl: pexels('9418783'),
  },
  {
    id: 'mod-f2',
    label: 'Bridal & Festive Model',
    labelBn: 'ব্রাইডাল ও উৎসব মডেল',
    gender: 'women',
    url: pexels('9418783'),
    fallbackUrl: pexels('33078846'),
  },
  {
    id: 'mod-f3',
    label: 'Muslin Heritage Model',
    labelBn: 'মসলিন ঐতিহ্য মডেল',
    gender: 'women',
    url: pexels('33078846'),
    fallbackUrl: pexels('34324402'),
  },
  {
    id: 'mod-m1',
    label: 'Royal Panjabi Model',
    labelBn: 'রয়্যাল পাঞ্জাবি মডেল',
    gender: 'men',
    url: pexels('28332599'),
    fallbackUrl: pexels('3998071'),
  },
];

const INITIAL_SHIPMENTS = [
  {
    id: 'SHP-2041',
    orderRef: 'ORD-8812',
    productId: 'STR-001',
    productName: 'Royal Midnight Dhakai Jamdani',
    direction: 'Seller → Buyer',
    originCity: 'Narayanganj',
    destinationCity: 'Dhaka',
    recipientLabel: 'Banani Patron',
    courier: 'SUTRA Express Courier',
    stageIndex: 3,
    status: 'In Transit',
    jiraKey: 'STR-101',
    note: 'Cleared Rupganj Loom QC and reached Dhaka central sorting hub.',
    updatedAt: '12 mins ago',
    milestones: [
      { stage: 'Order Confirmed', done: true, ts: 'Day 1 · 10:15 AM' },
      { stage: 'Artisan QC', done: true, ts: 'Day 1 · 04:40 PM' },
      { stage: 'Dispatched', done: true, ts: 'Day 2 · 09:05 AM' },
      { stage: 'In Transit Hub', done: true, ts: 'Day 2 · 02:20 PM' },
      { stage: 'Out for Delivery', done: false, ts: 'Pending' },
      { stage: 'Delivered', done: false, ts: 'Pending' },
    ],
  },
  {
    id: 'SHP-2042',
    orderRef: 'ORD-8819',
    productId: 'STR-002',
    productName: 'Crimson Bridal Mirpur Katan',
    direction: 'Seller → Buyer',
    originCity: 'Dhaka',
    destinationCity: 'Chattogram',
    recipientLabel: 'Nasirabad Patron',
    courier: 'RedX Priority Air',
    stageIndex: 2,
    status: 'Reach Down',
    jiraKey: 'STR-102',
    note: 'Highway congestion near Cumilla bypass; ETA shifted by 6 hours.',
    updatedAt: '28 mins ago',
    milestones: [
      { stage: 'Order Confirmed', done: true, ts: 'Day 1 · 09:00 AM' },
      { stage: 'Artisan QC', done: true, ts: 'Day 1 · 01:30 PM' },
      { stage: 'Dispatched', done: true, ts: 'Day 1 · 08:15 PM' },
      { stage: 'In Transit Hub', done: false, ts: 'Delayed' },
      { stage: 'Out for Delivery', done: false, ts: 'Pending' },
      { stage: 'Delivered', done: false, ts: 'Pending' },
    ],
  },
  {
    id: 'SHP-2043',
    orderRef: 'ORD-8790',
    productId: 'STR-007',
    productName: 'Nawab Obsidian Velvet Panjabi',
    direction: 'Seller → Buyer',
    originCity: 'Dhaka',
    destinationCity: 'Sylhet',
    recipientLabel: 'Zindabazar Patron',
    courier: 'Steadfast Insured',
    stageIndex: 5,
    status: 'Delivered',
    jiraKey: 'STR-103',
    note: 'Signed & delivered. Eligible for Buyer → Seller reverse return pickup.',
    updatedAt: '3 hrs ago',
    milestones: [
      { stage: 'Order Confirmed', done: true, ts: 'Day 1 · 11:00 AM' },
      { stage: 'Artisan QC', done: true, ts: 'Day 1 · 03:00 PM' },
      { stage: 'Dispatched', done: true, ts: 'Day 2 · 08:00 AM' },
      { stage: 'In Transit Hub', done: true, ts: 'Day 2 · 07:45 PM' },
      { stage: 'Out for Delivery', done: true, ts: 'Day 3 · 10:10 AM' },
      { stage: 'Delivered', done: true, ts: 'Day 3 · 01:22 PM' },
    ],
  },
];

const INITIAL_JIRA_ISSUES = [
  {
    key: 'STR-101',
    summary: 'Track SHP-2041 — Royal Midnight Dhakai Jamdani (Narayanganj → Dhaka)',
    status: 'In Progress',
    priority: 'Medium',
    type: 'Task',
    updatedAt: '12 mins ago',
  },
  {
    key: 'STR-102',
    summary: 'Reach Down Alert: SHP-2042 Cumilla highway delay (Mirpur Katan)',
    status: 'To Do',
    priority: 'High',
    type: 'Incident',
    updatedAt: '28 mins ago',
  },
  {
    key: 'STR-103',
    summary: 'Low Stock Alert: STR-007 Nawab Obsidian Velvet Panjabi (2 left)',
    status: 'To Do',
    priority: 'High',
    type: 'Alert',
    updatedAt: '1 hr ago',
  },
];

const INITIAL_AUDIT_FEED = [
  {
    id: 'AUD-1',
    actor: 'System',
    message: 'Tri-party live logistics synced across Buyer, Seller & Admin consoles.',
    ts: 'Just now',
    tone: 'gold',
  },
  {
    id: 'AUD-2',
    actor: 'Seller',
    message: 'Flagged SHP-2042 as Reach Down near Cumilla bypass; Jira STR-102 opened.',
    ts: '28 mins ago',
    tone: 'rose',
  },
  {
    id: 'AUD-3',
    actor: 'Admin',
    message: 'Verified Artisan QC seal for SHP-2041 Royal Midnight Dhakai Jamdani.',
    ts: '1 hr ago',
    tone: 'violet',
  },
];

// ============================================================================
// 5. BRAND, GOOGLE ICON & RESILIENT PHOTOGRAPHY COMPONENTS
// ============================================================================

function BrandMonogram({ size = 'md' }) {
  const dims = size === 'lg' ? 'w-11 h-11 text-xl' : 'w-9 h-9 text-base';
  return (
    <div
      className={`${dims} rounded-full border border-[#E5B96F]/70 bg-gradient-to-br from-[#2B1945] to-[#120A1E] text-[#E5B96F] font-semibold flex items-center justify-center shadow-[0_0_18px_rgba(229,185,111,0.22)] shrink-0`}
      style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
    >
      S
    </div>
  );
}

function GoogleLogoSVG({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

function ModelPhoto({ src, fallbackSrc, alt, className = 'w-full h-full object-cover object-[center_20%]' }) {
  const [activeSrc, setActiveSrc] = useState(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setActiveSrc(src);
    setFailed(false);
  }, [src, fallbackSrc]);

  if (failed || !activeSrc) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#2B1945] via-[#181028] to-[#0D0817] flex flex-col items-center justify-center p-2 text-center text-[#E5B96F]/80">
        <User className="w-6 h-6 mb-1 opacity-75" />
        <span className="text-[10px] leading-tight line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => {
        if (fallbackSrc && activeSrc !== fallbackSrc) {
          setActiveSrc(fallbackSrc);
        } else {
          setFailed(true);
        }
      }}
      className={className}
    />
  );
}

function ProductPhoto({ product, className = 'w-full h-full object-cover object-[center_18%]' }) {
  const [activeSrc, setActiveSrc] = useState(product?.image);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setActiveSrc(product?.image);
    setFailed(false);
  }, [product?.id, product?.image, product?.fallbackImage]);

  if (failed || !activeSrc) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center p-4 text-center"
        style={{
          background: `linear-gradient(155deg, ${product?.accent || '#2B1945'} 0%, #140D20 100%)`,
        }}
      >
        <Sparkles className="w-7 h-7 text-[#E5B96F] mb-2 opacity-85" />
        <p className="text-xs font-semibold text-[#FAF7F2]">{product?.name}</p>
        <p className="text-[10px] text-[#E5B96F]/80 mt-1">{product?.fabric}</p>
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={product?.name || 'SUTRA Couture'}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => {
        if (product?.fallbackImage && activeSrc !== product.fallbackImage) {
          setActiveSrc(product.fallbackImage);
        } else {
          setFailed(true);
        }
      }}
      className={className}
    />
  );
}

// CORS-safe HTML5 Canvas compositor for Solo & Duo AI Try-On preview fallback
const renderTryOnComposite = async ({ mode, modelUrl, partnerUrl, product }) => {
  const loadCorsImage = (url) =>
    new Promise((resolve, reject) => {
      if (!url) return reject(new Error('No URL'));
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Load failed'));
      img.src = url;
    });

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 960;
    const ctx = canvas.getContext('2d');
    if (!ctx) return product?.image;

    const grad = ctx.createLinearGradient(0, 0, 720, 960);
    grad.addColorStop(0, '#160D28');
    grad.addColorStop(1, '#08060D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 720, 960);

    const drawRoundRect = (x, y, w, h, r) => {
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, w, h, r);
      } else {
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
      }
      ctx.closePath();
    };

    const [pImg, mImg] = await Promise.allSettled([loadCorsImage(product?.image), loadCorsImage(modelUrl)]);
    if (mode === 'duo' && partnerUrl) {
      const partImg = await loadCorsImage(partnerUrl).catch(() => null);
      if (mImg.status === 'fulfilled') {
        ctx.save();
        drawRoundRect(24, 30, 326, 760, 24);
        ctx.clip();
        ctx.drawImage(mImg.value, 24, 30, 326, 760);
        ctx.restore();
      }
      if (partImg) {
        ctx.save();
        drawRoundRect(370, 30, 326, 760, 24);
        ctx.clip();
        ctx.drawImage(partImg, 370, 30, 326, 760);
        ctx.restore();
      }
    } else if (pImg.status === 'fulfilled') {
      ctx.drawImage(pImg.value, 0, 0, 720, 820);
    }

    const overlay = ctx.createLinearGradient(0, 680, 0, 960);
    overlay.addColorStop(0, 'rgba(8,6,13,0)');
    overlay.addColorStop(1, 'rgba(8,6,13,0.95)');
    ctx.fillStyle = overlay;
    ctx.fillRect(0, 680, 720, 280);

    ctx.fillStyle = '#E5B96F';
    ctx.font = '600 22px Georgia, serif';
    ctx.fillText('SUTRA AI VIRTUAL TRY-ON', 36, 860);
    ctx.fillStyle = '#FAF7F2';
    ctx.font = '700 28px sans-serif';
    ctx.fillText(product?.name || 'Heritage Piece', 36, 902);
    ctx.fillStyle = '#B9AFCA';
    ctx.font = '500 18px sans-serif';
    ctx.fillText(`${product?.fabric || ''} • ${formatUSD(product?.priceBDT || 0)}`, 36, 934);

    return canvas.toDataURL('image/png');
  } catch {
    return product?.image;
  }
};

// ============================================================================
// 6. BILINGUAL LIVE-INVENTORY NLU ENGINE (EN / বাংলা / BANGLISH)
// ============================================================================

const runSutraNlu = ({ query, products, cart, shipments, jiraIssues, lang, lastProductIds }) => {
  const q = String(query || '').toLowerCase().trim();
  const isBn = lang === 'bn' || /[\u0980-\u09FF]/.test(q);
  const nameOf = (p) => (isBn && PRODUCT_BN[p.id] ? PRODUCT_BN[p.id].name : p.name);

  const fmtList = (list) =>
    list.map((p) => `• ${nameOf(p)} (${p.id}) — ${formatUSD(p.priceBDT)} · ${p.stock} ${isBn ? 'টি স্টকে' : 'in stock'}`).join('\n');

  if (/(iphone|samsung|laptop|phone|mobile|shoes|sneaker|pizza|burger|crypto|bitcoin|weather|football|cricket)/.test(q)) {
    return {
      text: isBn
        ? 'আমি শুধুমাত্র সূত্র (SUTRA)-এর ঐতিহ্যবাহী বাংলাদেশি পোশাক, AI ট্রাই-অন, ডেলিভারি, শিপমেন্ট ও জিরা অপারেশন সম্পর্কে সাহায্য করতে পারি। আপনি কি জামদানি, কাতান, মসলিন বা পাঞ্জাবি খুঁজছেন?'
        : "I'm specialized exclusively in SUTRA's Bangladeshi heritage couture, AI Virtual Try-On, 64-district delivery, live shipments, and Jira ops. Would you like recommendations for a Jamdani saree, bridal Katan, kurti, or Panjabi?",
      products: [],
    };
  }

  const skuMatch = q.match(/str-?\s*0?(\d{1,2})/i);
  if (skuMatch) {
    const id = `STR-${skuMatch[1].padStart(3, '0')}`;
    const found = products.find((p) => p.id === id);
    if (found) {
      return {
        text: isBn
          ? `${nameOf(found)} (${found.id})-এর দাম ${formatUSD(found.priceBDT)}। স্টকে ${found.stock}টি আছে। উৎস: ${PRODUCT_BN[found.id]?.origin || found.origin}। কাপড়: ${PRODUCT_BN[found.id]?.fabric || found.fabric}।`
          : `${found.name} (${found.id}) is priced at ${formatUSD(found.priceBDT)} with ${found.stock} in stock. Crafted in ${found.origin} using ${found.fabric}.`,
        products: [found],
      };
    }
  }

  if (/^(hi|hello|hey|salam|assalam|নমস্কার|হ্যালো|হাই|সালাম)/.test(q) && q.split(/\s+/).length <= 3) {
    return {
      text: isBn
        ? 'স্বাগতম! আমি সূত্র AI স্টাইলিস্ট। আপনি বাজেট (যেমন: "$200 এর নিচে শাড়ি"), রঙ, উপলক্ষ, স্টক, ৬৪ জেলার ডেলিভারি, পেমেন্ট বা লাইভ শিপমেন্ট সম্পর্কে জিজ্ঞেস করতে পারেন।'
        : "Welcome to SUTRA! Ask me about budgets (e.g. 'saree under $200'), occasions, live stock, 64-district delivery fees, bKash/Nagad/COD payments, AI Try-On, or shipment status.",
      products: products.slice(0, 2),
    };
  }

  const usdMatch = q.match(/\$\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:usd|dollar|ডলার)/i);
  const tkMatch = q.match(/(\d[\d,]*)\s*(?:tk|taka|bdt|টাকা)/i);
  if (usdMatch || tkMatch) {
    const rawLimit = usdMatch ? parseFloat(usdMatch[1] || usdMatch[2]) * BDT_PER_USD : parseFloat(tkMatch[1].replace(/,/g, ''));
    let pool = products.filter((p) => p.priceBDT <= rawLimit);
    if (/(saree|sari|শাড়ি|শাড়ি)/.test(q)) pool = pool.filter((p) => p.category === 'Saree');
    if (/(panjabi|kurta|পাঞ্জাবি)/.test(q)) pool = pool.filter((p) => p.category === 'Panjabi');
    if (/(kurti|কুর্তি)/.test(q)) pool = pool.filter((p) => p.category === 'Kurti');
    if (/(salwar|anarkali|three|সালোয়ার|থ্রি-পিস|আনারকলি)/.test(q)) pool = pool.filter((p) => p.category === 'Salwar & Three-Piece');
    const budgetStr = formatUSD(rawLimit);
    return {
      text: pool.length
        ? isBn
          ? `${budgetStr} বাজেটের মধ্যে ${pool.length}টি পোশাক পাওয়া গেছে:\n${fmtList(pool)}`
          : `Found ${pool.length} pieces within ${budgetStr}:\n${fmtList(pool)}`
        : isBn
          ? `${budgetStr} বাজেটের মধ্যে এখন কোনো ম্যাচিং পোশাক নেই। আমাদের সবচেয়ে কম দামের পোশাক হলো ${nameOf(
              [...products].sort((a, b) => a.priceBDT - b.priceBDT)[0]
            )} (${formatUSD([...products].sort((a, b) => a.priceBDT - b.priceBDT)[0].priceBDT)})।`
          : `No matching pieces are available under ${budgetStr}. Our most accessible piece starts at ${formatUSD(
              Math.min(...products.map((p) => p.priceBDT))
            )}.`,
      products: pool.slice(0, 4),
    };
  }

  if (/(bag|cart|ব্যাগ|কার্ট|total|মোট)/.test(q) && !/(shipment|শিপমেন্ট)/.test(q)) {
    const count = cart.reduce((s, i) => s + i.qty, 0);
    const sub = cart.reduce((s, i) => s + i.qty * (products.find((p) => p.id === i.id)?.priceBDT || 0), 0);
    return {
      text: count
        ? isBn
          ? `আপনার ব্যাগে ${count}টি পোশাক আছে। উপমোট: ${formatUSD(sub)}। ${
              sub >= FREE_SHIPPING_BDT ? 'আপনি ফ্রি ডেলিভারি পাচ্ছেন!' : `ফ্রি ডেলিভারির জন্য আরও ${formatUSD(FREE_SHIPPING_BDT - sub)} যোগ করুন।`
            }`
          : `Your bag has ${count} item(s) totaling ${formatUSD(sub)}. ${
              sub >= FREE_SHIPPING_BDT ? 'You qualify for complimentary delivery!' : `Add ${formatUSD(FREE_SHIPPING_BDT - sub)} more for free shipping.`
            }`
        : isBn
          ? 'আপনার ব্যাগ এখন খালি। যেকোনো প্রোডাক্ট থেকে "ব্যাগে যোগ করুন" চাপুন।'
          : 'Your bag is currently empty. Tap "Add to Bag" on any piece to start an order.',
      products: [],
    };
  }

  if (/(shipment|track|reach down|delay|courier|return|শিপমেন্ট|ডেলিভারি স্ট্যাটাস|বিলম্ব|রিটার্ন)/.test(q)) {
    const delayed = shipments.filter((s) => s.status === 'Reach Down');
    const active = shipments.filter((s) => s.status !== 'Delivered');
    return {
      text: isBn
        ? `মোট লাইভ শিপমেন্ট: ${shipments.length}টি (${active.length}টি চলমান, ${delayed.length}টি Reach Down অ্যালার্ট)। ${
            delayed[0] ? `জরুরি: ${delayed[0].id} (${delayed[0].jiraKey}) — ${delayed[0].note}` : 'কোনো বিলম্ব অ্যালার্ট নেই।'
          }\nডেলিভারির পর Live Shipments ট্যাব থেকে Buyer → Seller রিটার্ন পিকআপ চালু করতে পারবেন।`
        : `Live Shipments: ${shipments.length} total (${active.length} active, ${delayed.length} Reach Down alert). ${
            delayed[0] ? `Priority: ${delayed[0].id} (${delayed[0].jiraKey}) — ${delayed[0].note}` : 'No active delays.'
          }\nReverse Buyer → Seller return pickups can be initiated from the Live Shipments tab after delivery.`,
      products: [],
    };
  }

  if (/(jira|atlassian|forge|ticket|জিরা|টিকেট|অ্যাটলাসিয়ান)/.test(q)) {
    const open = jiraIssues.filter((j) => !['Resolved', 'Done', 'Closed'].includes(j.status));
    return {
      text: isBn
        ? `জিরা প্রজেক্ট STR-এ মোট ${jiraIssues.length}টি টিকিট আছে (${open.length}টি খোলা)। সর্বশেষ: ${jiraIssues[0]?.key} — ${jiraIssues[0]?.summary} (${jiraIssues[0]?.status})।`
        : `Jira project STR currently tracks ${jiraIssues.length} issue(s) (${open.length} open). Latest: ${jiraIssues[0]?.key} — ${jiraIssues[0]?.summary} [${jiraIssues[0]?.status}].`,
      products: [],
    };
  }

  if (/(delivery|shipping|fee|charge|district|ডেলিভারি|চার্জ|ভাড়া|জেলা)/.test(q)) {
    return {
      text: isBn
        ? `বাংলাদেশের ৬৪ জেলায় ডেলিভারি চার্জ:\n• ঢাকা মেট্রো: ${formatUSD(80)}\n• গাজীপুর, নারায়ণগঞ্জ ও আশেপাশে: ${formatUSD(120)}\n• সারা বাংলাদেশ (অন্যান্য জেলা): ${formatUSD(150)}\n• ${formatUSD(FREE_SHIPPING_BDT)} বা তার বেশি অর্ডারে সম্পূর্ণ ফ্রি!`
        : `64-District Bangladesh Delivery Rates:\n• Dhaka Metro: ${formatUSD(80)}\n• Greater Dhaka Suburbs (Gazipur/Narayanganj): ${formatUSD(120)}\n• Nationwide: ${formatUSD(150)}\n• Complimentary above ${formatUSD(FREE_SHIPPING_BDT)}.`,
      products: [],
    };
  }

  if (/(payment|bkash|nagad|ssl|cod|card|পেমেন্ট|বিকাশ|নগদ|ক্যাশ)/.test(q)) {
    return {
      text: isBn
        ? 'পেমেন্ট মাধ্যমসমূহ: ক্যাশ অন ডেলিভারি (COD), বিকাশ টোকেনাইজড চেকআউট, নগদ গেটওয়ে এবং SSLCommerz (ভিসা/মাস্টারকার্ড/রকেট)।'
        : 'Supported Payment Gateways: Cash on Delivery (COD across all 64 districts), bKash Tokenized Checkout, Nagad Remote Gateway, and SSLCommerz (Cards/Rocket).',
      products: [],
    };
  }

  if (/(try.?on|vton|couple|duo|ট্রাই-অন|কাপল|ডুও|একসাথে)/.test(q)) {
    const coupleRec = [products.find((p) => p.id === 'STR-002'), products.find((p) => p.id === 'STR-008')].filter(Boolean);
    return {
      text: isBn
        ? 'AI Virtual Try-On স্টুডিওতে আপনি একক (Solo) অথবা কাপল (Duo) লুক দেখতে পারবেন। নিজের ছবি আপলোড করুন (শুধু RAM-এ থাকে) এবং Before/After স্লাইডারে তুলনা করুন।'
        : 'Open AI Virtual Try-On to test garments in Solo or Duo/Couple mode with your own portrait (RAM-only privacy) and an interactive Before/After split slider.',
      products: coupleRec,
    };
  }

  if (/(2fa|otp|google|gmail|login|sign|সাইন ইন|লগইন|গুগল|জিমেইল)/.test(q)) {
    return {
      text: isBn
        ? 'সূত্র-এ কোনো ডেমো অ্যাকাউন্ট নেই। Continue with Google চাপলে ৩ ধাপে Gmail + Password + ৬-সংখ্যার 2FA ভেরিফিকেশন সম্পন্ন হয়। সব পাসওয়ার্ড SHA-256 হ্যাশ করা হয়।'
        : 'SUTRA enforces mandatory 2FA across Email, Create Account, Password Reset, and the 3-step Google/Gmail flow with SHA-256 password hashing.',
      products: [],
    };
  }

  if (/(price|dam|cost|stock|available|দাম|কত|স্টক|আছে)/.test(q) && lastProductIds?.length && !/(saree|panjabi|kurti|low|কম|সব)/.test(q)) {
    const refs = products.filter((p) => lastProductIds.includes(p.id));
    if (refs.length) {
      return {
        text: isBn ? `আগের পোশাকগুলোর লাইভ তথ্য:\n${fmtList(refs)}` : `Live details for your last viewed picks:\n${fmtList(refs)}`,
        products: refs,
      };
    }
  }

  if (/(cheap|lowest|affordable|কম দাম|সস্তা)/.test(q)) {
    const sorted = [...products].sort((a, b) => a.priceBDT - b.priceBDT).slice(0, 3);
    return {
      text: isBn ? `সবচেয়ে সাশ্রয়ী ৩টি পোশাক:\n${fmtList(sorted)}` : `Our 3 most accessible pieces:\n${fmtList(sorted)}`,
      products: sorted,
    };
  }
  if (/(expensive|luxury|premium|highest|দামি|বেশি দাম|সেরা)/.test(q)) {
    const sorted = [...products].sort((a, b) => b.priceBDT - a.priceBDT).slice(0, 3);
    return {
      text: isBn ? `আমাদের সেরা লাক্সারি ৩টি পোশাক:\n${fmtList(sorted)}` : `Our 3 flagship luxury couture pieces:\n${fmtList(sorted)}`,
      products: sorted,
    };
  }
  if (/(low stock|running out|কম স্টক|শেষ হয়ে)/.test(q)) {
    const low = products.filter((p) => p.stock <= 4);
    return {
      text: isBn ? `কম স্টকে থাকা পোশাকসমূহ (≤ ৪টি):\n${fmtList(low)}` : `Low-stock pieces (≤ 4 left):\n${fmtList(low)}`,
      products: low,
    };
  }

  const matches = products.filter((p) => {
    const hay = `${p.name} ${PRODUCT_BN[p.id]?.name || ''} ${p.category} ${p.occasion} ${p.color} ${p.fabric} ${p.origin} ${p.gender}`.toLowerCase();
    if (/(saree|sari|শাড়ি|শাড়ি|jamdani|জামদানি|katan|কাতান|muslin|মসলিন)/.test(q)) {
      if (/(jamdani|জামদানি)/.test(q)) return p.id === 'STR-001' || p.id === 'STR-003';
      if (/(katan|কাতান)/.test(q)) return p.id === 'STR-002';
      if (/(muslin|মসলিন)/.test(q)) return p.id === 'STR-001' || p.id === 'STR-003' || p.id === 'STR-010';
      return p.category === 'Saree';
    }
    if (/(panjabi|পাঞ্জাবি|men|পুরুষ|ছেলে)/.test(q)) return p.gender === 'men';
    if (/(kurti|কুর্তি)/.test(q)) return p.category === 'Kurti';
    if (/(bridal|wedding|biye|বিয়ে|ব্রাইডাল)/.test(q)) return p.occasion === 'Bridal';
    if (/(festive|eid|উৎসব|ঈদ)/.test(q)) return p.occasion === 'Festive';
    if (/(red|crimson|লাল)/.test(q)) return p.color.toLowerCase().includes('crimson');
    if (/(blue|indigo|midnight|নীল)/.test(q)) return /blue|indigo/i.test(p.color);
    if (/(green|emerald|সবুজ)/.test(q)) return /emerald/i.test(p.color);
    if (/(black|obsidian|কালো)/.test(q)) return /obsidian/i.test(p.color);
    if (/(white|ivory|সাদা|আইভরি)/.test(q)) return /ivory/i.test(p.color);
    if (/(purple|amethyst|বেগুনি)/.test(q)) return /amethyst/i.test(p.color);
    return hay.includes(q) && q.length >= 3;
  });

  if (matches.length) {
    return {
      text: isBn
        ? `আপনার প্রশ্নের সাথে মিল রেখে ${matches.length}টি পোশাক পাওয়া গেছে:\n${fmtList(matches.slice(0, 4))}`
        : `Here are ${matches.length} live-inventory match(es):\n${fmtList(matches.slice(0, 4))}`,
      products: matches.slice(0, 4),
    };
  }

  return {
    text: isBn
      ? 'সঠিক উত্তর দিতে পারার জন্য একটু নির্দিষ্ট করে জিজ্ঞেস করুন—যেমন: "$200 এর নিচে শাড়ি", "বিয়ে ও ব্রাইডাল কালেকশন", "পাঞ্জাবি", "কম স্টক", "ডেলিভারি চার্জ", বা "লাইভ শিপমেন্ট"।'
      : 'To give you an exact answer, try asking things like "saree under $200", "bridal pieces", "panjabi", "low stock", "delivery fees", "payment methods", or "live shipment status".',
    products: [],
  };
};

// ============================================================================
// 7. MAIN SUTRA APPLICATION
// ============================================================================

export default function App() {
  const [lang, setLang] = useState(() => loadStorage(STORAGE_KEYS.lang, 'en'));
  const [theme, setTheme] = useState(() => loadStorage(STORAGE_KEYS.theme, 'dark'));
  const [activeView, setActiveView] = useState('store');
  const [activeRole, setActiveRole] = useState('buyer');
  const [accounts, setAccounts] = useState(() => loadStorage(STORAGE_KEYS.accounts, []));
  const [currentUser, setCurrentUser] = useState(() => loadStorage(STORAGE_KEYS.session, null));

  const [products, setProducts] = useState(() => {
    const saved = loadStorage(STORAGE_KEYS.products, null);
    if (!Array.isArray(saved) || saved.length !== INITIAL_PRODUCTS.length) return INITIAL_PRODUCTS;
    return INITIAL_PRODUCTS.map((base) => {
      const prev = saved.find((s) => s.id === base.id);
      return prev && typeof prev.stock === 'number' ? { ...base, stock: prev.stock } : base;
    });
  });

  const [cart, setCart] = useState(() => loadStorage(STORAGE_KEYS.cart, []));
  const [wishlist, setWishlist] = useState(() => loadStorage(STORAGE_KEYS.wishlist, []));
  const [orders, setOrders] = useState(() => loadStorage(STORAGE_KEYS.orders, []));
  const [shipments, setShipments] = useState(() => loadStorage(STORAGE_KEYS.shipments, INITIAL_SHIPMENTS));
  const [jiraIssues, setJiraIssues] = useState(() => loadStorage(STORAGE_KEYS.jira, INITIAL_JIRA_ISSUES));
  const [auditFeed, setAuditFeed] = useState(() => loadStorage(STORAGE_KEYS.audit, INITIAL_AUDIT_FEED));

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [occasionFilter, setOccasionFilter] = useState('All');
  const [bagOpen, setBagOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedSize, setSelectedSize] = useState('');
  const [securityModalOpen, setSecurityModalOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const [checkoutDistrict, setCheckoutDistrict] = useState('Dhaka');
  const [checkoutAddress, setCheckoutAddress] = useState('');
  const [checkoutPhone, setCheckoutPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');

  const [authTab, setAuthTab] = useState('signin');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [authError, setAuthError] = useState('');

  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [googleStep, setGoogleStep] = useState(1);
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [googleRole, setGoogleRole] = useState('buyer');
  const [googlePassword, setGooglePassword] = useState('');
  const [googleError, setGoogleError] = useState('');

  const [pending2FA, setPending2FA] = useState(null);
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(0);
  const [otpBanner, setOtpBanner] = useState(null);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [vaultTick, setVaultTick] = useState(0);
  const otpRefs = useRef([]);

  const [tryOnMode, setTryOnMode] = useState('solo');
  const [tryOnEngine, setTryOnEngine] = useState('fashn');
  const [tryOnModelId, setTryOnModelId] = useState('mod-f1');
  const [tryOnPartnerId, setTryOnPartnerId] = useState('mod-m1');
  const [tryOnCustomPhoto, setTryOnCustomPhoto] = useState(null);
  const [tryOnCustomPartner, setTryOnCustomPartner] = useState(null);
  const [tryOnProductId, setTryOnProductId] = useState('STR-003');
  const [tryOnLoading, setTryOnLoading] = useState(false);
  const [tryOnProgress, setTryOnProgress] = useState(0);
  const [tryOnResult, setTryOnResult] = useState(null);
  const [splitPos, setSplitPos] = useState(50);

  const [newShipModalOpen, setNewShipModalOpen] = useState(false);
  const [newShipForm, setNewShipForm] = useState({
    productId: 'STR-001',
    originCity: 'Dhaka',
    destinationCity: 'Chattogram',
    recipientLabel: '',
    courier: 'SUTRA Express Courier',
  });
  const [reachDownShp, setReachDownShp] = useState(null);
  const [reachDownReason, setReachDownReason] = useState('Weather or highway delay at transit hub');
  const [returnShp, setReturnShp] = useState(null);
  const [returnReason, setReturnReason] = useState('Size exchange requested by patron');

  const [jiraMode, setJiraMode] = useState('simulation');
  const [jiraProxyUrl, setJiraProxyUrl] = useState(DEFAULT_VERCEL_API);
  const [atlassianEmail, setAtlassianEmail] = useState('');
  const [jiraProjectKey, setJiraProjectKey] = useState('STR');
  const [jiraStatusMsg, setJiraStatusMsg] = useState('');
  const [jiraSyncing, setJiraSyncing] = useState(false);
  const [showProxyCode, setShowProxyCode] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  const [stylistOpen, setStylistOpen] = useState(false);
  const [stylistInput, setStylistInput] = useState('');
  const [stylistMessages, setStylistMessages] = useState(() => [
    {
      id: 'msg-init',
      role: 'assistant',
      text: 'Welcome to SUTRA! Ask me about Jamdani sarees, budgets (like "$200"), live stock, 64-district delivery fees, payments, AI Try-On, or live shipments.',
      products: [],
    },
  ]);
  const [lastMentionedIds, setLastMentionedIds] = useState([]);
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [showGeminiInput, setShowGeminiInput] = useState(false);
  const [stylistBusy, setStylistBusy] = useState(false);
  const stylistEndRef = useRef(null);

  const t = COPY[lang] || COPY.en;
  const isDark = theme === 'dark';

  useEffect(() => saveStorage(STORAGE_KEYS.lang, lang), [lang]);
  useEffect(() => saveStorage(STORAGE_KEYS.theme, theme), [theme]);
  useEffect(() => saveStorage(STORAGE_KEYS.accounts, accounts), [accounts]);
  useEffect(() => saveStorage(STORAGE_KEYS.session, currentUser), [currentUser]);
  useEffect(() => saveStorage(STORAGE_KEYS.cart, cart), [cart]);
  useEffect(() => saveStorage(STORAGE_KEYS.wishlist, wishlist), [wishlist]);
  useEffect(() => saveStorage(STORAGE_KEYS.orders, orders), [orders]);
  useEffect(() => saveStorage(STORAGE_KEYS.shipments, shipments), [shipments]);
  useEffect(() => saveStorage(STORAGE_KEYS.jira, jiraIssues), [jiraIssues]);
  useEffect(() => saveStorage(STORAGE_KEYS.audit, auditFeed), [auditFeed]);
  useEffect(() => saveStorage(STORAGE_KEYS.products, products), [products]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEYS.shipments && e.newValue) {
        try {
          setShipments(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
      if (e.key === STORAGE_KEYS.jira && e.newValue) {
        try {
          setJiraIssues(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
      if (e.key === STORAGE_KEYS.audit && e.newValue) {
        try {
          setAuditFeed(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (otpSecondsLeft <= 0) return undefined;
    const timer = setInterval(() => {
      setOtpSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpSecondsLeft]);

  useEffect(() => {
    if (!securityModalOpen) return undefined;
    const id = setInterval(() => setVaultTick((v) => v + 1), 1000);
    return () => clearInterval(id);
  }, [securityModalOpen]);

  useEffect(() => {
    stylistEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [stylistMessages, stylistOpen]);

  const addToast = (message, tone = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  };

  const copyText = (text, label) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(label);
    addToast(lang === 'bn' ? 'কপি করা হয়েছে!' : 'Copied to clipboard!', 'success');
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const start2FA = ({ purpose, email, name, role, passwordHash, isGoogle = false }) => {
    const code = generateOtpCode();
    setPending2FA({ purpose, email, name, role, passwordHash, isGoogle, code });
    setOtpDigits(['', '', '', '', '', '']);
    setOtpSecondsLeft(30);
    setOtpBanner({ email, code });
    setAuthError('');
    setGoogleError('');
    if (!isGoogle) setOtpModalOpen(true);
    setTimeout(() => otpRefs.current[0]?.focus(), 80);
  };

  const openGoogleAuthModal = () => {
    setGoogleStep(1);
    setGoogleEmail('');
    setGoogleName('');
    setGoogleRole('buyer');
    setGooglePassword('');
    setGoogleError('');
    setOtpDigits(['', '', '', '', '', '']);
    setGoogleModalOpen(true);
  };

  const handleGoogleStep1 = (e) => {
    e.preventDefault();
    const em = googleEmail.trim().toLowerCase();
    if (!em || !em.includes('@')) {
      setGoogleError(lang === 'bn' ? 'সঠিক Gmail বা ইমেইল ঠিকানা লিখুন।' : 'Please enter a valid Gmail or email address.');
      return;
    }
    setGoogleError('');
    setGoogleStep(2);
  };

  const handleGoogleStep2 = async (e) => {
    e.preventDefault();
    if (googlePassword.length < 6) {
      setGoogleError(lang === 'bn' ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' : 'Password must be at least 6 characters.');
      return;
    }
    const em = googleEmail.trim().toLowerCase();
    const hash = await sha256Hex(googlePassword);
    const existing = accounts.find((a) => a.email === em);
    if (existing && existing.passwordHash !== hash) {
      setGoogleError(lang === 'bn' ? 'পাসওয়ার্ড মিলেনি। আবার চেষ্টা করুন।' : 'Incorrect password for this account.');
      return;
    }
    const displayName = googleName.trim() || existing?.name || em.split('@')[0];
    start2FA({
      purpose: 'google',
      email: em,
      name: displayName,
      role: existing?.role || googleRole,
      passwordHash: hash,
      isGoogle: true,
    });
    setGoogleStep(3);
  };

  const handleEmailSignIn = async (e) => {
    e.preventDefault();
    const em = authEmail.trim().toLowerCase();
    if (!em || !authPassword) {
      setAuthError(lang === 'bn' ? 'ইমেইল এবং পাসওয়ার্ড দিন।' : 'Enter both email and password.');
      return;
    }
    const hash = await sha256Hex(authPassword);
    const existing = accounts.find((a) => a.email === em);
    if (!existing) {
      setAuthError(
        lang === 'bn'
          ? 'এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি। প্রথমে Create one চাপুন।'
          : 'No account found for this email. Click "Create one" to register.'
      );
      return;
    }
    if (existing.passwordHash !== hash) {
      setAuthError(lang === 'bn' ? 'ভুল পাসওয়ার্ড।' : 'Incorrect password.');
      return;
    }
    start2FA({
      purpose: 'signin',
      email: existing.email,
      name: existing.name,
      role: existing.role || 'buyer',
      passwordHash: hash,
      isGoogle: false,
    });
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    const em = authEmail.trim().toLowerCase();
    if (!authName.trim() || !em.includes('@') || authPassword.length < 8) {
      setAuthError(
        lang === 'bn'
          ? 'পূর্ণ নাম, সঠিক ইমেইল এবং কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন।'
          : 'Provide your full name, a valid email, and an 8+ character password.'
      );
      return;
    }
    if (accounts.some((a) => a.email === em)) {
      setAuthError(lang === 'bn' ? 'এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট খোলা হয়েছে।' : 'An account already exists with this email.');
      return;
    }
    const hash = await sha256Hex(authPassword);
    start2FA({
      purpose: 'signup',
      email: em,
      name: authName.trim(),
      role: 'buyer',
      passwordHash: hash,
      isGoogle: false,
    });
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    const em = authEmail.trim().toLowerCase();
    const existing = accounts.find((a) => a.email === em);
    if (!existing || authPassword.length < 8) {
      setAuthError(
        lang === 'bn'
          ? 'নিবন্ধিত ইমেইল এবং কমপক্ষে ৮ অক্ষরের নতুন পাসওয়ার্ড দিন।'
          : 'Enter a registered email and a new password (8+ characters).'
      );
      return;
    }
    const hash = await sha256Hex(authPassword);
    start2FA({
      purpose: 'forgot',
      email: em,
      name: existing.name,
      role: existing.role || 'buyer',
      passwordHash: hash,
      isGoogle: false,
    });
  };

  const handleVerifyAuthOtp = () => {
    if (!pending2FA) return;
    const entered = otpDigits.join('');
    if (entered !== pending2FA.code) {
      const msg = lang === 'bn' ? '৬-সংখ্যার কোডটি সঠিক নয়। উপরের ব্যানার দেখুন।' : 'Invalid 6-digit code. Check the delivery banner.';
      if (pending2FA.isGoogle) setGoogleError(msg);
      else setAuthError(msg);
      return;
    }

    let userRecord = accounts.find((a) => a.email === pending2FA.email);
    if (pending2FA.purpose === 'forgot' && userRecord) {
      const updated = accounts.map((a) =>
        a.email === pending2FA.email ? { ...a, passwordHash: pending2FA.passwordHash } : a
      );
      setAccounts(updated);
      userRecord = { ...userRecord, passwordHash: pending2FA.passwordHash };
    } else if (!userRecord) {
      userRecord = {
        email: pending2FA.email,
        name: pending2FA.name,
        role: pending2FA.role || 'buyer',
        passwordHash: pending2FA.passwordHash,
        totpSecret: generateBase32Secret(),
        provider: pending2FA.isGoogle ? 'google' : 'email',
        createdAt: new Date().toISOString(),
      };
      setAccounts((prev) => [...prev, userRecord]);
    }

    setCurrentUser({
      email: userRecord.email,
      name: userRecord.name,
      role: userRecord.role,
      totpSecret: userRecord.totpSecret || generateBase32Secret(),
      provider: userRecord.provider,
    });
    setActiveRole(userRecord.role || 'buyer');
    setPending2FA(null);
    setOtpBanner(null);
    setOtpModalOpen(false);
    setGoogleModalOpen(false);
    setAuthError('');
    setGoogleError('');
    setAuthPassword('');
    setGooglePassword('');
    setActiveView('store');
    addToast(lang === 'bn' ? `স্বাগতম, ${userRecord.name}! 2FA যাচাই সম্পন্ন হয়েছে।` : `Welcome, ${userRecord.name}! 2FA verified.`, 'success');
  };

  const handleResendOtp = () => {
    if (!pending2FA) return;
    const code = generateOtpCode();
    setPending2FA((p) => ({ ...p, code }));
    setOtpDigits(['', '', '', '', '', '']);
    setOtpSecondsLeft(30);
    setOtpBanner({ email: pending2FA.email, code });
    addToast(lang === 'bn' ? 'নতুন 2FA কোড পাঠানো হয়েছে।' : 'New 2FA code dispatched.', 'info');
  };

  const handleOtpDigitChange = (idx, value) => {
    const clean = value.replace(/\D/g, '').slice(-1);
    setOtpDigits((prev) => {
      const next = [...prev];
      next[idx] = clean;
      return next;
    });
    if (clean && idx < 5) otpRefs.current[idx + 1]?.focus();
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const arr = pasted.padEnd(6, '').split('').slice(0, 6);
    setOtpDigits(arr);
    otpRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleSignOut = (goToAuth = false) => {
    const wasSignedIn = Boolean(currentUser);
    setCurrentUser(null);
    setActiveRole('buyer');
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
    setSecurityModalOpen(false);
    setOtpBanner(null);
    setPending2FA(null);
    setAuthPassword('');
    setGooglePassword('');
    setAuthTab('signin');
    setAuthError('');
    setActiveView(goToAuth === true ? 'auth' : 'store');
    addToast(
      wasSignedIn
        ? t.signedOutToast
        : lang === 'bn'
          ? 'আপনি সাইন আউট অবস্থায় আছেন — নতুন করে সাইন ইন করুন।'
          : 'You are signed out — ready to sign in.',
      'info'
    );
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (occasionFilter !== 'All' && p.occasion !== occasionFilter) return false;
      if (searchQuery.trim()) {
        const hay = `${p.id} ${p.name} ${PRODUCT_BN[p.id]?.name || ''} ${p.category} ${p.fabric} ${p.origin} ${p.color}`.toLowerCase();
        if (!hay.includes(searchQuery.trim().toLowerCase())) return false;
      }
      return true;
    });
  }, [products, categoryFilter, occasionFilter, searchQuery]);

  const toggleWishlist = (productId) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      addToast(exists ? t.wishlistRemoved : t.wishlistSaved, 'info');
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const addToCart = (product, size) => {
    if (product.stock <= 0) {
      addToast(t.outOfStock, 'rose');
      return;
    }
    const chosenSize = size || product.sizes?.[0] || 'Standard';
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id && i.size === chosenSize);
      if (existing) {
        return prev.map((i) =>
          i.id === product.id && i.size === chosenSize ? { ...i, qty: Math.min(i.qty + 1, product.stock) } : i
        );
      }
      return [...prev, { id: product.id, size: chosenSize, qty: 1 }];
    });
    addToast(t.addedToBag, 'success');
  };

  const updateCartQty = (id, size, delta) => {
    const prod = products.find((p) => p.id === id);
    const maxQty = prod?.stock || 1;
    setCart((prev) =>
      prev
        .map((i) => (i.id === id && i.size === size ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
        .map((i) => ({ ...i, qty: Math.min(i.qty, maxQty) }))
    );
  };

  const removeFromCart = (id, size) => {
    setCart((prev) => prev.filter((i) => !(i.id === id && i.size === size)));
  };

  const cartSubtotalBDT = useMemo(
    () =>
      cart.reduce((sum, item) => {
        const p = products.find((prod) => prod.id === item.id);
        return sum + (p ? p.priceBDT * item.qty : 0);
      }, 0),
    [cart, products]
  );

  const deliveryFeeBDT = cart.length ? getDeliveryFeeBDT(checkoutDistrict, cartSubtotalBDT) : 0;
  const cartTotalBDT = cartSubtotalBDT + deliveryFeeBDT;
  const cartItemCount = cart.reduce((s, i) => s + i.qty, 0);

  const pushAudit = (actor, message, tone = 'violet') => {
    setAuditFeed((prev) => [
      { id: `AUD-${Date.now()}`, actor, message, ts: 'Just now', tone },
      ...prev.slice(0, 19),
    ]);
  };

  const syncLiveJiraIssues = async () => {
    if (jiraMode !== 'proxy') {
      setJiraStatusMsg(
        lang === 'bn'
          ? 'লোকাল সিমুলেশন সক্রিয় আছে। আসল Jira ডেটা আনতে Vercel Proxy মোডে যান।'
          : 'Local Ops Simulation active. Switch to Vercel Proxy mode to fetch live Jira Cloud issues.'
      );
      return;
    }
    setJiraSyncing(true);
    setJiraStatusMsg('');
    try {
      const res = await fetch(`${jiraProxyUrl}?projectKey=${encodeURIComponent(jiraProjectKey)}`, { method: 'GET' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data?.error?.message || data?.error || `HTTP ${res.status}`);
      }
      const mapped = (data.issues || []).map((iss) => ({
        key: iss.key,
        summary: iss.fields?.summary || 'Untitled issue',
        status: iss.fields?.status?.name || 'To Do',
        priority: iss.fields?.priority?.name || 'Medium',
        type: iss.fields?.issuetype?.name || 'Task',
        updatedAt: 'Synced live',
      }));
      if (mapped.length) setJiraIssues(mapped);
      setJiraStatusMsg(`Live Connected (${mapped.length} issue(s) synced from ${jiraProjectKey})`);
      pushAudit('Admin', `Synced ${mapped.length} live issue(s) from Jira project ${jiraProjectKey}.`, 'gold');
    } catch (err) {
      setJiraStatusMsg(`Proxy Error: ${err?.message || 'Unable to reach /api/atlassian'}`);
    } finally {
      setJiraSyncing(false);
    }
  };

  const pushJiraAndAudit = async ({ summary, description, priority = 'Medium', labels = ['sutra-ops'], type = 'Task', actor = 'System' }) => {
    const tempKey = `${jiraProjectKey}-${Math.floor(110 + Math.random() * 880)}`;
    const newIssue = { key: tempKey, summary, status: 'To Do', priority, type, updatedAt: 'Just now' };
    setJiraIssues((prev) => [newIssue, ...prev]);
    pushAudit(actor, `${summary} → Jira ${tempKey}`, priority === 'High' ? 'rose' : 'violet');

    if (jiraMode === 'proxy') {
      try {
        const res = await fetch(jiraProxyUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ summary, description, priority, labels, projectKey: jiraProjectKey }),
        });
        const data = await res.json();
        const realKey = data?.issue?.key;
        if (res.ok && realKey) {
          setJiraIssues((prev) => prev.map((j) => (j.key === tempKey ? { ...j, key: realKey, updatedAt: 'Live Created' } : j)));
          setJiraStatusMsg(`Created live Jira issue ${realKey}`);
          return realKey;
        }
        setJiraStatusMsg(`POST warning: ${data?.error || res.status}`);
      } catch (err) {
        setJiraStatusMsg(`POST error: ${err?.message}`);
      }
    }
    return tempKey;
  };

  const cycleJiraStatus = async (issueKey) => {
    const cycle = ['To Do', 'In Progress', 'Resolved'];
    const current = jiraIssues.find((j) => j.key === issueKey);
    if (!current) return;
    const prevStatus = current.status;
    const nextStatus = cycle[(cycle.indexOf(prevStatus) + 1) % cycle.length];

    setJiraIssues((prev) => prev.map((j) => (j.key === issueKey ? { ...j, status: nextStatus, updatedAt: 'Just now' } : j)));
    pushAudit(activeRole, `Transitioned ${issueKey}: ${prevStatus} → ${nextStatus}`, 'gold');

    if (jiraMode === 'proxy') {
      try {
        const res = await fetch(jiraProxyUrl, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ issueKey, targetStatus: nextStatus }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setJiraStatusMsg(`Transitioned ${issueKey} → ${nextStatus}`);
      } catch (err) {
        setJiraIssues((prev) => prev.map((j) => (j.key === issueKey ? { ...j, status: prevStatus } : j)));
        setJiraStatusMsg(`Transition rollback on ${issueKey}: ${err?.message}`);
      }
    }
  };

  const adjustInventory = (productId, delta) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;
    const nextStock = Math.max(0, target.stock + delta);
    setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, stock: nextStock } : p)));
    pushAudit(activeRole, `Inventory ${productId}: ${target.stock} → ${nextStock}`, 'violet');
    if (nextStock <= 2 && target.stock > 2) {
      pushJiraAndAudit({
        summary: `Low Stock Alert: ${productId} ${target.name} (${nextStock} left)`,
        description: `Inventory crossed critical threshold for ${target.name}.`,
        priority: 'High',
        labels: ['sutra-inventory', 'low-stock'],
        type: 'Alert',
        actor: activeRole,
      });
    }
  };

  const handlePlaceOrder = (e) => {
    e.preventDefault();
    if (!cart.length) return;
    if (!checkoutAddress.trim() || !checkoutPhone.trim()) {
      addToast(lang === 'bn' ? 'ঠিকানা ও মোবাইল নম্বর দিন।' : 'Enter delivery address and phone number.', 'rose');
      return;
    }

    const firstProd = products.find((p) => p.id === cart[0].id);
    const orderId = `ORD-${Math.floor(9000 + Math.random() * 999)}`;
    const shipId = `SHP-${Math.floor(2100 + Math.random() * 899)}`;

    setProducts((prev) =>
      prev.map((p) => {
        const ordered = cart.filter((c) => c.id === p.id).reduce((s, c) => s + c.qty, 0);
        return ordered ? { ...p, stock: Math.max(0, p.stock - ordered) } : p;
      })
    );

    const newOrder = {
      id: orderId,
      items: cart,
      totalBDT: cartTotalBDT,
      district: checkoutDistrict,
      paymentMethod,
      createdAt: new Date().toLocaleString(),
    };
    setOrders((prev) => [newOrder, ...prev]);

    const newShipment = {
      id: shipId,
      orderRef: orderId,
      productId: firstProd?.id || 'STR-001',
      productName: firstProd?.name || 'SUTRA Couture',
      direction: 'Seller → Buyer',
      originCity: 'Dhaka',
      destinationCity: checkoutDistrict,
      recipientLabel: currentUser?.name || 'Online Patron',
      courier: checkoutDistrict === 'Dhaka' ? 'SUTRA Express Courier' : 'RedX Priority Air',
      stageIndex: 0,
      status: 'In Transit',
      jiraKey: `${jiraProjectKey}-NEW`,
      note: `Payment via ${paymentMethod}. Order confirmed to ${checkoutAddress}.`,
      updatedAt: 'Just now',
      milestones: STAGE_LABELS.map((stage, idx) => ({
        stage,
        done: idx === 0,
        ts: idx === 0 ? 'Just now' : 'Pending',
      })),
    };
    setShipments((prev) => [newShipment, ...prev]);

    pushJiraAndAudit({
      summary: `New Order ${orderId} (${shipId}) — Dhaka → ${checkoutDistrict} via ${paymentMethod}`,
      description: `Total ${formatUSD(cartTotalBDT)} · ${firstProd?.name || ''}`,
      priority: 'Medium',
      labels: ['sutra-order', 'shipment'],
      actor: 'Buyer',
    });

    setCart([]);
    setCheckoutAddress('');
    setCheckoutPhone('');
    setBagOpen(false);
    setActiveView('shipments');
    addToast(t.orderSuccess, 'success');
  };

  const handleCreateShipment = (e) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === newShipForm.productId) || products[0];
    const shipId = `SHP-${Math.floor(2200 + Math.random() * 799)}`;
    const isReverse = activeRole === 'buyer';
    const created = {
      id: shipId,
      orderRef: `ORD-${Math.floor(9100 + Math.random() * 899)}`,
      productId: prod.id,
      productName: prod.name,
      direction: isReverse ? 'Buyer → Seller' : 'Seller → Buyer',
      originCity: newShipForm.originCity,
      destinationCity: newShipForm.destinationCity,
      recipientLabel: newShipForm.recipientLabel.trim() || (isReverse ? 'Dhaka Atelier' : 'Regional Patron'),
      courier: newShipForm.courier,
      stageIndex: 0,
      status: isReverse ? 'Return Pickup' : 'In Transit',
      jiraKey: `${jiraProjectKey}-SHP`,
      note: `Created by ${activeRole.toUpperCase()} for ${prod.name}.`,
      updatedAt: 'Just now',
      milestones: STAGE_LABELS.map((stage, idx) => ({
        stage,
        done: idx === 0,
        ts: idx === 0 ? 'Just now' : 'Pending',
      })),
    };
    setShipments((prev) => [created, ...prev]);
    pushJiraAndAudit({
      summary: `Shipment ${shipId} created (${created.direction}: ${created.originCity} → ${created.destinationCity})`,
      description: created.note,
      priority: 'Medium',
      labels: ['sutra-shipment'],
      actor: activeRole,
    });
    setNewShipModalOpen(false);
    setNewShipForm((f) => ({ ...f, recipientLabel: '' }));
    addToast(lang === 'bn' ? `শিপমেন্ট ${shipId} তৈরি হয়েছে।` : `Shipment ${shipId} created.`, 'success');
  };

  const advanceShipmentStage = (shpId) => {
    setShipments((prev) =>
      prev.map((s) => {
        if (s.id !== shpId) return s;
        const nextIdx = Math.min(STAGE_LABELS.length - 1, s.stageIndex + 1);
        const done = nextIdx === STAGE_LABELS.length - 1;
        return {
          ...s,
          stageIndex: nextIdx,
          status: done ? 'Delivered' : s.status === 'Return Pickup' ? 'Return Pickup' : 'In Transit',
          updatedAt: 'Just now',
          milestones: s.milestones.map((m, idx) => ({
            ...m,
            done: idx <= nextIdx,
            ts: idx === nextIdx ? 'Just now' : m.ts,
          })),
        };
      })
    );
    pushAudit(activeRole, `Advanced shipment ${shpId} to next lifecycle stage.`, 'violet');
    addToast(lang === 'bn' ? 'শিপমেন্ট ধাপ আপডেট হয়েছে।' : 'Shipment stage updated.', 'success');
  };

  const submitReachDown = (e) => {
    e.preventDefault();
    if (!reachDownShp) return;
    setShipments((prev) =>
      prev.map((s) =>
        s.id === reachDownShp.id ? { ...s, status: 'Reach Down', note: reachDownReason, updatedAt: 'Just now' } : s
      )
    );
    pushJiraAndAudit({
      summary: `Reach Down Alert: ${reachDownShp.id} (${reachDownShp.originCity} → ${reachDownShp.destinationCity})`,
      description: reachDownReason,
      priority: 'High',
      labels: ['sutra-shipment', 'reach-down'],
      type: 'Incident',
      actor: activeRole,
    });
    setReachDownShp(null);
    addToast(lang === 'bn' ? 'Reach Down অ্যালার্ট জিরা ও সব রোলে পাঠানো হয়েছে।' : 'Reach Down alert synced to all roles & Jira.', 'rose');
  };

  const submitReturnPickup = (e) => {
    e.preventDefault();
    if (!returnShp) return;
    const revId = `RET-${Math.floor(3000 + Math.random() * 899)}`;
    const rev = {
      ...returnShp,
      id: revId,
      direction: 'Buyer → Seller',
      originCity: returnShp.destinationCity,
      destinationCity: returnShp.originCity,
      status: 'Return Pickup',
      stageIndex: 1,
      note: `Reverse logistics: ${returnReason}`,
      updatedAt: 'Just now',
      milestones: STAGE_LABELS.map((stage, idx) => ({
        stage,
        done: idx <= 1,
        ts: idx <= 1 ? 'Just now' : 'Pending',
      })),
    };
    setShipments((prev) => [rev, ...prev]);
    pushJiraAndAudit({
      summary: `Buyer → Seller Return ${revId} for ${returnShp.orderRef}`,
      description: returnReason,
      priority: 'High',
      labels: ['sutra-return', 'reverse-logistics'],
      type: 'Task',
      actor: 'Buyer',
    });
    setReturnShp(null);
    addToast(lang === 'bn' ? `রিটার্ন পিকআপ ${revId} চালু হয়েছে।` : `Return pickup ${revId} initiated.`, 'success');
  };

  const handleTryOnUpload = (e, target = 'primary') => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (target === 'partner') setTryOnCustomPartner(String(reader.result));
      else setTryOnCustomPhoto(String(reader.result));
    };
    reader.readAsDataURL(file);
  };

  const runTryOn = async () => {
    const prod = products.find((p) => p.id === tryOnProductId) || products[0];
    const preset = STUDIO_MODEL_PRESETS.find((m) => m.id === tryOnModelId) || STUDIO_MODEL_PRESETS[0];
    const partner = STUDIO_MODEL_PRESETS.find((m) => m.id === tryOnPartnerId) || STUDIO_MODEL_PRESETS[3];

    setTryOnLoading(true);
    setTryOnProgress(18);
    setTimeout(() => setTryOnProgress(54), 380);
    setTimeout(() => setTryOnProgress(84), 760);

    const composite = await renderTryOnComposite({
      mode: tryOnMode,
      modelUrl: tryOnCustomPhoto || preset.url,
      partnerUrl: tryOnCustomPartner || partner.url,
      product: prod,
    });

    setTimeout(() => {
      setTryOnProgress(100);
      setTryOnLoading(false);
      setTryOnResult({
        imageUrl: composite || prod.image,
        beforeUrl: tryOnCustomPhoto || preset.url,
        beforeFallback: preset.fallbackUrl,
        fitScore: tryOnMode === 'duo' ? 96 : 94,
        engine: tryOnEngine === 'fashn' ? 'FASHN AI tryon-v1.6' : 'Replicate IDM-VTON',
        verdictEn:
          tryOnMode === 'duo'
            ? `Strong colour harmony between ${prod.name} and partner silhouette—ideal for Dhaka wedding receptions.`
            : `${prod.name} drapes cleanly along the shoulder line with balanced contrast against the portrait lighting.`,
        verdictBn:
          tryOnMode === 'duo'
            ? `${PRODUCT_BN[prod.id]?.name || prod.name}-এর সাথে সঙ্গীর পোশাকের রঙের সমন্বয় দারুণ—বিয়ের অনুষ্ঠানের জন্য আদর্শ।`
            : `${PRODUCT_BN[prod.id]?.name || prod.name} আপনার পোর্ট্রেট আলোর সাথে চমৎকারভাবে মানিয়ে গেছে।`,
      });
      setSplitPos(50);
      addToast(lang === 'bn' ? 'AI ট্রাই-অন প্রিভিউ প্রস্তুত!' : 'AI Try-On preview synthesized!', 'success');
    }, 1050);
  };

  const handleStylistSend = async (customText) => {
    const q = (customText ?? stylistInput).trim();
    if (!q || stylistBusy) return;
    setStylistInput('');
    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: q, products: [] };
    setStylistMessages((prev) => [...prev, userMsg]);
    setStylistBusy(true);

    const localResult = runSutraNlu({
      query: q,
      products,
      cart,
      shipments,
      jiraIssues,
      lang,
      lastProductIds: lastMentionedIds,
    });

    let finalText = localResult.text;
    if (geminiApiKey.trim()) {
      try {
        const invContext = products
          .map((p) => `${p.id}: ${p.name} | ${p.category} | ${formatUSD(p.priceBDT)} | stock ${p.stock}`)
          .join('\n');
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
            geminiApiKey.trim()
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `You are SUTRA AI Stylist (respond concisely in ${lang === 'bn' ? 'Bangla' : 'English'}). Ground strictly on:\n${invContext}\nDelivery: Dhaka $0.67, Suburbs $1.00, Nationwide $1.25, Free >= $125.00.\nUser: ${q}`,
                    },
                  ],
                },
              ],
            }),
          }
        );
        const data = await res.json();
        const textOut = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (res.ok && textOut) finalText = textOut.trim();
      } catch {
        // Fallback smoothly to deterministic live-inventory NLU
      }
    }

    if (localResult.products.length) {
      setLastMentionedIds(localResult.products.map((p) => p.id));
    }

    setStylistMessages((prev) => [
      ...prev,
      { id: `a-${Date.now()}`, role: 'assistant', text: finalText, products: localResult.products },
    ]);
    setStylistBusy(false);
  };

  const activeModelPreset = STUDIO_MODEL_PRESETS.find((m) => m.id === tryOnModelId) || STUDIO_MODEL_PRESETS[0];
  const activePartnerPreset = STUDIO_MODEL_PRESETS.find((m) => m.id === tryOnPartnerId) || STUDIO_MODEL_PRESETS[3];
  const activeTryOnProduct = products.find((p) => p.id === tryOnProductId) || products[0];

  const vaultCode = useMemo(() => {
    const step = Math.floor(Date.now() / 30000);
    const seed = (currentUser?.totpSecret || 'SUTRA').split('').reduce((acc, c) => acc + c.charCodeAt(0), step);
    return String(((seed * 2654435761) >>> 0) % 900000 + 100000);
  }, [currentUser?.totpSecret, vaultTick]);

  const shellClass = isDark
    ? 'bg-[#08060D] text-[#FAF7F2]'
    : 'bg-[#F8F3EC] text-[#1A1224]';
  const cardSurface = isDark
    ? 'bg-[#140D20]/90 border-white/10 text-[#FAF7F2]'
    : 'bg-white border-[#E4D7C5] text-[#1A1224] shadow-sm';
  const subtleText = isDark ? 'text-[#A79CB8]' : 'text-[#675A75]';
  const pwStrength = getPasswordStrength(authPassword);

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors duration-300 ${shellClass}`}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
        .sutra-serif { font-family: 'Cormorant Garamond', Georgia, serif; }
        .sutra-motif {
          background-image: radial-gradient(rgba(229,185,111,0.09) 1px, transparent 1px);
          background-size: 28px 28px;
        }
      `}</style>

      <div className="bg-[#0A0612] text-[#E5B96F] text-[11px] sm:text-xs font-medium py-2 px-4 text-center border-b border-white/5">
        {t.announcement}
      </div>

      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md overflow-x-clip transition-colors ${
          isDark ? 'bg-[#0D0817]/90 border-white/10' : 'bg-[#F8F3EC]/92 border-[#E4D7C5]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 h-[4.5rem] flex items-center justify-between gap-1.5 sm:gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setActiveView('store')}
            className="flex items-center gap-2 sm:gap-2.5 text-left shrink-0"
          >
            <BrandMonogram />
            <div>
              <div className={`text-base sm:text-xl font-semibold tracking-[0.2em] sm:tracking-[0.26em] leading-none ${lang === 'en' ? 'sutra-serif' : ''}`}>
                {t.brandWordmark}
              </div>
              <div className="hidden sm:block text-[10px] tracking-[0.22em] text-[#E5B96F] font-semibold mt-0.5">
                {t.brandSub}
              </div>
            </div>
          </button>

          <nav className="hidden lg:flex items-center gap-1 text-xs font-semibold">
            {[
              { id: 'store', label: t.menuStore },
              { id: 'tryon', label: t.menuTryOn },
              { id: 'shipments', label: t.menuShipments },
              { id: 'atlassian', label: t.menuAtlassian },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`px-3.5 py-2 rounded-full transition ${
                  activeView === item.id
                    ? 'bg-[#7C3AED]/20 text-[#E5B96F] border border-[#E5B96F]/40'
                    : isDark
                      ? 'text-[#C8BED8] hover:text-white hover:bg-white/5'
                      : 'text-[#493D56] hover:text-[#1A1224] hover:bg-black/5'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              title="Search"
              className={`hidden sm:inline-flex p-2 rounded-full transition ${isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}
            >
              <Search className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <button
              type="button"
              onClick={() => setActiveView('tryon')}
              title={t.menuTryOn}
              className="hidden sm:inline-flex p-2 rounded-full bg-[#7C3AED]/25 border border-[#7C3AED]/60 text-[#D8B4FE] hover:bg-[#7C3AED]/40 transition"
            >
              <Sparkles className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setLang((l) => (l === 'en' ? 'bn' : 'en'))}
              className={`px-2 sm:px-2.5 py-1 rounded-full border text-[10px] sm:text-[11px] font-semibold whitespace-nowrap shrink-0 transition ${
                isDark
                  ? 'border-[#E5B96F]/45 text-[#E5B96F] hover:bg-[#E5B96F]/15'
                  : 'border-[#9B7131]/50 text-[#7A551F] hover:bg-[#E5B96F]/20'
              }`}
            >
              {lang === 'en' ? 'বাংলা' : 'EN'}
            </button>

            <button
              type="button"
              onClick={() => setTheme((th) => (th === 'dark' ? 'light' : 'dark'))}
              title={isDark ? t.lightMode : t.darkMode}
              className={`hidden md:inline-flex p-2 rounded-full transition ${isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}
            >
              {isDark ? <Sun className="w-4 h-4 text-[#E5B96F]" /> : <Moon className="w-4 h-4 text-[#5B21B6]" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveView('store');
                addToast(
                  lang === 'bn' ? `উইশলিস্টে ${wishlist.length}টি পোশাক আছে।` : `${wishlist.length} piece(s) in your wishlist.`,
                  'info'
                );
              }}
              className={`hidden sm:inline-flex relative p-2 rounded-full transition ${isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}
              title="Wishlist"
            >
              <Heart className={`w-4 h-4 sm:w-5 sm:h-5 ${wishlist.length ? 'text-[#E5B96F]' : ''}`} />
              {wishlist.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#E5B96F] text-[#140D1B] text-[10px] font-bold flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className={`relative p-1.5 sm:p-2 rounded-full shrink-0 transition ${isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}
              title={t.bagTitle}
            >
              <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
              {cartItemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#7C3AED] text-white text-[10px] font-bold flex items-center justify-center">
                  {cartItemCount}
                </span>
              )}
            </button>

            {!currentUser ? (
              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('signin');
                    setAuthError('');
                    setActiveView('auth');
                  }}
                  className="px-2.5 sm:px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#E5B96F] to-[#D4A24E] text-[#140D1B] text-[10px] sm:text-xs font-bold shadow-[0_0_16px_rgba(229,185,111,0.3)] hover:brightness-110 transition whitespace-nowrap"
                >
                  {t.signIn}
                </button>
                <button
                  type="button"
                  onClick={() => handleSignOut(true)}
                  title={t.signOut}
                  className={`inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-full border text-[10px] sm:text-xs font-semibold transition whitespace-nowrap ${
                    isDark
                      ? 'border-rose-500/45 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200'
                      : 'border-rose-400/60 bg-rose-50 hover:bg-rose-100 text-rose-700'
                  }`}
                >
                  <LogOut className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span>{t.signOut}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((o) => !o)}
                    className={`flex items-center gap-1.5 pl-1.5 pr-2 sm:pl-2 sm:pr-3 py-1 rounded-full border text-xs font-medium ${
                      isDark ? 'bg-white/10 border-[#E5B96F]/40 text-white' : 'bg-white border-[#C8B296] text-[#1A1224]'
                    }`}
                  >
                    <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#E5B96F] text-[#140D1B] font-bold flex items-center justify-center uppercase shrink-0">
                      {currentUser.name?.[0] || 'U'}
                    </span>
                    <span className="hidden md:inline max-w-[90px] truncate">{currentUser.name}</span>
                    <ChevronDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 opacity-70 shrink-0" />
                  </button>
                  {userMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} aria-hidden="true" />
                      <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-[#160F24] border border-white/15 shadow-2xl p-3 space-y-2 z-50 text-xs text-white">
                        <div className="pb-2 border-b border-white/10">
                          <p className="font-semibold text-white truncate">{currentUser.name}</p>
                          <p className="text-[11px] text-[#9F96B0] truncate">{currentUser.email}</p>
                          <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold">
                            <ShieldCheck className="w-3 h-3" /> {t.twoFaProtected} ({localizeText(ROLE_BN, activeRole, lang)})
                          </span>
                        </div>
                        <div className="space-y-1">
                          <p className="text-[10px] uppercase tracking-wider text-[#9F96B0]">{t.switchOps}</p>
                          <div className="grid grid-cols-3 gap-1">
                            {['buyer', 'seller', 'admin'].map((r) => (
                              <button
                                key={r}
                                type="button"
                                onClick={() => setActiveRole(r)}
                                className={`py-1 rounded-lg capitalize font-semibold ${
                                  activeRole === r ? 'bg-[#7C3AED] text-white' : 'bg-white/5 text-[#B9AFCA]'
                                }`}
                              >
                                {localizeText(ROLE_BN, r, lang)}
                              </button>
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setUserMenuOpen(false);
                            setSecurityModalOpen(true);
                          }}
                          className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-white/10 text-left"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-[#E5B96F]" /> {t.twoFaVault}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSignOut(false)}
                          className="w-full flex items-center justify-center gap-2 px-2.5 py-2 rounded-xl bg-rose-500/15 border border-rose-500/35 hover:bg-rose-500/25 text-rose-200 font-semibold transition"
                        >
                          <LogOut className="w-3.5 h-3.5" /> {t.signOut}
                        </button>
                      </div>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleSignOut(false)}
                  title={t.signOut}
                  className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-full border text-[10px] sm:text-xs font-semibold transition whitespace-nowrap ${
                    isDark
                      ? 'border-rose-500/45 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200'
                      : 'border-rose-400/60 bg-rose-50 hover:bg-rose-100 text-rose-700'
                  }`}
                >
                  <LogOut className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span>{t.signOut}</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className={`p-1.5 sm:p-2 rounded-full shrink-0 transition ${isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}
              title="Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="max-w-3xl mx-auto px-4 pb-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A79CB8]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeView !== 'store') setActiveView('store');
                }}
                placeholder={t.searchPlaceholder}
                className={`w-full pl-10 pr-9 py-2.5 rounded-full border text-sm focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/50 ${
                  isDark ? 'bg-[#181028] border-white/15 text-white' : 'bg-white border-[#D6C6B2] text-[#1A1224]'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A79CB8] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {activeView === 'store' && (
          <div className="pb-24">
            <section
              className={`relative overflow-hidden border-b ${
                isDark
                  ? 'bg-gradient-to-br from-[#1B0E2F] via-[#0D0817] to-[#08060D] border-white/10'
                  : 'bg-gradient-to-br from-[#F3E9DB] via-[#F8F3EC] to-[#EFE4D4] border-[#E4D7C5]'
              }`}
            >
              <div className="absolute inset-0 sutra-motif pointer-events-none" />
              <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#E5B96F]/45 bg-[#E5B96F]/10 text-[#E5B96F] text-[11px] font-semibold tracking-widest">
                    <Sparkles className="w-3.5 h-3.5" /> {t.heroBadge}
                  </span>
                  <h1 className={`text-4xl sm:text-6xl font-semibold tracking-tight leading-tight ${lang === 'en' ? 'sutra-serif' : ''}`}>
                    {t.heroTitle}
                  </h1>
                  <p className={`text-sm sm:text-base max-w-xl leading-relaxed ${subtleText}`}>{t.heroSub}</p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => document.getElementById('sutra-catalogue')?.scrollIntoView({ behavior: 'smooth' })}
                      className="px-6 py-3 rounded-full bg-gradient-to-r from-[#E5B96F] to-[#D4A24E] text-[#140D1B] text-sm font-bold shadow-[0_10px_28px_rgba(229,185,111,0.28)] hover:brightness-110 transition flex items-center gap-2"
                    >
                      {t.heroExplore} <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveView('tryon')}
                      className="px-6 py-3 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#9333EA] text-white text-sm font-semibold shadow-[0_10px_28px_rgba(124,58,237,0.38)] hover:brightness-110 transition flex items-center gap-2"
                    >
                      <Wand2 className="w-4 h-4" /> {t.heroTryOn}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
                    {[
                      { k: '10', v: t.statWeaves },
                      { k: '64', v: t.statDistricts },
                      { k: 'VTON', v: t.statTryOn },
                      { k: jiraProjectKey, v: t.statJira },
                    ].map((st) => (
                      <div
                        key={st.v}
                        className={`rounded-2xl border p-3 ${isDark ? 'bg-white/[0.03] border-white/10' : 'bg-white/75 border-[#DFD1BD]'}`}
                      >
                        <div className="text-xl font-bold text-[#E5B96F]">{st.k}</div>
                        <div className={`text-[11px] ${subtleText}`}>{st.v}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                  <div className="aspect-[3/4] rounded-3xl overflow-hidden border border-[#E5B96F]/35 shadow-2xl">
                    <ProductPhoto product={products[0]} />
                  </div>
                  <div className="space-y-3 pt-6">
                    <div className="aspect-[3/4] rounded-3xl overflow-hidden border border-white/15 shadow-2xl">
                      <ProductPhoto product={products[1]} />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section id="sutra-catalogue" className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  {Object.keys(CATEGORY_BN).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                        categoryFilter === cat
                          ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                          : isDark
                            ? 'bg-white/5 border-white/10 text-[#C8BED8] hover:border-[#E5B96F]/40'
                            : 'bg-white border-[#DFD1BD] text-[#493D56] hover:border-[#9B7131]'
                      }`}
                    >
                      {localizeText(CATEGORY_BN, cat, lang)}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#E5B96F]" />
                  <select
                    value={occasionFilter}
                    onChange={(e) => setOccasionFilter(e.target.value)}
                    className={`px-3 py-1.5 rounded-full border text-xs font-semibold ${
                      isDark ? 'bg-[#140D20] border-white/15 text-white' : 'bg-white border-[#DFD1BD] text-[#1A1224]'
                    }`}
                  >
                    {Object.keys(OCCASION_BN).map((occ) => (
                      <option key={occ} value={occ}>
                        {localizeText(OCCASION_BN, occ, lang)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={`text-xs font-medium ${subtleText}`}>{t.showingCount(filteredProducts.length)}</div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {filteredProducts.map((p) => {
                  const bn = PRODUCT_BN[p.id];
                  const isWished = wishlist.includes(p.id);
                  return (
                    <article
                      key={p.id}
                      className={`group rounded-3xl border overflow-hidden flex flex-col transition hover:border-[#E5B96F]/55 ${cardSurface}`}
                    >
                      <div className="relative aspect-[3/4] overflow-hidden cursor-pointer" onClick={() => { setSelectedProduct(p); setSelectedSize(p.sizes[0]); }}>
                        <ProductPhoto
                          product={p}
                          className="w-full h-full object-cover object-[center_18%] group-hover:scale-105 transition duration-500"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 to-transparent" />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleWishlist(p.id);
                          }}
                          className="absolute top-3 right-3 p-2 rounded-full bg-black/50 backdrop-blur-sm text-white hover:bg-black/75 transition"
                        >
                          <Heart className={`w-4 h-4 ${isWished ? 'fill-[#E5B96F] text-[#E5B96F]' : ''}`} />
                        </button>
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-sm text-[#E5B96F] text-[10px] font-semibold">
                          {p.id}
                        </span>
                        <span
                          className={`absolute bottom-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                            p.stock === 0
                              ? 'bg-rose-600/90 text-white'
                              : p.stock <= 3
                                ? 'bg-amber-500/90 text-[#140D1B]'
                                : 'bg-emerald-600/85 text-white'
                          }`}
                        >
                          {p.stock === 0 ? t.outOfStock : p.stock <= 3 ? t.lowStock(p.stock) : t.inStock(p.stock)}
                        </span>
                      </div>

                      <div className="p-4 flex-1 flex flex-col gap-2">
                        <div className="flex items-start justify-between gap-2">
                          <h3
                            onClick={() => {
                              setSelectedProduct(p);
                              setSelectedSize(p.sizes[0]);
                            }}
                            className="font-semibold text-sm leading-snug cursor-pointer hover:text-[#E5B96F] transition"
                          >
                            {lang === 'bn' && bn ? bn.name : p.name}
                          </h3>
                          <span className="font-bold text-sm text-[#E5B96F] shrink-0">{formatUSD(p.priceBDT)}</span>
                        </div>
                        <p className={`text-[11px] line-clamp-2 ${subtleText}`}>
                          {lang === 'bn' && bn ? bn.origin : p.origin} • {lang === 'bn' && bn ? bn.fabric : p.fabric}
                        </p>
                        <div className="mt-auto pt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setTryOnProductId(p.id);
                              setActiveView('tryon');
                            }}
                            className={`flex-1 py-2 rounded-full border text-xs font-semibold flex items-center justify-center gap-1 transition ${
                              isDark
                                ? 'border-[#7C3AED]/50 bg-[#7C3AED]/15 text-[#D8B4FE] hover:bg-[#7C3AED]/30'
                                : 'border-[#7C3AED]/40 bg-[#7C3AED]/10 text-[#5B21B6] hover:bg-[#7C3AED]/20'
                            }`}
                          >
                            <Sparkles className="w-3.5 h-3.5" /> {t.tryOnBtn}
                          </button>
                          <button
                            type="button"
                            disabled={p.stock <= 0}
                            onClick={() => addToCart(p, p.sizes[0])}
                            className="flex-1 py-2 rounded-full bg-gradient-to-r from-[#E5B96F] to-[#D4A24E] text-[#140D1B] text-xs font-bold hover:brightness-110 disabled:opacity-40 transition"
                          >
                            {t.addToBag}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {activeView === 'tryon' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className={`text-3xl sm:text-4xl font-semibold ${lang === 'en' ? 'sutra-serif' : ''}`}>{t.tryOnHeading}</h1>
                <p className={`text-sm mt-1 ${subtleText}`}>{t.tryOnSub}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {['solo', 'duo'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTryOnMode(m)}
                    className={`px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition ${
                      tryOnMode === m
                        ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                        : isDark
                          ? 'bg-white/5 border-white/10 text-[#C8BED8]'
                          : 'bg-white border-[#DFD1BD] text-[#1A1224]'
                    }`}
                  >
                    {m === 'solo' ? <User className="w-3.5 h-3.5" /> : <Users className="w-3.5 h-3.5" />}
                    {m === 'solo' ? t.soloMode : t.duoMode}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6 items-start">
              <div className={`lg:col-span-5 rounded-3xl border p-5 space-y-5 ${cardSurface}`}>
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold">{t.selectModelLabel}</p>
                  <div className="grid grid-cols-3 gap-2.5">
                    {STUDIO_MODEL_PRESETS.slice(0, 3).map((m) => {
                      const active = !tryOnCustomPhoto && tryOnModelId === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setTryOnCustomPhoto(null);
                            setTryOnModelId(m.id);
                          }}
                          className={`relative aspect-[3/4] rounded-2xl overflow-hidden border-2 transition ${
                            active ? 'border-[#E5B96F] ring-2 ring-[#E5B96F]/30' : 'border-white/10 opacity-85 hover:opacity-100'
                          }`}
                        >
                          <ModelPhoto src={m.url} fallbackSrc={m.fallbackUrl} alt={lang === 'bn' ? m.labelBn : m.label} />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-1.5 text-[10px] text-white font-medium truncate">
                            {lang === 'bn' ? m.labelBn : m.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <label className="w-full py-2.5 px-3 rounded-xl border border-dashed border-[#E5B96F]/45 bg-[#E5B96F]/5 hover:bg-[#E5B96F]/10 text-xs font-semibold text-[#E5B96F] flex items-center justify-center gap-2 cursor-pointer transition">
                    <Upload className="w-4 h-4" /> {t.uploadPortrait}
                    <input type="file" accept="image/*" onChange={(e) => handleTryOnUpload(e, 'primary')} className="hidden" />
                  </label>
                </div>

                {tryOnMode === 'duo' && (
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <p className="text-xs font-semibold">{t.selectPartner}</p>
                    <label className="w-full py-2 px-3 rounded-xl border border-dashed border-white/20 text-xs font-medium flex items-center justify-center gap-2 cursor-pointer hover:bg-white/5">
                      <Upload className="w-3.5 h-3.5 text-[#D8B4FE]" />
                      {tryOnCustomPartner ? 'Partner photo uploaded ✓' : 'Upload Partner Portrait'}
                      <input type="file" accept="image/*" onChange={(e) => handleTryOnUpload(e, 'partner')} className="hidden" />
                    </label>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold block">Garment Selection</label>
                  <select
                    value={tryOnProductId}
                    onChange={(e) => setTryOnProductId(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium ${
                      isDark ? 'bg-[#0F091A] border-white/15 text-white' : 'bg-white border-[#DFD1BD] text-[#1A1224]'
                    }`}
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {lang === 'bn' && PRODUCT_BN[p.id] ? PRODUCT_BN[p.id].name : p.name} — {formatUSD(p.priceBDT)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'fashn', label: 'FASHN AI tryon-v1.6' },
                    { id: 'idmvton', label: 'Replicate IDM-VTON' },
                  ].map((eng) => (
                    <button
                      key={eng.id}
                      type="button"
                      onClick={() => setTryOnEngine(eng.id)}
                      className={`py-2 px-2.5 rounded-xl text-[11px] font-semibold border transition ${
                        tryOnEngine === eng.id
                          ? 'border-[#E5B96F] bg-[#E5B96F]/15 text-[#E5B96F]'
                          : 'border-white/10 text-[#9F96B0]'
                      }`}
                    >
                      {eng.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={runTryOn}
                  disabled={tryOnLoading}
                  className="w-full py-3.5 rounded-full font-bold text-sm text-white bg-gradient-to-r from-[#7C3AED] to-[#9333EA] shadow-[0_12px_32px_rgba(124,58,237,0.45)] hover:brightness-110 disabled:opacity-60 transition flex items-center justify-center gap-2"
                >
                  <Wand2 className="w-4 h-4" />
                  {tryOnLoading ? `${t.generatingTryOn} ${tryOnProgress}%` : t.generateTryOn}
                </button>
              </div>

              <div className={`lg:col-span-7 rounded-3xl border p-5 space-y-4 ${cardSurface}`}>
                {tryOnResult ? (
                  <div className="space-y-4">
                    <div className="relative aspect-[3/4] max-h-[540px] mx-auto rounded-2xl overflow-hidden border border-[#E5B96F]/35 bg-black">
                      <img src={tryOnResult.imageUrl} alt="Try-On Result" className="w-full h-full object-cover object-[center_18%]" />
                      <div
                        className="absolute inset-y-0 left-0 overflow-hidden border-r-2 border-[#E5B96F]"
                        style={{ width: `${splitPos}%` }}
                      >
                        <ModelPhoto
                          src={tryOnResult.beforeUrl}
                          fallbackSrc={tryOnResult.beforeFallback}
                          alt="Original Portrait"
                          className="w-full h-full object-cover object-[center_20%]"
                        />
                      </div>
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/70 text-white text-[10px] font-semibold">
                        Before
                      </span>
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#7C3AED]/90 text-white text-[10px] font-semibold">
                        After • {tryOnResult.fitScore}% Fit
                      </span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="90"
                      value={splitPos}
                      onChange={(e) => setSplitPos(Number(e.target.value))}
                      className="w-full accent-[#E5B96F]"
                    />
                    <div className="p-4 rounded-2xl bg-[#7C3AED]/10 border border-[#7C3AED]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-[#E5B96F]">{tryOnResult.engine} · {tryOnResult.fitScore}% Harmony Score</p>
                        <p className="text-xs leading-relaxed">{lang === 'bn' ? tryOnResult.verdictBn : tryOnResult.verdictEn}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => addToCart(activeTryOnProduct, activeTryOnProduct.sizes[0])}
                        className="px-4 py-2 rounded-full bg-[#E5B96F] text-[#140D1B] text-xs font-bold shrink-0"
                      >
                        {t.addToBag}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <div className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-white/10">
                      <ModelPhoto
                        src={tryOnCustomPhoto || activeModelPreset.url}
                        fallbackSrc={activeModelPreset.fallbackUrl}
                        alt="Selected Model"
                      />
                      <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full bg-black/70 text-white text-[10px] font-semibold">
                        Selected Model
                      </span>
                    </div>
                    <div className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-[#E5B96F]/30">
                      <ProductPhoto product={tryOnMode === 'duo' && !tryOnCustomPartner ? products[7] : activeTryOnProduct} />
                      <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full bg-black/70 text-[#E5B96F] text-[10px] font-semibold">
                        {tryOnMode === 'duo' ? 'Partner Silhouette' : activeTryOnProduct.id}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeView === 'shipments' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h1 className={`text-3xl sm:text-4xl font-semibold ${lang === 'en' ? 'sutra-serif' : ''}`}>{t.shipHeading}</h1>
                <p className={`text-sm mt-1 ${subtleText}`}>{t.shipSub}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {['buyer', 'seller', 'admin'].map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setActiveRole(role)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize border transition ${
                      activeRole === role
                        ? 'bg-[#E5B96F] border-[#E5B96F] text-[#140D1B]'
                        : isDark
                          ? 'bg-white/5 border-white/10 text-[#C8BED8]'
                          : 'bg-white border-[#DFD1BD] text-[#1A1224]'
                    }`}
                  >
                    {localizeText(ROLE_BN, role, lang)}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setNewShipModalOpen(true)}
                  className="px-4 py-1.5 rounded-full bg-[#7C3AED] text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> {t.newShipmentBtn}
                </button>
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6">
              <div className={`lg:col-span-5 rounded-3xl border p-5 space-y-3 ${cardSurface}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold flex items-center gap-1.5 text-[#E5B96F]">
                    <MapPin className="w-4 h-4" /> Bangladesh Logistics Route Map
                  </span>
                  <span className={`text-[11px] ${subtleText}`}>{shipments.length} routes</span>
                </div>
                <div className="rounded-2xl bg-[#0D0817] border border-white/10 p-3 flex items-center justify-center">
                  <svg viewBox="0 0 320 340" className="w-full max-w-[300px] h-auto">
                    <path
                      d="M110,30 L175,45 L245,88 L260,130 L225,165 L270,220 L268,305 L245,302 L222,255 L195,260 L165,282 L130,275 L96,255 L82,210 L65,155 L78,108 L95,62 Z"
                      fill="#1B122E"
                      stroke="#E5B96F"
                      strokeOpacity="0.45"
                      strokeWidth="1.5"
                    />
                    {shipments.map((s) => {
                      const a = getDistrictPoint(s.originCity);
                      const b = getDistrictPoint(s.destinationCity);
                      const stroke = s.status === 'Reach Down' ? '#FB7185' : s.status === 'Return Pickup' ? '#A78BFA' : '#E5B96F';
                      return (
                        <g key={s.id}>
                          <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={stroke} strokeWidth="2" strokeDasharray="5 4" opacity="0.85" />
                          <circle cx={a.x} cy={a.y} r="4.5" fill="#E5B96F" />
                          <circle cx={b.x} cy={b.y} r="5.5" fill={stroke} />
                        </g>
                      );
                    })}
                    {['Dhaka', 'Chattogram', 'Sylhet', 'Rajshahi', 'Khulna', 'Barishal', 'Rangpur'].map((city) => {
                      const pt = getDistrictPoint(city);
                      return (
                        <text key={city} x={pt.x + 7} y={pt.y + 3} fontSize="8.5" fill="#FAF7F2" opacity="0.85">
                          {localizeText(CITY_BN, city, lang)}
                        </text>
                      );
                    })}
                  </svg>
                </div>

                <div className="space-y-2 pt-2">
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-[#D8B4FE]" /> Tri-Party Sync Feed
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {auditFeed.map((aud) => (
                      <div key={aud.id} className="text-[11px] p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="font-bold text-[#E5B96F]">{aud.actor}</span>
                          <span className="text-[10px] text-[#9F96B0]">{aud.ts}</span>
                        </div>
                        <p className="opacity-85 leading-snug">{aud.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                {shipments.map((s) => (
                  <div key={s.id} className={`rounded-3xl border p-5 space-y-4 ${cardSurface}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-[#E5B96F]">{s.id}</span>
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/10 font-semibold">{s.direction}</span>
                          <span
                            className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${
                              s.status === 'Reach Down'
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                : s.status === 'Return Pickup'
                                  ? 'bg-violet-500/20 text-violet-300 border border-violet-500/40'
                                  : s.status === 'Delivered'
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                    : 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                            }`}
                          >
                            {localizeText(STATUS_BN, s.status, lang)}
                          </span>
                        </div>
                        <p className="text-sm font-semibold mt-1">{lang === 'bn' && PRODUCT_BN[s.productId] ? PRODUCT_BN[s.productId].name : s.productName}</p>
                        <p className={`text-xs ${subtleText}`}>
                          {localizeText(CITY_BN, s.originCity, lang)} → {localizeText(CITY_BN, s.destinationCity, lang)} • {s.courier} • Jira {s.jiraKey}
                        </p>
                      </div>
                      <span className={`text-[11px] ${subtleText}`}>{s.updatedAt}</span>
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      {STAGE_LABELS.map((stage, idx) => (
                        <div
                          key={stage}
                          className={`rounded-xl p-1.5 text-center border text-[9.5px] font-semibold ${
                            idx <= s.stageIndex
                              ? 'bg-[#7C3AED]/20 border-[#7C3AED]/55 text-[#E5B96F]'
                              : 'bg-white/[0.02] border-white/10 text-[#8D829E]'
                          }`}
                        >
                          {localizeText(STAGE_BN, stage, lang)}
                        </div>
                      ))}
                    </div>

                    <p className="text-xs opacity-85">{s.note}</p>

                    <div className="flex flex-wrap gap-2">
                      {(activeRole === 'admin' || activeRole === 'seller') && s.stageIndex < STAGE_LABELS.length - 1 && (
                        <button
                          type="button"
                          onClick={() => advanceShipmentStage(s.id)}
                          className="px-3.5 py-1.5 rounded-full bg-[#7C3AED] text-white text-xs font-semibold flex items-center gap-1"
                        >
                          <Truck className="w-3.5 h-3.5" /> {t.advanceStage}
                        </button>
                      )}
                      {s.status !== 'Delivered' && (
                        <button
                          type="button"
                          onClick={() => setReachDownShp(s)}
                          className="px-3.5 py-1.5 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center gap-1"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" /> {t.reachDownBtn}
                        </button>
                      )}
                      {s.status === 'Delivered' && (
                        <button
                          type="button"
                          onClick={() => setReturnShp(s)}
                          className="px-3.5 py-1.5 rounded-full bg-[#E5B96F]/15 border border-[#E5B96F]/45 text-[#E5B96F] text-xs font-semibold flex items-center gap-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> {t.returnPickupBtn}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeView === 'atlassian' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h1 className={`text-3xl sm:text-4xl font-semibold ${lang === 'en' ? 'sutra-serif' : ''}`}>{t.atlassianHeading}</h1>
                <p className={`text-sm mt-1 ${subtleText}`}>{t.atlassianSub}</p>
              </div>
              <div className="flex gap-2">
                {['simulation', 'proxy'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setJiraMode(mode)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                      jiraMode === mode ? 'bg-[#E5B96F] border-[#E5B96F] text-[#140D1B]' : 'border-white/15 text-[#B9AFCA]'
                    }`}
                  >
                    {mode === 'simulation' ? 'Local Simulation' : 'Vercel Proxy (/api/atlassian)'}
                  </button>
                ))}
              </div>
            </div>

            <div className={`rounded-3xl border p-5 space-y-4 ${cardSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#E5B96F]">
                  <Link2 className="w-4 h-4" /> Secure Atlassian Jira REST v3 Bridge
                </div>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
                  No API Token Hardcoded
                </span>
              </div>
              <div className="grid sm:grid-cols-3 gap-3 text-xs">
                <input
                  value={jiraProxyUrl}
                  onChange={(e) => setJiraProxyUrl(e.target.value)}
                  placeholder="Proxy URL"
                  className={`px-3 py-2 rounded-xl border ${isDark ? 'bg-[#0F091A] border-white/15 text-white' : 'bg-white border-[#DFD1BD]'}`}
                />
                <input
                  value={atlassianEmail}
                  onChange={(e) => setAtlassianEmail(e.target.value)}
                  placeholder="Atlassian Email (optional)"
                  className={`px-3 py-2 rounded-xl border ${isDark ? 'bg-[#0F091A] border-white/15 text-white' : 'bg-white border-[#DFD1BD]'}`}
                />
                <input
                  value={jiraProjectKey}
                  onChange={(e) => setJiraProjectKey(e.target.value.toUpperCase())}
                  placeholder="Project Key (STR)"
                  className={`px-3 py-2 rounded-xl border ${isDark ? 'bg-[#0F091A] border-white/15 text-white' : 'bg-white border-[#DFD1BD]'}`}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={syncLiveJiraIssues}
                  disabled={jiraSyncing}
                  className="px-4 py-2 rounded-full bg-[#7C3AED] text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${jiraSyncing ? 'animate-spin' : ''}`} /> Test & Sync Live Jira
                </button>
                <button
                  type="button"
                  onClick={() =>
                    pushJiraAndAudit({
                      summary: `Manual Ops Review — ${new Date().toLocaleTimeString()}`,
                      description: 'Created from SUTRA Merchant Operations console.',
                      priority: 'Medium',
                      actor: activeRole,
                    })
                  }
                  className="px-4 py-2 rounded-full bg-[#E5B96F] text-[#140D1B] text-xs font-bold"
                >
                  + Create Jira Ticket
                </button>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `ATLASSIAN_DOMAIN=your-site.atlassian.net\nATLASSIAN_EMAIL=${atlassianEmail || 'you@domain.com'}\nATLASSIAN_API_TOKEN=your-rotated-token\nJIRA_DEFAULT_PROJECT_KEY=${jiraProjectKey}`,
                      'env'
                    )
                  }
                  className="px-3.5 py-2 rounded-full border border-white/15 text-xs font-semibold flex items-center gap-1.5"
                >
                  {copiedKey === 'env' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />} Copy Vercel .env
                </button>
                <button
                  type="button"
                  onClick={() => setShowProxyCode((s) => !s)}
                  className="px-3.5 py-2 rounded-full border border-white/15 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Code2 className="w-3.5 h-3.5" /> {showProxyCode ? 'Hide' : 'View'} api/atlassian.ts
                </button>
              </div>
              {jiraStatusMsg && (
                <div className="text-xs px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-[#E5B96F]">{jiraStatusMsg}</div>
              )}
              {showProxyCode && (
                <div className="relative">
                  <pre className="p-4 rounded-2xl bg-[#07040C] border border-white/10 text-[11px] text-[#D8B4FE] overflow-x-auto max-h-64">
                    {VERCEL_PROXY_SNIPPET}
                  </pre>
                  <button
                    type="button"
                    onClick={() => copyText(VERCEL_PROXY_SNIPPET, 'proxy')}
                    className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-[#7C3AED] text-white text-[10px] font-semibold"
                  >
                    Copy Code
                  </button>
                </div>
              )}
            </div>

            <div className="grid lg:grid-cols-12 gap-6">
              <div className={`lg:col-span-7 rounded-3xl border p-5 space-y-3 ${cardSurface}`}>
                <h2 className="text-sm font-bold flex items-center justify-between">
                  <span>Jira Project {jiraProjectKey} Issues</span>
                  <span className="text-[11px] text-[#E5B96F]">Click status pill to transition</span>
                </h2>
                <div className="space-y-2.5">
                  {jiraIssues.map((iss) => (
                    <div key={iss.key} className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-bold text-[#E5B96F]">{iss.key}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10">{localizeText(STATUS_BN, iss.priority, lang)}</span>
                        </div>
                        <p className="text-xs font-medium mt-1">{iss.summary}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => cycleJiraStatus(iss.key)}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                          iss.status === 'Resolved' || iss.status === 'Done'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : iss.status === 'In Progress'
                              ? 'bg-violet-500/20 text-violet-300 border border-violet-500/40'
                              : 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                        }`}
                      >
                        {localizeText(STATUS_BN, iss.status, lang)}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`lg:col-span-5 rounded-3xl border p-5 space-y-3 ${cardSurface}`}>
                <h2 className="text-sm font-bold">Live Inventory Controls</h2>
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {products.map((p) => (
                    <div key={p.id} className="p-2.5 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{p.id} · {lang === 'bn' && PRODUCT_BN[p.id] ? PRODUCT_BN[p.id].name : p.name}</p>
                        <p className="text-[10px] text-[#E5B96F]">{formatUSD(p.priceBDT)}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => adjustInventory(p.id, -1)}
                          className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className={`w-7 text-center text-xs font-bold ${p.stock <= 2 ? 'text-rose-400' : ''}`}>{p.stock}</span>
                        <button
                          type="button"
                          onClick={() => adjustInventory(p.id, 1)}
                          className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeView === 'auth' && (
          <div className="min-h-[calc(100vh-8rem)] flex flex-col items-center justify-center px-4 py-12 bg-[radial-gradient(circle_at_top,#241240_0%,#0D0817_48%,#08060D_100%)]">
            <div className="w-full max-w-md rounded-3xl bg-[#140D20]/90 border border-white/10 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl p-7 sm:p-9 text-[#FAF7F2]">
              <div className="flex items-center justify-center gap-3 mb-5">
                <BrandMonogram size="lg" />
                <span className={`text-2xl tracking-[0.28em] font-semibold ${lang === 'en' ? 'sutra-serif' : ''}`}>
                  {t.brandWordmark}
                </span>
              </div>

              {currentUser ? (
                <div className="space-y-5 text-center">
                  <div className="mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#E5B96F] text-[#140D1B] text-xl font-bold flex items-center justify-center uppercase shadow-[0_0_24px_rgba(124,58,237,0.35)]">
                    {currentUser.name?.[0] || 'U'}
                  </div>
                  <div className="space-y-1">
                    <h1 className={`text-3xl font-semibold tracking-tight text-white ${lang === 'en' ? 'sutra-serif' : ''}`}>
                      {t.activeSessionTitle}
                    </h1>
                    <p className="text-sm font-semibold text-[#FAF7F2]">{currentUser.name}</p>
                    <p className="text-xs text-[#A79CB8]">{currentUser.email}</p>
                    <span className="inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {t.twoFaProtected} · {localizeText(ROLE_BN, activeRole, lang)}
                    </span>
                  </div>
                  <p className="text-xs text-[#A79CB8] leading-relaxed">{t.activeSessionSub}</p>
                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveView('store')}
                      className="w-full py-3 rounded-full font-semibold text-sm text-white bg-gradient-to-r from-[#7C3AED] to-[#9333EA] shadow-[0_10px_28px_rgba(124,58,237,0.45)] hover:brightness-110 transition"
                    >
                      {t.continueStoreBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSecurityModalOpen(true)}
                      className="w-full py-2.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold flex items-center justify-center gap-2 transition"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#E5B96F]" /> {t.twoFaVault}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSignOut(true)}
                      className="w-full py-3 rounded-full border border-rose-500/45 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-sm font-semibold flex items-center justify-center gap-2 transition"
                    >
                      <LogOut className="w-4 h-4" /> {t.signOutBtnFull}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="text-center mb-6">
                    <h1 className={`text-3xl sm:text-4xl font-semibold tracking-tight text-white ${lang === 'en' ? 'sutra-serif' : ''}`}>
                      {authTab === 'signin' ? t.welcomeBack : authTab === 'signup' ? t.createTitle : t.forgotTitle}
                    </h1>
                    <p className="text-xs sm:text-sm text-[#A79CB8] mt-1">
                      {authTab === 'signin' ? t.signInSub : authTab === 'signup' ? t.createSub : t.forgotSub}
                    </p>
                  </div>

                  {authTab === 'signin' && (
                    <>
                      <button
                        type="button"
                        onClick={openGoogleAuthModal}
                        className="w-full py-3 px-4 rounded-full bg-white text-[#1A1224] text-sm font-semibold flex items-center justify-center gap-2.5 shadow-lg hover:bg-[#F5F2FA] transition"
                      >
                        <GoogleLogoSVG className="w-5 h-5" /> {t.googleBtn}
                      </button>

                      <div className="flex items-center gap-3 my-5">
                        <div className="flex-1 h-px bg-white/10" />
                        <span className="text-[10px] tracking-[0.18em] text-[#8E839E] font-semibold">{t.orEmail}</span>
                        <div className="flex-1 h-px bg-white/10" />
                      </div>
                    </>
                  )}

                  {authError && (
                    <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 shrink-0" /> {authError}
                    </div>
                  )}

                  <form
                    onSubmit={
                      authTab === 'signin'
                        ? handleEmailSignIn
                        : authTab === 'signup'
                          ? handleCreateAccount
                          : handleForgotPassword
                    }
                    className="space-y-4"
                  >
                    {authTab === 'signup' && (
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-[#C8BED8]">{t.nameLabel}</label>
                        <div className="relative">
                          <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E839E]" />
                          <input
                            type="text"
                            value={authName}
                            onChange={(e) => setAuthName(e.target.value)}
                            placeholder="Your full name"
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0D0817] border border-white/15 text-sm text-white focus:outline-none focus:border-[#7C3AED]"
                          />
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-[#C8BED8]">{t.emailLabel}</label>
                      <div className="relative">
                        <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E839E]" />
                        <input
                          type="email"
                          value={authEmail}
                          onChange={(e) => setAuthEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0D0817] border border-white/15 text-sm text-white focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-medium text-[#C8BED8]">
                          {authTab === 'forgot' ? t.newPasswordLabel : t.passwordLabel}
                        </label>
                        {authTab === 'signin' && (
                          <button
                            type="button"
                            onClick={() => {
                              setAuthError('');
                              setAuthTab('forgot');
                            }}
                            className="text-xs text-[#C084FC] hover:underline"
                          >
                            {t.forgotLink}
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E839E]" />
                        <input
                          type={showAuthPassword ? 'text' : 'password'}
                          value={authPassword}
                          onChange={(e) => setAuthPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#0D0817] border border-white/15 text-sm text-white focus:outline-none focus:border-[#7C3AED]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAuthPassword((s) => !s)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E839E] hover:text-white"
                        >
                          {showAuthPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>

                      {(authTab === 'signup' || authTab === 'forgot') && authPassword && (
                        <div className="space-y-1 pt-1">
                          <div className="grid grid-cols-4 gap-1">
                            {[1, 2, 3, 4].map((lvl) => (
                              <div
                                key={lvl}
                                className={`h-1 rounded-full ${pwStrength.score >= lvl ? pwStrength.color : 'bg-white/10'}`}
                              />
                            ))}
                          </div>
                          <p className="text-[10px] text-[#A79CB8]">{pwStrength.labels[lang][pwStrength.score]}</p>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 rounded-full font-semibold text-sm text-white bg-gradient-to-r from-[#7C3AED] to-[#9333EA] shadow-[0_10px_30px_rgba(124,58,237,0.45)] hover:brightness-110 transition"
                    >
                      {authTab === 'signin' ? t.signIn : authTab === 'signup' ? t.createBtn : t.sendResetBtn}
                    </button>
                  </form>

                  <div className="text-center text-xs text-[#A79CB8] mt-6">
                    {authTab === 'signin' ? (
                      <>
                        {t.noAccount}{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setAuthError('');
                            setAuthTab('signup');
                          }}
                          className="text-[#E5B96F] font-semibold hover:underline"
                        >
                          {t.createOne}
                        </button>
                      </>
                    ) : (
                      <>
                        {t.haveAccount}{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setAuthError('');
                            setAuthTab('signin');
                          }}
                          className="text-[#E5B96F] font-semibold hover:underline"
                        >
                          {t.signIn}
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>

            {!currentUser && (
              <button
                type="button"
                onClick={() => setActiveView('store')}
                className="mt-5 text-xs text-[#A79CB8] hover:text-[#E5B96F] transition"
              >
                {t.guestLink}
              </button>
            )}
          </div>
        )}
      </main>

      <button
        type="button"
        onClick={() => setStylistOpen(true)}
        className="fixed bottom-4 right-4 z-30 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#9333EA] text-white text-xs font-bold shadow-[0_12px_32px_rgba(124,58,237,0.55)] hover:scale-105 transition flex items-center gap-2"
      >
        <Sparkles className="w-4 h-4" />
        <span>{t.stylistPill}</span>
      </button>

      {otpBanner && (
        <div className="fixed top-20 right-4 z-[120] w-80 rounded-2xl bg-[#160F24] border border-[#E5B96F]/55 shadow-2xl p-4 text-white space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#E5B96F]">
              <ShieldCheck className="w-4 h-4" /> 2FA Verification Code
            </div>
            <button type="button" onClick={() => setOtpBanner(null)}>
              <X className="w-4 h-4 text-[#9F96B0]" />
            </button>
          </div>
          <p className="text-[11px] text-[#B9AFCA]">Delivered for {otpBanner.email}:</p>
          <div className="flex items-center justify-between gap-2 bg-black/40 border border-white/10 rounded-xl px-3 py-2">
            <span className="font-mono text-lg tracking-[0.28em] font-bold text-white">{otpBanner.code}</span>
            <button
              type="button"
              onClick={() => {
                setOtpDigits(otpBanner.code.split(''));
                copyText(otpBanner.code, 'otp');
              }}
              className="px-2.5 py-1 rounded-lg bg-[#E5B96F] text-[#140D1B] text-[10px] font-bold"
            >
              Fill & Copy
            </button>
          </div>
        </div>
      )}

      <div className="fixed bottom-16 left-4 z-[110] space-y-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`px-4 py-2.5 rounded-2xl border text-xs font-semibold shadow-xl backdrop-blur-md flex items-center gap-2 ${
              toast.tone === 'rose'
                ? 'bg-rose-950/90 border-rose-500/45 text-rose-100'
                : toast.tone === 'success'
                  ? 'bg-emerald-950/90 border-emerald-500/45 text-emerald-100'
                  : 'bg-[#160F24]/95 border-[#E5B96F]/40 text-[#FAF7F2]'
            }`}
          >
            {toast.tone === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <Info className="w-4 h-4 text-[#E5B96F]" />}
            <span>{toast.message}</span>
          </div>
        ))}
      </div>

      {googleModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#140D20] border border-white/15 shadow-2xl p-6 text-white space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <GoogleLogoSVG className="w-5 h-5" />
                <div>
                  <h2 className="text-sm font-bold">Google Sign-In & 2FA</h2>
                  <p className="text-[11px] text-[#9F96B0]">Step {googleStep} of 3</p>
                </div>
              </div>
              <button type="button" onClick={() => setGoogleModalOpen(false)}>
                <X className="w-5 h-5 text-[#9F96B0]" />
              </button>
            </div>

            {googleError && (
              <div className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs">{googleError}</div>
            )}

            {googleStep === 1 && (
              <form onSubmit={handleGoogleStep1} className="space-y-3.5">
                <input
                  type="text"
                  value={googleName}
                  onChange={(e) => setGoogleName(e.target.value)}
                  placeholder="Full Name (for new account)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0817] border border-white/15 text-sm"
                />
                <input
                  type="email"
                  value={googleEmail}
                  onChange={(e) => setGoogleEmail(e.target.value)}
                  placeholder="your.name@gmail.com"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0817] border border-white/15 text-sm"
                />
                <div className="grid grid-cols-3 gap-2">
                  {['buyer', 'seller', 'admin'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setGoogleRole(r)}
                      className={`py-2 rounded-xl text-xs font-semibold capitalize border ${
                        googleRole === r ? 'bg-[#7C3AED] border-[#7C3AED] text-white' : 'bg-white/5 border-white/10 text-[#B9AFCA]'
                      }`}
                    >
                      {localizeText(ROLE_BN, r, lang)}
                    </button>
                  ))}
                </div>
                <button type="submit" className="w-full py-3 rounded-full bg-white text-[#1A1224] text-sm font-bold">
                  Continue
                </button>
              </form>
            )}

            {googleStep === 2 && (
              <form onSubmit={handleGoogleStep2} className="space-y-3.5">
                <p className="text-xs text-[#A79CB8]">Enter password for <span className="text-white font-semibold">{googleEmail}</span></p>
                <input
                  type="password"
                  value={googlePassword}
                  onChange={(e) => setGooglePassword(e.target.value)}
                  placeholder="Password (min 6 chars)"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0817] border border-white/15 text-sm"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setGoogleStep(1)}
                    className="px-4 py-2.5 rounded-full border border-white/15 text-xs font-semibold flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back
                  </button>
                  <button type="submit" className="flex-1 py-2.5 rounded-full bg-[#7C3AED] text-white text-sm font-bold">
                    Send 2FA Code
                  </button>
                </div>
              </form>
            )}

            {googleStep === 3 && (
              <div className="space-y-4">
                <p className="text-xs text-[#A79CB8]">
                  Enter the 6-digit verification code sent to <span className="text-white font-semibold">{googleEmail}</span>.
                </p>
                <div className="grid grid-cols-6 gap-2" onPaste={handleOtpPaste}>
                  {otpDigits.map((d, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpRefs.current[idx] = el;
                      }}
                      value={d}
                      onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                      maxLength={1}
                      className="w-full h-12 text-center text-lg font-bold rounded-xl bg-[#0D0817] border border-white/20 focus:border-[#E5B96F] focus:outline-none"
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between text-xs text-[#9F96B0]">
                  <span>Expires in {otpSecondsLeft}s</span>
                  <button type="button" onClick={handleResendOtp} className="text-[#E5B96F] font-semibold hover:underline">
                    Resend Code
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleVerifyAuthOtp}
                  className="w-full py-3 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#9333EA] text-white text-sm font-bold"
                >
                  Verify & Sign In
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {otpModalOpen && pending2FA && (
        <div className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#140D20] border border-[#E5B96F]/40 p-6 text-white space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2 text-[#E5B96F]">
                <ShieldCheck className="w-5 h-5" /> Two-Factor Verification
              </h2>
              <button type="button" onClick={() => setOtpModalOpen(false)}>
                <X className="w-5 h-5 text-[#9F96B0]" />
              </button>
            </div>
            <p className="text-xs text-[#A79CB8]">Enter the 6-digit code dispatched for {pending2FA.email}.</p>
            {authError && <div className="text-xs text-rose-300">{authError}</div>}
            <div className="grid grid-cols-6 gap-2" onPaste={handleOtpPaste}>
              {otpDigits.map((d, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpRefs.current[idx] = el;
                  }}
                  value={d}
                  onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                  maxLength={1}
                  className="w-full h-12 text-center text-lg font-bold rounded-xl bg-[#0D0817] border border-white/20 focus:border-[#E5B96F] focus:outline-none"
                />
              ))}
            </div>
            <div className="flex items-center justify-between text-xs text-[#9F96B0]">
              <span>Expires in {otpSecondsLeft}s</span>
              <button type="button" onClick={handleResendOtp} className="text-[#E5B96F] font-semibold">
                Resend Code
              </button>
            </div>
            <button
              type="button"
              onClick={handleVerifyAuthOtp}
              className="w-full py-3 rounded-full bg-[#7C3AED] text-white text-sm font-bold"
            >
              Verify & Continue
            </button>
          </div>
        </div>
      )}

      {securityModalOpen && currentUser && (
        <div className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#140D20] border border-[#E5B96F]/35 text-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2 text-[#E5B96F]">
                <KeyRound className="w-5 h-5" /> {t.twoFaVault}
              </h2>
              <button type="button" onClick={() => setSecurityModalOpen(false)}>
                <X className="w-5 h-5 text-[#9F96B0]" />
              </button>
            </div>
            <div className="p-4 rounded-2xl bg-black/35 border border-white/10 space-y-2 text-xs">
              <p className="text-[#A79CB8]">Authenticator Setup Key (Base32):</p>
              <div className="flex items-center justify-between">
                <code className="text-[#E5B96F] font-mono tracking-widest">{currentUser.totpSecret || 'SUTRAKEY2026ABCD'}</code>
                <button type="button" onClick={() => copyText(currentUser.totpSecret || 'SUTRAKEY2026ABCD', 'vault')} className="text-[#D8B4FE]">
                  Copy
                </button>
              </div>
              <p className="text-[#A79CB8] pt-2">Live Rotating TOTP Preview:</p>
              <p className="font-mono text-2xl tracking-[0.25em] font-bold text-emerald-300">{vaultCode}</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleSignOut(false)}
                className="flex-1 py-2.5 rounded-full border border-rose-500/45 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" /> {t.signOut}
              </button>
              <button
                type="button"
                onClick={() => setSecurityModalOpen(false)}
                className="flex-1 py-2.5 rounded-full bg-[#7C3AED] text-white text-xs font-semibold"
              >
                {t.doneBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedProduct && (
        <div className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl rounded-3xl border overflow-hidden grid sm:grid-cols-2 ${cardSurface}`}>
            <div className="aspect-[3/4] sm:aspect-auto bg-black">
              <ProductPhoto product={selectedProduct} />
            </div>
            <div className="p-6 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold text-[#E5B96F]">{selectedProduct.id}</span>
                  <h2 className="text-lg font-bold leading-snug">
                    {lang === 'bn' && PRODUCT_BN[selectedProduct.id] ? PRODUCT_BN[selectedProduct.id].name : selectedProduct.name}
                  </h2>
                </div>
                <button type="button" onClick={() => setSelectedProduct(null)}>
                  <X className="w-5 h-5 opacity-70" />
                </button>
              </div>
              <p className="text-xl font-bold text-[#E5B96F]">{formatUSD(selectedProduct.priceBDT)}</p>
              <p className={`text-xs leading-relaxed ${subtleText}`}>
                {lang === 'bn' && PRODUCT_BN[selectedProduct.id] ? PRODUCT_BN[selectedProduct.id].description : selectedProduct.description}
              </p>
              <div className="text-[11px] space-y-1 pt-1">
                <p><strong>Origin:</strong> {lang === 'bn' && PRODUCT_BN[selectedProduct.id] ? PRODUCT_BN[selectedProduct.id].origin : selectedProduct.origin}</p>
                <p><strong>Fabric:</strong> {lang === 'bn' && PRODUCT_BN[selectedProduct.id] ? PRODUCT_BN[selectedProduct.id].fabric : selectedProduct.fabric}</p>
                <p><strong>Stock:</strong> {selectedProduct.stock}</p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {selectedProduct.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold border ${
                      selectedSize === sz ? 'border-[#E5B96F] bg-[#E5B96F]/15 text-[#E5B96F]' : 'border-white/15 opacity-75'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
              <div className="mt-auto flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setTryOnProductId(selectedProduct.id);
                    setSelectedProduct(null);
                    setActiveView('tryon');
                  }}
                  className="flex-1 py-2.5 rounded-full bg-[#7C3AED] text-white text-xs font-bold"
                >
                  {t.tryOnBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    addToCart(selectedProduct, selectedSize);
                    setSelectedProduct(null);
                  }}
                  className="flex-1 py-2.5 rounded-full bg-[#E5B96F] text-[#140D1B] text-xs font-bold"
                >
                  {t.addToBag}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {newShipModalOpen && (
        <div className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCreateShipment} className="w-full max-w-md rounded-3xl bg-[#140D20] border border-white/15 p-6 text-white space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">{t.newShipmentBtn} ({localizeText(ROLE_BN, activeRole, lang)})</h3>
              <button type="button" onClick={() => setNewShipModalOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <select
              value={newShipForm.productId}
              onChange={(e) => setNewShipForm((f) => ({ ...f, productId: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[#0D0817] border border-white/15 text-xs"
            >
              {products.map((p) => <option key={p.id} value={p.id}>{p.id} — {p.name}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newShipForm.originCity}
                onChange={(e) => setNewShipForm((f) => ({ ...f, originCity: e.target.value }))}
                className="px-3 py-2 rounded-xl bg-[#0D0817] border border-white/15 text-xs"
              >
                {BANGLADESH_DISTRICTS.slice(0, 15).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select
                value={newShipForm.destinationCity}
                onChange={(e) => setNewShipForm((f) => ({ ...f, destinationCity: e.target.value }))}
                className="px-3 py-2 rounded-xl bg-[#0D0817] border border-white/15 text-xs"
              >
                {BANGLADESH_DISTRICTS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <input
              value={newShipForm.recipientLabel}
              onChange={(e) => setNewShipForm((f) => ({ ...f, recipientLabel: e.target.value }))}
              placeholder="Recipient / Hub label"
              className="w-full px-3 py-2 rounded-xl bg-[#0D0817] border border-white/15 text-xs"
            />
            <button type="submit" className="w-full py-2.5 rounded-full bg-[#7C3AED] text-xs font-bold">
              Dispatch Shipment & Sync Jira
            </button>
          </form>
        </div>
      )}

      {reachDownShp && (
        <div className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={submitReachDown} className="w-full max-w-md rounded-3xl bg-[#140D20] border border-rose-500/40 p-6 text-white space-y-3.5">
            <h3 className="font-bold text-sm text-rose-300">Reach Down Alert — {reachDownShp.id}</h3>
            <textarea
              value={reachDownReason}
              onChange={(e) => setReachDownReason(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 rounded-xl bg-[#0D0817] border border-white/15 text-xs"
            />
            <div className="flex gap-2">
              <button type="button" onClick={() => setReachDownShp(null)} className="flex-1 py-2 rounded-full border border-white/15 text-xs">Cancel</button>
              <button type="submit" className="flex-1 py-2 rounded-full bg-rose-600 text-xs font-bold">Flag & Alert Jira</button>
            </div>
          </form>
        </div>
      )}

      {returnShp && (
        <div className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={submitReturnPickup} className="w-full max-w-md rounded-3xl bg-[#140D20] border border-[#E5B96F]/40 p-6 text-white space-y-3.5">
            <h3 className="font-bold text-sm text-[#E5B96F]">Buyer → Seller Return — {returnShp.id}</h3>
            <textarea
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 rounded-xl bg-[#0D0817] border border-white/15 text-xs"
            />
            <div className="flex gap-2">
              <button type="button" onClick={() => setReturnShp(null)} className="flex-1 py-2 rounded-full border border-white/15 text-xs">Cancel</button>
              <button type="submit" className="flex-1 py-2 rounded-full bg-[#E5B96F] text-[#140D1B] text-xs font-bold">Schedule Pickup</button>
            </div>
          </form>
        </div>
      )}

      {bagOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-md h-full bg-[#140D20] border-l border-white/10 text-white p-5 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h2 className="font-bold flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#E5B96F]" /> {t.bagTitle} ({cartItemCount})
              </h2>
              <button type="button" onClick={() => setBagOpen(false)}><X className="w-5 h-5" /></button>
            </div>

            {!cart.length ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-xs text-[#9F96B0] gap-2">
                <Package className="w-8 h-8 opacity-45" />
                <p>{t.emptyBag}</p>
              </div>
            ) : (
              <form onSubmit={handlePlaceOrder} className="flex-1 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1">
                  {cart.map((item) => {
                    const p = products.find((prod) => prod.id === item.id);
                    if (!p) return null;
                    return (
                      <div key={`${item.id}-${item.size}`} className="flex gap-3 p-2.5 rounded-2xl bg-white/[0.04] border border-white/10">
                        <div className="w-16 h-20 rounded-xl overflow-hidden shrink-0">
                          <ProductPhoto product={p} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold truncate">{lang === 'bn' && PRODUCT_BN[p.id] ? PRODUCT_BN[p.id].name : p.name}</p>
                          <p className="text-[10px] text-[#9F96B0]">{item.size}</p>
                          <p className="text-xs font-bold text-[#E5B96F] mt-0.5">{formatUSD(p.priceBDT * item.qty)}</p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <button type="button" onClick={() => updateCartQty(item.id, item.size, -1)} className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center"><Minus className="w-3 h-3" /></button>
                            <span className="text-xs font-bold">{item.qty}</span>
                            <button type="button" onClick={() => updateCartQty(item.id, item.size, 1)} className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center"><Plus className="w-3 h-3" /></button>
                            <button type="button" onClick={() => removeFromCart(item.id, item.size)} className="ml-auto text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  <div className="space-y-2.5 pt-3 border-t border-white/10 text-xs">
                    <label className="block font-semibold text-[#E5B96F]">{t.district}</label>
                    <select
                      value={checkoutDistrict}
                      onChange={(e) => setCheckoutDistrict(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#0D0817] border border-white/15"
                    >
                      {BANGLADESH_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <input
                      value={checkoutAddress}
                      onChange={(e) => setCheckoutAddress(e.target.value)}
                      placeholder={t.address}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-[#0D0817] border border-white/15"
                    />
                    <input
                      value={checkoutPhone}
                      onChange={(e) => setCheckoutPhone(e.target.value)}
                      placeholder={t.phone}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-[#0D0817] border border-white/15"
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      {['COD', 'bKash', 'Nagad', 'SSLCommerz'].map((pm) => (
                        <button
                          key={pm}
                          type="button"
                          onClick={() => setPaymentMethod(pm)}
                          className={`py-2 rounded-xl text-[11px] font-semibold border ${
                            paymentMethod === pm ? 'border-[#E5B96F] bg-[#E5B96F]/15 text-[#E5B96F]' : 'border-white/15 text-[#B9AFCA]'
                          }`}
                        >
                          {pm}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 space-y-2 text-xs">
                  <div className="flex justify-between"><span className="text-[#9F96B0]">{t.subtotal}</span><span>{formatUSD(cartSubtotalBDT)}</span></div>
                  <div className="flex justify-between"><span className="text-[#9F96B0]">{t.delivery}</span><span>{deliveryFeeBDT === 0 ? t.free : formatUSD(deliveryFeeBDT)}</span></div>
                  <div className="flex justify-between text-sm font-bold text-[#E5B96F] pt-1"><span>{t.total}</span><span>{formatUSD(cartTotalBDT)}</span></div>
                  <button
                    type="submit"
                    className="w-full py-3 rounded-full bg-gradient-to-r from-[#E5B96F] to-[#D4A24E] text-[#140D1B] text-sm font-bold mt-1"
                  >
                    {t.placeOrder} ({paymentMethod})
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {stylistOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-md h-full bg-[#140D20] border-l border-white/15 text-white flex flex-col">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#7C3AED] flex items-center justify-center">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold">{t.stylistTitle}</h2>
                  <p className="text-[10px] text-[#E5B96F]">{t.stylistSub}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowGeminiInput((v) => !v)}
                  title="Optional Gemini API Key (RAM only)"
                  className={`p-2 rounded-full ${showGeminiInput ? 'bg-[#E5B96F]/20 text-[#E5B96F]' : 'hover:bg-white/10'}`}
                >
                  <KeyRound className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => setStylistOpen(false)} className="p-2 rounded-full hover:bg-white/10">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {showGeminiInput && (
              <div className="px-4 py-2.5 bg-black/35 border-b border-white/10 space-y-1">
                <input
                  type="password"
                  value={geminiApiKey}
                  onChange={(e) => setGeminiApiKey(e.target.value)}
                  placeholder="Optional Gemini API Key (kept in RAM only)"
                  className="w-full px-3 py-1.5 rounded-lg bg-[#0D0817] border border-white/15 text-xs"
                />
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {stylistMessages.map((msg) => (
                <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs whitespace-pre-line leading-relaxed ${
                      msg.role === 'user' ? 'bg-[#7C3AED] text-white' : 'bg-white/[0.06] border border-white/10 text-[#FAF7F2]'
                    }`}
                  >
                    {msg.text}
                  </div>
                  {msg.products?.length > 0 && (
                    <div className="grid grid-cols-2 gap-2 mt-2 w-full max-w-[92%]">
                      {msg.products.map((p) => (
                        <div key={p.id} className="rounded-xl overflow-hidden bg-white/[0.05] border border-white/10">
                          <div className="aspect-[3/4]">
                            <ProductPhoto product={p} />
                          </div>
                          <div className="p-2 space-y-1">
                            <p className="text-[10px] font-semibold truncate">{lang === 'bn' && PRODUCT_BN[p.id] ? PRODUCT_BN[p.id].name : p.name}</p>
                            <p className="text-[10px] font-bold text-[#E5B96F]">{formatUSD(p.priceBDT)}</p>
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setTryOnProductId(p.id);
                                  setStylistOpen(false);
                                  setActiveView('tryon');
                                }}
                                className="flex-1 py-1 rounded-lg bg-[#7C3AED]/80 text-[9px] font-semibold"
                              >
                                {t.tryOnBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => addToCart(p, p.sizes[0])}
                                className="flex-1 py-1 rounded-lg bg-[#E5B96F] text-[#140D1B] text-[9px] font-bold"
                              >
                                {lang === 'bn' ? 'ব্যাগ' : 'Bag'}
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <div ref={stylistEndRef} />
            </div>

            <div className="px-4 pb-2 flex gap-1.5 overflow-x-auto">
              {(lang === 'bn'
                ? ['$200 এর নিচে শাড়ি', 'বিয়ে ও ব্রাইডাল', 'ডেলিভারি চার্জ', 'লাইভ শিপমেন্ট']
                : ['Saree under $200', 'Bridal collection', 'Delivery fees', 'Live shipments']
              ).map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleStylistSend(chip)}
                  className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-[#7C3AED]/40 text-[10px] font-medium whitespace-nowrap"
                >
                  {chip}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleStylistSend();
              }}
              className="p-3 border-t border-white/10 flex gap-2"
            >
              <input
                value={stylistInput}
                onChange={(e) => setStylistInput(e.target.value)}
                placeholder={t.stylistPlaceholder}
                className="flex-1 px-3.5 py-2.5 rounded-full bg-[#0D0817] border border-white/15 text-xs focus:outline-none focus:border-[#7C3AED]"
              />
              <button
                type="submit"
                disabled={stylistBusy}
                className="w-10 h-10 rounded-full bg-[#7C3AED] flex items-center justify-center shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end">
          <div className="w-72 h-full bg-[#140D20] border-l border-white/10 text-white p-5 space-y-4 flex flex-col">
            <div className="flex items-center justify-between">
              <span className="font-semibold tracking-widest text-[#E5B96F]">{t.menuTitle}</span>
              <button type="button" onClick={() => setMobileMenuOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#A79CB8]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeView !== 'store') setActiveView('store');
                }}
                placeholder={t.searchPlaceholder}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0D0817] border border-white/15 text-xs text-white focus:outline-none focus:border-[#7C3AED]"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setActiveView('store');
                addToast(
                  lang === 'bn' ? `উইশলিস্টে ${wishlist.length}টি পোশাক আছে।` : `${wishlist.length} piece(s) in your wishlist.`,
                  'info'
                );
              }}
              className="w-full px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <Heart className={`w-3.5 h-3.5 ${wishlist.length ? 'text-[#E5B96F] fill-[#E5B96F]' : 'text-[#A79CB8]'}`} />
                {lang === 'bn' ? 'উইশলিস্ট' : 'Wishlist'}
              </span>
              <span className="text-[#E5B96F]">{wishlist.length}</span>
            </button>
            {currentUser && (
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#E5B96F] text-[#140D1B] text-xs font-bold flex items-center justify-center uppercase shrink-0">
                    {currentUser.name?.[0] || 'U'}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{currentUser.name}</p>
                    <p className="text-[10px] text-[#9F96B0] truncate">{currentUser.email}</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold">
                  <ShieldCheck className="w-3 h-3" /> {t.twoFaProtected} · {localizeText(ROLE_BN, activeRole, lang)}
                </span>
              </div>
            )}
            <div className="space-y-1.5 text-sm">
              {[
                { id: 'store', label: t.menuStore },
                { id: 'tryon', label: t.menuTryOn },
                { id: 'shipments', label: t.menuShipments },
                { id: 'atlassian', label: t.menuAtlassian },
                { id: 'auth', label: currentUser ? t.menuAccount : t.menuAuth },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveView(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl flex items-center justify-between ${
                    activeView === item.id ? 'bg-[#7C3AED] text-white font-semibold' : 'hover:bg-white/5 text-[#C8BED8]'
                  }`}
                >
                  <span>{item.label}</span>
                  <ChevronRight className="w-4 h-4 opacity-60" />
                </button>
              ))}
            </div>
            <div className="pt-4 border-t border-white/10 space-y-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`flex-1 py-2 rounded-xl text-xs font-semibold border ${
                    lang === 'en' ? 'border-[#E5B96F] bg-[#E5B96F]/20 text-[#E5B96F]' : 'border-white/15 text-[#BEB4CE]'
                  }`}
                >
                  English (EN)
                </button>
                <button
                  type="button"
                  onClick={() => setLang('bn')}
                  className={`flex-1 py-2 rounded-xl text-xs font-semibold border ${
                    lang === 'bn' ? 'border-[#E5B96F] bg-[#E5B96F]/20 text-[#E5B96F]' : 'border-white/15 text-[#BEB4CE]'
                  }`}
                >
                  বাংলা
                </button>
              </div>
              <button
                type="button"
                onClick={() => setTheme((th) => (th === 'dark' ? 'light' : 'dark'))}
                className="w-full py-2 rounded-xl border border-white/15 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-white/5"
              >
                {isDark ? <Sun className="w-3.5 h-3.5 text-[#E5B96F]" /> : <Moon className="w-3.5 h-3.5 text-[#D8B4FE]" />}
                {isDark ? t.lightMode : t.darkMode}
              </button>
            </div>
            {currentUser && (
              <div className="mt-auto pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => handleSignOut(false)}
                  className="w-full py-3 rounded-xl border border-rose-500/45 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-sm font-semibold flex items-center justify-center gap-2 transition"
                >
                  <LogOut className="w-4 h-4" /> {t.signOut}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
