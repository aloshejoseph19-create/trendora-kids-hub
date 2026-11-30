import { PRODUCTS } from "../../data/products";

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  accentColor: "emerald" | "amber" | "rose" | "sky" | "indigo";
  displayOrder: number;
  productCount: number;
  isActive: boolean;
}

export interface AdminProduct {
  id: string;
  name: string;
  sku: string;
  categoryId?: string;
  category: string;
  price: number;
  originalPrice?: number;
  stock: number;
  inStock: boolean;
  badge?: "Bestseller" | "Organic" | "Sale" | "New" | "Staff Pick" | string;
  images: string[];
  ageGroup: string;
  gender: string;
  description: string;
  material: string;
  careInstructions: string;
  features: string[];
  colors?: any[];
  sizes?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  totalAmount: number;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  status: "pending" | "processing" | "shipped" | "delivered" | "cancelled";
  paymentStatus: "paid" | "pending" | "refunded" | "failed";
  paymentMethod: string;
  trackingNumber?: string;
  notes?: string;
  createdAt: string;
  items: {
    productId: string;
    productName: string;
    productImage: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    size?: string;
    color?: string;
  }[];
}

export interface AdminOffer {
  id: string;
  title: string;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minPurchase: number;
  startDate: string;
  endDate: string;
  usageLimit?: number;
  usedCount: number;
  isActive: boolean;
}

export interface AdminBanner {
  id: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  imageUrl: string;
  badgeText?: string;
  displayOrder: number;
  isActive: boolean;
}

export interface StoreSettings {
  storeName: string;
  storeTagline: string;
  supportEmail: string;
  supportPhone: string;
  whatsappNumber: string;
  currencyCode: string;
  currencySymbol: string;
  freeShippingThreshold: number;
  standardShippingRate: number;
  announcementText: string;
  announcementEnabled: boolean;
  themeAccent: string;
}

// Initial Categories
export const INITIAL_CATEGORIES: AdminCategory[] = [
  {
    id: "cat-1",
    name: "Dresses & Outfits",
    slug: "dresses-and-outfits",
    description: "Breathable, skin-friendly organic cotton dresses and coordinated sets.",
    imageUrl: "/products/sunbeam-tiered-dress.jpg",
    accentColor: "rose",
    displayOrder: 1,
    productCount: 18,
    isActive: true,
  },
  {
    id: "cat-2",
    name: "Everyday Basics",
    slug: "everyday-basics",
    description: "Soft rib rompers, tees, and cozy essentials for daily play.",
    imageUrl: "/products/terry-cloth-romper.jpg",
    accentColor: "amber",
    displayOrder: 2,
    productCount: 14,
    isActive: true,
  },
  {
    id: "cat-3",
    name: "Toys & Games",
    slug: "toys-and-games",
    description: "Handcrafted, non-toxic wooden heirloom toys and sensory puzzles.",
    imageUrl: "/products/wooden-rainbow-stacker.jpg",
    accentColor: "emerald",
    displayOrder: 3,
    productCount: 9,
    isActive: true,
  },
  {
    id: "cat-4",
    name: "Accessories",
    slug: "accessories",
    description: "Sun hats, organic cotton socks, and cozy everyday accents.",
    imageUrl: "/products/organic-cotton-sunhat.jpg",
    accentColor: "sky",
    displayOrder: 4,
    productCount: 7,
    isActive: true,
  },
];

// Initial Products mapped from the store catalog
export const INITIAL_PRODUCTS: AdminProduct[] = PRODUCTS.map((p, idx) => ({
  id: p.id,
  name: p.name,
  sku: `TK-${(100 + idx).toString()}`,
  category: p.category,
  price: p.price,
  originalPrice: p.originalPrice,
  stock: idx === 3 ? 3 : idx === 7 ? 0 : 25 + (idx * 3) % 40,
  inStock: idx !== 7,
  badge: p.badge,
  images: p.images.length > 0 ? p.images : ["/products/sunbeam-tiered-dress.jpg"],
  ageGroup: p.ageGroup,
  gender: p.gender,
  description: p.description,
  material: p.material || "100% GOTS Certified Organic Cotton",
  careInstructions: p.careInstructions || "Machine wash gentle cold, line dry in shade",
  features: p.features || ["Premium soft-wash fabric", "Snag-free snaps", "Non-toxic dyes"],
  createdAt: "2026-10-15T08:30:00Z",
  updatedAt: "2026-11-10T14:20:00Z",
}));

// Initial realistic customer orders
export const INITIAL_ORDERS: AdminOrder[] = [
  {
    id: "ord-1092",
    orderNumber: "TK-1092",
    customerName: "Aarav Sharma",
    customerEmail: "aarav.sharma@example.com",
    customerPhone: "+91 98450 12345",
    shippingAddress: {
      street: "Flat 402, Lotus Palms, Indiranagar",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560038",
      country: "India",
    },
    totalAmount: 78.00,
    subtotal: 78.00,
    discountAmount: 0.00,
    shippingFee: 0.00,
    status: "processing",
    paymentStatus: "paid",
    paymentMethod: "UPI / Razorpay",
    trackingNumber: "DTDC-BLR-89211",
    notes: "Please leave package with security guard if unavailable.",
    createdAt: "2026-11-13T18:45:00Z",
    items: [
      {
        productId: "prod-1",
        productName: "Denim Peter Pan Collar Dress",
        productImage: "/products/sunbeam-tiered-dress.jpg",
        quantity: 1,
        unitPrice: 36.00,
        totalPrice: 36.00,
        size: "3T",
        color: "Denim Blue",
      },
      {
        productId: "prod-3",
        productName: "Woodland Rainbow Stacker",
        productImage: "/products/wooden-rainbow-stacker.jpg",
        quantity: 1,
        unitPrice: 42.00,
        totalPrice: 42.00,
        size: "One Size",
        color: "Natural Beech",
      },
    ],
  },
  {
    id: "ord-1091",
    orderNumber: "TK-1091",
    customerName: "Pooja Varma",
    customerEmail: "pooja.varma@example.com",
    customerPhone: "+91 97412 88765",
    shippingAddress: {
      street: "Villa 12, Green Meadows, Panampilly Nagar",
      city: "Kochi",
      state: "Kerala",
      postalCode: "682036",
      country: "India",
    },
    totalAmount: 64.00,
    subtotal: 64.00,
    discountAmount: 0.00,
    shippingFee: 0.00,
    status: "pending",
    paymentStatus: "pending",
    paymentMethod: "Cash on Delivery",
    notes: "Call before delivery",
    createdAt: "2026-11-13T14:15:00Z",
    items: [
      {
        productId: "prod-2",
        productName: "Organic Terry Cloth Romper",
        productImage: "/products/terry-cloth-romper.jpg",
        quantity: 2,
        unitPrice: 32.00,
        totalPrice: 64.00,
        size: "6-12M",
        color: "Soft Cream",
      },
    ],
  },
  {
    id: "ord-1090",
    orderNumber: "TK-1090",
    customerName: "Rohan & Sneha Patel",
    customerEmail: "sneha.patel@example.com",
    customerPhone: "+91 98200 44321",
    shippingAddress: {
      street: "14th Floor, Skyline Heights, Bandra West",
      city: "Mumbai",
      state: "Maharashtra",
      postalCode: "400050",
      country: "India",
    },
    totalAmount: 115.00,
    subtotal: 135.00,
    discountAmount: 20.00,
    shippingFee: 0.00,
    status: "shipped",
    paymentStatus: "paid",
    paymentMethod: "Credit Card (Visa)",
    trackingNumber: "BLUE-DART-7729103",
    notes: "Gift wrap requested - birthday note included.",
    createdAt: "2026-11-12T10:30:00Z",
    items: [
      {
        productId: "prod-4",
        productName: "Vintage Floral Linen Midi",
        productImage: "/products/sunbeam-tiered-dress.jpg",
        quantity: 1,
        unitPrice: 48.00,
        totalPrice: 48.00,
        size: "4T",
        color: "Blush Pink",
      },
      {
        productId: "prod-5",
        productName: "Montessori Wooden Sorting Board",
        productImage: "/products/wooden-rainbow-stacker.jpg",
        quantity: 1,
        unitPrice: 38.00,
        totalPrice: 38.00,
        size: "One Size",
        color: "Pastel Meadow",
      },
      {
        productId: "prod-6",
        productName: "Wide-Brim Organic Sunhat",
        productImage: "/products/organic-cotton-sunhat.jpg",
        quantity: 1,
        unitPrice: 29.00,
        totalPrice: 29.00,
        size: "Toddler",
        color: "Oatmeal",
      },
    ],
  },
  {
    id: "ord-1089",
    orderNumber: "TK-1089",
    customerName: "Diya Nair",
    customerEmail: "diya.nair@example.com",
    customerPhone: "+91 94471 55678",
    shippingAddress: {
      street: "TC 15/224, Golf Links Road, Kowdiar",
      city: "Thiruvananthapuram",
      state: "Kerala",
      postalCode: "695003",
      country: "India",
    },
    totalAmount: 48.00,
    subtotal: 48.00,
    discountAmount: 0.00,
    shippingFee: 0.00,
    status: "delivered",
    paymentStatus: "paid",
    paymentMethod: "UPI / Google Pay",
    trackingNumber: "DELHIVERY-662918",
    notes: "",
    createdAt: "2026-11-10T11:20:00Z",
    items: [
      {
        productId: "prod-1",
        productName: "Denim Peter Pan Collar Dress",
        productImage: "/products/sunbeam-tiered-dress.jpg",
        quantity: 1,
        unitPrice: 48.00,
        totalPrice: 48.00,
        size: "5-6Y",
        color: "Denim Blue",
      },
    ],
  },
  {
    id: "ord-1088",
    orderNumber: "TK-1088",
    customerName: "Kabir Mehra",
    customerEmail: "k.mehra@example.com",
    customerPhone: "+91 99100 98712",
    shippingAddress: {
      street: "C-42, Defence Colony",
      city: "New Delhi",
      state: "Delhi",
      postalCode: "110024",
      country: "India",
    },
    totalAmount: 32.00,
    subtotal: 32.00,
    discountAmount: 0.00,
    shippingFee: 0.00,
    status: "cancelled",
    paymentStatus: "refunded",
    paymentMethod: "Net Banking",
    notes: "Customer cancelled due to incorrect size selected.",
    createdAt: "2026-11-09T09:10:00Z",
    items: [
      {
        productId: "prod-2",
        productName: "Organic Terry Cloth Romper",
        productImage: "/products/terry-cloth-romper.jpg",
        quantity: 1,
        unitPrice: 32.00,
        totalPrice: 32.00,
        size: "2T",
        color: "Caramel Brown",
      },
    ],
  },
];

// Initial Offers
export const INITIAL_OFFERS: AdminOffer[] = [
  {
    id: "off-1",
    title: "Welcome New Parents",
    code: "WELCOME10",
    discountType: "percentage",
    discountValue: 10,
    minPurchase: 30.00,
    startDate: "2026-10-01",
    endDate: "2026-12-31",
    usageLimit: 500,
    usedCount: 142,
    isActive: true,
  },
  {
    id: "off-2",
    title: "Festive Season Organic Dresses",
    code: "FESTIVE20",
    discountType: "percentage",
    discountValue: 20,
    minPurchase: 75.00,
    startDate: "2026-11-01",
    endDate: "2026-11-30",
    usageLimit: 250,
    usedCount: 89,
    isActive: true,
  },
  {
    id: "off-3",
    title: "Free Express Shipping on Big Bundles",
    code: "FREESHIP",
    discountType: "fixed",
    discountValue: 5,
    minPurchase: 50.00,
    startDate: "2026-09-01",
    endDate: "2026-12-31",
    usageLimit: 1000,
    usedCount: 418,
    isActive: true,
  },
  {
    id: "off-4",
    title: "Diwali Special Clearance",
    code: "DIWALI15",
    discountType: "percentage",
    discountValue: 15,
    minPurchase: 40.00,
    startDate: "2026-10-20",
    endDate: "2026-11-05",
    usageLimit: 100,
    usedCount: 100,
    isActive: false, // Expired
  },
];

// Initial Homepage Banners
export const INITIAL_BANNERS: AdminBanner[] = [
  {
    id: "ban-1",
    title: "Pure Cotton Comfort for Little Explorers",
    subtitle: "GOTS-certified heirloom apparel crafted with zero toxic chemicals.",
    ctaText: "Shop Collection",
    ctaLink: "#catalog-section",
    imageUrl: "/hero-1.jpg",
    badgeText: "New Autumn Drop",
    displayOrder: 1,
    isActive: true,
  },
  {
    id: "ban-2",
    title: "Timeless Wooden Toys & Mindful Play",
    subtitle: "Sustainably harvested non-splinter beechwood toys built for generations.",
    ctaText: "Explore Wooden Toys",
    ctaLink: "#catalog-section",
    imageUrl: "/hero-2.jpg",
    badgeText: "Heirloom Grade",
    displayOrder: 2,
    isActive: true,
  },
  {
    id: "ban-3",
    title: "Everyday Playtime Essentials",
    subtitle: "Super soft terry rompers and easy-wear sets for messy fun.",
    ctaText: "Discover Basics",
    ctaLink: "#catalog-section",
    imageUrl: "/hero-3.jpg",
    badgeText: "Parent Favorite",
    displayOrder: 3,
    isActive: true,
  },
];

// Store Settings (INR Defaults matching schema.sql)
export const INITIAL_SETTINGS: StoreSettings = {
  storeName: "Trendora Kids Hub",
  storeTagline: "Trend That Speaks",
  supportEmail: "support@trendorakidshub.com",
  supportPhone: "+91 97474 76002",
  whatsappNumber: "919747476002",
  currencyCode: "INR",
  currencySymbol: "₹",
  freeShippingThreshold: 999.00,
  standardShippingRate: 99.00,
  announcementText: "✨ SPRING SALE: Enjoy 20% OFF on all organic dresses! Free shipping on orders over ₹999.",
  announcementEnabled: true,
  themeAccent: "emerald",
};

