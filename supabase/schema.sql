-- ==============================================================================
-- TRENDORA KIDS HUB - PRODUCTION DATABASE SCHEMA & SECURITY POLICIES
-- Target Engine: Supabase / PostgreSQL 15+
-- Security Audited: Tamper-Proof Orders, Row-Locking Anti-Overselling,
-- Automated Restock on Cancellation, Zero Privilege Escalation, Strict RLS
-- Currency: Indian Rupee (INR ₹)
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. CORE SECURITY & UTILITY FUNCTIONS
-- All functions are hardened with SECURITY DEFINER and SET search_path = ''
-- with fully schema-qualified object references to eliminate search-path injection.

-- A. Auto-update timestamp trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = pg_catalog.now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- B. Security Gatekeeper: Check if current authenticated user is an admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.admin_profiles
    WHERE id = auth.uid()
      AND role IN ('owner', 'admin', 'editor')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- C. Security Gatekeeper: Check if current authenticated user is the Store Owner
CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.admin_profiles
    WHERE id = auth.uid()
      AND role = 'owner'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- 3. TABLES

-- A. CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  image_url TEXT,
  accent_color TEXT DEFAULT 'emerald',
  display_order INT DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true
);

-- B. PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  name TEXT NOT NULL,
  sku TEXT NOT NULL UNIQUE,
  category_id UUID REFERENCES public.categories(id) ON DELETE RESTRICT,
  description TEXT DEFAULT '',
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  original_price NUMERIC(10, 2) CHECK (original_price IS NULL OR original_price >= price),
  stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
  in_stock BOOLEAN NOT NULL DEFAULT true,
  badge TEXT,
  images TEXT[] NOT NULL DEFAULT '{}',
  colors JSONB DEFAULT '[]'::jsonb,
  sizes TEXT[] DEFAULT '{}',
  age_group TEXT DEFAULT 'Toddler (2-4Y)',
  gender TEXT DEFAULT 'Gender Neutral',
  material TEXT DEFAULT '100% Organic Cotton',
  care_instructions TEXT DEFAULT 'Machine wash cold inside out, tumble dry low',
  is_active BOOLEAN NOT NULL DEFAULT true
);

DROP TRIGGER IF EXISTS set_products_updated_at ON public.products;
CREATE TRIGGER set_products_updated_at
BEFORE UPDATE ON public.products
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- C. ORDERS TABLE
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  order_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  shipping_address JSONB NOT NULL,
  subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (subtotal >= 0),
  discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (discount_amount >= 0),
  coupon_code TEXT,
  shipping_fee NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (shipping_fee >= 0),
  total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (total_amount >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  payment_method TEXT NOT NULL DEFAULT 'Credit Card',
  payment_gateway_ref TEXT,
  payment_verified_at TIMESTAMPTZ,
  inventory_restocked BOOLEAN NOT NULL DEFAULT false,
  tracking_number TEXT,
  notes TEXT
);

DROP TRIGGER IF EXISTS set_orders_updated_at ON public.orders;
CREATE TRIGGER set_orders_updated_at
BEFORE UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- D. ORDER ITEMS TABLE
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  product_name TEXT NOT NULL,
  product_image TEXT,
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  quantity INT NOT NULL CHECK (quantity > 0),
  total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
  selected_size TEXT,
  selected_color TEXT
);

-- E. OFFERS / DISCOUNTS TABLE
CREATE TABLE IF NOT EXISTS public.offers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  title TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC(10, 2) NOT NULL CHECK (discount_value > 0),
  min_purchase NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE NOT NULL,
  usage_limit INT,
  used_count INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true
);

-- F. HOMEPAGE BANNERS TABLE
CREATE TABLE IF NOT EXISTS public.homepage_banners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  title TEXT NOT NULL,
  subtitle TEXT,
  cta_text TEXT DEFAULT 'Shop Now',
  cta_link TEXT DEFAULT '#catalog-section',
  image_url TEXT NOT NULL,
  badge_text TEXT,
  display_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true
);

-- G. STORE SETTINGS TABLE (Standardized to INR ₹)
CREATE TABLE IF NOT EXISTS public.store_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  store_name TEXT NOT NULL DEFAULT 'Trendora Kids Hub',
  store_tagline TEXT NOT NULL DEFAULT 'Trend That Speaks',
  support_email TEXT NOT NULL DEFAULT 'support@trendorakidshub.com',
  support_phone TEXT NOT NULL DEFAULT '+91 9747476002',
  whatsapp_number TEXT NOT NULL DEFAULT '919747476002',
  currency_code TEXT NOT NULL DEFAULT 'INR',
  currency_symbol TEXT NOT NULL DEFAULT '₹',
  free_shipping_threshold NUMERIC(10, 2) NOT NULL DEFAULT 999.00,
  standard_shipping_rate NUMERIC(10, 2) NOT NULL DEFAULT 99.00,
  announcement_text TEXT NOT NULL DEFAULT '✨ SPRING SALE: Enjoy 20% OFF on all organic dresses! Free shipping on orders over ₹999.',
  announcement_enabled BOOLEAN NOT NULL DEFAULT true
);

DROP TRIGGER IF EXISTS set_store_settings_updated_at ON public.store_settings;
CREATE TRIGGER set_store_settings_updated_at
BEFORE UPDATE ON public.store_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- H. ADMIN PROFILES TABLE (Linked strictly to Supabase Auth users)
CREATE TABLE IF NOT EXISTS public.admin_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('owner', 'admin', 'editor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login TIMESTAMPTZ
);

-- 4. ATOMIC CHECKOUT PROCEDURE: SECURE TRANSACTIONAL ORDER CREATION
-- This function runs inside a single ACID database transaction.
-- 1. Locks each product row (FOR UPDATE) to prevent overselling.
-- 2. Validates availability and deducts stock atomically.
-- 3. Fetches official prices from products (completely immune to client price tampering).
-- 4. Validates coupon codes against public.offers (checks active, dates, usage limit, min purchase).
-- 5. Calculates accurate shipping according to store settings.
-- 6. Creates order and order_items in one step. If anything fails, ALL changes roll back.
CREATE OR REPLACE FUNCTION public.create_customer_order(
  p_customer_name TEXT,
  p_customer_email TEXT,
  p_customer_phone TEXT,
  p_shipping_address JSONB,
  p_items JSONB,
  p_coupon_code TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_order_id UUID := pg_catalog.gen_random_uuid();
  v_order_number TEXT;
  v_item JSONB;
  v_product_id UUID;
  v_quantity INT;
  v_selected_size TEXT;
  v_selected_color TEXT;
  
  -- Product lookup vars
  v_p_name TEXT;
  v_p_price NUMERIC(10, 2);
  v_p_stock INT;
  v_p_active BOOLEAN;
  v_p_image TEXT;

  -- Totals calculation vars
  v_subtotal NUMERIC(10, 2) := 0.00;
  v_line_total NUMERIC(10, 2);
  v_discount NUMERIC(10, 2) := 0.00;
  v_shipping NUMERIC(10, 2) := 0.00;
  v_total NUMERIC(10, 2) := 0.00;
  
  -- Offer lookup vars
  v_offer_id UUID;
  v_discount_type TEXT;
  v_discount_val NUMERIC(10, 2);
  v_min_purchase NUMERIC(10, 2);
  v_usage_limit INT;
  v_used_count INT;
  v_start_date DATE;
  v_end_date DATE;

  -- Settings vars
  v_free_ship_thresh NUMERIC(10, 2);
  v_standard_ship_rate NUMERIC(10, 2);
BEGIN
  -- A. Sanity Validations
  IF p_customer_name IS NULL OR pg_catalog.trim(p_customer_name) = '' THEN
    RAISE EXCEPTION 'Customer name is required.';
  END IF;
  IF p_customer_email IS NULL OR pg_catalog.trim(p_customer_email) = '' THEN
    RAISE EXCEPTION 'Customer email is required.';
  END IF;
  IF p_customer_phone IS NULL OR pg_catalog.trim(p_customer_phone) = '' THEN
    RAISE EXCEPTION 'Customer phone is required.';
  END IF;
  IF p_items IS NULL OR pg_catalog.jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order rejected: Cart cannot be empty.';
  END IF;

  -- Generate Unique Order Number with collision-prevention loop
  LOOP
    v_order_number := 'TK-' || pg_catalog.lpad(pg_catalog.floor(1000 + pg_catalog.random() * 9000)::TEXT, 4, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.orders WHERE order_number = v_order_number);
  END LOOP;

  -- B. STEP 1: Insert Parent Order Record FIRST to establish foreign key integrity
  -- Initial totals are recorded as 0.00 and atomically updated after items & coupon verification.
  INSERT INTO public.orders (
    id,
    order_number,
    customer_name,
    customer_email,
    customer_phone,
    shipping_address,
    subtotal,
    discount_amount,
    coupon_code,
    shipping_fee,
    total_amount,
    status,
    payment_status,
    payment_method,
    notes,
    inventory_restocked
  ) VALUES (
    v_order_id,
    v_order_number,
    pg_catalog.trim(p_customer_name),
    pg_catalog.lower(pg_catalog.trim(p_customer_email)),
    pg_catalog.trim(p_customer_phone),
    p_shipping_address,
    0.00,
    0.00,
    NULL,
    0.00,
    0.00,
    'pending',
    'pending',
    'Razorpay / UPI',
    pg_catalog.trim(p_notes),
    false
  );

  -- C. STEP 2: Iterate through each cart item, acquire row lock (FOR UPDATE), deduct stock, and insert order_items
  FOR v_item IN SELECT * FROM pg_catalog.jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'product_id')::UUID;
    v_quantity := COALESCE((v_item->>'quantity')::INT, 0);
    v_selected_size := v_item->>'size';
    v_selected_color := v_item->>'color';

    IF v_product_id IS NULL THEN
      RAISE EXCEPTION 'Every cart item must include a valid product_id.';
    END IF;
    IF v_quantity <= 0 THEN
      RAISE EXCEPTION 'Item quantity must be at least 1.';
    END IF;

    -- Concurrency Lock (FOR UPDATE) serializes checkouts on the same product
    SELECT name, price, stock, is_active, (images)[1]
    INTO v_p_name, v_p_price, v_p_stock, v_p_active, v_p_image
    FROM public.products
    WHERE id = v_product_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product with ID % does not exist.', v_product_id;
    END IF;

    IF NOT v_p_active THEN
      RAISE EXCEPTION 'Product "%" is currently deactivated and cannot be purchased.', v_p_name;
    END IF;

    IF v_p_stock < v_quantity THEN
      RAISE EXCEPTION 'Insufficient stock for "%". Available: %, requested: %.', v_p_name, v_p_stock, v_quantity;
    END IF;

    -- Calculate verified line total
    v_line_total := v_p_price * v_quantity;
    v_subtotal := v_subtotal + v_line_total;

    -- Deduct stock atomically
    UPDATE public.products
    SET 
      stock = stock - v_quantity,
      in_stock = ((stock - v_quantity) > 0)
    WHERE id = v_product_id;

    -- Insert verified line item (Parent order v_order_id exists!)
    INSERT INTO public.order_items (
      order_id,
      product_id,
      product_name,
      product_image,
      unit_price,
      quantity,
      total_price,
      selected_size,
      selected_color
    ) VALUES (
      v_order_id,
      v_product_id,
      v_p_name,
      v_p_image,
      v_p_price,
      v_quantity,
      v_line_total,
      v_selected_size,
      v_selected_color
    );
  END LOOP;

  -- D. STEP 3: Validate Coupon Code (if provided)
  IF p_coupon_code IS NOT NULL AND pg_catalog.trim(p_coupon_code) <> '' THEN
    SELECT id, discount_type, discount_value, min_purchase, usage_limit, used_count, start_date, end_date
    INTO v_offer_id, v_discount_type, v_discount_val, v_min_purchase, v_usage_limit, v_used_count, v_start_date, v_end_date
    FROM public.offers
    WHERE pg_catalog.upper(code) = pg_catalog.upper(pg_catalog.trim(p_coupon_code))
      AND is_active = true
    FOR UPDATE;

    IF FOUND THEN
      -- Validate dates
      IF CURRENT_DATE < v_start_date OR CURRENT_DATE > v_end_date THEN
        RAISE EXCEPTION 'Coupon code "%" has expired or is not yet active.', p_coupon_code;
      END IF;

      -- Validate usage limit
      IF v_usage_limit IS NOT NULL AND v_used_count >= v_usage_limit THEN
        RAISE EXCEPTION 'Coupon code "%" has reached its maximum redemption limit.', p_coupon_code;
      END IF;

      -- Validate min purchase
      IF v_subtotal < v_min_purchase THEN
        RAISE EXCEPTION 'Coupon code "%" requires a minimum purchase of ₹%. Current subtotal: ₹%.',
          p_coupon_code, v_min_purchase, v_subtotal;
      END IF;

      -- Calculate discount
      IF v_discount_type = 'percentage' THEN
        v_discount := pg_catalog.round((v_subtotal * v_discount_val / 100.0), 2);
      ELSE
        v_discount := LEAST(v_subtotal, v_discount_val);
      END IF;

      -- Increment usage count
      UPDATE public.offers
      SET used_count = used_count + 1
      WHERE id = v_offer_id;
    ELSE
      RAISE EXCEPTION 'Invalid promotional coupon code: "%".', p_coupon_code;
    END IF;
  END IF;

  -- E. STEP 4: Calculate Shipping from Store Settings
  SELECT free_shipping_threshold, standard_shipping_rate
  INTO v_free_ship_thresh, v_standard_ship_rate
  FROM public.store_settings
  LIMIT 1;

  IF v_subtotal >= COALESCE(v_free_ship_thresh, 999.00) THEN
    v_shipping := 0.00;
  ELSE
    v_shipping := COALESCE(v_standard_ship_rate, 99.00);
  END IF;

  -- F. STEP 5: Calculate Final Order Total
  v_total := GREATEST(0.00, v_subtotal - v_discount + v_shipping);

  -- G. STEP 6: Update Parent Order Record with Final Verified Financial Totals
  UPDATE public.orders
  SET
    subtotal = v_subtotal,
    discount_amount = v_discount,
    coupon_code = CASE WHEN v_discount > 0 THEN pg_catalog.upper(pg_catalog.trim(p_coupon_code)) ELSE NULL END,
    shipping_fee = v_shipping,
    total_amount = v_total
  WHERE id = v_order_id;

  RETURN pg_catalog.jsonb_build_object(
    'success', true,
    'order_id', v_order_id,
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'discount_amount', v_discount,
    'shipping_fee', v_shipping,
    'total_amount', v_total
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- 5. ADMINISTRATIVE & LIFECYCLE TRIGGERS

-- A. Synchronize Inventory When Order Items Are Modified/Deleted by Admins
CREATE OR REPLACE FUNCTION public.sync_order_item_inventory()
RETURNS TRIGGER AS $$
DECLARE
  v_diff INT;
  v_stock INT;
  v_order_restocked BOOLEAN;
BEGIN
  -- Handle item deletion
  IF TG_OP = 'DELETE' THEN
    SELECT inventory_restocked INTO v_order_restocked
    FROM public.orders
    WHERE id = OLD.order_id;

    -- Return stock only if the parent order was not already restocked upon cancellation
    IF NOT COALESCE(v_order_restocked, false) THEN
      UPDATE public.products
      SET stock = stock + OLD.quantity, in_stock = true
      WHERE id = OLD.product_id;
    END IF;
    RETURN OLD;
  END IF;

  -- Handle quantity updates on existing order items
  IF TG_OP = 'UPDATE' AND OLD.quantity <> NEW.quantity THEN
    v_diff := NEW.quantity - OLD.quantity;
    SELECT stock INTO v_stock FROM public.products WHERE id = NEW.product_id FOR UPDATE;

    IF v_diff > 0 THEN
      IF v_stock < v_diff THEN
        RAISE EXCEPTION 'Cannot increase quantity: Insufficient inventory stock.';
      END IF;
      UPDATE public.products
      SET stock = stock - v_diff, in_stock = ((stock - v_diff) > 0)
      WHERE id = NEW.product_id;
    ELSE
      UPDATE public.products
      SET stock = stock + pg_catalog.abs(v_diff), in_stock = true
      WHERE id = NEW.product_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

DROP TRIGGER IF EXISTS trg_sync_order_item_inventory ON public.order_items;
CREATE TRIGGER trg_sync_order_item_inventory
BEFORE UPDATE OR DELETE ON public.order_items
FOR EACH ROW
EXECUTE FUNCTION public.sync_order_item_inventory();

-- B. Automatic Inventory Restock on Order Cancellation (with double-restock protection)
CREATE OR REPLACE FUNCTION public.restore_stock_on_order_cancel()
RETURNS TRIGGER AS $$
DECLARE
  item RECORD;
BEGIN
  -- Only execute if transitioning TO 'cancelled' AND not already restocked
  IF OLD.status <> 'cancelled' AND NEW.status = 'cancelled' AND NOT COALESCE(OLD.inventory_restocked, false) THEN
    FOR item IN 
      SELECT product_id, quantity 
      FROM public.order_items 
      WHERE order_id = NEW.id AND product_id IS NOT NULL
    LOOP
      UPDATE public.products
      SET 
        stock = stock + item.quantity,
        in_stock = true
      WHERE id = item.product_id;
    END LOOP;
    
    NEW.inventory_restocked := true;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

DROP TRIGGER IF EXISTS trg_restore_stock_on_cancel ON public.orders;
CREATE TRIGGER trg_restore_stock_on_cancel
BEFORE UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.restore_stock_on_order_cancel();

-- C. Privilege Escalation Protection on Admin Profiles
CREATE OR REPLACE FUNCTION public.protect_admin_role_escalation()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    IF NOT public.is_owner() THEN
      RAISE EXCEPTION 'Access Denied: Only store owners can change admin roles.';
    END IF;

    IF OLD.role = 'owner' AND NEW.role <> 'owner' AND (SELECT COUNT(*) FROM public.admin_profiles WHERE role = 'owner') <= 1 THEN
      RAISE EXCEPTION 'Cannot demote the sole store owner. Assign another owner first.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

DROP TRIGGER IF EXISTS trg_protect_admin_role ON public.admin_profiles;
CREATE TRIGGER trg_protect_admin_role
BEFORE UPDATE ON public.admin_profiles
FOR EACH ROW
EXECUTE FUNCTION public.protect_admin_role_escalation();

-- 6. PERFORMANCE INDEXES
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON public.products(is_active);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON public.order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_offers_code ON public.offers(code);
CREATE INDEX IF NOT EXISTS idx_admin_profiles_role ON public.admin_profiles(role);

-- 7. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homepage_banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;

-- Idempotent policy reset
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN 
    SELECT policyname, tablename 
    FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename IN ('categories', 'products', 'orders', 'order_items', 'offers', 'homepage_banners', 'store_settings', 'admin_profiles')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
  END LOOP;
END $$;

-- A. CATEGORIES POLICIES
CREATE POLICY "Public can view active categories"
  ON public.categories FOR SELECT
  USING (is_active = true OR public.is_admin());

CREATE POLICY "Admins have full access to categories"
  ON public.categories FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- B. PRODUCTS POLICIES
CREATE POLICY "Public can view active products"
  ON public.products FOR SELECT
  USING (is_active = true OR public.is_admin());

CREATE POLICY "Admins have full access to products"
  ON public.products FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- C. ORDERS POLICIES (CLOSED DOOR)
-- Public clients CANNOT directly insert, update or delete orders via REST.
-- All customer checkouts MUST pass through the atomic `create_customer_order` RPC
-- or trusted Next.js server actions using service_role.
CREATE POLICY "Admins have full access to orders"
  ON public.orders FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- D. ORDER ITEMS POLICIES (CLOSED DOOR)
-- Prevents customers from injecting items or reading private order line items directly.
CREATE POLICY "Admins have full access to order items"
  ON public.order_items FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- E. OFFERS / DISCOUNTS POLICIES
CREATE POLICY "Public can view active and valid offers"
  ON public.offers FOR SELECT
  USING (
    (is_active = true AND end_date >= CURRENT_DATE) 
    OR public.is_admin()
  );

CREATE POLICY "Admins have full access to offers"
  ON public.offers FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- F. HOMEPAGE BANNERS POLICIES
CREATE POLICY "Public can view active banners"
  ON public.homepage_banners FOR SELECT
  USING (is_active = true OR public.is_admin());

CREATE POLICY "Admins have full access to homepage banners"
  ON public.homepage_banners FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- G. STORE SETTINGS POLICIES
CREATE POLICY "Public can read general store settings"
  ON public.store_settings FOR SELECT
  USING (true);

CREATE POLICY "Admins have full access to store settings"
  ON public.store_settings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- H. ADMIN PROFILES POLICIES
CREATE POLICY "Store owners can insert admin profiles"
  ON public.admin_profiles FOR INSERT
  WITH CHECK (public.is_owner());

CREATE POLICY "Admins can view admin profiles or own profile"
  ON public.admin_profiles FOR SELECT
  USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "Admins can update own profile"
  ON public.admin_profiles FOR UPDATE
  USING (id = auth.uid() OR public.is_owner())
  WITH CHECK (id = auth.uid() OR public.is_owner());

CREATE POLICY "Store owners can delete admin profiles"
  ON public.admin_profiles FOR DELETE
  USING (public.is_owner() AND id <> auth.uid());

-- 8. DEFAULT STORE SETTINGS SEED (INR ₹ Defaults - Non-Destructive)
INSERT INTO public.store_settings (
  id,
  store_name,
  store_tagline,
  support_email,
  support_phone,
  whatsapp_number,
  currency_code,
  currency_symbol,
  free_shipping_threshold,
  standard_shipping_rate,
  announcement_text,
  announcement_enabled
) VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Trendora Kids Hub',
  'Trend That Speaks',
  'support@trendorakidshub.com',
  '+91 9747476002',
  '919747476002',
  'INR',
  '₹',
  999.00,
  99.00,
  '✨ SPRING SALE: Enjoy 20% OFF on all organic dresses! Free shipping on orders over ₹999.',
  true
)
ON CONFLICT (id) DO NOTHING;

-- 9. STORAGE BUCKET CONFIGURATION & RLS (Supabase Storage)
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('product-images', 'product-images', true),
  ('banners', 'banners', true)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS Policies
DROP POLICY IF EXISTS "Public can view product images" ON storage.objects;
CREATE POLICY "Public can view product images"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('product-images', 'banners'));

DROP POLICY IF EXISTS "Admins can upload product images" ON storage.objects;
CREATE POLICY "Admins can upload product images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id IN ('product-images', 'banners') AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update product images" ON storage.objects;
CREATE POLICY "Admins can update product images"
  ON storage.objects FOR UPDATE
  USING (bucket_id IN ('product-images', 'banners') AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete product images" ON storage.objects;
CREATE POLICY "Admins can delete product images"
  ON storage.objects FOR DELETE
  USING (bucket_id IN ('product-images', 'banners') AND public.is_admin());

-- 10. INITIAL STORE OWNER BOOTSTRAP & SECURITY HARDENING
-- Automatic promotion of arbitrary signups or earliest accounts is strictly disabled.
-- The initial Store Owner profile must be manually created by the database administrator
-- in the Supabase SQL Editor using the verified store owner's Supabase Auth UUID.
-- This ensures zero attack surface for unauthenticated or unauthorized privilege escalation.

-- Drop any previous bootstrap triggers or functions if they exist
DROP TRIGGER IF EXISTS trg_first_user_admin_bootstrap ON auth.users;
DROP FUNCTION IF EXISTS public.handle_first_user_admin_bootstrap();

-- 11. LEAST-PRIVILEGE DATABASE ROLE GRANTS & ACCESS PERMISSIONS
-- Replaces overly broad grants with strict, principle-of-least-privilege access rules.

-- A. Schema Access & Hardening:
-- Revoke CREATE on schema public from untrusted and public roles to prevent schema pollution
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE CREATE ON SCHEMA public FROM anon;
REVOKE CREATE ON SCHEMA public FROM authenticated;

-- Allow PostgREST API roles to discover and query public schema
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- B. Public Storefront Permissions (anon):
-- Anonymous store visitors have strictly READ-ONLY (SELECT) access to public catalog tables.
-- Direct INSERT, UPDATE, DELETE, or TRUNCATE are prohibited.
-- (Row Level Security further restricts SELECT to active items: is_active = true).
GRANT SELECT ON TABLE public.categories TO anon;
GRANT SELECT ON TABLE public.products TO anon;
GRANT SELECT ON TABLE public.offers TO anon;
GRANT SELECT ON TABLE public.homepage_banners TO anon;
GRANT SELECT ON TABLE public.store_settings TO anon;

-- Note on Orders for anon:
-- Anonymous customers are deliberately NOT granted direct table access to public.orders
-- or public.order_items. Order placement is exclusively channeled through the atomic
-- create_customer_order() SECURITY DEFINER function, which enforces validation and stock deduction.

-- C. Authenticated Users Permissions (authenticated):
-- Authenticated users (admins/owners) are granted CRUD access on store tables,
-- strictly governed by Row Level Security policies (public.is_admin() / public.is_owner()).
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.products TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.offers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.homepage_banners TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.store_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.orders TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.order_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.admin_profiles TO authenticated;

-- D. Sequence Permissions (UUID Architecture):
-- All tables in Trendora use UUID primary keys; no integer sequences exist or require permissions.
-- Revoke all default sequence permissions from PUBLIC, anon, and authenticated:
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;

-- E. Internal Trigger Routine Security:
-- Explicitly revoke EXECUTE from PUBLIC, anon, and authenticated on internal trigger functions.
-- PostgreSQL triggers execute these routines internally with definer privileges.
-- This prevents any direct or indirect RPC execution through PostgREST.
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_order_item_inventory() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.restore_stock_on_order_cancel() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.protect_admin_role_escalation() FROM PUBLIC, anon, authenticated;

-- F. Application Function Execution Grants:
-- 1. Revoke default PUBLIC execution permissions on all application functions
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_owner() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_customer_order(TEXT, TEXT, TEXT, JSONB, JSONB, TEXT, TEXT) FROM PUBLIC;

-- 2. Grant explicit execution rights strictly to authorized roles
-- is_admin() is required by RLS evaluations and client check sessions
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- is_owner() is strictly restricted to authenticated store owners
GRANT EXECUTE ON FUNCTION public.is_owner() TO authenticated;

-- create_customer_order() is invoked during checkout by both anonymous visitors and authenticated users
GRANT EXECUTE ON FUNCTION public.create_customer_order(TEXT, TEXT, TEXT, JSONB, JSONB, TEXT, TEXT) TO anon, authenticated;
