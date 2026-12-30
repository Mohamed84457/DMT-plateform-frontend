import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  buildGoogleMapsUrl,
  calcDiscountPercent,
  egpStringToPiasters,
  formatPrice,
  formatPriceExact,
  formatRating,
  formatShippingLabel,
  formatVariantLabel,
  FULFILLMENT_LABEL,
  isValidMapUrl,
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  piastersToEgpString,
  safeDecodeSegment,
  safeInternalPath,
  toLatinDigits,
} from "../lib/format";
import {
  addressSchema,
  changePasswordSchema,
  checkoutSchema,
  egyptPhoneSchema,
  locationSchema,
  loginSchema,
  profileNameSchema,
  proofSenderSchema,
  registerSchema,
  resetPasswordSchema,
  reviewSchema,
} from "../schemas/index";
import { useFavoritesStore } from "../lib/favorites-store";
import cloudinaryLoader from "../lib/cloudinary-loader";
import { parseCloudinaryUploadError, validateImageFile } from "../lib/upload";
import { useCartStore } from "../lib/cart-store";
import {
  AUTH_STORAGE_KEY,
  getGuestOrderToken,
  saveGuestOrderToken,
  useAuthStore,
} from "../lib/auth-store";
import {
  ApiError,
  apiFetch,
  getArabicErrorMessage,
  mergeLocalCartWithServer,
} from "../lib/api";
import {
  buildCategoryTree,
  getCategoryBreadcrumb,
  getProductCategoryInfo,
  getSuperCategories,
  isCategoryOrChildActive,
} from "../lib/categories";

// --- Lightweight localStorage polyfill for Node environment ---
class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  key(index: number) {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    this.map.set(key, String(value));
  }
}

const originalFetch = globalThis.fetch;
const originalWindow = (globalThis as { window?: unknown }).window;
const originalLocalStorage = (globalThis as { localStorage?: unknown }).localStorage;

function installMockBrowser() {
  const storage = new MemoryStorage();
  const mockWindow = { localStorage: storage };
  Object.defineProperty(globalThis, "window", { value: mockWindow, configurable: true });
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
  return storage;
}

function restoreGlobals() {
  globalThis.fetch = originalFetch;
  if (originalWindow === undefined) {
    delete (globalThis as { window?: unknown }).window;
  } else {
    Object.defineProperty(globalThis, "window", { value: originalWindow, configurable: true });
  }
  if (originalLocalStorage === undefined) {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  } else {
    Object.defineProperty(globalThis, "localStorage", {
      value: originalLocalStorage,
      configurable: true,
    });
  }
}

// --- 1. Format helpers ---
describe("lib/format", () => {
  it("converts Arabic-Indic digits to Latin digits", () => {
    assert.equal(toLatinDigits("٠١٠١٢٣٤٥٦٧٨"), "01012345678");
    assert.equal(toLatinDigits("٣٥٠.٥٠"), "350.50");
    assert.equal(toLatinDigits("01155556666"), "01155556666");
  });

  it("converts between piasters and EGP strings accurately", () => {
    assert.equal(piastersToEgpString(35000), "350");
    assert.equal(piastersToEgpString(35050), "350.50");
    assert.equal(piastersToEgpString(null), "");
    assert.equal(egpStringToPiasters("350"), 35000);
    assert.equal(egpStringToPiasters("199.99"), 19999);
    assert.equal(egpStringToPiasters("٤٥٠"), 45000);
    assert.ok(Number.isNaN(egpStringToPiasters("-10")));
    assert.ok(Number.isNaN(egpStringToPiasters("abc")));
  });

  it("formats prices in EGP with Latin numerals", () => {
    const whole = formatPrice(35000);
    assert.match(whole, /350/);
    const exact = formatPriceExact(35050);
    assert.match(exact, /350\.50/);
  });

  it("calculates discount percentages safely", () => {
    assert.equal(calcDiscountPercent(30000, 40000), 25);
    assert.equal(calcDiscountPercent(40000, 40000), null);
    assert.equal(calcDiscountPercent(45000, 40000), null);
    assert.equal(calcDiscountPercent(30000, null), null);
  });

  it("formats variant labels and falls back to SKU", () => {
    assert.equal(formatVariantLabel({ color: "أسود", size: "M", sku: "SKU-1" }), "أسود / M");
    assert.equal(formatVariantLabel({ color: "أبيض", sku: "SKU-2" }), "أبيض");
    assert.equal(formatVariantLabel({ sku: "SKU-3" }), "SKU-3");
  });

  it("sanitizes internal redirect paths", () => {
    assert.equal(safeInternalPath("/account/orders"), "/account/orders");
    assert.equal(safeInternalPath("/product/cap?x=1"), "/product/cap?x=1");
    assert.equal(safeInternalPath("https://evil.com"), "/");
    assert.equal(safeInternalPath("//evil.com"), "/");
    assert.equal(safeInternalPath(null), "/");
  });

  it("decodes percent-encoded Arabic and ASCII route slugs safely", () => {
    assert.equal(safeDecodeSegment(encodeURIComponent("ملابس")), "ملابس");
    assert.equal(safeDecodeSegment(encodeURIComponent("إكسسوارات-رجالي")), "إكسسوارات-رجالي");
    assert.equal(safeDecodeSegment("clothing"), "clothing");
    assert.equal(safeDecodeSegment("%E0%A4%A"), "%E0%A4%A");
  });

  it("has complete Arabic status labels including ready_for_pickup and fulfillment", () => {
    assert.equal(ORDER_STATUS_LABEL.new, "جديد");
    assert.equal(ORDER_STATUS_LABEL.ready_for_pickup, "جاهز للاستلام");
    assert.equal(ORDER_STATUS_LABEL.delivered, "اتسلّم");
    assert.equal(PAYMENT_STATUS_LABEL.under_review, "قيد المراجعة");
    assert.equal(PAYMENT_METHOD_LABEL.vodafone_cash, "فودافون كاش");
    assert.equal(FULFILLMENT_LABEL.pickup, "استلام من المتجر");
  });

  it("formats shipping labels, ratings, and validates map URLs", () => {
    assert.equal(formatShippingLabel({ fulfillmentType: "pickup" }), "الاستلام من المتجر");
    assert.equal(
      formatShippingLabel({
        fulfillmentType: "delivery",
        shippingMode: "percent",
        deliveryPercent: 7.5,
      }),
      "التوصيل (7.5%)",
    );
    assert.equal(
      formatShippingLabel({
        fulfillmentType: "delivery",
        shippingMode: "fixed",
        governorate: "القاهرة",
      }),
      "التوصيل (القاهرة)",
    );
    assert.equal(formatRating(4.75), "4.8");
    assert.equal(formatRating(5), "5");
    assert.equal(isValidMapUrl("https://maps.google.com/?q=30,31"), true);
    assert.equal(isValidMapUrl("javascript:alert(1)"), false);
    assert.equal(buildGoogleMapsUrl(30.05, 31.34), "https://maps.google.com/?q=30.05,31.34");
  });
});

// --- 2. Zod schemas ---
describe("schemas", () => {
  it("validates Egyptian phone numbers including Arabic keyboards", () => {
    const ok1 = egyptPhoneSchema.safeParse("01012345678");
    assert.equal(ok1.success, true);
    if (ok1.success) assert.equal(ok1.data, "01012345678");

    const ok2 = egyptPhoneSchema.safeParse("٠١٢٣٤٥٦٧٨٩٠");
    assert.equal(ok2.success, true);
    if (ok2.success) assert.equal(ok2.data, "01234567890");

    assert.equal(egyptPhoneSchema.safeParse("01412345678").success, false);
    assert.equal(egyptPhoneSchema.safeParse("0101234").success, false);
  });

  it("validates login and register schemas", () => {
    assert.equal(
      loginSchema.safeParse({ email: " USER@EXAMPLE.COM ", password: "secret" }).success,
      true,
    );
    const parsedLogin = loginSchema.parse({ email: " USER@EXAMPLE.COM ", password: "x" });
    assert.equal(parsedLogin.email, "user@example.com");

    assert.equal(
      registerSchema.safeParse({
        name: "أحمد",
        email: "ahmed@test.com",
        password: "short",
      }).success,
      false,
    );
    assert.equal(
      registerSchema.safeParse({
        name: "أحمد",
        email: "ahmed@test.com",
        password: "strongpassword123",
      }).success,
      true,
    );
  });

  it("checks password confirmation matches in reset and change password schemas", () => {
    assert.equal(
      resetPasswordSchema.safeParse({
        newPassword: "password123",
        confirmPassword: "different123",
      }).success,
      false,
    );
    assert.equal(
      resetPasswordSchema.safeParse({
        newPassword: "password123",
        confirmPassword: "password123",
      }).success,
      true,
    );
    assert.equal(
      changePasswordSchema.safeParse({
        currentPassword: "old",
        newPassword: "newpassword1",
        confirmPassword: "newpassword1",
      }).success,
      true,
    );
  });

  it("validates checkout for delivery vs pickup, location, review, and profile schemas", () => {
    const deliveryOk = checkoutSchema.safeParse({
      fulfillmentType: "delivery",
      name: "محمود علي",
      phone: "٠١١٢٢٣٣٤٤٥٥",
      governorate: "القاهرة",
      city: "مدينة نصر",
      address: "شارع عباس العقاد عمارة 12",
      paymentMethod: "vodafone_cash",
    });
    assert.equal(deliveryOk.success, true);
    if (deliveryOk.success) {
      assert.equal(deliveryOk.data.phone, "01122334455");
    }

    const deliveryMissingAddr = checkoutSchema.safeParse({
      fulfillmentType: "delivery",
      name: "محمود علي",
      phone: "01122334455",
      paymentMethod: "cod",
    });
    assert.equal(deliveryMissingAddr.success, false);

    const pickupOk = checkoutSchema.safeParse({
      fulfillmentType: "pickup",
      name: "أحمد علي",
      phone: "01012345678",
      paymentMethod: "cod",
    });
    assert.equal(pickupOk.success, true);

    assert.equal(
      locationSchema.safeParse({
        lat: 30.0511,
        lng: 31.3452,
        mapUrl: "https://maps.google.com/?q=30.0511,31.3452",
      }).success,
      true,
    );
    assert.equal(
      locationSchema.safeParse({
        lat: 99,
        lng: 31,
      }).success,
      false,
    );
    assert.equal(
      locationSchema.safeParse({
        lat: 30,
        lng: 31,
        mapUrl: "ftp://bad.example.com",
      }).success,
      false,
    );

    assert.equal(reviewSchema.safeParse({ comment: "خامة ممتازة", rating: 5 }).success, true);
    assert.equal(reviewSchema.safeParse({ comment: "تعليق فقط بدون نجوم", rating: null }).success, true);
    assert.equal(reviewSchema.safeParse({ comment: "   ", rating: 4 }).success, false);
    assert.equal(reviewSchema.safeParse({ comment: "ممتاز", rating: 6 }).success, false);

    assert.equal(profileNameSchema.safeParse({ name: "أحمد", phone: "" }).success, true);
    assert.equal(profileNameSchema.safeParse({ name: "أحمد", phone: "٠١٠٠٠٠٠٠٠٠٠" }).success, true);
    assert.equal(profileNameSchema.safeParse({ name: "أ", phone: "" }).success, false);

    assert.equal(proofSenderSchema.safeParse({ senderPhone: "01599887766" }).success, true);

    assert.equal(
      addressSchema.safeParse({
        label: "البيت",
        recipientName: "سارة محمد",
        phone: "01099887766",
        governorate: "الجيزة",
        city: "الدقي",
        address: "شارع التحرير عمارة 5",
        isDefault: true,
      }).success,
      true,
    );
  });
});

// --- 3. Cloudinary loader & upload validation ---
describe("lib/cloudinary-loader & lib/upload", () => {
  const originalCloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

  afterEach(() => {
    if (originalCloud === undefined) {
      delete process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    } else {
      process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME = originalCloud;
    }
  });

  it("handles local paths, external URLs, and Cloudinary public IDs", () => {
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME = "demo-cloud";

    assert.equal(cloudinaryLoader({ src: "/logo.svg", width: 200 }), "/logo.svg?w=200");
    assert.equal(
      cloudinaryLoader({ src: "https://example.com/pic.jpg", width: 300 }),
      "https://example.com/pic.jpg",
    );
    assert.equal(
      cloudinaryLoader({ src: "dmt/products/abc", width: 640, quality: 80 }),
      "https://res.cloudinary.com/demo-cloud/image/upload/f_auto,q_80,c_limit,w_640/dmt/products/abc",
    );
    assert.equal(
      cloudinaryLoader({ src: "/dmt/products/abc".replace("/", ""), width: 400 }),
      "https://res.cloudinary.com/demo-cloud/image/upload/f_auto,q_auto,c_limit,w_400/dmt/products/abc",
    );

    delete process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    assert.equal(cloudinaryLoader({ src: "dmt/products/abc", width: 400 }), "");
  });

  it("validates image MIME type and max 5MB size", () => {
    const validFile = new File([new Uint8Array(1024)], "photo.jpg", { type: "image/jpeg" });
    assert.equal(validateImageFile(validFile), null);

    const invalidType = new File(["hello"], "doc.pdf", { type: "application/pdf" });
    assert.ok(validateImageFile(invalidType));

    const tooLarge = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "huge.png", {
      type: "image/png",
    });
    assert.ok(validateImageFile(tooLarge));
  });

  it("parses Cloudinary upload errors into actionable Arabic messages", () => {
    assert.match(
      parseCloudinaryUploadError(
        401,
        JSON.stringify({ error: { message: "Invalid Signature abc123" } }),
      ),
      /CLOUDINARY_API_SECRET/,
    );
    assert.match(
      parseCloudinaryUploadError(
        401,
        JSON.stringify({ error: { message: "Unknown API key 12345" } }),
      ),
      /CLOUDINARY_API_KEY/,
    );
    assert.match(
      parseCloudinaryUploadError(
        400,
        JSON.stringify({ error: { message: "Stale request - reported time is..." } }),
      ),
      /Stale request/,
    );
    assert.match(
      parseCloudinaryUploadError(
        400,
        JSON.stringify({ error: { message: "Unsupported format" } }),
      ),
      /Unsupported format/,
    );
    assert.match(parseCloudinaryUploadError(500, "not-json"), /500/);
  });
});

// --- 4. Cart store ---
describe("lib/cart-store", () => {
  beforeEach(() => {
    installMockBrowser();
    useCartStore.getState().clear();
  });

  afterEach(() => {
    restoreGlobals();
  });

  it("adds, merges duplicates, clamps max 100, updates qty, and removes items", () => {
    const store = useCartStore.getState();
    store.addItem({ productId: "p1", variantId: "v1", qty: 2 });
    store.addItem({ productId: "p1", variantId: "v1", qty: 3 });
    store.addItem({ productId: "p2", variantId: "v2", qty: 1 });

    assert.equal(useCartStore.getState().items.length, 2);
    assert.equal(useCartStore.getState().items[0].qty, 5);

    store.addItem({ productId: "p1", variantId: "v1", qty: 150 });
    assert.equal(useCartStore.getState().items[0].qty, 100);

    store.setQty("p1", "v1", 0);
    assert.equal(useCartStore.getState().items.length, 1);
    assert.equal(useCartStore.getState().items[0].productId, "p2");

    store.removeItem("p2", "v2");
    assert.equal(useCartStore.getState().items.length, 0);
  });
});

// --- 5. Auth store & API client (JWT + auto-refresh, no cookies) ---
describe("lib/auth-store & lib/api", () => {
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = installMockBrowser();
    useAuthStore.getState().clearSession();
  });

  afterEach(() => {
    restoreGlobals();
  });

  const sampleUser = {
    id: "64b000000000000000000001",
    name: "Test User",
    email: "test@example.com",
    emailVerified: true,
    image: null,
    role: "user" as const,
  };

  it("persists and restores JWT session and guest order tokens in localStorage", () => {
    useAuthStore.getState().setSession(
      {
        tokenType: "Bearer",
        accessToken: "acc-1",
        refreshToken: "ref-1",
        expiresIn: 900,
        refreshExpiresIn: 604800,
      },
      sampleUser,
    );

    const saved = storage.getItem(AUTH_STORAGE_KEY);
    assert.ok(saved);
    assert.equal(useAuthStore.getState().user?.email, "test@example.com");

    saveGuestOrderToken("dmt-1042", "tok-secret");
    assert.equal(getGuestOrderToken("DMT-1042"), "tok-secret");
    assert.equal(getGuestOrderToken("DMT-9999"), null);

    useAuthStore.getState().clearSession();
    assert.equal(storage.getItem(AUTH_STORAGE_KEY), null);
    assert.equal(useAuthStore.getState().user, null);
  });

  it("attaches Bearer token and retries once after refreshing an expired access token", async () => {
    useAuthStore.getState().setSession(
      {
        tokenType: "Bearer",
        accessToken: "old-access",
        refreshToken: "valid-refresh",
        expiresIn: 900,
        refreshExpiresIn: 604800,
      },
      sampleUser,
    );

    const calls: Array<{ url: string; auth: string | null }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = new Headers(init?.headers);
      calls.push({ url, auth: headers.get("Authorization") });

      if (url === "/api/me/orders" && headers.get("Authorization") === "Bearer old-access") {
        return new Response(
          JSON.stringify({ error: { code: "TOKEN_EXPIRED", message: "Expired" } }),
          { status: 401, headers: { "Content-Type": "application/json" } },
        );
      }

      if (url === "/api/auth/refresh") {
        return new Response(
          JSON.stringify({
            tokenType: "Bearer",
            accessToken: "new-access",
            refreshToken: "new-refresh",
            expiresIn: 900,
            refreshExpiresIn: 604800,
            user: sampleUser,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      if (url === "/api/me/orders" && headers.get("Authorization") === "Bearer new-access") {
        return new Response(JSON.stringify({ orders: [], pagination: { page: 1, limit: 10, total: 0, pages: 0 } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }

      return new Response("Not found", { status: 404 });
    }) as typeof fetch;

    const result = await apiFetch<{ orders: unknown[] }>("/api/me/orders", {
      auth: "required",
    });
    assert.deepEqual(result.orders, []);
    assert.equal(useAuthStore.getState().accessToken, "new-access");
    assert.equal(useAuthStore.getState().refreshToken, "new-refresh");
    assert.equal(calls.length, 3);
    assert.equal(calls[0].auth, "Bearer old-access");
    assert.equal(calls[1].url, "/api/auth/refresh");
    assert.equal(calls[2].auth, "Bearer new-access");
  });

  it("clears session when refresh returns 401 revoked", async () => {
    useAuthStore.getState().setSession(
      {
        tokenType: "Bearer",
        accessToken: "expired",
        refreshToken: "revoked-refresh",
        expiresIn: -10, // force proactive refresh
        refreshExpiresIn: 604800,
      },
      sampleUser,
    );

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({ error: { code: "REFRESH_TOKEN_REVOKED", message: "Revoked" } }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      )) as typeof fetch;

    await assert.rejects(
      () => apiFetch("/api/me/profile", { auth: "required" }),
      (err: unknown) => err instanceof ApiError && err.status === 401,
    );
    assert.equal(useAuthStore.getState().accessToken, null);
    assert.equal(useAuthStore.getState().user, null);
  });

  it("merges local cart items with server cart", async () => {
    useAuthStore.getState().setSession(
      {
        tokenType: "Bearer",
        accessToken: "valid-acc",
        refreshToken: "valid-ref",
        expiresIn: 900,
        refreshExpiresIn: 604800,
      },
      sampleUser,
    );

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      assert.equal(String(input), "/api/me/cart/merge");
      return new Response(
        JSON.stringify({
          cart: {
            items: [
              { productId: "p1", variantId: "v1", qty: 4, isActive: true },
              { productId: "p2", variantId: "v2", qty: 1, isActive: false },
            ],
            subtotal: 10000,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }) as typeof fetch;

    const merged = await mergeLocalCartWithServer([{ productId: "p1", variantId: "v1", qty: 2 }]);
    assert.deepEqual(merged, [{ productId: "p1", variantId: "v1", qty: 4 }]);
  });

  it("maps API error codes to Arabic messages while preserving stock item details", () => {
    assert.equal(
      getArabicErrorMessage(new ApiError(401, "INVALID_CREDENTIALS", "Bad login")),
      "البريد الإلكتروني أو كلمة المرور غير صحيحة",
    );
    assert.equal(
      getArabicErrorMessage(new ApiError(403, "PURCHASE_REQUIRED", "No order")),
      "يمكن فقط للعملاء الذين استلموا المنتج كتابة تعليق أو تقييم",
    );
    assert.equal(
      getArabicErrorMessage(new ApiError(400, "PICKUP_DISABLED", "Disabled")),
      "الاستلام من المتجر غير متاح حالياً",
    );
    assert.equal(
      getArabicErrorMessage(new ApiError(409, "ORDER_CANNOT_BE_CANCELLED", "Cannot")),
      "لا يمكن إلغاء هذا الطلب في حالته الحالية",
    );
    assert.equal(
      getArabicErrorMessage(
        new ApiError(409, "OUT_OF_STOCK", 'Insufficient stock for "تيشيرت" (أسود / M)'),
      ),
      'Insufficient stock for "تيشيرت" (أسود / M)',
    );
    assert.equal(
      getArabicErrorMessage(new ApiError(409, "CATEGORY_HAS_CHILDREN", "Has children")),
      "لا يمكن حذف أو نقل قسم رئيسي يحتوي على أقسام فرعية، احذفها أو انقلها أولاً",
    );
    assert.equal(
      getArabicErrorMessage(new ApiError(400, "CATEGORY_MAX_DEPTH", "Too deep")),
      "يمكن إضافة الأقسام الفرعية تحت قسم رئيسي فقط",
    );
  });

  it("builds category trees, breadcrumbs, active checks, and product category labels", () => {
    const categories = [
      { _id: "sup1", name: "ملابس", slug: "clothing", parentId: null, order: 1, isActive: true },
      { _id: "sub2", name: "بناطيل", slug: "pants", parentId: "sup1", order: 2, isActive: true },
      { _id: "sub1", name: "تيشيرتات", slug: "t-shirts", parentId: "sup1", order: 1, isActive: true },
      { _id: "sup2", name: "إكسسوارات", slug: "accessories", order: 2, isActive: true },
      { _id: "orphan", name: "قسم تائه", slug: "orphan", parentId: "missing", order: 3, isActive: true },
    ];

    const { superCategories, orphanSubcategories } = buildCategoryTree(categories);
    assert.deepEqual(
      superCategories.map((c) => c._id),
      ["sup1", "sup2"],
    );
    assert.deepEqual(
      superCategories[0].subcategories.map((c) => c._id),
      ["sub1", "sub2"],
    );
    assert.deepEqual(
      orphanSubcategories.map((c) => c._id),
      ["orphan"],
    );
    assert.deepEqual(
      getSuperCategories(categories).map((c) => c._id),
      ["sup1", "sup2"],
    );

    assert.equal(isCategoryOrChildActive("/category/clothing", superCategories[0]), true);
    assert.equal(isCategoryOrChildActive("/category/t-shirts", superCategories[0]), true);
    assert.equal(isCategoryOrChildActive("/category/accessories", superCategories[0]), false);

    const subCrumb = getCategoryBreadcrumb(categories[2], categories);
    assert.equal(subCrumb.parent?._id, "sup1");
    assert.equal(subCrumb.current?._id, "sub1");

    const populatedInfo = getProductCategoryInfo({
      _id: "sub1",
      name: "تيشيرتات",
      slug: "t-shirts",
      parentId: { _id: "sup1", name: "ملابس", slug: "clothing" },
    });
    assert.equal(populatedInfo.label, "ملابس / تيشيرتات");
    assert.equal(populatedInfo.parent?.slug, "clothing");

    const fallbackInfo = getProductCategoryInfo("sub2", categories);
    assert.equal(fallbackInfo.label, "ملابس / بناطيل");
    assert.equal(fallbackInfo.parent?._id, "sup1");
  });

  it("toggles favorites optimistically and rolls back on failure", async () => {
    useAuthStore.getState().setSession(
      {
        tokenType: "Bearer",
        accessToken: "valid-acc",
        refreshToken: "valid-ref",
        expiresIn: 900,
        refreshExpiresIn: 604800,
      },
      sampleUser,
    );
    useFavoritesStore.getState().clear();

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ productId: "p1", isFavorite: true, favorite: true }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch;

    const added = await useFavoritesStore.getState().toggle("p1");
    assert.equal(added, true);
    assert.deepEqual(useFavoritesStore.getState().ids, ["p1"]);

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: { code: "INTERNAL_ERROR", message: "boom" } }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch;

    await assert.rejects(() => useFavoritesStore.getState().toggle("p1"));
    assert.deepEqual(useFavoritesStore.getState().ids, ["p1"]);
  });
});
