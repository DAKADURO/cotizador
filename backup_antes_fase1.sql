--
-- PostgreSQL database dump
--

\restrict teqV6RIJKrOnwQOEa5ZnkrB1YsIISgIxVoYfGUGThp5JE0whdoTJtMHE4icsd5E

-- Dumped from database version 16.10
-- Dumped by pg_dump version 16.10

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    action character varying(100) NOT NULL,
    entity_type character varying(50),
    entity_id uuid,
    old_values text,
    new_values text,
    ip_address character varying(45),
    user_agent text,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.audit_logs OWNER TO postgres;

--
-- Name: backups; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.backups (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    filename character varying(255) NOT NULL,
    file_size integer DEFAULT 0,
    tables_included text[],
    record_counts text,
    status character varying(20) DEFAULT 'completed'::character varying,
    created_by uuid,
    download_url text,
    expires_at timestamp without time zone NOT NULL,
    notes text,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.backups OWNER TO postgres;

--
-- Name: customers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.customers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    distributor_id uuid,
    company_name character varying(255) NOT NULL,
    contact_name character varying(255),
    email character varying(255),
    phone character varying(50),
    address text,
    city character varying(100),
    state character varying(100),
    rfc character varying(20),
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.customers OWNER TO postgres;

--
-- Name: distributors; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.distributors (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email character varying(255) NOT NULL,
    company_name character varying(255) NOT NULL,
    contact_name character varying(255),
    phone character varying(50),
    address text,
    city character varying(100),
    state character varying(100),
    country character varying(100) DEFAULT 'México'::character varying,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    logo_url text,
    role character varying(20) DEFAULT 'distributor'::character varying NOT NULL,
    vip_discount_percent numeric(5,2),
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    approved_by uuid,
    approved_at timestamp without time zone,
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.distributors OWNER TO postgres;

--
-- Name: import_batches; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.import_batches (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    uploaded_by uuid,
    filename character varying(255),
    import_type character varying(50) DEFAULT 'prices_update'::character varying,
    total_rows integer,
    new_products integer DEFAULT 0,
    updated_products integer DEFAULT 0,
    failed_rows integer,
    error_log text,
    status character varying(20) DEFAULT 'processing'::character varying,
    created_at timestamp without time zone DEFAULT now(),
    completed_at timestamp without time zone
);


ALTER TABLE public.import_batches OWNER TO postgres;

--
-- Name: notifications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    type character varying(50) NOT NULL,
    title character varying(255) NOT NULL,
    message text NOT NULL,
    link character varying(500),
    is_read boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.notifications OWNER TO postgres;

--
-- Name: price_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.price_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    product_id uuid,
    old_price numeric(10,2),
    new_price numeric(10,2),
    changed_by uuid,
    change_reason text,
    import_batch_id uuid,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.price_history OWNER TO postgres;

--
-- Name: products; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.products (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    item_code character varying(20) NOT NULL,
    description character varying(500) NOT NULL,
    category character varying(100) NOT NULL,
    nominal_diameter_inches character varying(20),
    nominal_diameter_mm integer,
    list_price_usd numeric(10,2) NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.products OWNER TO postgres;

--
-- Name: project_updates; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.project_updates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid,
    update_type character varying(20) NOT NULL,
    description text NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.project_updates OWNER TO postgres;

--
-- Name: projects; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.projects (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_number character varying(20) NOT NULL,
    distributor_id uuid,
    customer_name character varying(255) NOT NULL,
    customer_contact character varying(255),
    customer_email character varying(255),
    customer_phone character varying(50) NOT NULL,
    customer_address text,
    city character varying(100),
    state character varying(100),
    project_description text NOT NULL,
    estimated_value_usd numeric(12,2),
    status character varying(20) DEFAULT 'active'::character varying,
    protection_expires_at date NOT NULL,
    last_update_at timestamp without time zone DEFAULT now(),
    next_update_required_at date,
    notes text,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.projects OWNER TO postgres;

--
-- Name: purchase_order_items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.purchase_order_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    purchase_order_id uuid,
    product_id uuid,
    item_code character varying(20),
    description character varying(500),
    quantity integer NOT NULL,
    list_price_usd numeric(10,2),
    cost_price_usd numeric(10,2),
    line_total_usd numeric(12,2),
    discount_percent numeric(5,2)
);


ALTER TABLE public.purchase_order_items OWNER TO postgres;

--
-- Name: purchase_orders; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.purchase_orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_number character varying(20) NOT NULL,
    distributor_id uuid,
    subtotal_usd numeric(12,2),
    total_usd numeric(12,2),
    notes text,
    status character varying(20) DEFAULT 'pending'::character varying,
    created_at timestamp without time zone DEFAULT now(),
    project_id uuid,
    payment_type character varying(20) DEFAULT 'credit'::character varying,
    discount_percent numeric(5,2)
);


ALTER TABLE public.purchase_orders OWNER TO postgres;

--
-- Name: quote_items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.quote_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    quote_id uuid,
    product_id uuid,
    item_code character varying(20),
    description character varying(500),
    quantity integer NOT NULL,
    list_price_usd numeric(10,2),
    cost_price_usd numeric(10,2),
    sale_price_usd numeric(10,2),
    margin_percent numeric(5,2),
    line_total_usd numeric(12,2),
    discount_percent numeric(5,2)
);


ALTER TABLE public.quote_items OWNER TO postgres;

--
-- Name: quotes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.quotes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    quote_number character varying(20) NOT NULL,
    distributor_id uuid,
    customer_id uuid,
    customer_name character varying(255),
    customer_email character varying(255),
    customer_phone character varying(50),
    subtotal_usd numeric(12,2),
    discount_percent numeric(5,2) DEFAULT '0'::numeric,
    discount_amount_usd numeric(12,2) DEFAULT '0'::numeric,
    total_usd numeric(12,2),
    notes text,
    valid_until timestamp without time zone,
    status character varying(20) DEFAULT 'draft'::character varying,
    created_at timestamp without time zone DEFAULT now(),
    installation_labor_usd numeric(12,2) DEFAULT 0,
    installation_materials_usd numeric(12,2) DEFAULT 0,
    project_id uuid,
    base_discount_percent numeric(5,2) DEFAULT '30'::numeric,
    project_bonus_percent numeric(5,2) DEFAULT '0'::numeric,
    prepay_bonus_percent numeric(5,2) DEFAULT '0'::numeric,
    total_discount_percent numeric(5,2),
    margin_percent numeric(5,2),
    reminder_sent boolean DEFAULT false,
    include_iva boolean DEFAULT true,
    iva_rate numeric(5,2) DEFAULT '16'::numeric,
    iva_amount_usd numeric(12,2) DEFAULT '0'::numeric
);


ALTER TABLE public.quotes OWNER TO postgres;

--
-- Name: rebate_periods; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.rebate_periods (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    quarter integer NOT NULL,
    year integer NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    status character varying(20) DEFAULT 'open'::character varying,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.rebate_periods OWNER TO postgres;

--
-- Name: rebate_records; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.rebate_records (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    rebate_period_id uuid,
    distributor_id uuid,
    month1_purchases numeric(12,2) DEFAULT '0'::numeric,
    month2_purchases numeric(12,2) DEFAULT '0'::numeric,
    month3_purchases numeric(12,2) DEFAULT '0'::numeric,
    total_purchases numeric(12,2) DEFAULT '0'::numeric,
    monthly_minimum numeric(12,2) DEFAULT '10000'::numeric,
    qualifies boolean DEFAULT false,
    rebate_percent numeric(5,2) DEFAULT '10'::numeric,
    rebate_amount numeric(12,2) DEFAULT '0'::numeric,
    payment_status character varying(20) DEFAULT 'pending'::character varying,
    payment_method character varying(50),
    paid_at timestamp without time zone,
    notes text,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.rebate_records OWNER TO postgres;

--
-- Name: sessions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    distributor_id uuid,
    token character varying(255) NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.sessions OWNER TO postgres;

--
-- Name: verification_codes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.verification_codes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    distributor_id uuid,
    code character varying(6) NOT NULL,
    type character varying(20) NOT NULL,
    channel character varying(20) NOT NULL,
    destination character varying(255) NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    used boolean DEFAULT false,
    attempts integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.verification_codes OWNER TO postgres;

--
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.audit_logs (id, user_id, action, entity_type, entity_id, old_values, new_values, ip_address, user_agent, created_at) FROM stdin;
f426be06-dc29-417c-8806-d25c3726c01e	10d4919f-ee34-4cc7-b80e-2267d5901639	auth.login	session	\N	\N	\N	172.31.64.34	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-01-31 05:12:35.296832
00d5bbc6-9d88-4149-a052-c033294127f2	10d4919f-ee34-4cc7-b80e-2267d5901639	auth.login	session	\N	\N	\N	172.31.64.34	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-01-31 05:14:32.189718
9021f993-9049-448d-afc5-d660bc2d8c39	07eaa509-d7f9-419d-a456-b7a0635fd72a	auth.login	session	\N	\N	\N	172.31.64.34	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-01-31 05:22:11.044039
6ee5e800-7483-4768-bc9e-ddfc512386c2	07eaa509-d7f9-419d-a456-b7a0635fd72a	auth.login	session	\N	\N	\N	172.31.64.34	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-01-31 05:22:55.918385
a9c95868-bb42-4d5e-b4b9-efa1fdd045a3	07eaa509-d7f9-419d-a456-b7a0635fd72a	quote.create	quote	634409e9-163c-4e23-9316-0c79e422f7be	\N	{"quoteNumber":"COT-2026-00006"}	172.31.64.34	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-01-31 05:24:54.871891
0436c8ec-d11e-4f91-9c83-79fc28b7dab6	07eaa509-d7f9-419d-a456-b7a0635fd72a	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.64.34	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-01-31 05:47:17.198355
18ede582-9cb1-4bdc-ac8d-0b1d988a572d	e3280c50-7883-48bc-9d8c-336992875e35	quote.create	quote	14321727-9da8-4d24-979f-65b616a29959	\N	{"quoteNumber":"COT-2026-00007"}	172.31.64.34	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	2026-01-31 05:54:20.294388
e52a0bf7-edf1-4c3b-8973-1f2a8971f6ff	e3280c50-7883-48bc-9d8c-336992875e35	quote.create	quote	a1c285a0-512e-4e25-8c63-c81a44b1dfac	\N	{"quoteNumber":"COT-2026-00008"}	172.31.74.162	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	2026-01-31 15:20:06.519437
b7f0ae9f-fda0-41c1-b96c-924d86ee594e	e3280c50-7883-48bc-9d8c-336992875e35	quote.create	quote	64a4c48d-2797-42da-ac94-eac560a18a66	\N	{"quoteNumber":"COT-2026-00009"}	172.31.74.162	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	2026-01-31 15:23:33.869679
aa8bd9d5-4593-45b7-8d47-9bb6dbda0b57	e3280c50-7883-48bc-9d8c-336992875e35	quote.create	quote	d87d8116-4754-4958-bec8-b6d74d3948f7	\N	{"quoteNumber":"COT-2026-00010"}	172.31.74.162	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	2026-01-31 15:29:10.757537
f544fd51-31a2-4a14-a90a-3e374252b54e	e3280c50-7883-48bc-9d8c-336992875e35	order.create	purchase_order	9e4c8a0a-29a7-4b8b-b5c6-1eb727dd34a7	\N	{"orderNumber":"PO-2026-00003","paymentType":"credit"}	172.31.74.162	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	2026-01-31 15:36:25.259107
26db8ea2-8dbb-4cd8-a08c-206231208a97	e3280c50-7883-48bc-9d8c-336992875e35	order.create	purchase_order	b4ad1245-f3ba-4c4e-af1c-fedc4b89c88c	\N	{"orderNumber":"PO-2026-00004","paymentType":"credit"}	172.31.74.162	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	2026-01-31 15:55:52.805396
324b4f99-d4e2-46e0-8295-08ce8c35ef06	e30bdf9b-53c7-4283-9833-4e37991a17da	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.74.162	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-01-31 16:46:54.95512
0ff43b33-7a4f-4da1-ba75-392e36fc4a95	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.74.162	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-01-31 17:03:01.534657
369c32cc-4193-4877-8015-ba1dad6fc781	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.74.162	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-01-31 17:07:18.61274
a0798eff-9946-450d-b8a7-c640379cf477	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.80.98	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-01-31 21:15:11.440774
57ae6ec2-b125-46a0-a81a-a07a93b248ea	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.80.98	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-01-31 21:15:26.378348
cbdef1cb-aee0-42b3-8a9e-e3c2cb2421e2	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.80.98	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-01-31 21:19:49.11082
2642b5e5-de8e-4792-a129-d53adaa47c70	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.80.98	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-01-31 21:20:38.679281
9761890e-91f6-4f4a-84bd-148c4be338d2	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.80.98	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-01-31 22:37:40.978446
928e92a0-f192-47d3-aebd-9ae268f02d0e	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.80.98	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-01-31 22:44:32.146314
a3245783-884b-4219-b7b8-85e00776c0e1	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.80.98	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-01-31 22:46:14.068498
df463005-2fb0-4b43-b4b3-c763133f9942	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.80.98	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-02-01 00:51:38.437509
127ef86d-4b2c-4dc3-86b1-7190b5200544	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.80.98	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-02-01 00:53:07.902042
1f6f4442-91d8-426f-b048-3de237bcf984	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.80.98	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-02-01 02:55:19.762594
c692e08e-4827-4d54-8317-b239f28f2ce8	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.80.98	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-02-01 02:55:45.034166
0a428c11-42cf-42b5-a3dd-bf4e4946de86	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.80.98	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-02-01 02:56:23.897681
4a9bb0f2-5a06-40e8-b778-9ba8dd762948	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.80.98	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-02-01 03:01:54.275963
2f4d682c-ffff-486e-9804-a54dbf3cec5f	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.80.98	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-02-01 03:18:29.902429
f58ad3df-c814-4a5c-a9cc-98b6baeac4b6	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.80.98	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-02-01 03:27:41.39828
cc2f861e-d516-4c43-b26a-7780df09cb8a	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.login	session	\N	\N	\N	172.31.80.98	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-02-01 03:28:14.677329
3178ba0e-a737-4f3a-8b00-648d19d71ae3	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.83.226	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-02-01 15:51:46.477557
\.


--
-- Data for Name: backups; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.backups (id, filename, file_size, tables_included, record_counts, status, created_by, download_url, expires_at, notes, created_at) FROM stdin;
\.


--
-- Data for Name: customers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.customers (id, distributor_id, company_name, contact_name, email, phone, address, city, state, rfc, created_at) FROM stdin;
fddd25b4-9a7d-414e-9a11-29cdc81fbc03	10d4919f-ee34-4cc7-b80e-2267d5901639	CRBARD	Jesus Rabago	jesus.rabago@bd.com			Nogales	Sonora		2026-01-31 05:20:36.715587
d6fcc065-bc44-42ba-9096-8aa7da984111	e3280c50-7883-48bc-9d8c-336992875e35	maquilas	ing wason	wason@maquilas.com	622 2394003	carr guaymas km 1977	guaymas	sonora	mkt789898034	2026-01-31 15:21:27.517941
\.


--
-- Data for Name: distributors; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.distributors (id, email, company_name, contact_name, phone, address, city, state, country, is_active, created_at, logo_url, role, vip_discount_percent, status, approved_by, approved_at, updated_at) FROM stdin;
5db17ac4-2bed-4e6c-a1ed-9533951ecedf	test-distribuidor@airpipe.com	test-distribuidor	\N	\N	\N	\N	\N	México	t	2026-01-29 13:56:34.764514	\N	distributor	\N	active	\N	\N	2026-01-31 04:58:42.600409
db1dc5dc-ae7f-430c-a701-b8f3c08634e3	validation-test@airpipe.com	validation-test	\N	\N	\N	\N	\N	México	t	2026-01-29 13:59:43.978514	\N	distributor	\N	active	\N	\N	2026-01-31 04:58:42.600409
0f6971de-a034-4015-a71e-3c40ac0513d6	detail-test@airpipe.com	detail-test	\N	\N	\N	\N	\N	México	t	2026-01-29 14:02:58.077689	\N	distributor	\N	active	\N	\N	2026-01-31 04:58:42.600409
b0c55c99-fe3f-4a26-848f-00b2a94077a9	detail-fix-test@airpipe.com	detail-fix-test	\N	\N	\N	\N	\N	México	t	2026-01-29 14:06:23.373928	\N	distributor	\N	active	\N	\N	2026-01-31 04:58:42.600409
e3280c50-7883-48bc-9d8c-336992875e35	contacto@airpipe.com.mx	Proair nous	Manuel Molina	6622335436	Naranjo 182	hermosillo	sonora	México	t	2026-01-29 13:31:21.640316	/logos/e3280c50-7883-48bc-9d8c-336992875e35-1769714659684.png	distributor	\N	active	\N	\N	2026-01-31 04:58:42.600409
10d4919f-ee34-4cc7-b80e-2267d5901639	test@example.com	test	\N	\N	\N	\N	\N	México	t	2026-01-31 01:17:04.155266	\N	distributor	\N	active	\N	\N	2026-01-31 04:58:42.600409
07eaa509-d7f9-419d-a456-b7a0635fd72a	hacker@fake.com	hacker	\N	\N	\N	\N	\N	México	t	2026-01-31 05:22:11.003345	\N	distributor	\N	active	\N	\N	2026-01-31 05:22:11.003345
e30bdf9b-53c7-4283-9833-4e37991a17da	almacen@airpipe.com.mx	AIRpipe México	Almacén AIRpipe	+52 55 1234 5678	Av. Principal 123	Ciudad de México	CDMX	México	t	2026-01-31 16:40:55.371707	\N	superadmin	50.00	active	\N	\N	2026-01-31 16:40:55.371707
d1816a45-a7dc-48d0-8090-49f40962e550	test_pdf_7vy8f-@example.com	test_pdf_7Vy8f-	\N	\N	\N	\N	\N	México	t	2026-01-29 06:06:51.682907	\N	distributor	\N	active	\N	\N	2026-01-31 04:58:42.600409
ef595e6a-a543-48dd-9054-7f6508f18bbe	jesus@airpipe.com.mx	AIRpipe México	Jesus	+52 55 1234 5678	Av. Principal 123	Ciudad de México	CDMX	México	t	2026-01-31 16:45:27.184588	\N	superadmin	50.00	active	\N	\N	2026-01-31 16:45:27.184588
\.


--
-- Data for Name: import_batches; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.import_batches (id, uploaded_by, filename, import_type, total_rows, new_products, updated_products, failed_rows, error_log, status, created_at, completed_at) FROM stdin;
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.notifications (id, user_id, type, title, message, link, is_read, created_at) FROM stdin;
\.


--
-- Data for Name: price_history; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.price_history (id, product_id, old_price, new_price, changed_by, change_reason, import_batch_id, created_at) FROM stdin;
\.


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.products (id, item_code, description, category, nominal_diameter_inches, nominal_diameter_mm, list_price_usd, is_active, created_at, updated_at) FROM stdin;
c239f559-6dbd-4550-a3e5-ba9387d5c12f	A921	200 mm to 150 mm (8" to 6") Reducing Connector	Connectors	8"	200	934.60	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
7b8fa7f6-f16d-4662-8d2d-890b6977f42d	A912	200 mm to 150 mm (8" to 6") Reducing Lateral Tee	Connectors	8"	200	1578.44	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
aa90bbe3-114f-45c5-a47f-bfe0f0ee795f	A907	200 mm to 150 mm (8" to 6") Reducing Tee	Connectors	8"	200	1495.37	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
bead7402-7a0a-40f4-97c6-49e8c2cb24a3	A812	200 mm to 100 mm (8" to 4") Reducing Lateral Tee	Connectors	8"	200	1495.37	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
dde7aec3-aedd-4b84-9f0b-ee26c5cdbfe1	A807	200 mm to 100 mm (8" to 4") Reducing Tee	Connectors	8"	200	1412.29	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
47db79c2-e75b-4678-955e-92244f6451d8	A707	200 mm to 80 mm (8" to 3") Reducing Tee	Connectors	8"	200	1329.22	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
c5312c04-00d9-4eb3-9e41-c51bb73fcc49	A607	200 mm to 63 mm (8" to 2 1/2") Reducing Tee	Connectors	8"	200	1246.14	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
e7a82410-4b62-4b07-a503-1a3ac8a83a21	A510	200 mm to 50 mm (8" to 2") Straight Quick Drop	Connectors	8"	200	623.07	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
41f009ab-7549-4131-a619-e40e4d777206	A410	200 mm to 40 mm (8" to 1 1/2") Straight Quick Drop	Connectors	8"	200	623.07	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
9b22a3bd-e078-42eb-81b9-c29816b77190	A210	200 mm to 25 mm (8" to 1") Quick Drop	Connectors	8"	200	623.07	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
3a78ca09-a6b6-490d-8190-30be31a16040	A199	200 mm (8") Pipe to 3/4" Female NPT Straight Quick Drop	Connectors	8"	200	192.95	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
5772fa16-e768-43cc-a47d-e982e9fba4f2	A170	200 mm (8") ANSI Aluminum Flange	Flange connectors	8"	200	1246.14	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
b2840501-e8f8-4b67-ad17-1ddd6b380657	A122	200 mm (8") Metal Pipe Hanger	Accessories	8"	200	33.23	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
fff6bb2f-f1c0-4e64-8fd6-6c40c45a2c9c	A099	200 mm (8") Pipe to 1/2" Female NPT Straight Quick Drop	Connectors	8"	200	192.95	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
6ef6d8d0-1cd1-4186-bb13-ad31aaa28c9b	A062	200 mm (8") Pipe (L=19'): Gray Aluminum	Rigid Aluminum Pipe	8"	200	1796.42	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
1efa4f42-1b02-4011-a1f0-f060aed43e98	A061	200 mm (8") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	8"	200	1796.42	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
4530742f-5b0b-488b-82f1-b27e2bc5fe27	A055	200 mm (8") Braided Metal Flex Hose (L=33")	Flexible hoses	8"	200	2723.80	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
df016de5-0252-4eee-a013-18901875909b	A051	200 mm (8") Butterfly Valve (Pre-assembled)	Valves	8"	200	2159.98	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
0ca6e7c3-da50-4167-969e-78145321803e	A009	200 mm (8") Equal Lateral Tee	Connectors	8"	200	1744.60	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
8f6c240e-2d90-421f-ad6b-e0a4a9583207	A006	200 mm (8") End Cap	Connectors	8"	200	664.60	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
2c31f332-45d7-4cee-bd38-59595ee930b2	A005	200 mm (8") Equal Tee	Connectors	8"	200	1661.52	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
173c6831-96af-4828-8f49-dd28391a5bfb	A004	200 mm (8") Equal 45° Elbow	Connectors	8"	200	1079.98	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
e0688ca6-2900-4963-b7f2-a06435a38a29	A003	200 mm (8") Equal 90° Elbow	Connectors	8"	200	1038.45	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
891ff65a-293c-4679-9212-e092ab66ac95	A002	200 mm (8") Equal Union Connector	Connectors	8"	200	342.42	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
7fce33fd-8740-440a-bd64-b6881f8990f7	A000	200 mm (8") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	8"	200	1796.42	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
aa159bfc-50e3-4052-a175-668da64c64ec	9871	150 mm to 100 mm (6" to 4") Reducing Alum. Flange	Flange connectors	6"	150	498.46	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
958d53ce-8882-4602-ac95-5891166f5b09	9821	150 mm to 100 mm (6" to 4") Reducing Connector	Connectors	6"	150	472.12	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
e5e1fdab-1660-4069-bdbd-94d9ed96b94c	9812	150 mm to 100 mm (6" to 4") Reducing Lateral Tee	Connectors	6"	150	749.70	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
02060657-76d9-4506-b83c-872d10a1fdc7	9807	150 mm to 100 mm (6" to 4") Reducing Tee	Connectors	6"	150	797.53	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
63cc0451-b9be-4f19-bf48-88d2a810b86f	9779	150 mm (6") ANSI Flange to 3" Female NPT (Cast Iron) (Bolts and Gasket Included) 	Flange connectors	6"	150	269.70	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
6c33e221-94c4-4a43-ad08-77b36873ef76	9770	150 mm (6") to 3" FNPT Stainless Steel Flange	Flange connectors	6"	150	513.31	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
26b5e75f-56d5-4172-a64b-e45e64ce04ae	9721	150 mm to 80 mm (6" to 3") Reducing Connector	Connectors	6"	150	560.76	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
d88c2070-8219-4e23-acf7-3d1d9bbf5513	9712	150 mm to 80 mm (6" to 3") Reducing Lateral Tee	Connectors	6"	150	830.76	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
48a45cde-8c59-4eb4-8b9a-ef4ed4814f27	9707	150 mm to 80 mm (6" to 3") Reducing Tee	Connectors	6"	150	830.76	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
4a00d064-aac2-490a-8c64-9a95ea8c1049	9679	150 mm (6") ANSI Flange to 2 1/2" Female NPT (Cast Iron) (Bolts and Gasket Included) 	Flange connectors	6"	150	269.70	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
92861e22-0b7a-4f57-8bd8-ead80998e9f2	9670	150 mm (6") to 2 1/2" FNPT Stainless Steel Flange	Flange connectors	6"	150	513.31	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
0605349a-9df0-4032-94ba-51bc6edb23fa	9607	150 mm to 63 mm (6" to 2 1/2") Reducing Tee	Connectors	6"	150	789.21	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
a52668bd-fd83-4251-9666-271f9afc326e	9579	150 mm (6") ANSI Flange to 2" Female NPT (Cast Iron) (Bolts and Gasket Included) 	Flange connectors	6"	150	269.70	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
8f202806-5746-4df3-9d73-a89d34ddc249	9570	150 mm (6") to 2" FNPT Stainless Steel Flange	Flange connectors	6"	150	513.31	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
09a7a437-8255-4a29-b114-f1e4a005299c	9510	150 mm to 50 mm (6" to 2") Straight Quick Drop	Connectors	6"	150	255.35	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
18195a84-e2fc-4413-be1a-c91b53d640ad	9479	150 mm (6") ANSI Flange to 1 1/2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	6"	150	269.70	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
b30fd2e1-72fa-4520-aa32-cd1775a30347	9470	150 mm (6") to 1 1/2" FNPT Stainless Steel Flange	Flange connectors	6"	150	513.31	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ab534aea-dac2-4786-9906-053523132d25	9410	150 mm to 40 mm (6" to 1 1/2") Straight Quick Drop	Connectors	6"	150	255.35	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
a8fce35c-ef53-4ddc-b432-44b9437c5f48	9279	150 mm (6") ANSI Flange to 1" Female NPT (Cast Iron) (Bolts and Gasket Included) 	Flange connectors	6"	150	277.23	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
39e691d9-eee5-4aa5-b84a-f5e276d588be	9210	150 mm to 25 mm (6" to 1") Quick Drop	Connectors	6"	150	255.35	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
0affff28-5813-4344-9c8b-c8b2ff764272	9199	150 mm (6") Pipe to 3/4" Female NPT Straight Quick Drop 	Connectors	6"	150	109.98	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ba624abf-2826-424b-9f08-ef0c5df9dfd8	9170	150 mm (6") ANSI Aluminum Flange	Flange connectors	6"	150	623.07	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
20928d63-c41c-4c07-ba40-40f0f8b316f4	9122	150 mm (6") Metal Pipe Hanger	Accessories	6"	150	31.15	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
c795b4e7-ce9f-4044-95f4-e22a5ea87f34	9110	150 mm to 20 mm (6" to 3/4") Quick Drop	Connectors	6"	150	238.33	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
78c94dc5-564e-496c-a43a-4a3ddb51d6a0	9099	150 mm (6") Pipe to 1/2" Female NPT Straight Quick Drop	Connectors	6"	150	109.98	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
6a913f0d-1891-4a33-9d94-349c1ee34c15	8009	100 mm (4") Equal Lateral Tee	Connectors	4"	100	524.33	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
d1e66dfa-2958-489f-8fca-03d5be710c6e	8006	100 mm (4") End Cap	Connectors	4"	100	249.22	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
4fd791a1-1a67-4f98-8935-31231c4cf406	8005	100 mm (4") Equal Tee	Connectors	4"	100	602.30	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
03e150a5-df41-48e8-84fd-4651031a7757	8004	100 mm (4") Equal 45° Elbow	Connectors	4"	100	386.30	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
443a85b8-4fe5-4dea-af0b-240fa736fcfd	8003	100 mm (4") Equal 90° Elbow	Connectors	4"	100	373.83	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
fb123e05-0dcf-4f0e-ad5f-ad495751ec42	8002-T	4" Transair to 4" AIRpipe Pipe Transition	Connectors	4"	100	694.22	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
7ce004b6-c854-477b-968a-820a220520a7	8002	100 mm (4") Equal Union Connector	Connectors	4"	100	91.92	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
0189adaa-542b-4170-b050-c6892cc058bf	8000	100 mm (4") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	4"	100	408.57	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
089b9589-7f69-4170-829e-e57a371ded29	7871	80 mm (3") Flange to 100 mm (4") Pipe	Flange connectors	4"	100	408.57	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ab15f8ee-478d-4130-b83a-d8ea6d1d8a8b	7844	Tools 200 mm Jaw (Requires Master Jaw Head for Lugging Machine)	Tools	4"	100	376.15	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
727fad51-e71f-469c-a3e6-eb06fd72a966	7719	80 mm (3") to 3" Female NPT Adapter	Connectors	4"	100	199.38	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
180a2441-2f20-4e7c-a138-74372ef91bae	7717	80 mm (3") to 3" Male NPT Adapter	Connectors	4"	100	199.38	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
6766bb1e-c801-4ab6-8afd-7e55eee410a9	7679	80 mm (3") ANSI Flange to 2 1/2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	4"	100	125.64	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
b0ba35e8-a991-4a40-9370-4ebbf06aca54	7671	80 mm to 63 mm (3" to 2 1/2") Reducing Alum. Flange	Flange connectors	4"	100	408.57	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
9daa25aa-9d61-4f6d-9394-6c909b2f348a	0140	40 mm - 100 mm (1 1/2" - 4") Aluminum Pipe Cutter	Tools	3/4"	20	740.67	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
7fcd246f-9f61-43e5-967f-006a76aebfd7	0127	Spacer for 40 mm, 50 mm, & 63 mm	Accessories	3/4"	20	7.13	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
9e9392d6-0319-4052-bec0-4d8cab2a3768	0073	1/2" NPT Double Female Nickel Plated Locking Ball Valve	Valves	3/4"	20	25.94	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
9e1e0e24-8883-4883-a4f3-3ec0136ad009	0045	AIRpipe Tool Kit	Tools	3/4"	20	2163.52	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
a587e5d0-855e-48a0-9b8b-d0e2a5d526e7	0044	Pipe Insertion Depth Gauge	Tools	3/4"	20	53.87	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
2c9114d2-475d-4c17-960b-4e99adc6e7cd	0042	20 mm - 200 mm (3/4" - 8") Hole Deburrer	Tools	3/4"	20	38.91	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
97cef2d0-3936-4de6-bb0e-5cc53a20b015	0040	20 mm - 63 mm (3/4" - 2 1/2") Aluminum Pipe Cutter	Tools	3/4"	20	269.33	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
8441662f-c9f8-47ef-9a37-6c25514faa6a	0031	Aluminum Adapter: 1/2" Male NPT to 1/2" Male NPT	Connectors	3/4"	20	15.62	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
8deedd33-7da1-45b8-9f13-b177e329125c	0027	Spacer for 20 mm & 25 mm Clips	Accessories	3/4"	20	4.86	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
8cf29480-8aa4-421d-ab68-949cb3f5d7bb	9062	150 mm (6") Pipe (L=19'): Gray Aluminum	Rigid Aluminum Pipe	6"	150	885.24	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
e69316ff-8c99-486a-bda0-17469adea5ed	9061	150 mm (6") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	6"	150	885.24	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
968b5bf6-ff32-4262-81b3-1227f1fb493d	9055	150 mm (6") Braided Metal Flex Hose (L=30")	Flexible hoses	6"	150	1361.90	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
3d19613c-84e0-4e96-90bc-01f1ea2fdcfa	9051	150 mm (6") Butterfly Valve (Pre-assembled)	Valves	6"	150	1361.90	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
bfc5ecf7-db5f-4ff6-aeb6-01603fc4206d	9011	150 mm to 1/2" Female NPT Quick Drop	Connectors	6"	150	255.35	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
39085b69-5f09-4a3b-82a4-582f1261c60b	9009	150 mm (6") Equal Lateral Tee	Connectors	6"	150	823.63	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
cdcddd27-0d96-4445-baa7-4a51587f4d3d	9006	150 mm (6") End Cap	Connectors	6"	150	486.87	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
32097733-c6a2-432a-8c7e-511f8bf3d5fc	9005	150 mm (6") Equal Tee	Connectors	6"	150	893.08	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
cade4bdb-5806-42fe-921e-bc6eb4a0fe20	9004	150 mm (6") Equal 45° Elbow	Connectors	6"	150	486.87	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
45f02884-1ebe-413d-8f0b-c873cd8e6c0a	9003	150 mm (6") Equal 90° Elbow	Connectors	6"	150	581.54	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
eed09007-52a3-4294-bca3-76c374b47862	9002-T	6" Transair to 6" AIRpipe Pipe Transition	Connectors	6"	150	1080.33	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
3a670e45-1e08-4013-ac56-fac992daba56	9002	150 mm (6") Equal Union Connector	Connectors	6"	150	187.26	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
63ceffee-fec0-450b-b320-d3ab7e72dc98	9000	150 mm (6") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	6"	150	885.24	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
7886ba41-9ee8-41b0-9a2f-c53d00e79c40	8844	Tools Master Jaw Head 	Tools	4"	100	376.15	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
6274ea75-5f1b-4ab8-9d81-f6db1373538c	8771	100 mm to 80 mm (4" to 3") Reducing Alum. Flange	Flange connectors	4"	100	442.61	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
3dd65331-cc6e-401a-8fb0-d78389150413	8750	Aluminum Adapter: 1/2" Male NPT to 3/8" Female NPT	Connectors	4"	100	4.06	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
e3f9d775-b4e6-4fed-818e-f71d93eaf6f3	8721	100 mm to 80 mm (4" to 3") Reducing Connector	Connectors	4"	100	365.54	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
266ad8af-964c-40c7-9cc2-b92fb552dee7	8712	100 mm to 80 mm (4" to 3") Reducing Lateral Tee	Connectors	4"	100	539.99	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
c95a6e2d-4755-4a70-a9f8-11ae37c5c3a3	8707	100 mm to 80 mm (4" to 3") Reducing Tee	Connectors	4"	100	519.22	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
7f8951fc-f181-41a8-8ff9-cbec5353613a	8671	100 mm to 63 mm (4" to 2 1/2") Reducing Alum. Flange	Flange connectors	4"	100	442.61	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
db101bed-96fb-4d3c-9790-1fbf740fa2e4	8670	100 mm (4") to 2 1/2" FNPT Stainless Steel Flange	Flange connectors	4"	100	356.69	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
b2648dad-d7cd-445e-b8a1-7b4297b1f5ac	8650	Aluminum Adapter: 3/4" Male NPT to 1/2" Male NPT 	Connectors	4"	100	4.54	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
cb4534bd-846d-4ade-8363-e555b565453c	8621	100 mm to 63 mm (4" to 2 1/2") Reducing Connector	Connectors	4"	100	365.54	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
58505362-9025-403b-8065-1cdc93f18b4f	8607	100 mm to 63 mm (4" to 2 1/2") Reducing Tee	Connectors	4"	100	477.69	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
d6cbf7d0-b259-433f-9b7e-205e69d4953c	8579	100 mm (4") ANSI Flange to 2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	4"	100	169.19	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
98892531-0178-43f1-8897-1ea34e0ff13f	8570	100 mm (4") to 2" FNPT Stainless Steel Flange	Flange connectors	4"	100	369.65	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
61ef3bd0-f2bc-4b1f-91fb-7bf8fe879a1f	8550	Aluminum Adapter: 1" Male NPT to 1/2" Female NPT	Connectors	4"	100	8.51	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
10e8967a-1c72-4326-93c8-2fa3f2248a4c	8507	100 mm to 50 mm (4" to 2") Reducing Tee	Connectors	4"	100	456.91	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
2cd028b3-2fb9-4e4f-9b26-79011cab83f0	8479	100 mm (4") ANSI Flange to 1 1/2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	4"	100	169.19	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
cbea77b8-14cf-4ecd-a9ea-5d0f41dce35e	8470	100 mm (4") to 1 1/2" FNPT Stainless Steel Flange	Flange connectors	4"	100	343.72	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
04802edc-ee53-49b2-98ee-8f29252134ee	8450	Aluminum Adapter: 1/2" Male NPT to 1/4" Male NPT 	Connectors	4"	100	3.41	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
24dea695-f49b-44d4-bc63-d428fe33a14f	8410	100 mm to 40 mm (4" to 1 1/2") Straight Quick Drop	Connectors	4"	100	153.21	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
6621b3da-58bf-4180-9ea9-93941671a7b7	8350	Aluminum Adapter: 1/4" Male NPT to 1/2" Female NPT	Connectors	4"	100	11.35	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
83cf1d3d-2b16-4683-94ae-47074717f3cc	8284	3/8" Male NPT Automotive Nipple	Tools	4"	100	8.10	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
acfd60a9-e649-4af7-ad9c-5fa47c1e6b8d	8250	Aluminum Adapter: 3/4" Male to 1/2" Female NPT	Connectors	4"	100	8.51	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
7b146dce-e7d4-4747-9be1-58504b9413b2	8210	100 mm to 25 mm (4" to 1") Quick Drop	Connectors	4"	100	153.21	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
fbf6348b-dff3-45dc-949b-79fe26a15243	8199	100 mm (4") Pipe to 3/4" Female NPT Straight Quick Drop	Connectors	4"	100	103.17	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
b0becedb-fc3e-492b-9279-684bd9627b4a	8184	3/8" Male NPT Industrial (ISO B) Nipple	Tools	4"	100	8.10	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
d41e9600-10f4-46bf-8d51-fec3aab4ceb0	8170	100 mm (4") ANSI Aluminum Flange	Flange connectors	4"	100	442.61	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
7e9c6279-2d23-4844-b10f-26be7ae3ff16	8155	100 mm (4") 30° Rubber Flex Hose (L=74.80")	Flexible hoses	4"	100	1361.90	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
78cc895b-2cf1-4245-a506-e06ed56086bf	8150	Aluminum Adapter: 1" Male NPT to 3/4" Male NPT	Connectors	4"	100	15.88	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
89dfcfbe-5a98-4990-800c-2367174d7007	8122	100 mm (4") Metal Pipe Hanger	Accessories	4"	100	23.87	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
8c230fa4-93ea-418c-8054-75198a710855	8110	100 mm to 20 mm (4" to 3/4") Quick Drop	Connectors	4"	100	153.21	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
18da8115-c8d5-43ba-8be3-cfe09893b4b6	8099	100 mm (4") Pipe to 1/2" Female NPT Straight Quick Drop	Connectors	4"	100	103.17	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
89cbd52b-f6a3-4a96-8a2b-56cc0fd667ba	8062	100 mm (4") Pipe (L=19'): Gray Aluminum	Rigid Aluminum Pipe	4"	100	408.57	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
7b25bacc-fe76-480f-be20-2823a78fad9e	8061	100 mm (4") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	4"	100	408.57	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
8eb8707d-afbd-4754-a5ca-9b1d9bcf4ce6	8055	100 mm (4") SS304 Braided Flex Hose (L=25.98")	Flexible hoses	4"	100	851.19	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ca3bc719-8be8-417c-9cab-dbfc24b8c397	8051	100 mm (4") Butterfly Valve (Pre-assembled)	Valves	4"	100	1116.76	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
129160cd-9502-42db-bf95-472628ba047e	8022	100 mm (4") Pipe Clip	Accessories	4"	100	16.34	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
b6bf2d31-c9ca-403c-bb3d-c4bef286cce4	8011	100 mm to 1/2" Female NPT Quick Drop	Connectors	4"	100	153.21	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
a5b3049a-3c0c-4b6f-bddc-07c424c0cc07	7670	80 mm (3") to 2 1/2" FNPT Stainless Steel Flange	Flange connectors	4"	100	211.42	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
8ee83765-f01c-442a-8545-ab713fed7d89	7650	Aluminum Adapter: 3" Male NPT to 2 1/2" Female NPT	Connectors	4"	100	64.86	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
f32fe515-5d63-4c4d-842b-48a69a9e5e78	7621	80 mm to 63 mm (3" to 2 1/2") Reducing Connector	Connectors	4"	100	315.69	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
1f09b5f3-798a-4d79-86ef-f135ea17e151	7617	80 mm (3") to 2 1/2" Male NPT Adapter	Connectors	4"	100	199.38	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
6136d2d9-5199-41c2-adff-9dbf5da83ab1	7607	80 mm to 63 mm (3" to 2 1/2") Reducing Tee	Connectors	4"	100	353.07	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
78f5784f-396b-4e93-bba4-c653c6954b3d	7579	80 mm (3") ANSI Flange to 2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	4"	100	125.64	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
c44641aa-6f38-4fca-b3e4-dbab6458923e	7570	80 mm (3") to 2" FNPT Stainless Steel Flange	Flange connectors	4"	100	211.42	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
673df970-4360-47a4-ace7-64df77c45c08	7550	Aluminum Adapter: 3" Male NPT to 2" Female NPT	Connectors	4"	100	79.44	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
f33800e3-e914-4924-aefe-1d0a66973d48	7521	80 mm to 50 mm (3" to 2") Reducing Connector	Connectors	4"	100	270.00	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
f82d45d6-47c6-44e7-b6f6-c8051b249538	7507	80 mm to 50 mm (3" to 2") Reducing Tee	Connectors	4"	100	344.77	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
014a47dd-2770-40a5-962a-fb5e6c8cfe36	7479	80 mm (3") ANSI Flange to 1 1/2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	4"	100	125.64	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
c31ea894-6647-445d-aba9-e0df79d2d4d2	7470	80 mm (3") to 1 1/2" FNPT Stainless Steel Flange	Flange connectors	4"	100	211.42	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
8c6e8ef8-5571-4282-a65f-7992ec23041f	7450	Aluminum Adapter: 3" Male NPT to 1 1/2" Female NPT	Connectors	4"	100	81.06	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
5cf828b7-316e-4f64-9d4a-31818a4713c2	7407	80 mm to 40 mm (3" to 1 1/2") Reducing Tee	Connectors	4"	100	365.54	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
e7695fcd-0c96-4453-9f40-394126fb77ad	7279	80 mm (3") ANSI Flange to 1" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	4"	100	133.93	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
0b2e09c7-b24a-4820-8a87-4f6d2ac73181	7270	80 mm (3") to 1" FNPT Stainless Steel Flange	Flange connectors	4"	100	179.00	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
2bc0cfab-cf1f-423b-b9f5-5fc78e98009b	7250	Aluminum Adapter: 3" Male NPT to 1" Female NPT	Connectors	4"	100	89.57	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
175dbb6c-72f5-4182-9e6a-0170703f5bc5	7210	80 mm to 25 mm (3" to 1") Quick Drop	Connectors	4"	100	107.66	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
226130f6-f8e1-4788-ae20-5a70614a0fa1	7199	80 mm (3") Pipe to 3/4" Female NPT Straight Quick Drop	Connectors	4"	100	94.69	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
28ce8441-17fa-4893-bfa1-d7dba112ece8	7170	80 mm (3") ANSI Aluminum Flange	Flange connectors	4"	100	373.55	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
22b9f08a-9391-434c-964d-7a6fcd054e9b	7155	80 mm (3") 30° Rubber Flex Hose (L=82"): Blue	Flexible hoses	4"	100	934.60	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
a33b61db-a0b9-4de2-9c02-3ff4c6903c06	7122	80 mm (3") Metal Pipe Hanger	Accessories	4"	100	20.75	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
30150f3d-53b1-4e3d-b1f4-60c50ffc8230	7111	80 mm to 3/4" Female NPT Quick Drop	Connectors	4"	100	94.69	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
da9b530a-c735-4637-a0d0-f48dee30c603	7110	80 mm to 20 mm (3" to 3/4") Quick Drop	Connectors	4"	100	115.44	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
f5123e86-ddfb-4b5f-91a0-75135afb4eae	7099	80 mm (3") Pipe to 1/2" Female NPT Straight Quick Drop	Connectors	4"	100	94.69	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
d21160f9-bfe0-4182-bd25-2fcf7a285909	7062	80 mm (3") Pipe (L=19'): Gray Aluminum	Rigid Aluminum Pipe	4"	100	272.38	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
21be8ebe-4818-45ed-8474-4a5cffd8d541	7061	80 mm (3") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	4"	100	272.38	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
58a650ab-409a-46f7-b319-b86470f79ca7	7055	80 mm (3") Braided Metal Flex Hose (L=28")	Flexible hoses	4"	100	726.92	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
bae8c376-d1ba-44c7-835d-16791384e57d	7051	80 mm (3") Butterfly Valve (Pre-assembled)	Valves	4"	100	850.86	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
74d8c9cc-72c9-458a-8833-bca774f6df09	7022	80 mm (3") Pipe Clip	Accessories	4"	100	11.67	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
d9d34682-67a8-4d6f-8c4b-497eeb8acefe	7011	80 mm to 1/2" Female NPT Quick Drop	Connectors	4"	100	107.66	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
3d0fc47d-5a72-429f-99a7-cd9fb3cfacc6	7009	80 mm (3") Equal Lateral Tee	Connectors	4"	100	498.46	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
26d508d1-21d3-433a-804a-3fd92ea5186b	7006	80 mm (3") End Cap	Connectors	4"	100	186.92	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
9feee7df-fa6c-4968-a4b8-edebbc4f306c	7005	80 mm (3") Equal Tee	Connectors	4"	100	456.91	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ac03be41-9d10-4278-8d1a-6d685d7d47bf	7004	80 mm (3") Equal 45° Elbow	Connectors	4"	100	278.30	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
6e10d9e7-6c4b-4b0f-a245-9068c8654de2	7003	80 mm (3") Equal 90° Elbow	Connectors	4"	100	270.00	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
bb957876-a688-411e-b5d1-a5445c42ff3a	7002-T	3" Transair to 3" AIRpipe Pipe Transition	Connectors	4"	100	539.92	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
fcd13787-9ac9-4617-99d6-9cc3b07dc407	7002	80 mm (3") Equal Union Connector	Connectors	4"	100	83.01	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
50a7f9ec-f987-4a7f-997a-001ca506fdbe	7000	80 mm (3") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	4"	100	272.38	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
d30a27e7-a4ec-47bd-9d43-2caa0db4eb10	6844	Tools 150 mm Jaw (Requires Master Jaw Head for Lugging Machine)	Tools	2 1/2"	63	376.15	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
e6fa8c7f-3c26-47e4-803e-9f24e8f634c4	6771	63 mm (2 1/2") Flange to 80 mm (3") Pipe	Flange connectors	2 1/2"	63	498.46	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
f3d91530-ae52-4b9f-82a1-ad0f4d1e7307	6619	63 mm (2 1/2") to 2 1/2" Female NPT Adapter	Connectors	2 1/2"	63	166.16	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
549342f0-a5e1-497f-957d-d8b404e82fc8	6617	63 mm (2 1/2") to 2 1/2" Male NPT Adapter	Connectors	2 1/2"	63	166.16	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
8a2c2b75-3279-4c3f-815f-833a5f485fe5	6579	63 mm (2 1/2") ANSI Flange to 2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	2 1/2"	63	119.55	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
3af8ff2a-b0fc-4477-b998-3fc5f2321584	6570	63 mm (2 1/2") to 2" FNPT Stainless Steel Flange	Flange connectors	2 1/2"	63	214.01	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
e2b59c23-6ffe-46ee-beaf-c3fc4fb60475	6550	Aluminum Adapter: 2 1/2" Male NPT to 2" Female NPT	Connectors	2 1/2"	63	56.75	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
42ef7178-24bd-48cd-880b-a1ddaf633898	6521	63 mm to 50 mm (2 1/2" to 2") Reducing Connector	Connectors	2 1/2"	63	207.68	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
bedd5542-e635-4dbd-84fd-655712c65a2c	6517	63 mm (2 1/2") to 2" Male NPT Adapter	Connectors	2 1/2"	63	166.15	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
8aa1ae29-0ebe-45c7-9f6a-703187e41d76	6507	63 mm to 50 mm (2 1/2" to 2") Reducing Tee	Connectors	2 1/2"	63	332.30	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
a20e2034-b495-40c3-9b42-d1350e9ef3b4	6479	63 mm (2 1/2") ANSI Flange to 1 1/2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	2 1/2"	63	119.55	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
1204fd6b-e92a-458f-8641-d9c2a6ed0e1e	6421	63 mm to 40 mm (2 1/2" to 1 1/2") Reducing Connector	Connectors	2 1/2"	63	169.47	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ff4e97dd-d19b-4680-87f4-0f09530f9405	6407	63 mm to 40 mm (2 1/2" to 1 1/2") Reducing Tee	Connectors	2 1/2"	63	332.30	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
2f0e3d98-25e4-4c6b-b3fd-8bf69f15eb3a	6352	63 mm (2 1/2") Pipe to 2 1/2" Male NPT Ball Valve (Locking)	Valves	2 1/2"	63	367.19	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ed1eedba-2d1d-4f57-b4a1-c99910f22adb	6279	63 mm (2 1/2") ANSI Flange to 1" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	2 1/2"	63	131.51	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
52adacc6-cada-4cd8-90fd-d0907d77f130	6270	63 mm (2 1/2") to 1" FNPT Stainless Steel Flange	Flange connectors	2 1/2"	63	214.01	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
568b5a9f-b0c3-49c9-a054-375fe73a4526	6250	Aluminum Adapter: 2 1/2" Male NPT to 1" Male NPT	Connectors	2 1/2"	63	48.64	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
8d37e938-63dc-4c6a-8502-8eede280aef9	6210	63 mm to 25 mm (2 1/2" to 1") Quick Drop	Connectors	2 1/2"	63	70.04	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
d4f90da1-655e-4316-b8c7-fdbf6e81c270	6199	63 mm (2 1/2") Pipe to 3/4" Female NPT Straight Quick Drop	Connectors	2 1/2"	63	75.23	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
1146bf0b-15fb-435d-9b2f-ba34fb41d5a3	6170	63 mm (2 1/2") ANSI Aluminum Flange	Flange connectors	2 1/2"	63	373.84	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
94badf18-5172-484a-ab54-d91dd87c44f4	6155	63 mm (2 1/2") 30° Rubber Flex Hose (L=60"): Blue	Flexible hoses	2 1/2"	63	747.68	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
d63d5cbf-201d-4e34-9bca-4b89aa07a3ad	6122	63 mm (2 1/2") Metal Pipe Hanger	Accessories	2 1/2"	63	15.56	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
75eeebba-e8c9-4920-ba51-075fa7e3e86d	6111	63 mm to 3/4" Female NPT Quick Drop	Connectors	2 1/2"	63	75.23	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
391ccbf2-c692-4a8a-80d5-766e7b84cf67	6110	63 mm to 20 mm (2 1/2" to 3/4") Quick Drop	Connectors	2 1/2"	63	75.23	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
a2b81aee-f1f0-4583-adad-dfe4c0263927	6099	63 mm (2 1/2") Pipe to 1/2" Female NPT Straight Quick Drop	Connectors	2 1/2"	63	75.23	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
56f8157b-8304-45fd-b3a3-b2850658c17e	6070	63 mm (2 1/2") Braided Metal Flex Hose (L=28") whit ANSI Aluminum Flange - PREVOST	Flexible hoses	2 1/2"	63	1068.24	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
9362297a-2d02-43cb-b407-2ee6a0ec6bb4	6062	63 mm (2 1/2") Pipe (L=19'): Gray Aluminum	Rigid Aluminum Pipe	2 1/2"	63	231.52	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
066b8daa-694d-4287-884a-ef22dde05465	6061	63 mm (2 1/2") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	2 1/2"	63	231.52	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
01a8dc77-1913-4587-864a-0489d825d3a5	6055	63 mm (2 1/2") Braided Metal Flex Hose (L=28")	Flexible hoses	2 1/2"	63	623.06	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ccbfb0bf-4df5-4a0c-95d3-7586190cbcad	6052	63 mm (2 1/2") Pipe Quick Connect Ball Valve (Locking)	Valves	2 1/2"	63	502.61	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
44aa54a6-ba8e-4c31-8e90-46ebb95e231f	6051	63 mm (2 1/2") Butterfly Valve (Pre-assembled)	Valves	2 1/2"	63	564.92	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
2ad93659-7080-449b-b548-abbfa41490bb	6022	63 mm (2 1/2") Pipe Clip	Accessories	2 1/2"	63	9.40	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
b40cb375-ed41-403f-9dea-f42e07b7d88b	6011	63 mm to 1/2" Female NPT Quick Drop	Connectors	2 1/2"	63	75.23	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
be7aeb98-df76-44a4-91d5-a196778feed3	6009	63 mm (2 1/2") Equal Lateral Tee	Connectors	2 1/2"	63	290.76	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
88e466af-b2aa-4cc7-bc62-fd63f61420b3	6006	63 mm (2 1/2") End Cap	Connectors	2 1/2"	63	95.54	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
6aab4511-0cc0-4792-8cd9-72b057de118b	6005	63 mm (2 1/2") Equal Tee	Connectors	2 1/2"	63	207.68	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
5deec05a-e9e2-4bcc-b8d8-9a9ac6d556dd	6004	63 mm (2 1/2") Equal 45° Elbow	Connectors	2 1/2"	63	186.92	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
2a836152-9cc9-4b66-a069-831c70425cb1	6003	63 mm (2 1/2") Equal 90° Elbow	Connectors	2 1/2"	63	166.15	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
9228112e-bc85-4db8-9acf-564c4e7b03f9	6002-T	2 1/2" Transair to 2 1/2" AIRpipe Pipe Transition	Connectors	2 1/2"	63	279.02	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
f028f7cc-e8ec-4924-ba30-c43ba1da2837	6002	63 mm (2 1/2") Equal Union Connector	Connectors	2 1/2"	63	71.34	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
40b6ce69-87f8-4011-8eaa-be5925e7fe74	6000	63 mm (2 1/2") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	2 1/2"	63	231.52	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
31064707-0406-4d1c-8466-7ddb95c346db	5844	Tools 100 mm Jaw (Requires Master Jaw Head for Lugging Machine)	Tools	2"	50	376.14	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
9739cb35-7aa9-4def-b26e-8bb2853a297f	5579	50 mm (2") ANSI Flange to 2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	2"	50	93.75	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
569fcdc3-4e84-4970-a9b8-e6fb00efb105	5570	50 mm (2") to 2" FNPT Stainless Steel Flange	Flange connectors	2"	50	136.41	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
aa2d962a-66b4-4a2c-8745-7cfd17f3d4fe	5552	50 mm (2") Pipe to 2" One-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	2"	50	233.90	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
dc252647-2201-44da-8f6c-08bb2de1bd70	5531	Aluminum Adapter: 2" Male to 2" Male NPT	Connectors	2"	50	37.39	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
9cd8dfd9-5d5a-42fa-80e7-60c807801fc5	5519	50 mm (2") to 2" Female NPT Adapter	Connectors	2"	50	102.14	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
8a34c92d-dd61-4627-b2d1-d16cd29ef88d	5517	50 mm (2") to 2" Male NPT Adapter	Connectors	2"	50	102.14	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
95f8ad34-259e-472c-b278-e2968b517d93	5515	50 mm (2") to 2" Male NPT Elbow	Connectors	2"	50	119.17	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
2d87f996-5884-4671-bf64-741e3761e3d9	5513	50 mm (2") to 2" Female NPT Elbow	Connectors	2"	50	119.17	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
3cc2e4f9-0c65-4362-90d5-f87243a57ccf	5450	Aluminum Adapter: 2" Male NPT to 1 1/2" Female NPT	Connectors	2"	50	32.43	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
9eb974e7-7d12-4517-854c-a1d6d99a8314	5421	50 mm to 40 mm (2" to 1 1/2") Reducing Connector	Connectors	2"	50	102.14	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
b106fbc3-b454-4727-b04b-a0d84a419140	5417	50 mm (2") to 1 1/2" Male NPT Adapter	Connectors	2"	50	102.14	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
5cf6124a-187d-47b0-b59d-75c580d9d13a	5407	50 mm to 40 mm (2" to 1 1/2") Reducing Tee	Connectors	2"	50	170.24	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
cf4cffea-9f94-4cc2-9e66-f1f4a4d6f3ad	5352	50 mm (2") Pipe to 2" Male NPT Ball Valve (Locking)	Valves	2"	50	231.30	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
fcd78fc7-93f3-4d82-b3ec-2ea42e3761dd	5221	50 mm to 25 mm (2" to 1") Reducing Connector	Connectors	2"	50	115.76	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
3360db2a-e80d-4e86-b9ec-7899c1816a92	5210	50 mm to 25 mm (2" to 1") Quick Drop	Connectors	2"	50	68.10	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
b7627df1-7fbd-4cbb-849b-092326967828	5207	50 mm to 25 mm (2" to 1") Reducing Tee	Connectors	2"	50	170.24	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
78e1a0ec-1fcc-44b7-bf4f-f125c76a8987	5199	50 mm (2") Pipe to 3/4" Female NPT Straight Quick Drop	Connectors	2"	50	58.86	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
3c7118bf-4ff7-43f4-b0e0-2616b8856417	5155	50 mm (2") 30° Rubber Flex Hose (L=58"): Blue 	Flexible hoses	2"	50	476.67	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
c6442edd-f414-4336-9376-ad116bba1117	5122	50 mm (2") Metal Pipe Hanger	Accessories	2"	50	11.92	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
065e05fd-571c-4468-bec8-d6d907ade3f0	5111	50 mm to 3/4" Female NPT Quick Drop	Connectors	2"	50	68.10	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ced3172e-979c-4b4c-9a49-fa36e621b93c	5110	50 mm to 20 mm (2" to 3/4") Quick Drop	Connectors	2"	50	66.11	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
759336e8-6a15-48b6-a3a4-f720e71f5a18	5099	50 mm (2") Pipe to 1/2" Female NPT Straight Quick Drop	Connectors	2"	50	58.86	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
0980c77e-543d-4a73-ab0e-074e1206e0f4	5073	2" NPT Double Female Nickel Plated Locking Ball Valve	Valves	2"	50	221.32	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
e3ae74de-34bc-4fbe-9c59-79c607b744b8	5062	50 mm (2") Pipe (L=19'): Gray Aluminum 	Rigid Aluminum Pipe	2"	50	187.27	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
eb4b5002-fea6-4489-a16d-146d44c82ebb	5061	50 mm (2") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	2"	50	187.27	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
5450243c-eaf2-4424-b3c0-cc2a9bb5503f	5055	50 mm (2") Rubber Flex Hose (L=25"): Blue	Flexible hoses	2"	50	408.57	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
6d6cd0a0-1674-4ab1-b382-6763ccfcd1b9	5052	50 mm (2") Pipe Quick Connect Ball Valve (Locking)	Valves	2"	50	243.20	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
07b50081-a92e-4fcf-b19a-2272ec0ecec6	5050	Aluminum Adapter: 2" Male NPT to 1" Female NPT	Connectors	2"	50	40.53	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
9a21446b-aa17-41ab-ab48-9c52b1691b9a	5022	50 mm (2") Pipe Clip	Accessories	2"	50	5.95	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ec2baaf9-8b21-481e-a20d-dee3c62cec2f	5011	50 mm to 1/2" Female NPT Quick Drop	Connectors	2"	50	68.10	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
6fe0c341-61d9-4579-90f0-2844f86decfb	5006	50 mm (2") End Cap	Connectors	2"	50	65.55	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
21b03eff-e827-4835-b4f3-f02f4890ccb6	5005	50 mm (2") Equal Tee	Connectors	2"	50	123.04	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
1153dbd1-6bb5-4627-abea-a4cbcb21890e	5004	50 mm (2") Equal 45° Elbow	Connectors	2"	50	104.87	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
37c1ff64-cb1d-4a83-9d05-427f223d46cd	5003	50 mm (2") Equal 90° Elbow	Connectors	2"	50	96.19	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
e9d33adf-49e3-4fb4-a9a1-d31e9975056d	5002	50 mm (2") Equal Union Connector	Connectors	2"	50	51.08	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
40b2c17a-af21-4852-8ad6-41ceb2949acf	5000	50 mm (2") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	2"	50	187.27	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
30e5332e-0622-4aa1-bc62-193577ad2175	4950	Aluminum Adapter: 1 1/2" Male NPT to 1" Female NPT	Connectors	1 1/2"	40	34.05	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
1e53df08-3d84-4ea4-b58a-f6e93afafdb2	4844	Tools 80 mm Jaw (Requires Master Jaw Head for Lugging Machine)	Tools	1 1/2"	40	376.14	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
41cc5530-ee8c-48ee-b5b5-e7f3bf9df2f6	4517	40 mm (1 1/2") to 2" Male NPT Adapter	Connectors	1 1/2"	40	142.35	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
974576de-ce6f-40f8-8189-eb949a5cb8a0	4479	40 mm (1 1/2") ANSI Flange to 1 1/2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	1 1/2"	40	62.26	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
d477add3-d6c6-4171-a379-f3732afde916	4470	40 mm (1 1/2") to 1 1/2" FNPT Stainless Steel Flange	Flange connectors	1 1/2"	40	119.65	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
40d78d7b-8a17-4db3-99fa-6f8bd78f8dfd	4452	40 mm (1 1/2") Pipe to 1 1/2" One-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	1 1/2"	40	162.13	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
b56f081f-9cfe-4c2b-afb1-356a9b5efad5	4431	Aluminum Adapter: 1 1/2" Male NPT to 1 1/2" Male NPT	Connectors	1 1/2"	40	29.94	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
fdaa7786-528d-4c9a-97ad-8f894696c234	4419	40 mm (1 1/2") to 1 1/2" Female NPT Adapter	Connectors	1 1/2"	40	102.14	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
14423c1c-8b31-4595-9b37-127c0a16b18d	4417	40 mm (1 1/2") to 1 1/2" Male NPT Adapter	Connectors	1 1/2"	40	68.10	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
e8ea931e-82bf-4aa6-a0d6-068d1f797085	4415	40 mm (1 1/2") to 1 1/2" Male NPT Elbow	Connectors	1 1/2"	40	85.13	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
f6723fca-1471-47f6-b0a8-60bbc10ec7c6	4413	40 mm (1 1/2") to 1 1/2" Female NPT Elbow	Connectors	1 1/2"	40	85.13	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
c15f449c-d874-479a-90c4-3402bf20ba0f	4352	40 mm (1 1/2") Pipe to 1 1/2" Male NPT Ball Valve (Locking)	Valves	1 1/2"	40	177.70	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
d78fef8a-1fc7-413e-aa9f-f5eacd62d14b	4317	40 mm (1 1/2") to 1 1/4" Male NPT Adapter	Connectors	1 1/2"	40	68.10	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
39f4d30d-3f7f-40bd-a467-bfadd687b8d9	4284	1/4" Male NPT Automotive Nipple	Tools	1 1/2"	40	8.11	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
c06b0b5d-317e-4f66-8b87-97567bc40fe8	4221	40 mm to 25 mm (1 1/2" to 1") Reducing Connector	Connectors	1 1/2"	40	68.10	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
1460fb85-95be-4d94-a655-7b52c727f5d2	4217	40 mm (1 1/2") to 1" Male NPT Adapter	Connectors	1 1/2"	40	102.14	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
d1866446-b9d8-4c1c-8b5f-655732063da0	4210	40 mm to 25 mm (1 1/2" to 1") Quick Drop	Connectors	1 1/2"	40	54.48	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
41307853-1039-4f5f-abbb-fb5555e373d6	4207	40 mm to 25 mm (1 1/2" to 1") Reducing Tee	Connectors	1 1/2"	40	129.38	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
635b2079-7afc-45f5-aef6-a96759640955	4184	1/4" Male NPT Industrial (ISO B) Nipple	Tools	1 1/2"	40	8.11	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ef288013-91c9-4dd9-b787-68850ca8ba19	4155	40 mm (1 1/2") 30° Rubber Flex Hose (L=53"): Blue	Flexible hoses	1 1/2"	40	408.57	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
cbc0d01a-2ff9-49d3-8cf8-fa0b7c00cb65	4122	40 mm (1 1/2") Metal Pipe Hanger	Accessories	1 1/2"	40	10.22	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
081b65f7-4a85-4644-abdb-41d948e934d5	4111	40 mm to 3/4" Female NPT Quick Drop	Connectors	1 1/2"	40	61.29	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
54db2780-179a-47fb-be4c-5c00e61848e8	4110	40 mm to 20 mm (1 1/2" to 3/4") Quick Drop	Connectors	1 1/2"	40	51.08	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
e12b8a82-6767-4f83-89cd-b648a33fb073	4073	1 1/2" NPT Double Female Nickel Plated Locking Ball Valve	Valves	1 1/2"	40	163.43	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
1deb88e4-20d8-413f-aa20-7aab11b3d294	4062	40 mm (1 1/2") Pipe (L=19'): Gray Aluminum	Rigid Aluminum Pipe	1 1/2"	40	136.19	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
fe8ef7d1-23bb-4ddd-bb67-5b3e0ecaedcd	4061	40 mm (1 1/2") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	1 1/2"	40	136.19	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
c3d4e5ce-8fd4-42af-b1c8-efd04bfd2c41	4055	40 mm (1 1/2") Rubber Flex Hose (L=25"): Blue	Flexible hoses	1 1/2"	40	255.10	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
885e9ca0-35b3-46df-b5de-ec11ac8127e1	4052	40 mm (1 1/2") Pipe Quick Connect Ball Valve (Locking)	Valves	1 1/2"	40	162.13	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
552b49e7-bf87-4734-8147-ee1103182a39	4022	40 mm (1 1/2") Pipe Clip	Accessories	1 1/2"	40	5.11	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
e61b2335-3005-4df2-b235-0403cdef7849	4011	40 mm to 1/2" Female NPT Quick Drop	Connectors	1 1/2"	40	61.29	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
c18994e2-5798-482f-8fb1-1a7b626a070f	4006	40 mm (1 1/2") End Cap	Connectors	1 1/2"	40	54.48	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
f6c61b51-01c8-4f28-8b44-48ed260217ab	4005	40 mm (1 1/2") Equal Tee	Connectors	1 1/2"	40	102.40	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
34727c1e-34f2-45b8-a3d3-1d29f6946c50	4004	40 mm (1 1/2") Equal 45° Elbow	Connectors	1 1/2"	40	88.52	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ae2662f5-e696-49a0-ba2a-9636ac492ac1	4003	40 mm (1 1/2") Equal 90° Elbow	Connectors	1 1/2"	40	78.32	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
f521e96c-af28-4fb1-8ea3-b77af1236322	4002	40 mm (1 1/2") Equal Union Connector	Connectors	1 1/2"	40	40.86	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
9a9367f6-ffe0-48f1-8853-7c36836ff1a4	4000	40 mm (1 1/2") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	1 1/2"	40	136.19	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ee23a322-2810-41e8-adad-ec3aa6cf9c8f	2844	Tools Portable Lugging Machine Only (No Jaw Sets)	Tools	1"	25	6160.99	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
f1359338-ed92-477d-9b74-6dbaf0724620	1002	20 mm (3/4") Equal Union Connector	Connectors	3/4"	20	20.43	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
804f5d6a-852c-45c4-81ed-4800aa806a33	2552	25 mm (1") Pipe to 1/2" Angled 2-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	1"	25	140.08	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
2a849ce9-ff5e-40de-950a-d0f32edfe399	2452	25 mm (1") Pipe to 1/2" One-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	1"	25	140.08	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
4a054bfa-1d30-4fed-9688-65584f7b7138	2352	25 mm (1") Pipe to 1" Male NPT Ball Valve (Locking)	Valves	1"	25	127.58	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
a73e1c64-77e6-4db9-9163-f0a684ba88bb	2279	25 mm (1") ANSI Flange to 1" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	1"	25	28.72	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
3df9b620-a565-48be-a0e3-fc1934b89389	2270	25 mm (1") to 1" FNPT Stainless Steel Flange	Flange connectors	1"	25	69.41	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
91a44ed1-106b-4815-8010-269d172f8b87	2252	25 mm (1") Pipe to 1" One-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	1"	25	127.58	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
fdef42ea-fa42-41f2-abcf-dc555f26478b	2231	Aluminum Adapter: 1" Male NPT to 1" Male NPT	Connectors	1"	25	22.43	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
df5196fd-c019-49de-a793-2f78a83df44a	2219	25 mm (1") to 1" Female NPT Adapter	Connectors	1"	25	51.08	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
4f8a0faa-6522-4317-991d-c4f94d0a1224	2217	25 mm (1") to 1" Male NPT Adapter	Connectors	1"	25	40.86	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
b16777a4-ab34-45e4-bd9c-00b1b6ea32de	2215	25 mm (1") to 1" Male NPT Elbow	Connectors	1"	25	51.08	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
1a94b52d-43bd-47c3-ab7b-4de4d1482dcb	2213	25 mm (1") to 1" Female NPT Elbow	Connectors	1"	25	51.08	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
06da7e47-298f-4b05-bbca-b434f33c9a3d	2210	25 mm to 25 mm (1" to 1") Quick Drop	Connectors	1"	25	40.86	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
d0b5b105-ef38-4012-804e-cc9342b02561	2152	25 mm (1") Pipe to 1/2" Two-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	1"	25	182.88	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
e9910f6f-6866-4364-8472-9acf0004eeb4	2123	25 mm Non-valved Angled One-Port Female Wall Bracket	Valves	1"	25	76.60	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
56cc955d-ebf3-45a2-b211-b3a7768212b5	2121	25 mm to 20 mm (1" to 3/4") Reducing Connector	Connectors	1"	25	45.12	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
11768167-2b0e-408d-8a30-76142d464cd8	2117	25 mm (1") to 3/4" Male NPT Adapter	Connectors	1"	25	40.86	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
1e59abcc-2505-4cf3-baa9-14a5626587c2	2110	25 mm to 20 mm (1" to 3/4") Quick Drop	Connectors	1"	25	37.46	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
49590929-2ac0-4c3f-a82a-8318d77f6df2	2107	25 mm to 20 mm (1" to 3/4") Reducing Tee	Connectors	1"	25	88.52	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
4b6081e5-e8ef-49f5-ae8f-32b8ae083327	2073	1" NPT Double Female Nickel Plated Locking Ball Valve	Valves	1"	25	61.29	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
5efb1fbf-a826-4528-a4f3-45459dde2249	2062	25 mm (1") Pipe (L=19'): Gray Aluminum	Rigid Aluminum Pipe	1"	25	85.13	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
444870c1-7658-4b9b-ac90-c0e7225783f4	2061	25 mm (1") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	1"	25	85.13	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
c35fe696-7291-4201-9872-5bbeab73719a	2055	25 mm (1") Rubber Flex Hose (L=43"): Blue	Flexible hoses	1"	25	204.29	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
3dbc0203-7d86-4bd4-8c7e-a3b5fa7ef7be	2052	25 mm (1") Quick Connect Locking Valve	Valves	1"	25	151.99	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
db00b980-9692-45ee-b4de-9c8c41d88f79	2023	25 mm Non-valved Angled Two-Port Female Wall Bracket	Valves	1"	25	91.93	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
c219c251-6805-4a61-a5ac-66b2c5e1954d	2022	25 mm (1") Pipe Clip	Accessories	1"	25	3.75	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
80c3783d-7196-4e93-893b-f9879f2bca38	2019	25 mm (1") to 1/2" Female NPT Adapter	Connectors	1"	25	61.29	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
1e6f7ad4-33b8-4e47-986c-761e778e50c1	2017	25 mm (1") to 1/2" Male NPT Adapter	Connectors	1"	25	40.86	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
5373334d-f517-43c2-a772-c6e60e7ee183	2015	25 mm (1") to 1/2" Male NPT Elbow	Connectors	1"	25	51.08	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
0153939b-6252-416e-83e9-9d6182a3e0b1	2013	25 mm (1") to 1/2" Female NPT Elbow	Connectors	1"	25	51.08	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
4f1330fc-72cb-4717-b84b-deb4ae46a985	2011	25 mm (1") to 1/2" Female NPT Quick Drop	Connectors	1"	25	34.05	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
6a08a775-200b-4cfb-9255-d127ca99778d	2006	25 mm (1") End Cap	Connectors	1"	25	34.05	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
6485d4bc-6f30-48ea-8667-bea4c5261f1b	2005	25 mm (1") Equal Tee	Connectors	1"	25	56.18	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
9ace5b80-570c-41c9-83c7-38caa43a675c	2004	25 mm (1") Equal 45° Elbow	Connectors	1"	25	39.50	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
4af86836-f93c-4791-af76-6ae57bab45c0	2003	25 mm (1") Equal 90° Elbow	Connectors	1"	25	37.46	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
76f3e74a-1420-4ed4-96ee-5fe2b7539168	2002	25 mm (1") Equal Union Connector	Connectors	1"	25	27.24	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ddf7b193-7945-42df-85c2-a303c87681ed	2000	25 mm (1") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	1"	25	85.13	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
b2123889-18bf-4de3-ab84-decc7205085d	1844	Tools Jaw Kit (Includes Master Jaw Head and All Jaw Sets)	Tools	3/4"	20	1945.57	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
fafb65b9-96a4-411d-aa53-7bcfed2b1468	1552	20 mm (3/4") Pipe to 1/2" Angled 2-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	3/4"	20	132.26	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
9acfaaad-59f5-4a83-94f8-b49876441f4a	1484	1/4" Universal quick coupler (ISO 6150B / Automotive) to 1/2" Male NPT 	Accessories	3/4"	20	25.94	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
64790423-5843-4138-8d82-edce648b25df	1352	20 mm (3/4") Pipe to 3/4" Male NPT Ball Valve (Locking)	Valves	3/4"	20	106.32	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
90ebccfd-46e0-4c50-bd75-37807ade93bd	1273	3/4" NPT Male to Female Nickel Plated Locking Ball Valve	Valves	3/4"	20	34.05	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
f4cb2fd4-3775-4d3d-ab71-3e6603e427de	1252	20 mm (3/4") Pipe to 1/2" One-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	3/4"	20	106.32	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
b9e0f8c3-0942-45f0-8b60-1f61ec346843	1173	3/4" NPT Male Nickel Plated Locking Ball Valve	Valves	3/4"	20	34.05	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
01939413-1652-49c4-bdd2-c314fd776b26	1152	20 mm (3/4") Pipe to 1/2" Two-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	3/4"	20	133.58	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
41ae72ca-74d0-473d-afc3-6f0654715125	1131	Aluminum Adapter: 3/4" Male NPT to 3/4" Male NPT	Connectors	3/4"	20	22.43	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
9b6abd48-37a9-4071-b630-2fc844111eaa	1123	20 mm Non-valved Angled One-Port Female Wall Bracket	Valves	3/4"	20	61.29	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
f76b875f-d125-42db-aade-cac32b2b4ee1	1119	20 mm (3/4") to 3/4" Female NPT Adapter	Connectors	3/4"	20	37.46	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
d96c6dd6-9d18-4aae-aef6-39c0bb070afc	1117	20 mm (3/4") to 3/4" Male NPT Adapter	Connectors	3/4"	20	44.27	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
554025f2-3637-4aa3-840a-cd75ddd6bdeb	1115	20 mm (3/4") to 3/4" Male NPT Elbow	Connectors	3/4"	20	44.27	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
c7ca24a4-1f47-4ed8-8083-d9ae3dd8c453	1113	20 mm (3/4") to 3/4" Female NPT Elbow	Connectors	3/4"	20	40.86	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
17619239-c08a-4a00-af3f-a8b5cec7c2ab	1073	1/2" NPT Male Nickel Plated Locking Ball Valve	Valves	3/4"	20	27.24	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
fce75695-63d2-4c8a-b5d6-86b5786c6080	1062	20 mm (3/4") Pipe (L=19'): Gray Aluminum	Rigid Aluminum Pipe	3/4"	20	68.10	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
1815bd22-bb3d-4472-9e3d-727e021b585d	1061	20 mm (3/4") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	3/4"	20	68.10	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
f215bd4e-1982-463a-afdf-82b065cb51c0	1055	20 mm (3/4") Rubber Flex Hose (L=43"): Blue	Flexible hoses	3/4"	20	204.29	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
578da0b8-87ed-498c-8dd9-a60d16c013f3	1052	20 mm (3/4") Quick Connect Locking Valve	Valves	3/4"	20	107.25	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
054aff5b-7b8e-460f-8b73-0223217c2f22	1023	20 mm Non-valved Angled Two-Port Female Wall Bracket	Valves	3/4"	20	67.42	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
808b8395-6d21-4cf4-9d95-70122e395e3c	1022	20 mm (3/4") Pipe Clip	Accessories	3/4"	20	3.41	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
1a09740f-1377-4eb9-a7ce-8ddfaa16646c	1019	20 mm (3/4") to 1/2" Female NPT Adapter	Connectors	3/4"	20	37.46	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
2fab2547-f11a-46e0-bdc9-a0c271bf177d	1017	20 mm (3/4") to 1/2" Male NPT Adapter	Connectors	3/4"	20	37.46	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
2b94a4aa-fc83-4f90-858e-eaa458e100a0	1015	20 mm (3/4") to 1/2" Male NPT Elbow	Connectors	3/4"	20	44.27	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
5298966b-b0f6-48da-8853-ad39682049aa	1013	20 mm (3/4") to 1/2" Female NPT Elbow	Connectors	3/4"	20	44.27	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
e9a6e4ee-26cc-4e60-91e2-96a9fd424cf8	1006	20 mm (3/4") End Cap	Connectors	3/4"	20	44.27	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ee2dac2e-e815-4718-9975-989ce5d2481c	1005	20 mm (3/4") Equal Tee	Connectors	3/4"	20	41.71	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
0a1a5c17-b055-4423-ba04-a7309cbd5cb9	1004	20 mm (3/4") Equal 45° Elbow	Connectors	3/4"	20	44.27	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
e7ad6ee8-da26-4b1f-81d8-370b3156c4da	1003	20 mm (3/4") Equal 90° Elbow	Connectors	3/4"	20	30.65	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
589a9dd5-5410-484c-9744-a53586c66a8c	1000	20 mm (3/4") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	3/4"	20	68.10	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
2c5f791e-8ad3-425e-81c4-52d24bb6d588	3884	1/4" Universal Quick Coupler Body (ISO 6150B & Automotive) to 1/4" Female NPT	Accessories	3/4"	20	32.60	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
0d6ca70d-6d2f-4197-89eb-da8295c65fdc	0973	Tools Manual Water Drain Valve (Locking)	Tools	3/4"	20	324.26	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
bbda184e-5a29-4fa3-9c3e-72f8c8490e35	0971	150 mm (6") to 125 mm (5" Flange size) Reducing Alum. Flange	Flange connectors	3/4"	20	498.46	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ae8fddf9-a33a-48a5-9ef8-a5ab2fd2edd0	0883	Two 1/2" Female NPT Inlets to Five Port 3/8" Female NPT Manifold	Accessories	3/4"	20	113.49	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
5475d9a7-5a48-4e9b-9d05-cb5a827dcb88	0873	Tools Electronic Water Drain Valve (Locking)	Tools	3/4"	20	629.07	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
50ddc8e4-ac01-4c7b-85c1-2daeaab10816	0871	100 mm (4") to 125 mm (5" Flange size) Reducing Alum. Flange	Flange connectors	3/4"	20	420.24	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ec46c729-413d-402b-b97d-48809586c8ca	0844	Tools Portable Lugging Machine for 63 	Tools	3/4"	20	7782.30	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
bb7efba9-90a6-4405-83e2-6742c5120e30	0843	22 mm Hole Saw Bit for 40 mm (1 1/2") Quick Drops	Accessories	3/4"	20	64.85	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
04989f1a-162e-4ed9-b50e-bf4d2f78fb94	0783	1/2" Male NPT to Four Port 1/2" Female NPT Manifold	Accessories	3/4"	20	81.07	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
3303505a-8556-46fe-a754-00051b3a36cf	0771	80 mm (3") to 125 mm (5" Flange size) Reducing Alum. Flange	Flange connectors	3/4"	20	408.57	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
4471ecbf-13ec-422f-8046-63232713f808	0743	16 mm Hole Saw Bit for 25 mm (1") Quick Drops	Accessories	3/4"	20	64.85	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
2db2e759-db4e-4f4d-aba5-57381327bb82	0643	Drill Arbor & Pilot Bit for 32 mm - 152 mm Hole Saw Bits	Tools	3/4"	20	81.07	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
dba4e1ad-071d-49a1-befe-256e45f35987	0543	51 mm Hole Saw Bit for 150 mm to 200 mm (4" to 8") Pipe	Tools	3/4"	20	81.07	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
fc5a6648-7233-4c58-8910-4092465b8aef	0443	38 mm Hole Saw Bit for 100 mm to 200 mm (4" to 8") Pipe	Tools	3/4"	20	81.07	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
ae14111a-9df0-44f5-8ae1-724d45e6872d	0383	1/2" Male NPT to Three Port 1/2" Female NPT Manifold	Accessories	3/4"	20	61.61	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
fd67760e-008d-43a0-9ac3-f31ec93b4a1b	0344	63 mm (2 1/2") - 200 mm (8") Electric Pipe Cutter	Tools	3/4"	20	6791.82	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
80e8ff7d-5375-4ea9-8c38-10c7bf71d391	0343	25 mm Hole Saw Bit for 63 mm to 200 mm (2 1/2" to 8") Pipe	Tools	3/4"	20	64.85	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
9d863e6a-c2f4-4286-a43a-d44d6e91414c	0340	Pipe cutter blade for PN 0140	Tools	3/4"	20	50.49	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
cdac76d3-b0f7-4c37-b350-fb6cea7f09c5	0283	1/2" Male NPT to Two Port 1/2" Female NPT Manifold	Accessories	3/4"	20	55.12	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
9e0229ce-f9fb-4937-b008-b51515c2309f	0273	1/2" NPT Male to Female Nickel Plated Locking Ball Valve	Valves	3/4"	20	32.43	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
c5a67868-b13a-41cb-bd8e-2751e74fc19c	0243	Drill Arbor & Pilot Bit for 14 mm - 30 mm Hole Saw Bits	Tools	3/4"	20	64.85	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
d8d5912a-9ede-4ed6-a8ad-ab865c6e613a	0240	Pipe cutter blade for PN 0040	Tools	3/4"	20	50.49	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
52262ac0-b7e3-4d39-81bf-96dc85eaa9ee	0227	Unistrud nut, 3/8in - 16 Threaded Rod Port	Accessories	3/4"	20	18.81	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
5b48129e-1489-496a-9395-d4b2d19d38f8	0173	3/4" NPT Double Female Nickel Plated Locking Ball Valve	Valves	3/4"	20	32.43	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
40cef73b-97f2-46d1-b0f5-4609ce2ac1de	0146	AIRpipe Demo Case	Tools	3/4"	20	1259.49	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
a218fea8-78d5-4e5e-bace-f167cd525d40	0141	20 mm - 50 mm (3/4" - 2") Aluminum Pipe Deburrer	Tools	3/4"	20	210.77	t	2026-01-31 04:58:42.564061	2026-01-31 04:58:42.566863
\.


--
-- Data for Name: project_updates; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.project_updates (id, project_id, update_type, description, created_at) FROM stdin;
\.


--
-- Data for Name: projects; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.projects (id, project_number, distributor_id, customer_name, customer_contact, customer_email, customer_phone, customer_address, city, state, project_description, estimated_value_usd, status, protection_expires_at, last_update_at, next_update_required_at, notes, created_at) FROM stdin;
\.


--
-- Data for Name: purchase_order_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.purchase_order_items (id, purchase_order_id, product_id, item_code, description, quantity, list_price_usd, cost_price_usd, line_total_usd, discount_percent) FROM stdin;
52acb48a-aab1-4d79-9614-5be123dc8dcc	8e54faea-9544-4d7d-9f6a-cb651c0ff8ff	21b03eff-e827-4835-b4f3-f02f4890ccb6	5005	50 mm (2") Equal Tee	4	123.04	123.04	492.16	\N
9490ec77-eccd-442b-8b6b-ec068e773058	8e54faea-9544-4d7d-9f6a-cb651c0ff8ff	e9d33adf-49e3-4fb4-a9a1-d31e9975056d	5002	50 mm (2") Equal Union Connector	2	51.08	51.08	102.16	\N
b81b23e9-41e4-40c7-ac32-d272d38d9580	8e54faea-9544-4d7d-9f6a-cb651c0ff8ff	40b2c17a-af21-4852-8ad6-41ceb2949acf	5000	50 mm (2") Pipe (L=19'): Blue Aluminum	1	187.27	187.27	187.27	\N
1c0a4ff6-41f6-4545-a390-97df8e64c384	06867b10-90df-4a09-a588-8283a75384c7	40b2c17a-af21-4852-8ad6-41ceb2949acf	5000	50 mm (2") Pipe (L=19'): Blue Aluminum	2	187.27	187.27	374.54	\N
e9e8944b-dab4-4784-a187-9e72694002b4	06867b10-90df-4a09-a588-8283a75384c7	37c1ff64-cb1d-4a83-9d05-427f223d46cd	5003	50 mm (2") Equal 90° Elbow	2	96.19	96.19	192.38	\N
82acbe04-27ac-4675-bf7b-512f8489f393	06867b10-90df-4a09-a588-8283a75384c7	21b03eff-e827-4835-b4f3-f02f4890ccb6	5005	50 mm (2") Equal Tee	3	123.04	123.04	369.12	\N
66c72ff9-ce0c-483a-9edf-30c5e0120742	9e4c8a0a-29a7-4b8b-b5c6-1eb727dd34a7	ddf7b193-7945-42df-85c2-a303c87681ed	2000	25 mm (1") Pipe (L=19'): Blue Aluminum	1	85.13	59.59	59.59	30.00
9362c64e-4019-4038-96c8-34bd2eb8b2af	b4ad1245-f3ba-4c4e-af1c-fedc4b89c88c	2c9114d2-475d-4c17-960b-4e99adc6e7cd	0042	20 mm - 200 mm (3/4" - 8") Hole Deburrer	1	38.91	27.24	27.24	30.00
0a42f16d-6cea-4b7c-8fd2-7990753f7a33	b4ad1245-f3ba-4c4e-af1c-fedc4b89c88c	9daa25aa-9d61-4f6d-9394-6c909b2f348a	0140	40 mm - 100 mm (1 1/2" - 4") Aluminum Pipe Cutter	1	740.67	518.47	518.47	30.00
\.


--
-- Data for Name: purchase_orders; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.purchase_orders (id, order_number, distributor_id, subtotal_usd, total_usd, notes, status, created_at, project_id, payment_type, discount_percent) FROM stdin;
8e54faea-9544-4d7d-9f6a-cb651c0ff8ff	PO-2026-00001	e3280c50-7883-48bc-9d8c-336992875e35	781.59	781.59	Enviar por cobrar via paquete express	pending	2026-01-29 19:26:19.137303	\N	credit	\N
06867b10-90df-4a09-a588-8283a75384c7	PO-2026-00002	e3280c50-7883-48bc-9d8c-336992875e35	936.04	936.04		pending	2026-01-29 19:30:10.580917	\N	credit	\N
9e4c8a0a-29a7-4b8b-b5c6-1eb727dd34a7	PO-2026-00003	e3280c50-7883-48bc-9d8c-336992875e35	59.59	59.59		pending	2026-01-31 15:36:25.203981	\N	credit	30.00
b4ad1245-f3ba-4c4e-af1c-fedc4b89c88c	PO-2026-00004	e3280c50-7883-48bc-9d8c-336992875e35	545.71	545.71		pending	2026-01-31 15:55:52.500474	\N	credit	30.00
\.


--
-- Data for Name: quote_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.quote_items (id, quote_id, product_id, item_code, description, quantity, list_price_usd, cost_price_usd, sale_price_usd, margin_percent, line_total_usd, discount_percent) FROM stdin;
cfbe294d-9064-4881-bd76-60ca00f22dc9	634409e9-163c-4e23-9316-0c79e422f7be	0189adaa-542b-4170-b050-c6892cc058bf	8000	100 mm (4") Pipe (L=19'): Blue Aluminum	21	408.57	286.00	314.60	10.00	6606.58	30.00
7359114c-e2fa-4db4-b237-9dffa2ce58a7	634409e9-163c-4e23-9316-0c79e422f7be	7ce004b6-c854-477b-968a-820a220520a7	8002	100 mm (4") Equal Union Connector	18	91.92	64.34	70.78	10.00	1274.01	30.00
5fde578c-4c8d-4a08-9e73-aae60b49f749	634409e9-163c-4e23-9316-0c79e422f7be	4fd791a1-1a67-4f98-8935-31231c4cf406	8005	100 mm (4") Equal Tee	8	602.30	421.61	463.77	10.00	3710.17	30.00
fdd745e5-b2c7-4732-9a8f-052b493d8f6f	634409e9-163c-4e23-9316-0c79e422f7be	ca3bc719-8be8-417c-9cab-dbfc24b8c397	8051	100 mm (4") Butterfly Valve (Pre-assembled)	6	1116.76	781.73	859.91	10.00	5159.43	30.00
fff17e5a-295d-4d03-bfd7-86823d00573f	634409e9-163c-4e23-9316-0c79e422f7be	443a85b8-4fe5-4dea-af0b-240fa736fcfd	8003	100 mm (4") Equal 90° Elbow	10	373.83	261.68	287.85	10.00	2878.49	30.00
a5a0e0e8-3ce3-40fc-9b5c-822fe1c5c130	634409e9-163c-4e23-9316-0c79e422f7be	b6bf2d31-c9ca-403c-bb3d-c4bef286cce4	8011	100 mm to 1/2" Female NPT Quick Drop	25	153.21	107.25	117.97	10.00	2949.29	30.00
96304253-2b5b-4aa8-9aa1-31bd3f162179	634409e9-163c-4e23-9316-0c79e422f7be	129160cd-9502-42db-bf95-472628ba047e	8022	100 mm (4") Pipe Clip	60	16.34	11.44	12.58	10.00	754.91	30.00
7eb20866-d2ed-4546-990d-441108cdfba8	14321727-9da8-4d24-979f-65b616a29959	6485d4bc-6f30-48ea-8667-bea4c5261f1b	2005	25 mm (1") Equal Tee	4	56.18	39.33	43.26	10.00	173.03	30.00
c18ecffe-8bc0-4986-b37b-9e04df17ecec	14321727-9da8-4d24-979f-65b616a29959	ddf7b193-7945-42df-85c2-a303c87681ed	2000	25 mm (1") Pipe (L=19'): Blue Aluminum	10	85.13	59.59	65.55	10.00	655.50	30.00
04053c7b-40ab-47f8-b4a9-1eff588d70fd	a1c285a0-512e-4e25-8c63-c81a44b1dfac	ddf7b193-7945-42df-85c2-a303c87681ed	2000	25 mm (1") Pipe (L=19'): Blue Aluminum	2	85.13	59.59	65.55	10.00	131.10	30.00
c59eedb7-1efd-4ed1-a629-746776326ef3	a1c285a0-512e-4e25-8c63-c81a44b1dfac	63ceffee-fec0-450b-b320-d3ab7e72dc98	9000	150 mm (6") Pipe (L=19'): Blue Aluminum	3	885.24	619.67	681.63	10.00	2044.90	30.00
f33fa59e-8661-4234-9588-a604c70a7bbc	a1c285a0-512e-4e25-8c63-c81a44b1dfac	968b5bf6-ff32-4262-81b3-1227f1fb493d	9055	150 mm (6") Braided Metal Flex Hose (L=30")	4	1361.90	953.33	1048.66	10.00	4194.65	30.00
bf5b5bbd-b555-4e1c-891f-d660d119d026	64a4c48d-2797-42da-ac94-eac560a18a66	40b6ce69-87f8-4011-8eaa-be5925e7fe74	6000	63 mm (2 1/2") Pipe (L=19'): Blue Aluminum	5	231.52	162.06	178.27	10.00	891.35	30.00
82bc84e8-d6cd-4115-b17e-133bc038b5a8	64a4c48d-2797-42da-ac94-eac560a18a66	2ad93659-7080-449b-b548-abbfa41490bb	6022	63 mm (2 1/2") Pipe Clip	2	9.40	6.58	7.24	10.00	14.48	30.00
0a8dad2b-0b34-47ce-a0c1-5d44bbbbf5b7	64a4c48d-2797-42da-ac94-eac560a18a66	d21160f9-bfe0-4182-bd25-2fcf7a285909	7062	80 mm (3") Pipe (L=19'): Gray Aluminum	2	272.38	190.67	209.73	10.00	419.47	30.00
e0d95680-1a2b-4e3a-baae-674c0c663840	64a4c48d-2797-42da-ac94-eac560a18a66	d8d5912a-9ede-4ed6-a8ad-ab865c6e613a	240	Pipe cutter blade for PN 0040	2	50.49	35.34	38.88	10.00	77.75	30.00
cfc24cf1-e349-4c6f-ae8b-2eb29e1e83de	64a4c48d-2797-42da-ac94-eac560a18a66	9e1e0e24-8883-4883-a4f3-3ec0136ad009	45	AIRpipe Tool Kit	2	2163.52	1514.46	1665.91	10.00	3331.82	30.00
6cf46aa0-5633-485c-8b9e-eee67a80a570	64a4c48d-2797-42da-ac94-eac560a18a66	40cef73b-97f2-46d1-b0f5-4609ce2ac1de	146	AIRpipe Demo Case	2	1259.49	881.64	969.81	10.00	1939.61	30.00
0e5360bf-a1ca-44c1-89f5-21f3e18e046c	64a4c48d-2797-42da-ac94-eac560a18a66	a587e5d0-855e-48a0-9b8b-d0e2a5d526e7	44	Pipe Insertion Depth Gauge	2	53.87	37.71	41.48	10.00	82.96	30.00
2e375871-b8cf-4f5f-b8fe-6ef417975d13	d87d8116-4754-4958-bec8-b6d74d3948f7	9e1e0e24-8883-4883-a4f3-3ec0136ad009	45	AIRpipe Tool Kit	1	2163.52	1514.46	1665.91	10.00	1665.91	30.00
\.


--
-- Data for Name: quotes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.quotes (id, quote_number, distributor_id, customer_id, customer_name, customer_email, customer_phone, subtotal_usd, discount_percent, discount_amount_usd, total_usd, notes, valid_until, status, created_at, installation_labor_usd, installation_materials_usd, project_id, base_discount_percent, project_bonus_percent, prepay_bonus_percent, total_discount_percent, margin_percent, reminder_sent, include_iva, iva_rate, iva_amount_usd) FROM stdin;
58ed2f88-cea3-46f6-89a5-4ea8b5218be6	COT-2026-00001	d1816a45-a7dc-48d0-8090-49f40962e550	\N				29.80	0.00	0.00	29.80		2026-02-28 06:10:15.371	sent	2026-01-29 06:10:15.372606	0.00	0.00	\N	30.00	0.00	0.00	\N	\N	f	t	16.00	0.00
758afc7c-cf01-4a94-9ec5-aa059ac7d79a	COT-2026-00002	db1dc5dc-ae7f-430c-a701-b8f3c08634e3	\N	Test Customer SA	cliente-test@empresa.com	+52 55 1234 0000	85.13	0.00	0.00	85.13		2026-02-28 14:00:56.075	sent	2026-01-29 14:00:56.080209	0.00	0.00	\N	30.00	0.00	0.00	\N	\N	f	t	16.00	0.00
fa6e64ed-47f1-4a36-b674-d1472029d799	COT-2026-00003	0f6971de-a034-4015-a71e-3c40ac0513d6	\N	Cliente Prueba S.A.	cliente-prueba@example.com	+52 55 1234 0000	74.91	0.00	0.00	74.91		2026-02-28 14:04:01.628	sent	2026-01-29 14:04:01.630048	0.00	0.00	\N	30.00	0.00	0.00	\N	\N	f	t	16.00	0.00
1c65b7d2-affa-4d1f-8ea8-92a1e4cebe9a	COT-2026-00004	b0c55c99-fe3f-4a26-848f-00b2a94077a9	\N	Test Cliente			78.31	0.00	0.00	78.31		2026-02-28 14:07:36.254	sent	2026-01-29 14:07:36.256683	0.00	0.00	\N	30.00	0.00	0.00	\N	\N	f	t	16.00	0.00
8c4a2d5d-d166-49e4-8bbd-7ce36a01e409	COT-2026-00005	e3280c50-7883-48bc-9d8c-336992875e35	\N				188.51	0.00	0.00	188.51		2026-02-28 14:18:58.944	sent	2026-01-29 14:18:58.952017	0.00	0.00	\N	30.00	0.00	0.00	\N	\N	f	t	16.00	0.00
634409e9-163c-4e23-9316-0c79e422f7be	COT-2026-00006	07eaa509-d7f9-419d-a456-b7a0635fd72a	fddd25b4-9a7d-414e-9a11-29cdc81fbc03	CRBARD	jesus.rabago@bd.com		23332.88	5.00	1515.12	27732.88		2026-03-02 05:24:54.798	sent	2026-01-31 05:24:54.80938	2900.00	1500.00	\N	30.00	0.00	0.00	30.00	\N	f	t	16.00	0.00
14321727-9da8-4d24-979f-65b616a29959	COT-2026-00007	e3280c50-7883-48bc-9d8c-336992875e35	\N	Avent	frontdesk@avanos.com	632 343 2343	828.54	0.00	0.00	961.10		2026-03-02 05:54:20.245	sent	2026-01-31 05:54:20.248495	0.00	0.00	\N	30.00	0.00	0.00	30.00	\N	f	t	16.00	132.57
a1c285a0-512e-4e25-8c63-c81a44b1dfac	COT-2026-00008	e3280c50-7883-48bc-9d8c-336992875e35	\N	Patito de Prueba	pati@industriaspato.com	55 768 2637	6370.66	10.00	827.36	7389.96		2026-03-02 15:20:06.488	sent	2026-01-31 15:20:06.494452	0.00	0.00	\N	30.00	0.00	0.00	30.00	\N	f	t	16.00	1019.31
64a4c48d-2797-42da-ac94-eac560a18a66	COT-2026-00009	e3280c50-7883-48bc-9d8c-336992875e35	d6fcc065-bc44-42ba-9096-8aa7da984111	maquilas	wason@maquilas.com	622 2394003	6757.44	0.00	0.00	7838.63		2026-03-02 15:23:33.781	sent	2026-01-31 15:23:33.787358	0.00	0.00	\N	30.00	0.00	0.00	30.00	\N	f	t	16.00	1081.19
d87d8116-4754-4958-bec8-b6d74d3948f7	COT-2026-00010	e3280c50-7883-48bc-9d8c-336992875e35	d6fcc065-bc44-42ba-9096-8aa7da984111	maquilas	wason@maquilas.com	622 2394003	1665.91	0.00	0.00	1932.46		2026-03-02 15:29:10.713	draft	2026-01-31 15:29:10.715217	0.00	0.00	\N	30.00	0.00	0.00	30.00	\N	f	t	16.00	266.55
\.


--
-- Data for Name: rebate_periods; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.rebate_periods (id, quarter, year, start_date, end_date, status, created_at) FROM stdin;
\.


--
-- Data for Name: rebate_records; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.rebate_records (id, rebate_period_id, distributor_id, month1_purchases, month2_purchases, month3_purchases, total_purchases, monthly_minimum, qualifies, rebate_percent, rebate_amount, payment_status, payment_method, paid_at, notes, created_at) FROM stdin;
\.


--
-- Data for Name: sessions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.sessions (id, distributor_id, token, expires_at, created_at) FROM stdin;
3249c5ed-5e74-41c4-8351-228b89959812	d1816a45-a7dc-48d0-8090-49f40962e550	9e323273b0ce6d7b757d2b89de403bb025f5b90717779a91231f8856bdecebc2	2026-02-05 06:06:51.71	2026-01-29 06:06:51.71127
afcdcdc1-6db0-4a4e-9912-e2340e0ef8b5	5db17ac4-2bed-4e6c-a1ed-9533951ecedf	eb2f71da7206ec30a6d8a368a137d5e29f4d0541e8bb5ccffb9d907c21b1bd68	2026-02-05 13:56:34.77	2026-01-29 13:56:34.771465
b095bf40-2d54-40c9-9047-cf3996ff1d62	db1dc5dc-ae7f-430c-a701-b8f3c08634e3	7238ae90f629d378166ddd447b560751196e39f00aefad9e03b3403b0cd0ce9d	2026-02-05 13:59:44.016	2026-01-29 13:59:44.017285
afeb8027-ca33-49f1-8ea8-385fe8a33859	0f6971de-a034-4015-a71e-3c40ac0513d6	2bdb1f7200a41e4ad53efe22cc84279f19b03b51acbeda9d8c34eee590a56f0e	2026-02-05 14:02:58.111	2026-01-29 14:02:58.112733
4c06fba4-8936-41ce-8ccf-d53f18e0276a	b0c55c99-fe3f-4a26-848f-00b2a94077a9	cf09ed46e2fdcfee8873ccda1e94540c4e5a57ee559ab7abc0f9e53964b8eb50	2026-02-05 14:06:23.384	2026-01-29 14:06:23.385446
3cbe5389-4721-43b8-91fb-171926efdc6f	10d4919f-ee34-4cc7-b80e-2267d5901639	66d97e79a78f00c72eb7951066b5b4a57e1da870b5dcf0470b162fb0d399b474	2026-02-07 05:12:35.266	2026-01-31 05:12:35.268009
0e34cbef-b0ae-4926-baa7-cf455bf40cd3	10d4919f-ee34-4cc7-b80e-2267d5901639	7836177c6d9398f25309774d6947c35789eccb4b7333a023dae35214696a7d0e	2026-02-07 05:14:32.147	2026-01-31 05:14:32.14905
1ca0f17a-dd12-4d6f-a2de-11d7ce464f7a	07eaa509-d7f9-419d-a456-b7a0635fd72a	33aa0f2c62072d249a501d83c463a4d2f9c73019f59cf53ce383df4a041da11f	2026-02-07 05:22:11.038	2026-01-31 05:22:11.039499
\.


--
-- Data for Name: verification_codes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.verification_codes (id, distributor_id, code, type, channel, destination, expires_at, used, attempts, created_at) FROM stdin;
13e76e04-a68b-495f-8067-f3afa4ee0782	ef595e6a-a543-48dd-9054-7f6508f18bbe	513262	login	email	jesus@airpipe.com.mx	2026-02-01 16:01:46.1	f	0	2026-02-01 15:51:46.101709
\.


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: backups backups_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.backups
    ADD CONSTRAINT backups_pkey PRIMARY KEY (id);


--
-- Name: customers customers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_pkey PRIMARY KEY (id);


--
-- Name: distributors distributors_email_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.distributors
    ADD CONSTRAINT distributors_email_unique UNIQUE (email);


--
-- Name: distributors distributors_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.distributors
    ADD CONSTRAINT distributors_pkey PRIMARY KEY (id);


--
-- Name: import_batches import_batches_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.import_batches
    ADD CONSTRAINT import_batches_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: price_history price_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.price_history
    ADD CONSTRAINT price_history_pkey PRIMARY KEY (id);


--
-- Name: products products_item_code_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_item_code_unique UNIQUE (item_code);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: project_updates project_updates_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_updates
    ADD CONSTRAINT project_updates_pkey PRIMARY KEY (id);


--
-- Name: projects projects_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_pkey PRIMARY KEY (id);


--
-- Name: projects projects_project_number_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_project_number_unique UNIQUE (project_number);


--
-- Name: purchase_order_items purchase_order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchase_order_items
    ADD CONSTRAINT purchase_order_items_pkey PRIMARY KEY (id);


--
-- Name: purchase_orders purchase_orders_order_number_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchase_orders
    ADD CONSTRAINT purchase_orders_order_number_unique UNIQUE (order_number);


--
-- Name: purchase_orders purchase_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchase_orders
    ADD CONSTRAINT purchase_orders_pkey PRIMARY KEY (id);


--
-- Name: quote_items quote_items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quote_items
    ADD CONSTRAINT quote_items_pkey PRIMARY KEY (id);


--
-- Name: quotes quotes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quotes
    ADD CONSTRAINT quotes_pkey PRIMARY KEY (id);


--
-- Name: quotes quotes_quote_number_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quotes
    ADD CONSTRAINT quotes_quote_number_unique UNIQUE (quote_number);


--
-- Name: rebate_periods rebate_periods_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rebate_periods
    ADD CONSTRAINT rebate_periods_pkey PRIMARY KEY (id);


--
-- Name: rebate_records rebate_records_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rebate_records
    ADD CONSTRAINT rebate_records_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_token_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_token_unique UNIQUE (token);


--
-- Name: verification_codes verification_codes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.verification_codes
    ADD CONSTRAINT verification_codes_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_user_id_distributors_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_user_id_distributors_id_fk FOREIGN KEY (user_id) REFERENCES public.distributors(id);


--
-- Name: backups backups_created_by_distributors_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.backups
    ADD CONSTRAINT backups_created_by_distributors_id_fk FOREIGN KEY (created_by) REFERENCES public.distributors(id);


--
-- Name: customers customers_distributor_id_distributors_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_distributor_id_distributors_id_fk FOREIGN KEY (distributor_id) REFERENCES public.distributors(id);


--
-- Name: import_batches import_batches_uploaded_by_distributors_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.import_batches
    ADD CONSTRAINT import_batches_uploaded_by_distributors_id_fk FOREIGN KEY (uploaded_by) REFERENCES public.distributors(id);


--
-- Name: notifications notifications_user_id_distributors_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_distributors_id_fk FOREIGN KEY (user_id) REFERENCES public.distributors(id);


--
-- Name: price_history price_history_changed_by_distributors_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.price_history
    ADD CONSTRAINT price_history_changed_by_distributors_id_fk FOREIGN KEY (changed_by) REFERENCES public.distributors(id);


--
-- Name: price_history price_history_product_id_products_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.price_history
    ADD CONSTRAINT price_history_product_id_products_id_fk FOREIGN KEY (product_id) REFERENCES public.products(id);


--
-- Name: project_updates project_updates_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_updates
    ADD CONSTRAINT project_updates_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: projects projects_distributor_id_distributors_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_distributor_id_distributors_id_fk FOREIGN KEY (distributor_id) REFERENCES public.distributors(id);


--
-- Name: purchase_order_items purchase_order_items_product_id_products_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchase_order_items
    ADD CONSTRAINT purchase_order_items_product_id_products_id_fk FOREIGN KEY (product_id) REFERENCES public.products(id);


--
-- Name: purchase_order_items purchase_order_items_purchase_order_id_purchase_orders_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchase_order_items
    ADD CONSTRAINT purchase_order_items_purchase_order_id_purchase_orders_id_fk FOREIGN KEY (purchase_order_id) REFERENCES public.purchase_orders(id) ON DELETE CASCADE;


--
-- Name: purchase_orders purchase_orders_distributor_id_distributors_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchase_orders
    ADD CONSTRAINT purchase_orders_distributor_id_distributors_id_fk FOREIGN KEY (distributor_id) REFERENCES public.distributors(id);


--
-- Name: purchase_orders purchase_orders_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchase_orders
    ADD CONSTRAINT purchase_orders_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: quote_items quote_items_product_id_products_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quote_items
    ADD CONSTRAINT quote_items_product_id_products_id_fk FOREIGN KEY (product_id) REFERENCES public.products(id);


--
-- Name: quote_items quote_items_quote_id_quotes_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quote_items
    ADD CONSTRAINT quote_items_quote_id_quotes_id_fk FOREIGN KEY (quote_id) REFERENCES public.quotes(id) ON DELETE CASCADE;


--
-- Name: quotes quotes_customer_id_customers_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quotes
    ADD CONSTRAINT quotes_customer_id_customers_id_fk FOREIGN KEY (customer_id) REFERENCES public.customers(id);


--
-- Name: quotes quotes_distributor_id_distributors_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quotes
    ADD CONSTRAINT quotes_distributor_id_distributors_id_fk FOREIGN KEY (distributor_id) REFERENCES public.distributors(id);


--
-- Name: quotes quotes_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quotes
    ADD CONSTRAINT quotes_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: rebate_records rebate_records_distributor_id_distributors_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rebate_records
    ADD CONSTRAINT rebate_records_distributor_id_distributors_id_fk FOREIGN KEY (distributor_id) REFERENCES public.distributors(id);


--
-- Name: rebate_records rebate_records_rebate_period_id_rebate_periods_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rebate_records
    ADD CONSTRAINT rebate_records_rebate_period_id_rebate_periods_id_fk FOREIGN KEY (rebate_period_id) REFERENCES public.rebate_periods(id);


--
-- Name: sessions sessions_distributor_id_distributors_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_distributor_id_distributors_id_fk FOREIGN KEY (distributor_id) REFERENCES public.distributors(id);


--
-- Name: verification_codes verification_codes_distributor_id_distributors_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.verification_codes
    ADD CONSTRAINT verification_codes_distributor_id_distributors_id_fk FOREIGN KEY (distributor_id) REFERENCES public.distributors(id);


--
-- PostgreSQL database dump complete
--

\unrestrict teqV6RIJKrOnwQOEa5ZnkrB1YsIISgIxVoYfGUGThp5JE0whdoTJtMHE4icsd5E

