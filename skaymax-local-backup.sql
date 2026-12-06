--
-- PostgreSQL database dump
--

\restrict h3p6lSdvxFJmILC8HwtZMVVIHnvtgZNboCGPB6N8JWChL14om00Su2xXisXAlpO

-- Dumped from database version 18.6 (Ubuntu 18.6-0ubuntu0.26.04.1)
-- Dumped by pg_dump version 18.6 (Ubuntu 18.6-0ubuntu0.26.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: drizzle; Type: SCHEMA; Schema: -; Owner: skaymax
--

CREATE SCHEMA drizzle;


ALTER SCHEMA drizzle OWNER TO skaymax;

--
-- Name: order_status; Type: TYPE; Schema: public; Owner: skaymax
--

CREATE TYPE public.order_status AS ENUM (
    'pending',
    'confirmed',
    'packed',
    'shipped',
    'delivered',
    'returned',
    'cancelled'
);


ALTER TYPE public.order_status OWNER TO skaymax;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: __drizzle_migrations; Type: TABLE; Schema: drizzle; Owner: skaymax
--

CREATE TABLE drizzle.__drizzle_migrations (
    id integer NOT NULL,
    hash text NOT NULL,
    created_at bigint
);


ALTER TABLE drizzle.__drizzle_migrations OWNER TO skaymax;

--
-- Name: __drizzle_migrations_id_seq; Type: SEQUENCE; Schema: drizzle; Owner: skaymax
--

CREATE SEQUENCE drizzle.__drizzle_migrations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE drizzle.__drizzle_migrations_id_seq OWNER TO skaymax;

--
-- Name: __drizzle_migrations_id_seq; Type: SEQUENCE OWNED BY; Schema: drizzle; Owner: skaymax
--

ALTER SEQUENCE drizzle.__drizzle_migrations_id_seq OWNED BY drizzle.__drizzle_migrations.id;


--
-- Name: accounts; Type: TABLE; Schema: public; Owner: skaymax
--

CREATE TABLE public.accounts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    account_id text NOT NULL,
    provider_id text NOT NULL,
    user_id uuid NOT NULL,
    access_token text,
    refresh_token text,
    id_token text,
    access_token_expires_at timestamp with time zone,
    refresh_token_expires_at timestamp with time zone,
    scope text,
    password text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.accounts OWNER TO skaymax;

--
-- Name: addresses; Type: TABLE; Schema: public; Owner: skaymax
--

CREATE TABLE public.addresses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    line text NOT NULL,
    district text NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.addresses OWNER TO skaymax;

--
-- Name: categories; Type: TABLE; Schema: public; Owner: skaymax
--

CREATE TABLE public.categories (
    id integer NOT NULL,
    slug text NOT NULL,
    name_bn text NOT NULL
);


ALTER TABLE public.categories OWNER TO skaymax;

--
-- Name: categories_id_seq; Type: SEQUENCE; Schema: public; Owner: skaymax
--

CREATE SEQUENCE public.categories_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.categories_id_seq OWNER TO skaymax;

--
-- Name: categories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: skaymax
--

ALTER SEQUENCE public.categories_id_seq OWNED BY public.categories.id;


--
-- Name: order_events; Type: TABLE; Schema: public; Owner: skaymax
--

CREATE TABLE public.order_events (
    id integer NOT NULL,
    order_id uuid NOT NULL,
    status public.order_status NOT NULL,
    note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.order_events OWNER TO skaymax;

--
-- Name: order_events_id_seq; Type: SEQUENCE; Schema: public; Owner: skaymax
--

CREATE SEQUENCE public.order_events_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.order_events_id_seq OWNER TO skaymax;

--
-- Name: order_events_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: skaymax
--

ALTER SEQUENCE public.order_events_id_seq OWNED BY public.order_events.id;


--
-- Name: order_items; Type: TABLE; Schema: public; Owner: skaymax
--

CREATE TABLE public.order_items (
    id integer NOT NULL,
    order_id uuid NOT NULL,
    variant_id uuid NOT NULL,
    name_snapshot text NOT NULL,
    size_snapshot text NOT NULL,
    unit_price integer NOT NULL,
    qty integer NOT NULL,
    CONSTRAINT order_items_qty_positive CHECK ((qty > 0))
);


ALTER TABLE public.order_items OWNER TO skaymax;

--
-- Name: order_items_id_seq; Type: SEQUENCE; Schema: public; Owner: skaymax
--

CREATE SEQUENCE public.order_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.order_items_id_seq OWNER TO skaymax;

--
-- Name: order_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: skaymax
--

ALTER SEQUENCE public.order_items_id_seq OWNED BY public.order_items.id;


--
-- Name: orders; Type: TABLE; Schema: public; Owner: skaymax
--

CREATE TABLE public.orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_no bigint NOT NULL,
    user_id uuid,
    customer_name text NOT NULL,
    phone text NOT NULL,
    address text NOT NULL,
    district text NOT NULL,
    status public.order_status DEFAULT 'pending'::public.order_status NOT NULL,
    payment_method text DEFAULT 'cod'::text NOT NULL,
    subtotal integer NOT NULL,
    delivery_fee integer NOT NULL,
    total integer NOT NULL,
    idempotency_key uuid NOT NULL,
    restocked_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    courier_provider text,
    courier_consignment_id text,
    courier_tracking_code text,
    courier_status text,
    courier_assigned_at timestamp with time zone
);


ALTER TABLE public.orders OWNER TO skaymax;

--
-- Name: orders_order_no_seq; Type: SEQUENCE; Schema: public; Owner: skaymax
--

ALTER TABLE public.orders ALTER COLUMN order_no ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.orders_order_no_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: product_images; Type: TABLE; Schema: public; Owner: skaymax
--

CREATE TABLE public.product_images (
    id integer NOT NULL,
    product_id uuid NOT NULL,
    url text NOT NULL,
    alt_bn text,
    kind text DEFAULT 'gallery'::text NOT NULL,
    "position" integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.product_images OWNER TO skaymax;

--
-- Name: product_images_id_seq; Type: SEQUENCE; Schema: public; Owner: skaymax
--

CREATE SEQUENCE public.product_images_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.product_images_id_seq OWNER TO skaymax;

--
-- Name: product_images_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: skaymax
--

ALTER SEQUENCE public.product_images_id_seq OWNED BY public.product_images.id;


--
-- Name: products; Type: TABLE; Schema: public; Owner: skaymax
--

CREATE TABLE public.products (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    category_id integer NOT NULL,
    reference_key text,
    slug text NOT NULL,
    name_bn text NOT NULL,
    description_bn text,
    price integer NOT NULL,
    color_tags text[] DEFAULT '{}'::text[] NOT NULL,
    search_keywords text DEFAULT ''::text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    is_new_arrival boolean DEFAULT true NOT NULL,
    is_featured boolean DEFAULT false NOT NULL,
    show_in_hero boolean DEFAULT true NOT NULL,
    CONSTRAINT products_price_positive CHECK ((price > 0))
);


ALTER TABLE public.products OWNER TO skaymax;

--
-- Name: sessions; Type: TABLE; Schema: public; Owner: skaymax
--

CREATE TABLE public.sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    token text NOT NULL,
    ip_address text,
    user_agent text,
    user_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.sessions OWNER TO skaymax;

--
-- Name: site_settings; Type: TABLE; Schema: public; Owner: skaymax
--

CREATE TABLE public.site_settings (
    key text NOT NULL,
    value jsonb NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.site_settings OWNER TO skaymax;

--
-- Name: stock_alerts; Type: TABLE; Schema: public; Owner: skaymax
--

CREATE TABLE public.stock_alerts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    product_id uuid NOT NULL,
    size text NOT NULL,
    phone text NOT NULL,
    status text DEFAULT 'waiting'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    notified_at timestamp with time zone
);


ALTER TABLE public.stock_alerts OWNER TO skaymax;

--
-- Name: two_factors; Type: TABLE; Schema: public; Owner: skaymax
--

CREATE TABLE public.two_factors (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    secret text NOT NULL,
    backup_codes text NOT NULL,
    user_id uuid NOT NULL,
    verified boolean DEFAULT true NOT NULL,
    failed_verification_count integer DEFAULT 0 NOT NULL,
    locked_until timestamp with time zone
);


ALTER TABLE public.two_factors OWNER TO skaymax;

--
-- Name: users; Type: TABLE; Schema: public; Owner: skaymax
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    phone text NOT NULL,
    phone_verified boolean DEFAULT false NOT NULL,
    name text,
    email text,
    email_verified boolean DEFAULT false NOT NULL,
    image text,
    role text DEFAULT 'customer'::text NOT NULL,
    two_factor_enabled boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT users_role_check CHECK ((role = ANY (ARRAY['customer'::text, 'staff'::text, 'admin'::text])))
);


ALTER TABLE public.users OWNER TO skaymax;

--
-- Name: variants; Type: TABLE; Schema: public; Owner: skaymax
--

CREATE TABLE public.variants (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    product_id uuid NOT NULL,
    size text NOT NULL,
    sku text NOT NULL,
    stock integer DEFAULT 0 NOT NULL,
    CONSTRAINT variants_stock_nonnegative CHECK ((stock >= 0))
);


ALTER TABLE public.variants OWNER TO skaymax;

--
-- Name: verifications; Type: TABLE; Schema: public; Owner: skaymax
--

CREATE TABLE public.verifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    identifier text NOT NULL,
    value text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.verifications OWNER TO skaymax;

--
-- Name: __drizzle_migrations id; Type: DEFAULT; Schema: drizzle; Owner: skaymax
--

ALTER TABLE ONLY drizzle.__drizzle_migrations ALTER COLUMN id SET DEFAULT nextval('drizzle.__drizzle_migrations_id_seq'::regclass);


--
-- Name: categories id; Type: DEFAULT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.categories ALTER COLUMN id SET DEFAULT nextval('public.categories_id_seq'::regclass);


--
-- Name: order_events id; Type: DEFAULT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.order_events ALTER COLUMN id SET DEFAULT nextval('public.order_events_id_seq'::regclass);


--
-- Name: order_items id; Type: DEFAULT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.order_items ALTER COLUMN id SET DEFAULT nextval('public.order_items_id_seq'::regclass);


--
-- Name: product_images id; Type: DEFAULT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.product_images ALTER COLUMN id SET DEFAULT nextval('public.product_images_id_seq'::regclass);


--
-- Data for Name: __drizzle_migrations; Type: TABLE DATA; Schema: drizzle; Owner: skaymax
--

COPY drizzle.__drizzle_migrations (id, hash, created_at) FROM stdin;
1	06b9ccea996ffd50930a8070fdb7c9904a0cd3015a3117755dd5e24e12833513	1796241830531
2	2096d1be9347af5e45befe7e416116865924ee4eb3385b347cfa860c23007058	1796319297598
3	ad7d91d8bbc95cb6b8c551dffdd5168f02459e15d1fd4404500874d836db8243	1796320029854
4	d474d7c54658375da118b595b63a7c0f66d72d0747fe9b6e5f31763266beb093	1796325959371
5	e288bd729bb242db2d792373df2461400174516530859ee1844f8b52efcf9b11	1796326526634
6	c90c1c9c1219fc3dd36b0d91d5fc380e58d7eb0e80c2b1a4bb80e7f532887121	1796588832877
\.


--
-- Data for Name: accounts; Type: TABLE DATA; Schema: public; Owner: skaymax
--

COPY public.accounts (id, account_id, provider_id, user_id, access_token, refresh_token, id_token, access_token_expires_at, refresh_token_expires_at, scope, password, created_at, updated_at) FROM stdin;
8f072069-d00c-4a21-aa47-1cc59f0de07b	3d2f6d3b-a810-46fc-a68c-744e69bfc7f5	credential	3d2f6d3b-a810-46fc-a68c-744e69bfc7f5	\N	\N	\N	\N	\N	\N	1f84ee0ad464da71013b60d0f72a947b:d9ed75af67bafa89de1237c58459f4570c71f6c1f6dbf15ea6e7b7cc1ae9dbcd8861bac25d01d3ff981a85b9cbeaf2dcb6c81120b6a19c7e4d19eb4dcd12f16b	2026-12-04 01:13:23.767865+06	2026-12-04 01:13:23.767865+06
823b475f-1e98-4da6-9e6a-cbc28f33d6a2	42eb1b2c-ba94-49a5-ab10-0d72c99e4b25	credential	42eb1b2c-ba94-49a5-ab10-0d72c99e4b25	\N	\N	\N	\N	\N	\N	6cf137e246cd7c5b4f4768f7b583145e:34277fffa16824d296b1bce85c1b6eda3bb78a49cd872087f4975047ce8904928085aefefd28d3768f9011312e45a8ba63c054464401ecec0eb218d4f07a2b01	2026-12-03 03:21:30.953846+06	2026-12-07 02:38:19.138+06
\.


--
-- Data for Name: addresses; Type: TABLE DATA; Schema: public; Owner: skaymax
--

COPY public.addresses (id, user_id, line, district, is_default, created_at) FROM stdin;
\.


--
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: skaymax
--

COPY public.categories (id, slug, name_bn) FROM stdin;
1	panjabi	পাঞ্জাবি
2	emirati-thobe	ইমিরাতি থোব
\.


--
-- Data for Name: order_events; Type: TABLE DATA; Schema: public; Owner: skaymax
--

COPY public.order_events (id, order_id, status, note, created_at) FROM stdin;
\.


--
-- Data for Name: order_items; Type: TABLE DATA; Schema: public; Owner: skaymax
--

COPY public.order_items (id, order_id, variant_id, name_snapshot, size_snapshot, unit_price, qty) FROM stdin;
\.


--
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: skaymax
--

COPY public.orders (id, order_no, user_id, customer_name, phone, address, district, status, payment_method, subtotal, delivery_fee, total, idempotency_key, restocked_at, created_at, courier_provider, courier_consignment_id, courier_tracking_code, courier_status, courier_assigned_at) FROM stdin;
\.


--
-- Data for Name: product_images; Type: TABLE DATA; Schema: public; Owner: skaymax
--

COPY public.product_images (id, product_id, url, alt_bn, kind, "position") FROM stdin;
155	c0161603-13b2-4f76-8b12-7f00aac6e9ea	/images/products/n1-full.webp	ব্ল্যাক + সিলভার গ্রে পাঞ্জাবি বিস্তারিত	full	0
156	c0161603-13b2-4f76-8b12-7f00aac6e9ea	/images/products/n1-card.webp	ব্ল্যাক + সিলভার গ্রে পাঞ্জাবি	card	1
157	35c1fd56-3198-44b6-b83b-8f39c4cf8556	/images/products/n2-full.webp	ডেনিম ব্লু পাঞ্জাবি বিস্তারিত	full	0
158	35c1fd56-3198-44b6-b83b-8f39c4cf8556	/images/products/n2-card.webp	ডেনিম ব্লু পাঞ্জাবি	card	1
159	90a91ecf-14ec-4058-ac07-d83572bafd9f	/images/products/n3-full.webp	স্টোন গ্রে পাঞ্জাবি বিস্তারিত	full	0
160	90a91ecf-14ec-4058-ac07-d83572bafd9f	/images/products/n3-card.webp	স্টোন গ্রে পাঞ্জাবি	card	1
161	0ed3d10a-4085-4552-9ef4-bf32a8c33b6f	/images/products/n4-full.webp	স্কাই ব্লু + নেভি পাঞ্জাবি বিস্তারিত	full	0
162	0ed3d10a-4085-4552-9ef4-bf32a8c33b6f	/images/products/n4-card.webp	স্কাই ব্লু + নেভি পাঞ্জাবি	card	1
163	593878ee-babb-40b3-8d58-e1e6478d3f0a	/images/products/n5-full.webp	সিলভার গ্রে + কালো পাঞ্জাবি বিস্তারিত	full	0
164	593878ee-babb-40b3-8d58-e1e6478d3f0a	/images/products/n5-card.webp	সিলভার গ্রে + কালো পাঞ্জাবি	card	1
165	504958f6-7162-4d05-890a-22fe43df9252	/images/products/n6-full.webp	স্লেট গ্রে + কালো পাঞ্জাবি বিস্তারিত	full	0
166	504958f6-7162-4d05-890a-22fe43df9252	/images/products/n6-card.webp	স্লেট গ্রে + কালো পাঞ্জাবি	card	1
167	6ee8593f-6831-496d-8c7a-4fad2434314c	/images/products/t1-full.webp	চারকোল গ্রে থোব বিস্তারিত	full	0
168	6ee8593f-6831-496d-8c7a-4fad2434314c	/images/products/t1-card.webp	চারকোল গ্রে থোব	card	1
169	7a4ee481-858c-4bad-bdd1-3fe07f0de735	/images/products/t2-full.webp	সিলভার গ্রে থোব বিস্তারিত	full	0
170	7a4ee481-858c-4bad-bdd1-3fe07f0de735	/images/products/t2-card.webp	সিলভার গ্রে থোব	card	1
171	b14dedbc-b4e6-44b1-a3fb-add874ba1f70	/images/products/t3-full.webp	নেভি ব্লু থোব বিস্তারিত	full	0
172	b14dedbc-b4e6-44b1-a3fb-add874ba1f70	/images/products/t3-card.webp	নেভি ব্লু থোব	card	1
173	73a75362-29be-47dc-bf7b-d8ffa489fcdf	/images/products/t4-full.webp	সাদা থোব বিস্তারিত	full	0
174	73a75362-29be-47dc-bf7b-d8ffa489fcdf	/images/products/t4-card.webp	সাদা থোব	card	1
175	3619f496-a15c-4f20-b078-b62d812b388c	/images/products/t5-full.webp	কফি ব্রাউন থোব বিস্তারিত	full	0
176	3619f496-a15c-4f20-b078-b62d812b388c	/images/products/t5-card.webp	কফি ব্রাউন থোব	card	1
\.


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: skaymax
--

COPY public.products (id, category_id, reference_key, slug, name_bn, description_bn, price, color_tags, search_keywords, is_active, created_at, is_new_arrival, is_featured, show_in_hero) FROM stdin;
504958f6-7162-4d05-890a-22fe43df9252	1	n6	slate-grey-black-panjabi	স্লেট গ্রে + কালো	কলার ও কাফ কালো এমব্রয়ডারি	2450	{গ্রে}	slate grey gray charcoal black	t	2026-12-03 03:19:59.294568+06	t	f	t
6ee8593f-6831-496d-8c7a-4fad2434314c	2	t1	charcoal-grey-emirati-thobe	চারকোল গ্রে থোব	প্রিমিয়াম Emirati Thobe, প্লেইন ফিনিশ	2950	{}	thobe emirati charcoal grey gray থোব	t	2026-12-03 03:19:59.294568+06	t	f	t
7a4ee481-858c-4bad-bdd1-3fe07f0de735	2	t2	silver-grey-emirati-thobe	সিলভার গ্রে থোব	প্রিমিয়াম Emirati Thobe, প্লেইন ফিনিশ	2950	{}	thobe emirati silver grey gray সিলভার থোব	t	2026-12-03 03:19:59.294568+06	t	f	t
b14dedbc-b4e6-44b1-a3fb-add874ba1f70	2	t3	navy-blue-emirati-thobe	নেভি ব্লু থোব	প্রিমিয়াম Emirati Thobe, প্লেইন ফিনিশ	2950	{}	thobe emirati navy blue নেভি থোব	t	2026-12-03 03:19:59.294568+06	t	f	t
73a75362-29be-47dc-bf7b-d8ffa489fcdf	2	t4	white-emirati-thobe	সাদা থোব	প্রিমিয়াম Emirati Thobe, প্লেইন ফিনিশ	2950	{}	thobe emirati white সাদা থোব	t	2026-12-03 03:19:59.294568+06	t	f	t
c0161603-13b2-4f76-8b12-7f00aac6e9ea	1	n1	black-silver-grey-panjabi	ব্ল্যাক + সিলভার গ্রে	কলার ও কাফ গ্রে প্রিন্ট	2450	{ব্ল্যাক}	black grey gray silver	t	2026-12-03 03:19:59.294568+06	t	f	t
35c1fd56-3198-44b6-b83b-8f39c4cf8556	1	n2	denim-blue-panjabi	ডেনিম ব্লু	কলার ও কাফ ব্লু প্রিন্ট	2450	{ব্লু}	denim blue navy steel	t	2026-12-03 03:19:59.294568+06	t	f	t
90a91ecf-14ec-4058-ac07-d83572bafd9f	1	n3	stone-grey-panjabi	স্টোন গ্রে	কলার ও কাফ কালো এমব্রয়ডারি	2450	{গ্রে}	stone grey gray beige ash black	t	2026-12-03 03:19:59.294568+06	t	f	t
0ed3d10a-4085-4552-9ef4-bf32a8c33b6f	1	n4	sky-blue-navy-panjabi	স্কাই ব্লু + নেভি	কলার ও কাফ নেভি এমব্রয়ডারি	2450	{ব্লু}	sky light blue navy	t	2026-12-03 03:19:59.294568+06	t	f	t
593878ee-babb-40b3-8d58-e1e6478d3f0a	1	n5	silver-grey-black-panjabi	সিলভার গ্রে + কালো	কলার ও কাফ কালো টেক্সচার	2450	{গ্রে}	silver grey gray black	t	2026-12-03 03:19:59.294568+06	t	f	t
3619f496-a15c-4f20-b078-b62d812b388c	2	t5	coffee-brown-emirati-thobe	কফি ব্রাউন থোব	প্রিমিয়াম Emirati Thobe, প্লেইন ফিনিশ	2950	{}	thobe emirati coffee brown কফি ব্রাউন থোব	t	2026-12-03 03:19:59.294568+06	t	f	t
\.


--
-- Data for Name: sessions; Type: TABLE DATA; Schema: public; Owner: skaymax
--

COPY public.sessions (id, expires_at, token, ip_address, user_agent, user_id, created_at, updated_at) FROM stdin;
934e73dd-fddb-4415-939e-331902948028	2026-12-10 23:38:04.66+06	aAznZ06Az4nmGplpTiFAt3cxeKnfqq1h	127.0.0.1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.8154.6 Safari/537.36	42eb1b2c-ba94-49a5-ab10-0d72c99e4b25	2026-12-03 23:38:04.661+06	2026-12-03 23:38:04.661+06
83453023-6840-40cf-a06e-55657b080ab3	2026-12-10 23:39:19.619+06	F5cLC1IhOfRaAqPk8aD3w82BOz3h6ADe	127.0.0.1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.8154.6 Safari/537.36	42eb1b2c-ba94-49a5-ab10-0d72c99e4b25	2026-12-03 23:39:19.619+06	2026-12-03 23:39:19.619+06
b84f7cca-3d52-4b73-b335-c9ce6d0999f2	2026-12-10 23:55:53.583+06	dlUpu2UQfEoayUaIGbDrL50y6fNFRH6M	127.0.0.1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.8154.6 Safari/537.36	42eb1b2c-ba94-49a5-ab10-0d72c99e4b25	2026-12-03 23:55:53.583+06	2026-12-03 23:55:53.583+06
5273a520-0d29-4656-93ae-c6aacaf9270b	2026-12-10 23:57:47.221+06	twWPrKEmgpgfseGeewCHFOPFd2dx12uw	127.0.0.1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.8154.6 Safari/537.36	42eb1b2c-ba94-49a5-ab10-0d72c99e4b25	2026-12-03 23:57:47.221+06	2026-12-03 23:57:47.221+06
b261ceea-f325-4c25-84ea-2da7f1d13897	2026-12-11 00:07:32.43+06	VLkNgVQgLDQBd70sqxXoRUYkQVAcdz2x	127.0.0.1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.8154.6 Safari/537.36	42eb1b2c-ba94-49a5-ab10-0d72c99e4b25	2026-12-04 00:07:32.431+06	2026-12-04 00:07:32.431+06
e27b1014-bb60-40d0-8704-82db61e7de0a	2026-12-11 00:14:44.384+06	agCM8YTqiCsRIgXCgeSefJRzG4asqG6U	127.0.0.1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.8154.6 Safari/537.36	42eb1b2c-ba94-49a5-ab10-0d72c99e4b25	2026-12-04 00:14:44.384+06	2026-12-04 00:14:44.384+06
3eb678bc-8b7a-4176-9284-25a5dfcaaa0e	2026-12-11 00:20:24.368+06	4k5OpXKlLhQSm3PUkJOHCLiiTjZTQwCR	127.0.0.1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.8154.6 Safari/537.36	42eb1b2c-ba94-49a5-ab10-0d72c99e4b25	2026-12-04 00:20:24.368+06	2026-12-04 00:20:24.368+06
747f22f1-9f4b-40cd-bfec-78f79d9735dc	2026-12-11 01:13:23.906+06	CK468gfpcMAezBzWfXbAGszjvFUhogBm	0000:0000:0000:0000:0000:0000:0000:0000	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	3d2f6d3b-a810-46fc-a68c-744e69bfc7f5	2026-12-04 01:13:23.907+06	2026-12-04 01:13:23.907+06
\.


--
-- Data for Name: site_settings; Type: TABLE DATA; Schema: public; Owner: skaymax
--

COPY public.site_settings (key, value, updated_at) FROM stdin;
storefront	{"faqItems": [{"a": "ঢাকার ভেতরে ১–২ দিন এবং ঢাকার বাইরে সারা বাংলাদেশে ৩–৪ দিন-এ ডেলিভারি পৌঁছে যায়।", "q": "ডেলিভারি পেতে কত দিন সময় লাগে?"}, {"a": "হ্যাঁ। পণ্য হাতে পাওয়ার ৩ দিনের মধ্যে অব্যবহৃত ও পরিষ্কার অবস্থায় সহজেই সাইজ বদলে নিতে পারবেন।", "q": "সাইজ না মিললে কি পরিবর্তন করা যাবে?"}, {"a": "না, সারা বাংলাদেশে ক্যাশ অন ডেলিভারি (COD) সুবিধা রয়েছে — পণ্য হাতে পেয়ে মূল্য পরিশোধ করবেন।", "q": "আগে কি কোনো টাকা দিতে হবে?"}, {"a": "অর্ডার কনফার্ম করার পর পাওয়া অর্ডার নম্বর এবং মোবাইল নম্বর দিয়ে যেকোনো সময় Track Order পেজ থেকে লাইভ অবস্থা দেখা যায়।", "q": "অর্ডার ট্র্যাক করব কীভাবে?"}], "addressBn": "হবিগঞ্জ সদর, হবিগঞ্জ, সিলেট বিভাগ", "addressEn": "Habiganj Sadar, Habiganj, Sylhet Division, Bangladesh", "brandName": "SkayMax", "craftTitle": "ছোট ডিটেইলেই বড় পার্থক্য", "orderSteps": [{"num": "০১", "copy": "পাঞ্জাবি বা ইমিরাতি থোব থেকে পছন্দের রঙ ও ডিজাইন বেছে নিন।", "title": "পছন্দ করুন"}, {"num": "০২", "copy": "M থেকে XXL সাইজ নির্বাচন করে মাত্র ১ মিনিটে অর্ডার ফর্ম পূরণ করুন।", "title": "সাইজ ও ঠিকানা দিন"}, {"num": "০৩", "copy": "ঢাকায় ১–২ দিন, সারা দেশে ৩–৪ দিন-এ পৌঁছে যাবে।", "title": "দ্রুত কুরিয়ার ডিসপ্যাচ"}, {"num": "০৪", "copy": "পণ্য দেখে ক্যাশ অন ডেলিভারিতে পেমেন্ট করুন। প্রয়োজনে ৩ দিনে সাইজ বদল।", "title": "হাতে পেয়ে পেমেন্ট"}], "aboutKicker": "Our Craft & Identity", "craftKicker": "কেন SkayMax", "craftPoints": [{"num": "০১", "body": "গরমে আরাম, বারবার ধোয়ার পরেও রঙ ও শেপ ঠিক থাকে।", "title": "নরম কটন ফেব্রিক"}, {"num": "০২", "body": "M থেকে XXL পর্যন্ত সাইজ। না লাগলে ৩ দিনের মধ্যে বদল করুন।", "title": "নিখুঁত ফিটিং ও সাইজ গ্যারান্টি"}, {"num": "০৩", "body": "ঢাকায় ১–২ দিন, সারা দেশে ৩–৪ দিন।", "title": "দ্রুত সারা দেশে ক্যাশ অন ডেলিভারি"}], "facebookUrl": "https://www.facebook.com/SkayMax.Inc/", "hangerTitle": "পাঞ্জাবির নতুন কালেকশন", "heroEyebrow": "নতুন কালেকশন", "heroSubcopy": "কলার ও কাফে আলাদা টেক্সচারের কনট্রাস্ট। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।", "brandPillars": [{"num": "০১", "body": "প্রতিটি পাঞ্জাবির কলার ও হাতার কাফে আলাদা টেক্সচারের কনট্রাস্ট ফিনিশ দেওয়া হয়, যা সাদা পায়জামার সাথে সহজেই মানিয়ে যায়।", "title": "কলার ও কাফ কনট্রাস্ট"}, {"num": "০২", "body": "বাংলাদেশের গরম ও আর্দ্র আবহাওয়ার কথা ভেবে বাছাই করা নরম কটন ব্লেন্ড, যা বারবার ধোয়ার পরেও রঙ ও শেপ ঠিক রাখে।", "title": "ব্রিদেবল কটন ফেব্রিক"}, {"num": "০৩", "body": "প্রতিটি সাইজ ৩৮\\" থেকে ৪৪\\" পর্যন্ত নির্দিষ্ট মাপে তৈরি এবং ডেলিভারির ৩ দিনের মধ্যে সহজ সাইজ পরিবর্তনের সুযোগ।", "title": "নিখুঁত M–XXL ফিটিং"}, {"num": "০৪", "body": "অগ্রিম কোনো টাকা ছাড়াই সারা দেশে ডেলিভারি — ঢাকায় ১–২ দিন ও দেশের অন্যান্য জেলায় ৩–৪ দিনে পণ্য হাতে পাবেন।", "title": "১০০% ক্যাশ অন ডেলিভারি"}], "hangerKicker": "Curated Garment Rack", "instagramUrl": "https://www.instagram.com/skaymax.inc/", "marqueeItems": ["কলার কনট্রাস্ট পাঞ্জাবি · ৳২,৪৫০", "প্রিমিয়াম ইমিরাতি থোব · ৳২,৯৫০", "সারা বাংলাদেশে ক্যাশ অন ডেলিভারি", "৩ দিনে সহজ সাইজ পরিবর্তনের সুবিধা", "হবিগঞ্জ সদর, সিলেট থেকে সরাসরি ডেলিভারি", "সাইজ: M · L · XL · XXL"], "phoneDisplay": "01886-444620", "aboutHeroBody": "হবিগঞ্জ সদর, হবিগঞ্জ, সিলেট বিভাগ থেকে শুরু করে আজ সারা বাংলাদেশের ক্রেতাদের কাছে পৌঁছে যাচ্ছে SkayMax-এর সিগনেচার পাঞ্জাবি ও ইমিরাতি থোব।", "craftSubtitle": "প্রতিটি পাঞ্জাবির কলার ও কাফে আলাদা টেক্সচারের কনট্রাস্ট কাপড়। রং বাছাই করা হয় রোজকার পরার কথা ভেবে, সাদা পায়জামার সাথে যেকোনো দিন মানিয়ে যায়।", "aboutPageTitle": "আমাদের সম্পর্কে", "brandTaglineBn": "প্রিমিয়াম পাঞ্জাবি", "hangerSubtitle": "যেকোনো পাঞ্জাবিতে ক্লিক করলে সরাসরি বিস্তারিত, সাইজ ও লাইভ স্টক দেখতে পারবেন।", "whatsappNumber": "8801886444620", "aboutStoryTitle": "পোশাকের আসল সৌন্দর্য ছোট ডিটেইলে", "aboutStoryKicker": "Tailoring Philosophy", "contactBandTitle": "সরাসরি কথা বলুন বা অর্ডার করুন", "sizeExchangeDays": 3, "aboutPillarsTitle": "কেন ক্রেতারা SkayMax বেছে নেন", "contactBandKicker": "Direct Concierge", "footerDescription": "Premium Panjabi and Emirati Thobe crafted with breathable cotton blends, clean tailoring, and nationwide Cash on Delivery across Bangladesh.", "heroHeadlineLine1": "প্রতিদিনের স্টাইল,", "heroHeadlineLine2": "প্রিমিয়াম পাঞ্জাবি", "aboutPillarsKicker": "SkayMax Standards", "deliveryEtaDhakaBn": "১–২ দিন", "contactBandSubtitle": "সাইজ বা কাপড় নিয়ে কোনো প্রশ্ন থাকলে সরাসরি WhatsApp বা কল করুন।", "heroPrimaryCtaLabel": "সব পাঞ্জাবি দেখুন", "topAnnouncementText": "সারা বাংলাদেশে ক্যাশ অন ডেলিভারি", "aboutStoryParagraph1": "প্রতিটি পাঞ্জাবির কলার ও কাফে আলাদা টেক্সচারের কনট্রাস্ট কাপড় ব্যবহার করা হয়। রং বাছাই করা হয় প্রতিদিনের স্বাচ্ছন্দ্যের কথা ভেবে — যাতে অফিস, জুম্মা কিংবা পারিবারিক আড্ডায় সাদা পায়জামার সাথে অনায়াসে মানিয়ে যায়।", "aboutStoryParagraph2": "পাশাপাশি আরব আভিজাত্যের ছোঁয়ায় প্রিমিয়াম Emirati Thobe সংগ্রহ করা হয়েছে ঈদ, জুম্মা এবং বিশেষ অনুষ্ঠানের জন্য — যেখানে আরামদায়ক কাটিং ও পরিপাটি লুক একসাথে মেলে।", "deliveryEtaOutsideBn": "৩–৪ দিন", "aboutHeroHeadlineLead": "প্রতিদিনের স্টাইলে", "aboutHeroHeadlineTail": "সমন্বয়", "aboutHeroHeadlineAccent": "আভিজাত্য ও আরামের"}	2026-12-07 02:36:01.764454+06
\.


--
-- Data for Name: stock_alerts; Type: TABLE DATA; Schema: public; Owner: skaymax
--

COPY public.stock_alerts (id, product_id, size, phone, status, created_at, notified_at) FROM stdin;
\.


--
-- Data for Name: two_factors; Type: TABLE DATA; Schema: public; Owner: skaymax
--

COPY public.two_factors (id, secret, backup_codes, user_id, verified, failed_verification_count, locked_until) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: skaymax
--

COPY public.users (id, phone, phone_verified, name, email, email_verified, image, role, two_factor_enabled, created_at, updated_at) FROM stdin;
3d2f6d3b-a810-46fc-a68c-744e69bfc7f5	01979554344	t	Md Mahafuj Hossain	mahafujhossainriyan@gmail.com	t	\N	admin	f	2026-12-04 01:13:23.767865+06	2026-12-04 01:13:23.767865+06
42eb1b2c-ba94-49a5-ab10-0d72c99e4b25	01886444620	t	SkayMax Admin	admin@skaymax.local	t	\N	admin	f	2026-12-03 03:21:30.953846+06	2026-12-07 02:38:19.132+06
\.


--
-- Data for Name: variants; Type: TABLE DATA; Schema: public; Owner: skaymax
--

COPY public.variants (id, product_id, size, sku, stock) FROM stdin;
cc18b79b-2d23-448c-b901-75f78099f265	3619f496-a15c-4f20-b078-b62d812b388c	XXL	SKX-T5-XXL	10
ebb4e1a2-c463-43dd-8ee9-5533b704107e	c0161603-13b2-4f76-8b12-7f00aac6e9ea	M	SKX-N1-M	1
d5eb7778-4cc9-4ad0-836e-071ee1dc4236	c0161603-13b2-4f76-8b12-7f00aac6e9ea	L	SKX-N1-L	10
c3542f6a-8d72-4c85-93a8-3e543aed867e	c0161603-13b2-4f76-8b12-7f00aac6e9ea	XL	SKX-N1-XL	10
f4889925-13ba-4638-99e0-4a04a4684d9c	c0161603-13b2-4f76-8b12-7f00aac6e9ea	XXL	SKX-N1-XXL	10
77be01f5-0b08-4ae2-a57f-88f0549aaa28	35c1fd56-3198-44b6-b83b-8f39c4cf8556	M	SKX-N2-M	10
11e4e6c6-783a-4de4-9993-262a23233de0	35c1fd56-3198-44b6-b83b-8f39c4cf8556	L	SKX-N2-L	10
8ecec713-f9bf-4b57-8c58-185cfa58ec8d	35c1fd56-3198-44b6-b83b-8f39c4cf8556	XL	SKX-N2-XL	10
4a6b4f4f-bbef-470d-a03f-1903e25de2ad	35c1fd56-3198-44b6-b83b-8f39c4cf8556	XXL	SKX-N2-XXL	10
3b44abad-5e4f-43c3-9334-89823ba7e629	90a91ecf-14ec-4058-ac07-d83572bafd9f	M	SKX-N3-M	10
aa942339-47a4-41f1-98fe-5cdd78784ae5	90a91ecf-14ec-4058-ac07-d83572bafd9f	L	SKX-N3-L	10
44af60d5-2e03-4e9d-83ff-34daa314cf22	90a91ecf-14ec-4058-ac07-d83572bafd9f	XL	SKX-N3-XL	10
1a25e31f-0457-405e-a998-5f16d86966f6	90a91ecf-14ec-4058-ac07-d83572bafd9f	XXL	SKX-N3-XXL	10
bea54850-b506-49ff-9d24-7d5916c8b59d	0ed3d10a-4085-4552-9ef4-bf32a8c33b6f	M	SKX-N4-M	10
5667e485-da7d-4d40-925b-44111a89524f	0ed3d10a-4085-4552-9ef4-bf32a8c33b6f	L	SKX-N4-L	10
efe4c997-604a-440d-9123-666c86c14dfc	0ed3d10a-4085-4552-9ef4-bf32a8c33b6f	XL	SKX-N4-XL	10
935380b1-50ea-4e30-84e5-c2e2c33254e2	0ed3d10a-4085-4552-9ef4-bf32a8c33b6f	XXL	SKX-N4-XXL	10
985f34dc-f550-400e-8e22-28dbe0efb3fd	593878ee-babb-40b3-8d58-e1e6478d3f0a	M	SKX-N5-M	0
29d337db-f8f8-4195-9b73-d1bcd4608acd	593878ee-babb-40b3-8d58-e1e6478d3f0a	L	SKX-N5-L	0
898bb29a-517d-4005-b1ad-55fae1ae4cdd	593878ee-babb-40b3-8d58-e1e6478d3f0a	XL	SKX-N5-XL	0
4181685c-85cd-40fb-8231-2c055406ae3f	593878ee-babb-40b3-8d58-e1e6478d3f0a	XXL	SKX-N5-XXL	0
9bb0288b-d7b1-48c6-a5e8-a6276c7fccd1	504958f6-7162-4d05-890a-22fe43df9252	M	SKX-N6-M	0
c5ba657f-58fa-4f2e-b032-3cbecf56ccb8	504958f6-7162-4d05-890a-22fe43df9252	L	SKX-N6-L	0
689984bf-b7e8-413b-bd0b-24d43951e8bc	504958f6-7162-4d05-890a-22fe43df9252	XL	SKX-N6-XL	0
b7c636b7-0543-4117-895a-055ad1fd5e4c	504958f6-7162-4d05-890a-22fe43df9252	XXL	SKX-N6-XXL	0
44efee5e-7236-4a40-9d10-d4bcf0cc6dce	6ee8593f-6831-496d-8c7a-4fad2434314c	M	SKX-T1-M	10
bc009605-3c5c-4030-9e42-18549b24f9d6	6ee8593f-6831-496d-8c7a-4fad2434314c	L	SKX-T1-L	10
a37b6a92-bd85-4ed6-aa03-628159fa797d	6ee8593f-6831-496d-8c7a-4fad2434314c	XL	SKX-T1-XL	10
794b5ccc-5b17-4ef7-87ab-b616522c70a7	6ee8593f-6831-496d-8c7a-4fad2434314c	XXL	SKX-T1-XXL	10
b9a1d5a1-eeb2-4ce8-a3ba-df2677d3f1c9	7a4ee481-858c-4bad-bdd1-3fe07f0de735	M	SKX-T2-M	10
bdbf045e-10fe-4266-bc2e-71f541fc246c	7a4ee481-858c-4bad-bdd1-3fe07f0de735	L	SKX-T2-L	10
09944996-9c79-4f59-9719-2b5c0359ff45	7a4ee481-858c-4bad-bdd1-3fe07f0de735	XL	SKX-T2-XL	10
8e55b81e-6e35-4af0-b907-aeb8cccc359e	7a4ee481-858c-4bad-bdd1-3fe07f0de735	XXL	SKX-T2-XXL	10
8913a958-5e78-407f-be06-7df165d39d98	b14dedbc-b4e6-44b1-a3fb-add874ba1f70	M	SKX-T3-M	10
c482e986-3527-4367-8c89-c151f7a77ae3	b14dedbc-b4e6-44b1-a3fb-add874ba1f70	L	SKX-T3-L	10
d43aaf56-d2e5-488d-a6d1-f45d6ac77cf5	b14dedbc-b4e6-44b1-a3fb-add874ba1f70	XL	SKX-T3-XL	10
30e75400-d767-4ce2-a6a7-568459eca4d0	b14dedbc-b4e6-44b1-a3fb-add874ba1f70	XXL	SKX-T3-XXL	10
bc5690d6-8cd3-4bca-bf81-78658003cdf9	73a75362-29be-47dc-bf7b-d8ffa489fcdf	M	SKX-T4-M	10
ad73c5c4-1350-420f-89f1-9cad78465a9b	73a75362-29be-47dc-bf7b-d8ffa489fcdf	L	SKX-T4-L	10
38428634-cea1-4f0c-a710-f978cc62ea3a	73a75362-29be-47dc-bf7b-d8ffa489fcdf	XL	SKX-T4-XL	10
2f6a9029-418a-4fd9-ac09-4a5e6ebcf135	73a75362-29be-47dc-bf7b-d8ffa489fcdf	XXL	SKX-T4-XXL	10
109d5eed-cbdc-4d19-8b43-b6297fadab21	3619f496-a15c-4f20-b078-b62d812b388c	M	SKX-T5-M	10
f9867e0f-062a-4579-af47-42cd4bfcc13c	3619f496-a15c-4f20-b078-b62d812b388c	L	SKX-T5-L	10
1364c1f5-bdea-404e-ae6a-f1c848b484ca	3619f496-a15c-4f20-b078-b62d812b388c	XL	SKX-T5-XL	10
\.


--
-- Data for Name: verifications; Type: TABLE DATA; Schema: public; Owner: skaymax
--

COPY public.verifications (id, identifier, value, expires_at, created_at, updated_at) FROM stdin;
\.


--
-- Name: __drizzle_migrations_id_seq; Type: SEQUENCE SET; Schema: drizzle; Owner: skaymax
--

SELECT pg_catalog.setval('drizzle.__drizzle_migrations_id_seq', 6, true);


--
-- Name: categories_id_seq; Type: SEQUENCE SET; Schema: public; Owner: skaymax
--

SELECT pg_catalog.setval('public.categories_id_seq', 16, true);


--
-- Name: order_events_id_seq; Type: SEQUENCE SET; Schema: public; Owner: skaymax
--

SELECT pg_catalog.setval('public.order_events_id_seq', 35, true);


--
-- Name: order_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: skaymax
--

SELECT pg_catalog.setval('public.order_items_id_seq', 17, true);


--
-- Name: orders_order_no_seq; Type: SEQUENCE SET; Schema: public; Owner: skaymax
--

SELECT pg_catalog.setval('public.orders_order_no_seq', 17, true);


--
-- Name: product_images_id_seq; Type: SEQUENCE SET; Schema: public; Owner: skaymax
--

SELECT pg_catalog.setval('public.product_images_id_seq', 176, true);


--
-- Name: __drizzle_migrations __drizzle_migrations_pkey; Type: CONSTRAINT; Schema: drizzle; Owner: skaymax
--

ALTER TABLE ONLY drizzle.__drizzle_migrations
    ADD CONSTRAINT __drizzle_migrations_pkey PRIMARY KEY (id);


--
-- Name: accounts accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT accounts_pkey PRIMARY KEY (id);


--
-- Name: addresses addresses_pkey; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.addresses
    ADD CONSTRAINT addresses_pkey PRIMARY KEY (id);


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);


--
-- Name: categories categories_slug_unique; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_slug_unique UNIQUE (slug);


--
-- Name: order_events order_events_pkey; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.order_events
    ADD CONSTRAINT order_events_pkey PRIMARY KEY (id);


--
-- Name: order_items order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_pkey PRIMARY KEY (id);


--
-- Name: orders orders_idempotency_key_unique; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_idempotency_key_unique UNIQUE (idempotency_key);


--
-- Name: orders orders_order_no_unique; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_order_no_unique UNIQUE (order_no);


--
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (id);


--
-- Name: product_images product_images_pkey; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.product_images
    ADD CONSTRAINT product_images_pkey PRIMARY KEY (id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: products products_reference_key_unique; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_reference_key_unique UNIQUE (reference_key);


--
-- Name: products products_slug_unique; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_slug_unique UNIQUE (slug);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_token_unique; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_token_unique UNIQUE (token);


--
-- Name: site_settings site_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.site_settings
    ADD CONSTRAINT site_settings_pkey PRIMARY KEY (key);


--
-- Name: stock_alerts stock_alerts_pkey; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.stock_alerts
    ADD CONSTRAINT stock_alerts_pkey PRIMARY KEY (id);


--
-- Name: stock_alerts stock_alerts_product_size_phone_unique; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.stock_alerts
    ADD CONSTRAINT stock_alerts_product_size_phone_unique UNIQUE (product_id, size, phone);


--
-- Name: two_factors two_factors_pkey; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.two_factors
    ADD CONSTRAINT two_factors_pkey PRIMARY KEY (id);


--
-- Name: users users_email_unique; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_unique UNIQUE (email);


--
-- Name: users users_phone_unique; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_phone_unique UNIQUE (phone);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: variants variants_pkey; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.variants
    ADD CONSTRAINT variants_pkey PRIMARY KEY (id);


--
-- Name: variants variants_product_size_unique; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.variants
    ADD CONSTRAINT variants_product_size_unique UNIQUE (product_id, size);


--
-- Name: variants variants_sku_unique; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.variants
    ADD CONSTRAINT variants_sku_unique UNIQUE (sku);


--
-- Name: verifications verifications_pkey; Type: CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.verifications
    ADD CONSTRAINT verifications_pkey PRIMARY KEY (id);


--
-- Name: accounts_user_id_idx; Type: INDEX; Schema: public; Owner: skaymax
--

CREATE INDEX accounts_user_id_idx ON public.accounts USING btree (user_id);


--
-- Name: addresses_user_id_idx; Type: INDEX; Schema: public; Owner: skaymax
--

CREATE INDEX addresses_user_id_idx ON public.addresses USING btree (user_id);


--
-- Name: order_events_order_id_idx; Type: INDEX; Schema: public; Owner: skaymax
--

CREATE INDEX order_events_order_id_idx ON public.order_events USING btree (order_id);


--
-- Name: order_items_order_id_idx; Type: INDEX; Schema: public; Owner: skaymax
--

CREATE INDEX order_items_order_id_idx ON public.order_items USING btree (order_id);


--
-- Name: orders_phone_idx; Type: INDEX; Schema: public; Owner: skaymax
--

CREATE INDEX orders_phone_idx ON public.orders USING btree (phone);


--
-- Name: orders_status_created_idx; Type: INDEX; Schema: public; Owner: skaymax
--

CREATE INDEX orders_status_created_idx ON public.orders USING btree (status, created_at DESC NULLS LAST);


--
-- Name: product_images_product_id_idx; Type: INDEX; Schema: public; Owner: skaymax
--

CREATE INDEX product_images_product_id_idx ON public.product_images USING btree (product_id);


--
-- Name: products_active_category_idx; Type: INDEX; Schema: public; Owner: skaymax
--

CREATE INDEX products_active_category_idx ON public.products USING btree (category_id) WHERE (is_active = true);


--
-- Name: sessions_user_id_idx; Type: INDEX; Schema: public; Owner: skaymax
--

CREATE INDEX sessions_user_id_idx ON public.sessions USING btree (user_id);


--
-- Name: stock_alerts_waiting_idx; Type: INDEX; Schema: public; Owner: skaymax
--

CREATE INDEX stock_alerts_waiting_idx ON public.stock_alerts USING btree (product_id, size, status);


--
-- Name: two_factors_user_id_idx; Type: INDEX; Schema: public; Owner: skaymax
--

CREATE INDEX two_factors_user_id_idx ON public.two_factors USING btree (user_id);


--
-- Name: verifications_identifier_idx; Type: INDEX; Schema: public; Owner: skaymax
--

CREATE INDEX verifications_identifier_idx ON public.verifications USING btree (identifier);


--
-- Name: accounts accounts_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT accounts_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: addresses addresses_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.addresses
    ADD CONSTRAINT addresses_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: order_events order_events_order_id_orders_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.order_events
    ADD CONSTRAINT order_events_order_id_orders_id_fk FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE;


--
-- Name: order_items order_items_order_id_orders_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_order_id_orders_id_fk FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE;


--
-- Name: order_items order_items_variant_id_variants_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_variant_id_variants_id_fk FOREIGN KEY (variant_id) REFERENCES public.variants(id);


--
-- Name: orders orders_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: product_images product_images_product_id_products_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.product_images
    ADD CONSTRAINT product_images_product_id_products_id_fk FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: products products_category_id_categories_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_category_id_categories_id_fk FOREIGN KEY (category_id) REFERENCES public.categories(id);


--
-- Name: sessions sessions_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: stock_alerts stock_alerts_product_id_products_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.stock_alerts
    ADD CONSTRAINT stock_alerts_product_id_products_id_fk FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: two_factors two_factors_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.two_factors
    ADD CONSTRAINT two_factors_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: variants variants_product_id_products_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: skaymax
--

ALTER TABLE ONLY public.variants
    ADD CONSTRAINT variants_product_id_products_id_fk FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: pg_database_owner
--

GRANT ALL ON SCHEMA public TO skaymax;


--
-- PostgreSQL database dump complete
--

\unrestrict h3p6lSdvxFJmILC8HwtZMVVIHnvtgZNboCGPB6N8JWChL14om00Su2xXisXAlpO

