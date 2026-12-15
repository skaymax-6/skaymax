import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "returned",
  "cancelled",
]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    phone: text("phone").notNull().unique(),
    phoneVerified: boolean("phone_verified").notNull().default(false),
    name: text("name"),
    email: text("email").unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    role: text("role").notNull().default("customer"),
    twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("users_role_check", sql`${table.role} IN ('customer', 'staff', 'admin')`),
  ]
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)]
);

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("accounts_user_id_idx").on(table.userId)]
);

export const verifications = pgTable(
  "verifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)]
);

export const twoFactors = pgTable(
  "two_factors",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    verified: boolean("verified").notNull().default(true),
    failedVerificationCount: integer("failed_verification_count").notNull().default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (table) => [index("two_factors_user_id_idx").on(table.userId)]
);

export const addresses = pgTable(
  "addresses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    line: text("line").notNull(),
    district: text("district").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("addresses_user_id_idx").on(table.userId)]
);

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  nameBn: text("name_bn").notNull(),
});

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id),
    referenceKey: text("reference_key").unique(),
    slug: text("slug").notNull().unique(),
    nameBn: text("name_bn").notNull(),
    descriptionBn: text("description_bn"),
    price: integer("price").notNull(),
    colorTags: text("color_tags").array().notNull().default(sql`'{}'::text[]`),
    searchKeywords: text("search_keywords").notNull().default(""),
    isNewArrival: boolean("is_new_arrival").notNull().default(true),
    isFeatured: boolean("is_featured").notNull().default(false),
    showInHero: boolean("show_in_hero").notNull().default(true),
    /** True = only on ad landings; hidden from main shop, sitemap product URLs, /products/[slug]. */
    isLandingOnly: boolean("is_landing_only").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("products_price_positive", sql`${table.price} > 0`),
    index("products_active_category_idx")
      .on(table.categoryId)
      .where(sql`${table.isActive} = true`),
    index("products_landing_only_idx").on(table.isLandingOnly),
  ]
);

export const productImages = pgTable(
  "product_images",
  {
    id: serial("id").primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    altBn: text("alt_bn"),
    kind: text("kind").notNull().default("gallery"),
    position: integer("position").notNull().default(0),
  },
  (table) => [index("product_images_product_id_idx").on(table.productId)]
);

export const variants = pgTable(
  "variants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    size: text("size").notNull(),
    sku: text("sku").notNull().unique(),
    stock: integer("stock").notNull().default(0),
  },
  (table) => [
    check("variants_stock_nonnegative", sql`${table.stock} >= 0`),
    unique("variants_product_size_unique").on(table.productId, table.size),
  ]
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderNo: bigint("order_no", { mode: "number" }).generatedAlwaysAsIdentity().unique().notNull(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    customerName: text("customer_name").notNull(),
    phone: text("phone").notNull(),
    address: text("address").notNull(),
    district: text("district").notNull(),
    status: orderStatusEnum("status").notNull().default("pending"),
    paymentMethod: text("payment_method").notNull().default("cod"),
    subtotal: integer("subtotal").notNull(),
    deliveryFee: integer("delivery_fee").notNull(),
    total: integer("total").notNull(),
    idempotencyKey: uuid("idempotency_key").notNull().unique(),
    courierProvider: text("courier_provider"),
    courierConsignmentId: text("courier_consignment_id"),
    courierTrackingCode: text("courier_tracking_code"),
    courierStatus: text("courier_status"),
    courierAssignedAt: timestamp("courier_assigned_at", { withTimezone: true }),
    restockedAt: timestamp("restocked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("orders_phone_idx").on(table.phone),
    index("orders_status_created_idx").on(table.status, table.createdAt.desc()),
  ]
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => variants.id),
    nameSnapshot: text("name_snapshot").notNull(),
    sizeSnapshot: text("size_snapshot").notNull(),
    unitPrice: integer("unit_price").notNull(),
    qty: integer("qty").notNull(),
  },
  (table) => [
    check("order_items_qty_positive", sql`${table.qty} > 0`),
    index("order_items_order_id_idx").on(table.orderId),
  ]
);

export const orderEvents = pgTable(
  "order_events",
  {
    id: serial("id").primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    status: orderStatusEnum("status").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("order_events_order_id_idx").on(table.orderId)]
);

export const stockAlerts = pgTable(
  "stock_alerts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    size: text("size").notNull(),
    phone: text("phone").notNull(),
    status: text("status").notNull().default("waiting"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    notifiedAt: timestamp("notified_at", { withTimezone: true }),
  },
  (table) => [
    unique("stock_alerts_product_size_phone_unique").on(
      table.productId,
      table.size,
      table.phone
    ),
    index("stock_alerts_waiting_idx").on(table.productId, table.size, table.status),
  ]
);

export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const landingPages = pgTable(
  "landing_pages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    template: text("template").notNull().default("editorial"),
    status: text("status").notNull().default("draft"),
    seoTitle: text("seo_title").notNull().default(""),
    seoDescription: text("seo_description").notNull().default(""),
    productIds: uuid("product_ids").array().notNull().default(sql`'{}'::uuid[]`),
    content: jsonb("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      "landing_pages_template_check",
      sql`${table.template} IN ('editorial', 'campaign', 'spotlight', 'collection', 'convert')`
    ),
    check("landing_pages_status_check", sql`${table.status} IN ('draft', 'published')`),
    index("landing_pages_status_idx").on(table.status),
  ]
);

/** Admin-created merchandising pages (shirts, seasonal drops, etc.) shown on storefront + nav. */
export const shopCollections = pgTable(
  "shop_collections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    nameBn: text("name_bn").notNull().default(""),
    descriptionBn: text("description_bn").notNull().default(""),
    status: text("status").notNull().default("draft"),
    showInNav: boolean("show_in_nav").notNull().default(true),
    navLabel: text("nav_label").notNull().default(""),
    navOrder: integer("nav_order").notNull().default(100),
    heroImageUrl: text("hero_image_url").notNull().default(""),
    seoTitle: text("seo_title").notNull().default(""),
    seoDescription: text("seo_description").notNull().default(""),
    productIds: uuid("product_ids").array().notNull().default(sql`'{}'::uuid[]`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("shop_collections_status_check", sql`${table.status} IN ('draft', 'published')`),
    index("shop_collections_status_idx").on(table.status),
    index("shop_collections_nav_idx").on(table.showInNav, table.navOrder),
  ]
);
