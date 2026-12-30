export type UserRole = "user" | "manager" | "admin";
export type ProductStatus = "draft" | "active" | "archived";
export type PaymentMethod = "cod" | "vodafone_cash" | "instapay";
export type PaymentStatus =
  | "pending"
  | "awaiting_proof"
  | "under_review"
  | "paid"
  | "rejected";
export type OrderStatus =
  | "new"
  | "confirmed"
  | "shipped"
  | "ready_for_pickup"
  | "delivered"
  | "cancelled";
export type FulfillmentType = "delivery" | "pickup";
export type ShippingMode = "fixed" | "percent";

export interface CustomerLocation {
  lat: number;
  lng: number;
  mapUrl?: string;
}

export interface PickupInfo {
  enabled: boolean;
  address: string;
  phone: string;
  instructions: string;
}

export interface PickupDetailsSnapshot {
  address: string;
  phone: string;
  instructions: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  role: UserRole;
}

export interface AdminUser extends PublicUser {
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserDetail {
  user: AdminUser;
  profile: Profile | null;
  stats: {
    orderCount: number;
    reviewCount: number;
  };
}

export interface TokenPair {
  tokenType: "Bearer";
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  refreshExpiresIn: number;
}

export interface AuthResponse extends TokenPair {
  user: PublicUser;
  verificationEmailSent?: boolean;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  imagePublicId?: string | null;
  order: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoryWithSubcategories extends Category {
  subcategories: Category[];
}

export interface ProductImage {
  publicId: string;
  alt: string;
}

export interface ProductVariant {
  _id: string;
  sku: string;
  size?: string;
  color?: string;
  available: number;
  reserved?: number;
}

export interface CategoryParentRef {
  _id: string;
  name: string;
  slug: string;
}

export interface CategoryRef {
  _id: string;
  name: string;
  slug: string;
  parentId?: CategoryParentRef | string | null;
}

export interface Product {
  _id: string;
  title: string;
  slug: string;
  description: string;
  price: number; // integer piasters
  compareAtPrice?: number | null;
  categoryId: CategoryRef | string;
  images: ProductImage[];
  variants: ProductVariant[];
  featured: boolean;
  status: ProductStatus;
  inStock?: boolean;
  isFavorite?: boolean;
  ratingAverage?: number;
  ratingCount?: number;
  reviewCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

// --- Reviews ---
export interface Review {
  _id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number | null;
  comment: string;
  verifiedPurchase: boolean;
  isEdited: boolean;
  isMine?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewProductRef {
  _id: string;
  title: string;
  slug: string;
  price?: number;
  images?: ProductImage[];
  status: ProductStatus;
}

export interface PopulatedReview extends Omit<Review, "productId"> {
  productId: ReviewProductRef | string | null;
}

export interface ReviewSummary {
  ratingAverage: number;
  ratingCount: number;
  reviewCount: number;
  distribution: Record<"1" | "2" | "3" | "4" | "5", number>;
}

export type ReviewEligibilityReason =
  | "UNAUTHENTICATED"
  | "NOT_PURCHASED"
  | "ALREADY_REVIEWED"
  | "ELIGIBLE";

export interface ReviewEligibility {
  canReview: boolean;
  hasReviewed: boolean;
  reason: ReviewEligibilityReason;
  myReview?: Review | null;
}

export interface ProductReviewsResponse {
  reviews: Review[];
  summary: ReviewSummary;
  eligibility: ReviewEligibility;
  pagination: Pagination;
}

// --- Favorites ---
export interface FavoriteItem {
  _id: string;
  productId: string;
  favoritedAt: string;
  isAvailable: boolean;
  product: Product | null;
}

export interface FavoritesResponse {
  favorites: FavoriteItem[];
  pagination: Pagination;
}

// --- Cart & Checkout ---
export interface CartItemInput {
  productId: string;
  variantId: string;
  qty: number;
}

export interface HydratedCartItem {
  productId: string;
  variantId: string;
  qty: number;
  title: string | null;
  slug: string | null;
  price: number;
  imagePublicId: string | null;
  variant: {
    sku: string;
    size?: string;
    color?: string;
    available: number;
  } | null;
  isActive: boolean;
  inStock: boolean;
  lineTotal: number;
}

export interface HydratedCart {
  items: HydratedCartItem[];
  subtotal: number;
}

export interface QuotedLineItem {
  productId: string;
  variantId: string;
  title: string;
  slug: string;
  variantLabel: string;
  sku: string;
  price: number;
  qty: number;
  available: number;
  inStock: boolean;
  lineTotal: number;
  imagePublicId?: string;
}

export interface QuoteIssue {
  code: string;
  productId?: string;
  variantId?: string;
  message: string;
  available?: number;
}

export interface CheckoutQuote {
  items: QuotedLineItem[];
  fulfillmentType: FulfillmentType;
  subtotal: number;
  shipping: number;
  shippingMode: ShippingMode;
  deliveryPercent: number;
  discount: number;
  total: number;
  freeShippingThreshold: number | null;
  currency: string;
  governorate: string | null;
  pickup?: PickupInfo | null;
  isValid: boolean;
  issues: QuoteIssue[];
}

// --- Orders ---
export interface OrderCustomer {
  name: string;
  phone: string;
  governorate?: string;
  city?: string;
  address?: string;
  location?: CustomerLocation | null;
  notes?: string;
}

export interface OrderItem {
  productId: string;
  variantId: string;
  title: string;
  variantLabel: string;
  price: number;
  qty: number;
  imagePublicId?: string;
}

export interface OrderHistoryEntry {
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  by?: string;
  at: string;
  note?: string;
}

export interface PublicOrder {
  orderNumber: string;
  fulfillmentType: FulfillmentType;
  pickupDetails?: PickupDetailsSnapshot | null;
  deliveryPercentApplied?: number;
  customer: OrderCustomer;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentProof: {
    senderPhone: string;
    uploadedAt: string;
  } | null;
  status: OrderStatus;
  canUploadProof: boolean;
  canCancel?: boolean;
  history: OrderHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminOrder {
  _id: string;
  orderNumber: string;
  userId: string | null;
  fulfillmentType: FulfillmentType;
  pickupDetails?: PickupDetailsSnapshot | null;
  deliveryPercentApplied?: number;
  customer: OrderCustomer;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  hasPaymentProof: boolean;
  paymentProof: {
    senderPhone: string;
    uploadedAt: string;
    format?: "jpg" | "jpeg" | "png" | "webp";
  } | null;
  status: OrderStatus;
  allowedNextStatuses: OrderStatus[];
  history: OrderHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface PaymentInstructions {
  method: PaymentMethod;
  number?: string;
  handle?: string;
  amount: number;
}

// --- Settings ---
export interface PublicSettings {
  store: {
    name: string;
    description: string;
    phone: string;
    whatsapp: string;
    email: string;
    address: string;
    currency: string;
  };
  shipping: {
    mode: ShippingMode;
    defaultFee: number;
    deliveryPercent: number;
    freeShippingThreshold: number | null;
    governorates: Array<{ name: string; fee: number }>;
  };
  pickup: PickupInfo;
  payments: {
    cod: { enabled: boolean };
    vodafoneCash: { enabled: boolean; number?: string };
    instapay: { enabled: boolean; handle?: string };
  };
}

export interface AdminSettings {
  _id: string;
  store: {
    name: string;
    description: string;
    phone: string;
    whatsapp: string;
    email: string;
    address: string;
    currency: string;
  };
  shipping: {
    mode: ShippingMode;
    defaultFee: number;
    deliveryPercent: number;
    freeShippingThreshold: number | null;
    governorates: Array<{ name: string; fee: number; enabled: boolean }>;
  };
  pickup: PickupInfo;
  payments: {
    cod: { enabled: boolean };
    vodafoneCash: { enabled: boolean; number: string };
    instapay: { enabled: boolean; handle: string };
  };
  updatedAt?: string;
}

// --- Profile ---
export interface SavedAddress {
  _id?: string;
  label: string;
  recipientName: string;
  phone: string;
  governorate: string;
  city: string;
  address: string;
  location?: CustomerLocation | null;
  notes?: string;
  isDefault: boolean;
}

export interface Profile {
  userId: string;
  name?: string;
  phone?: string | null;
  addresses: SavedAddress[];
}

export interface SignedUpload {
  cloudName: string;
  apiKey: string;
  signature: string;
  params: Record<string, string | number | boolean>;
}

export interface LowStockItem {
  productId: string;
  title: string;
  slug: string;
  status: ProductStatus;
  variantId: string;
  sku: string;
  size?: string;
  color?: string;
  available: number;
  reserved: number;
}

export interface ManagerDashboard {
  role: "manager";
  lowStockThreshold: number;
  lowStock: LowStockItem[];
}

export interface AdminDashboard {
  role: "admin";
  lowStockThreshold: number;
  sales: {
    totalRevenue: number;
    paidOrdersCount: number;
    todayRevenue: number;
    todayPaidOrders: number;
    monthRevenue: number;
    monthPaidOrders: number;
  };
  ordersByStatus: Record<OrderStatus, number>;
  ordersByFulfillmentType?: Record<FulfillmentType, number>;
  ordersByPaymentStatus: Record<PaymentStatus, number>;
  awaitingReviewCount: number;
  totalReviews?: number;
  totalFavorites?: number;
  staleUnpaidTransfers: Array<{
    _id: string;
    orderNumber: string;
    fulfillmentType?: FulfillmentType;
    customer: { name: string; phone: string };
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    total: number;
    createdAt: string;
  }>;
  lowStock: LowStockItem[];
}

export type DashboardData = ManagerDashboard | AdminDashboard;

export interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}
