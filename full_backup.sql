--
-- PostgreSQL database dump
--

\restrict mtu5QvJmA9RICvLyogkRKHhdZdye5HVW7wcCaSQCEl3VGlzoxCnosiDVYsLmKZy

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

ALTER TABLE IF EXISTS ONLY public.verification_codes DROP CONSTRAINT IF EXISTS verification_codes_distributor_id_distributors_id_fk;
ALTER TABLE IF EXISTS ONLY public.sessions DROP CONSTRAINT IF EXISTS sessions_distributor_id_distributors_id_fk;
ALTER TABLE IF EXISTS ONLY public.rebate_records DROP CONSTRAINT IF EXISTS rebate_records_rebate_period_id_rebate_periods_id_fk;
ALTER TABLE IF EXISTS ONLY public.rebate_records DROP CONSTRAINT IF EXISTS rebate_records_distributor_id_distributors_id_fk;
ALTER TABLE IF EXISTS ONLY public.quotes DROP CONSTRAINT IF EXISTS quotes_project_id_projects_id_fk;
ALTER TABLE IF EXISTS ONLY public.quotes DROP CONSTRAINT IF EXISTS quotes_distributor_id_distributors_id_fk;
ALTER TABLE IF EXISTS ONLY public.quotes DROP CONSTRAINT IF EXISTS quotes_customer_id_customers_id_fk;
ALTER TABLE IF EXISTS ONLY public.quote_items DROP CONSTRAINT IF EXISTS quote_items_quote_id_quotes_id_fk;
ALTER TABLE IF EXISTS ONLY public.quote_items DROP CONSTRAINT IF EXISTS quote_items_product_id_products_id_fk;
ALTER TABLE IF EXISTS ONLY public.purchase_orders DROP CONSTRAINT IF EXISTS purchase_orders_project_id_projects_id_fk;
ALTER TABLE IF EXISTS ONLY public.purchase_orders DROP CONSTRAINT IF EXISTS purchase_orders_distributor_id_distributors_id_fk;
ALTER TABLE IF EXISTS ONLY public.purchase_order_items DROP CONSTRAINT IF EXISTS purchase_order_items_purchase_order_id_purchase_orders_id_fk;
ALTER TABLE IF EXISTS ONLY public.purchase_order_items DROP CONSTRAINT IF EXISTS purchase_order_items_product_id_products_id_fk;
ALTER TABLE IF EXISTS ONLY public.projects DROP CONSTRAINT IF EXISTS projects_distributor_id_distributors_id_fk;
ALTER TABLE IF EXISTS ONLY public.project_updates DROP CONSTRAINT IF EXISTS project_updates_project_id_projects_id_fk;
ALTER TABLE IF EXISTS ONLY public.products DROP CONSTRAINT IF EXISTS products_updated_by_fkey;
ALTER TABLE IF EXISTS ONLY public.products DROP CONSTRAINT IF EXISTS products_category_id_fkey;
ALTER TABLE IF EXISTS ONLY public.product_categories DROP CONSTRAINT IF EXISTS product_categories_updated_by_fkey;
ALTER TABLE IF EXISTS ONLY public.product_categories DROP CONSTRAINT IF EXISTS product_categories_created_by_fkey;
ALTER TABLE IF EXISTS ONLY public.product_audit_log DROP CONSTRAINT IF EXISTS product_audit_log_user_id_fkey;
ALTER TABLE IF EXISTS ONLY public.price_history DROP CONSTRAINT IF EXISTS price_history_product_id_products_id_fk;
ALTER TABLE IF EXISTS ONLY public.price_history DROP CONSTRAINT IF EXISTS price_history_changed_by_distributors_id_fk;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS notifications_user_id_distributors_id_fk;
ALTER TABLE IF EXISTS ONLY public.import_batches DROP CONSTRAINT IF EXISTS import_batches_uploaded_by_distributors_id_fk;
ALTER TABLE IF EXISTS ONLY public.customers DROP CONSTRAINT IF EXISTS customers_distributor_id_distributors_id_fk;
ALTER TABLE IF EXISTS ONLY public.chat_messages DROP CONSTRAINT IF EXISTS chat_messages_conversation_id_chat_conversations_id_fk;
ALTER TABLE IF EXISTS ONLY public.chat_conversations DROP CONSTRAINT IF EXISTS chat_conversations_user_id_distributors_id_fk;
ALTER TABLE IF EXISTS ONLY public.category_visibility DROP CONSTRAINT IF EXISTS category_visibility_user_id_fkey;
ALTER TABLE IF EXISTS ONLY public.category_visibility DROP CONSTRAINT IF EXISTS category_visibility_category_id_fkey;
ALTER TABLE IF EXISTS ONLY public.bulk_import_logs DROP CONSTRAINT IF EXISTS bulk_import_logs_user_id_fkey;
ALTER TABLE IF EXISTS ONLY public.bulk_import_logs DROP CONSTRAINT IF EXISTS bulk_import_logs_category_id_fkey;
ALTER TABLE IF EXISTS ONLY public.backups DROP CONSTRAINT IF EXISTS backups_created_by_distributors_id_fk;
ALTER TABLE IF EXISTS ONLY public.audit_logs DROP CONSTRAINT IF EXISTS audit_logs_user_id_distributors_id_fk;
ALTER TABLE IF EXISTS ONLY public.analytics_events DROP CONSTRAINT IF EXISTS analytics_events_user_id_distributors_id_fk;
ALTER TABLE IF EXISTS ONLY public.access_requests DROP CONSTRAINT IF EXISTS access_requests_reviewed_by_distributors_id_fk;
DROP INDEX IF EXISTS public.idx_visibility_user;
DROP INDEX IF EXISTS public.idx_visibility_category;
DROP INDEX IF EXISTS public.idx_products_dn;
DROP INDEX IF EXISTS public.idx_products_category;
DROP INDEX IF EXISTS public.idx_product_categories_active;
DROP INDEX IF EXISTS public.idx_import_status;
DROP INDEX IF EXISTS public.idx_import_category;
DROP INDEX IF EXISTS public.idx_audit_user;
DROP INDEX IF EXISTS public.idx_audit_entity;
DROP INDEX IF EXISTS public.idx_audit_created;
ALTER TABLE IF EXISTS ONLY public.verification_codes DROP CONSTRAINT IF EXISTS verification_codes_pkey;
ALTER TABLE IF EXISTS ONLY public.sessions DROP CONSTRAINT IF EXISTS sessions_token_unique;
ALTER TABLE IF EXISTS ONLY public.sessions DROP CONSTRAINT IF EXISTS sessions_pkey;
ALTER TABLE IF EXISTS ONLY public.rebate_records DROP CONSTRAINT IF EXISTS rebate_records_pkey;
ALTER TABLE IF EXISTS ONLY public.rebate_periods DROP CONSTRAINT IF EXISTS rebate_periods_pkey;
ALTER TABLE IF EXISTS ONLY public.quotes DROP CONSTRAINT IF EXISTS quotes_quote_number_unique;
ALTER TABLE IF EXISTS ONLY public.quotes DROP CONSTRAINT IF EXISTS quotes_pkey;
ALTER TABLE IF EXISTS ONLY public.quote_items DROP CONSTRAINT IF EXISTS quote_items_pkey;
ALTER TABLE IF EXISTS ONLY public.purchase_orders DROP CONSTRAINT IF EXISTS purchase_orders_pkey;
ALTER TABLE IF EXISTS ONLY public.purchase_orders DROP CONSTRAINT IF EXISTS purchase_orders_order_number_unique;
ALTER TABLE IF EXISTS ONLY public.purchase_order_items DROP CONSTRAINT IF EXISTS purchase_order_items_pkey;
ALTER TABLE IF EXISTS ONLY public.projects DROP CONSTRAINT IF EXISTS projects_project_number_unique;
ALTER TABLE IF EXISTS ONLY public.projects DROP CONSTRAINT IF EXISTS projects_pkey;
ALTER TABLE IF EXISTS ONLY public.project_updates DROP CONSTRAINT IF EXISTS project_updates_pkey;
ALTER TABLE IF EXISTS ONLY public.products DROP CONSTRAINT IF EXISTS products_pkey;
ALTER TABLE IF EXISTS ONLY public.products DROP CONSTRAINT IF EXISTS products_item_code_unique;
ALTER TABLE IF EXISTS ONLY public.product_categories DROP CONSTRAINT IF EXISTS product_categories_slug_key;
ALTER TABLE IF EXISTS ONLY public.product_categories DROP CONSTRAINT IF EXISTS product_categories_pkey;
ALTER TABLE IF EXISTS ONLY public.product_categories DROP CONSTRAINT IF EXISTS product_categories_name_key;
ALTER TABLE IF EXISTS ONLY public.product_audit_log DROP CONSTRAINT IF EXISTS product_audit_log_pkey;
ALTER TABLE IF EXISTS ONLY public.price_history DROP CONSTRAINT IF EXISTS price_history_pkey;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS notifications_pkey;
ALTER TABLE IF EXISTS ONLY public.import_batches DROP CONSTRAINT IF EXISTS import_batches_pkey;
ALTER TABLE IF EXISTS ONLY public.distributors DROP CONSTRAINT IF EXISTS distributors_pkey;
ALTER TABLE IF EXISTS ONLY public.distributors DROP CONSTRAINT IF EXISTS distributors_email_unique;
ALTER TABLE IF EXISTS ONLY public.customers DROP CONSTRAINT IF EXISTS customers_pkey;
ALTER TABLE IF EXISTS ONLY public.chat_messages DROP CONSTRAINT IF EXISTS chat_messages_pkey;
ALTER TABLE IF EXISTS ONLY public.chat_conversations DROP CONSTRAINT IF EXISTS chat_conversations_pkey;
ALTER TABLE IF EXISTS ONLY public.category_visibility DROP CONSTRAINT IF EXISTS category_visibility_pkey;
ALTER TABLE IF EXISTS ONLY public.category_visibility DROP CONSTRAINT IF EXISTS category_visibility_category_id_user_id_key;
ALTER TABLE IF EXISTS ONLY public.bulk_import_logs DROP CONSTRAINT IF EXISTS bulk_import_logs_pkey;
ALTER TABLE IF EXISTS ONLY public.backups DROP CONSTRAINT IF EXISTS backups_pkey;
ALTER TABLE IF EXISTS ONLY public.audit_logs DROP CONSTRAINT IF EXISTS audit_logs_pkey;
ALTER TABLE IF EXISTS ONLY public.analytics_events DROP CONSTRAINT IF EXISTS analytics_events_pkey;
ALTER TABLE IF EXISTS ONLY public.analytics_daily_summary DROP CONSTRAINT IF EXISTS analytics_daily_summary_pkey;
ALTER TABLE IF EXISTS ONLY public.analytics_daily_summary DROP CONSTRAINT IF EXISTS analytics_daily_summary_date_unique;
ALTER TABLE IF EXISTS ONLY public.access_requests DROP CONSTRAINT IF EXISTS access_requests_pkey;
DROP TABLE IF EXISTS public.verification_codes;
DROP TABLE IF EXISTS public.sessions;
DROP TABLE IF EXISTS public.rebate_records;
DROP TABLE IF EXISTS public.rebate_periods;
DROP TABLE IF EXISTS public.quotes;
DROP TABLE IF EXISTS public.quote_items;
DROP TABLE IF EXISTS public.purchase_orders;
DROP TABLE IF EXISTS public.purchase_order_items;
DROP TABLE IF EXISTS public.projects;
DROP TABLE IF EXISTS public.project_updates;
DROP TABLE IF EXISTS public.products;
DROP TABLE IF EXISTS public.product_categories;
DROP TABLE IF EXISTS public.product_audit_log;
DROP TABLE IF EXISTS public.price_history;
DROP TABLE IF EXISTS public.notifications;
DROP TABLE IF EXISTS public.import_batches;
DROP TABLE IF EXISTS public.distributors;
DROP TABLE IF EXISTS public.customers;
DROP TABLE IF EXISTS public.chat_messages;
DROP TABLE IF EXISTS public.chat_conversations;
DROP TABLE IF EXISTS public.category_visibility;
DROP TABLE IF EXISTS public.bulk_import_logs;
DROP TABLE IF EXISTS public.backups;
DROP TABLE IF EXISTS public.audit_logs;
DROP TABLE IF EXISTS public.analytics_events;
DROP TABLE IF EXISTS public.analytics_daily_summary;
DROP TABLE IF EXISTS public.access_requests;
SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: access_requests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.access_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email character varying(255) NOT NULL,
    company_name character varying(255) NOT NULL,
    contact_name character varying(255) NOT NULL,
    phone character varying(50),
    address text,
    city character varying(100),
    state character varying(100),
    country character varying(100) DEFAULT 'México'::character varying,
    rfc character varying(20),
    website character varying(255),
    business_description text,
    referred_by character varying(255),
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    reviewed_by uuid,
    reviewed_at timestamp without time zone,
    rejection_reason text,
    assigned_role character varying(20),
    assigned_level character varying(20),
    registration_token character varying(255),
    registration_token_expires timestamp without time zone,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.access_requests OWNER TO postgres;

--
-- Name: analytics_daily_summary; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.analytics_daily_summary (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    date date NOT NULL,
    total_queries integer DEFAULT 0,
    chat_queries integer DEFAULT 0,
    sizing_queries integer DEFAULT 0,
    prequote_queries integer DEFAULT 0,
    rag_searches integer DEFAULT 0,
    total_cost numeric(10,4) DEFAULT '0'::numeric,
    avg_response_time numeric(10,2) DEFAULT '0'::numeric,
    unique_users integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.analytics_daily_summary OWNER TO postgres;

--
-- Name: analytics_events; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.analytics_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    type character varying(50) NOT NULL,
    user_id uuid,
    session_id character varying(100) NOT NULL,
    data text DEFAULT '{}'::text,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.analytics_events OWNER TO postgres;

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
-- Name: bulk_import_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bulk_import_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    category_id uuid,
    file_name character varying(255),
    total_rows integer DEFAULT 0,
    created_count integer DEFAULT 0,
    updated_count integer DEFAULT 0,
    deleted_count integer DEFAULT 0,
    error_count integer DEFAULT 0,
    errors jsonb DEFAULT '[]'::jsonb,
    status character varying(20) DEFAULT 'pending'::character varying,
    user_id uuid,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    completed_at timestamp without time zone
);


ALTER TABLE public.bulk_import_logs OWNER TO postgres;

--
-- Name: category_visibility; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.category_visibility (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    category_id uuid NOT NULL,
    user_id uuid NOT NULL,
    is_visible boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.category_visibility OWNER TO postgres;

--
-- Name: chat_conversations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chat_conversations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    title character varying(255) DEFAULT 'Nueva conversación'::character varying,
    is_active boolean DEFAULT true,
    metadata text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.chat_conversations OWNER TO postgres;

--
-- Name: chat_messages; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chat_messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    conversation_id uuid,
    role character varying(20) NOT NULL,
    content text NOT NULL,
    tool_calls text,
    tool_results text,
    tokens_used integer,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.chat_messages OWNER TO postgres;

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
    role character varying(20) DEFAULT 'asociado'::character varying NOT NULL,
    vip_discount_percent numeric(5,2),
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    approved_by uuid,
    approved_at timestamp without time zone,
    updated_at timestamp without time zone DEFAULT now(),
    password_hash character varying(255),
    password_changed_at timestamp without time zone,
    password_reset_token character varying(255),
    password_reset_expires timestamp without time zone,
    email_verified boolean DEFAULT false,
    two_factor_enabled boolean DEFAULT false,
    two_factor_secret character varying(255),
    two_factor_backup_codes text,
    last_login_at timestamp without time zone,
    failed_login_attempts integer DEFAULT 0,
    locked_until timestamp without time zone,
    distributor_level character varying(20) DEFAULT 'bronce'::character varying,
    onboarding_completed boolean DEFAULT false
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
-- Name: product_audit_log; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.product_audit_log (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    entity_type character varying(50) NOT NULL,
    entity_id uuid NOT NULL,
    action character varying(20) NOT NULL,
    changes jsonb,
    user_id uuid,
    user_email character varying(255),
    ip_address character varying(50),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.product_audit_log OWNER TO postgres;

--
-- Name: product_categories; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.product_categories (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(100) NOT NULL,
    slug character varying(100) NOT NULL,
    description text,
    icon character varying(50),
    custom_fields jsonb DEFAULT '[]'::jsonb,
    is_active boolean DEFAULT true,
    sort_order integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    created_by uuid,
    updated_by uuid
);


ALTER TABLE public.product_categories OWNER TO postgres;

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
    updated_at timestamp without time zone DEFAULT now(),
    category_id uuid,
    custom_data jsonb DEFAULT '{}'::jsonb,
    updated_by uuid,
    dn integer,
    subcategoria character varying(50)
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
    discount_percent numeric(5,2),
    cost_price_usd numeric(10,2),
    line_total_usd numeric(12,2)
);


ALTER TABLE public.purchase_order_items OWNER TO postgres;

--
-- Name: purchase_orders; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.purchase_orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_number character varying(20) NOT NULL,
    distributor_id uuid,
    project_id uuid,
    payment_type character varying(20) DEFAULT 'credit'::character varying,
    discount_percent numeric(5,2),
    subtotal_usd numeric(12,2),
    total_usd numeric(12,2),
    notes text,
    status character varying(20) DEFAULT 'pending'::character varying,
    created_at timestamp without time zone DEFAULT now()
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
    created_at timestamp without time zone DEFAULT now(),
    remember_me boolean DEFAULT false,
    user_agent text,
    ip_address character varying(45),
    last_activity_at timestamp without time zone DEFAULT now()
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
-- Data for Name: access_requests; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.access_requests (id, email, company_name, contact_name, phone, address, city, state, country, rfc, website, business_description, referred_by, status, reviewed_by, reviewed_at, rejection_reason, assigned_role, assigned_level, registration_token, registration_token_expires, created_at, updated_at) FROM stdin;
970c67a7-4e1c-402e-926b-37a602c283d0	nuevo@distribuidor.com	Distribuidora Test	Juan Pérez	55 1234 5678	\N	Monterrey	Nuevo León	México	\N	\N	\N	\N	approved	ef595e6a-a543-48dd-9054-7f6508f18bbe	2026-02-01 17:21:20.047	\N	distributor	bronce	2bc7794ba4a72130a19abe42ca96061d75184fff37e64a65aab79bfde1f9ab8a	2026-02-08 17:21:19.989	2026-02-01 17:19:57.829365	2026-02-01 17:21:20.047
fb687dda-3f11-4a7b-b826-cef8b8188419	testcsyl1-@example.com	Test Company cSyl1-	Test User 7qIi5u	5512345678				México		\N			pending	\N	\N	\N	\N	\N	\N	\N	2026-02-02 04:04:04.962338	2026-02-02 04:04:04.962338
46a6a826-8069-4677-84ec-72daad4c93f1	test@test.com	Test Company	Test User	1234567890	\N	\N	\N	México	\N	\N	\N	\N	rejected	eca8fd8f-54b5-4497-825f-1b589f895554	2026-02-04 18:11:17.446	Gracias por su interés en AIRpipe. Después de revisar su solicitud, lamentamos informarle que no podemos aprobarla en este momento. Le invitamos a contactarnos directamente a contacto@airpipe.com.mx para una revisión personalizada de su caso. Estaremos encantados de atenderle.	\N	\N	\N	\N	2026-02-02 20:25:16.242676	2026-02-04 18:11:17.446
\.


--
-- Data for Name: analytics_daily_summary; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.analytics_daily_summary (id, date, total_queries, chat_queries, sizing_queries, prequote_queries, rag_searches, total_cost, avg_response_time, unique_users, created_at) FROM stdin;
\.


--
-- Data for Name: analytics_events; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.analytics_events (id, type, user_id, session_id, data, created_at) FROM stdin;
\.


--
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.audit_logs (id, user_id, action, entity_type, entity_id, old_values, new_values, ip_address, user_agent, created_at) FROM stdin;
89e1c31a-7459-4740-8c67-11c028415964	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.password_login	session	\N	\N	{"rememberMe":true}	127.0.0.1	curl/8.14.1	2026-02-01 17:05:27.849333
20bd3769-107d-4fce-9df4-c75a121d4bd0	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.password_login	session	\N	\N	{"rememberMe":false}	127.0.0.1	curl/8.14.1	2026-02-01 17:08:33.2828
7f20ee63-b5e0-4e3e-873e-e18d3ad346e6	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.password_login	session	\N	\N	{"rememberMe":false}	127.0.0.1	curl/8.14.1	2026-02-01 17:09:14.79549
02c28c1f-61f5-4185-8d99-3f6464a08b48	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.password_login	session	\N	\N	{"rememberMe":false}	127.0.0.1	curl/8.14.1	2026-02-01 17:09:37.77821
c5a30aba-7fa0-4347-a6dd-2cc7d96f10d8	\N	access_request.created	access_request	970c67a7-4e1c-402e-926b-37a602c283d0	\N	{"email":"nuevo@distribuidor.com"}	127.0.0.1	curl/8.14.1	2026-02-01 17:19:58.09561
1948a217-f7dc-4fbc-a6e9-448f0bcabe30	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.password_login	session	\N	\N	{"rememberMe":false}	127.0.0.1	curl/8.14.1	2026-02-01 17:20:38.637385
ad9eec02-b011-405a-9c59-2c9ab07082fe	ef595e6a-a543-48dd-9054-7f6508f18bbe	access_request.approved	access_request	970c67a7-4e1c-402e-926b-37a602c283d0	\N	{"role":"distributor","level":"bronce"}	127.0.0.1	curl/8.14.1	2026-02-01 17:21:20.067689
cc45c39e-55a7-476d-b88e-40f231b01b3a	70324e12-60ee-4ac2-811a-dd4c3c5c4ff5	auth.registration_completed	distributor	70324e12-60ee-4ac2-811a-dd4c3c5c4ff5	\N	\N	127.0.0.1	curl/8.14.1	2026-02-01 17:21:56.535393
2e1a9cbd-be41-4632-b3b6-f60742447859	70324e12-60ee-4ac2-811a-dd4c3c5c4ff5	auth.password_login	session	\N	\N	{"rememberMe":false}	127.0.0.1	curl/8.14.1	2026-02-01 17:22:24.196093
30c97383-9eb8-4580-b486-5cf0dbcefcd9	ef595e6a-a543-48dd-9054-7f6508f18bbe	user.level_changed	distributor	70324e12-60ee-4ac2-811a-dd4c3c5c4ff5	{"level":"bronce"}	{"level":"plata"}	127.0.0.1	curl/8.14.1	2026-02-01 20:36:07.475271
2f4a3f2e-72d7-4b70-9f9d-a865f4a58fdc	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.101.66	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	2026-02-01 21:34:19.78914
71659b5a-d5d9-47b8-852f-4da8f959df73	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.101.66	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	2026-02-01 21:40:29.571321
8b2fde6f-ebb7-4409-8592-66d6244c5b38	ef595e6a-a543-48dd-9054-7f6508f18bbe	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.101.66	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-02-01 21:45:17.245138
2ea84b5c-dba5-4f73-bae5-62caaf5160ef	eca8fd8f-54b5-4497-825f-1b589f895554	auth.otp_requested	session	\N	\N	{"channel":"email"}	172.31.101.66	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-02-01 21:48:05.064773
f082da7e-9649-4702-b16c-e91b64305fd5	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	\N	172.31.101.66	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-02-01 21:48:25.05506
d9fcb2c3-5200-41d8-8742-5d0a47e003c4	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":true,"method":"password"}	172.31.101.66	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-01 22:07:36.916623
013b04e4-567c-4245-96f3-4374c47e987a	\N	user.register	distributor	97fe235e-795f-4492-9679-635652bf41af	\N	{"email":"test_8SmCXX@ejemplo.com"}	172.31.101.66	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-01 22:11:55.173524
464ed6e7-8df6-443c-9c37-197f7899c8ad	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.101.66	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-01 22:17:58.629789
cecead8f-2293-4e7c-a90f-786016d70930	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.101.66	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	2026-02-01 22:21:36.66555
fc6d4300-948c-4ef5-baf3-244e9d4d1d96	eca8fd8f-54b5-4497-825f-1b589f895554	user.role_change	distributor	eca8fd8f-54b5-4497-825f-1b589f895554	{"role":"superadmin","vipDiscountPercent":null}	{"role":"support"}	172.31.101.66	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	2026-02-01 22:26:12.713062
12e4a510-b6a7-40d7-90cd-d8ca9d38e40d	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.101.66	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-01 22:32:40.673259
6c3014ba-fd54-4806-8c24-461efeb2733e	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.101.66	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-01 22:33:59.784593
daab9124-753f-4887-ab78-f7044125ab3d	eca8fd8f-54b5-4497-825f-1b589f895554	user.level_changed	distributor	70324e12-60ee-4ac2-811a-dd4c3c5c4ff5	{"level":"plata"}	{"level":"platino"}	172.31.101.66	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	2026-02-01 22:46:47.611205
dde5245a-6e6f-4c45-911d-5fc8d50c0ebf	eca8fd8f-54b5-4497-825f-1b589f895554	user.role_change	distributor	70324e12-60ee-4ac2-811a-dd4c3c5c4ff5	{"role":"distribuidor","vipDiscountPercent":null}	{"role":"asociado"}	172.31.101.66	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	2026-02-01 22:46:51.669444
eb94e240-d56b-4d97-ad8b-ad0489b531c3	eca8fd8f-54b5-4497-825f-1b589f895554	user.level_changed	distributor	70324e12-60ee-4ac2-811a-dd4c3c5c4ff5	{"level":"platino"}	{"level":"platino"}	172.31.101.66	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	2026-02-01 22:46:53.640989
1b4bb7dd-2e60-4a63-b386-aefeddf3bf5d	eca8fd8f-54b5-4497-825f-1b589f895554	user.reject	distributor	97fe235e-795f-4492-9679-635652bf41af	{"status":"pending"}	{"status":"rejected"}	172.31.101.66	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	2026-02-01 22:47:15.189832
0a135d2e-564b-427e-ae74-9f63a0d297fa	eca8fd8f-54b5-4497-825f-1b589f895554	quote.create	quote	dafdd949-b7d7-4ada-bdfa-39366281eeec	\N	{"quoteNumber":"COT-2026-00011"}	172.31.112.194	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	2026-02-02 02:39:24.580046
408dbd57-2659-48f6-a0b5-b5151deb2708	\N	access_request.created	access_request	fb687dda-3f11-4a7b-b826-cef8b8188419	\N	{"email":"testcSyl1-@example.com"}	172.31.98.162	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-02 04:04:05.181047
8897c5e4-1dc2-4976-8b50-2f1d299e24b4	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.98.162	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-02 05:43:53.627019
e7422daf-9adf-436c-b588-cfa0cbaec921	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 05:44:34.515929
ab9a2657-6e1a-4d25-8b11-f3f27b62ec4a	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.98.162	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-02 05:45:26.815537
cc671e16-d898-4e2f-96d6-876651ad5af7	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.98.162	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-02 06:00:02.438517
b2b49a74-b766-4e04-b99f-bc727e96f1fd	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.98.162	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-02 06:19:11.688313
1cd5f200-4775-4eb4-baa1-6c6bae43ec77	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 07:00:39.872851
2dcd4210-6109-4bef-b909-fc9a4b0aeb71	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 07:07:15.698862
943df28b-003f-4d02-9023-116993014be2	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 07:08:25.139783
7fb11d73-ef33-471f-ab2e-e3c9d2311438	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 07:09:24.173235
56bae21f-4081-47bf-b4b2-41fdfa3159d7	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 07:09:57.744304
b6ae8c5e-bb01-4ebb-ad13-0544be7e39c8	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 07:10:32.200158
f3a6dcd3-23ec-480f-a2dd-845f06359d58	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 07:11:27.74016
958e6e27-c449-41ca-b427-6d32abc326b0	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 07:11:59.551997
c0187142-a361-4bea-b569-c4c1cb8f2eea	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 07:12:47.764136
4ea1aa5c-d762-4c27-a168-19bd90c7f668	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 07:14:13.298448
a749bc21-a914-4210-97d8-56527ba3a374	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 07:14:57.008249
e88d6dc7-8325-46c0-b723-9f33f3893f9a	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 07:17:57.674437
b1b391bc-0532-4267-8ce6-1c0dbdb2667a	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.98.162	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-02 07:19:04.026014
10f05f0b-04d1-4a8d-9fae-525f260db16f	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.85.2	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-02 07:50:49.892806
04e9622b-cf20-4744-9df7-698a967486ed	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.85.2	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-02 07:53:09.481899
b4786551-aecf-4dc8-b36c-8562f7bc488f	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.85.2	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-02 07:54:50.521662
890f2040-7f1c-4b3d-865d-6698043e7dfc	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.85.2	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-02 07:56:40.938649
f7bc81d1-86d7-429c-a4b6-50db7f0b34d3	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.85.2	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-02 07:58:57.582248
b51e6ef5-f7ec-45fb-b38d-2562fd8c400d	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.75.34	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-02 16:44:19.022944
ba946dac-7209-47c1-9bd7-36a12f83aef2	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.75.34	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-02-02 16:45:41.631989
1f6e7382-c6c8-46a5-8e6c-b900005b31d5	eca8fd8f-54b5-4497-825f-1b589f895554	backup.create	backup	3b343753-7d3e-45c1-a76b-9e40eb9cbe8c	\N	{"filename":"backup-airpipe-2026-02-02T16-45-58-112Z.json"}	172.31.75.34	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	2026-02-02 16:45:58.240438
14e62de7-ec21-459d-90c3-dad26f1f210d	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 17:29:51.065817
f3ce044d-523e-48b8-8984-94ee1133c429	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 17:57:00.563576
e6c0f965-660a-4c5f-b866-bd42f00ca65d	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 18:05:33.423495
62e5f052-6de1-483c-b5c9-cc73a00a077d	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 18:08:08.928567
ba02c87f-4416-4654-ab03-ce84e768f575	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.75.34	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-02 18:34:12.687067
44467d98-0372-4cd7-95ea-b8248f0e283e	\N	access_request.created	access_request	46a6a826-8069-4677-84ec-72daad4c93f1	\N	{"email":"test@test.com"}	127.0.0.1	curl/8.14.1	2026-02-02 20:25:16.564659
58ff3f8a-87aa-4e75-b347-68b54d5e80c5	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 20:40:40.663817
ac8bf569-7bd7-4cdf-a224-208bc7db8240	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 20:43:29.828987
bed1d792-42c0-49a0-aba7-54cf495493fc	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 20:58:30.319633
4a368cce-799d-402d-9078-27cc4374a099	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 21:27:29.2404
31f89814-2640-428a-af6a-425de82ac152	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 21:36:02.174044
6000f643-ff13-4d70-b541-b2f9c9ab35ac	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 21:43:05.329234
8d90494c-db91-4c63-8943-45de1fcec039	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	127.0.0.1	curl/8.14.1	2026-02-02 22:01:49.446665
1b5c7605-c86f-4e93-aaa0-b1dd15c21a73	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.75.34	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-02 22:57:07.514436
1bf1ece4-769f-4060-a7ed-22275c633c54	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.81.34	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-02 23:27:51.265492
80b4c7aa-b6a8-4f76-8d80-2598c9b5dd24	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.81.34	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-02 23:30:25.279605
349fddec-baa3-4b1d-aa8a-09168a37de32	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.90.2	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-03 02:19:46.932015
7390e628-5e91-48f6-b0c4-0063d7f6a847	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.90.2	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-03 02:22:33.954269
9b28ed16-f2b0-49e6-9d61-9560bd334626	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.90.2	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-03 02:26:49.962244
d884c936-c097-457b-881f-efbdb3bd04c9	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.90.2	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-03 02:30:00.085641
22fd8782-b526-4428-a4c8-f84690365eda	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.90.2	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-03 02:36:26.76913
7552e8e2-16d5-44fb-af29-25d20436e9d2	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.90.2	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-03 02:41:32.976599
58ec3d3b-2cd6-452d-84b8-854e4ee22bb2	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.90.2	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-03 02:50:06.874208
47139575-fbea-43f1-a740-eeb14fdfd011	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.90.2	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-03 03:02:49.418612
c2377cc5-1984-4335-9a2d-f164026695ab	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.90.2	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-03 03:17:42.024779
3594e50e-1952-40d7-84b0-b0dc40a9f345	e30bdf9b-53c7-4283-9833-4e37991a17da	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.90.2	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-03 14:02:09.873654
0659e438-bbc6-467e-9c86-44760a8d0d36	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.66.66	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-03 17:01:18.456848
8c6b1508-2f7d-4882-a693-543ba0605e50	eca8fd8f-54b5-4497-825f-1b589f895554	user.discount_change	distributor	07eaa509-d7f9-419d-a456-b7a0635fd72a	{"vipDiscountPercent":null}	{"vipDiscountPercent":"45.00"}	172.31.66.66	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-03 17:02:22.165422
7109022b-c18d-454c-91d3-fe6df0594e2d	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.79.130	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-04 17:49:39.033428
d87e4180-a4af-41f6-a7fe-120bcf3493bd	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.79.130	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-04 17:55:30.111857
bc44e686-1cfb-46bd-a8ee-006917696a45	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.79.130	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-04 18:10:39.215906
76f7f1bd-7e0a-477f-9b52-74d84b9b68ae	eca8fd8f-54b5-4497-825f-1b589f895554	access_request.rejected	access_request	46a6a826-8069-4677-84ec-72daad4c93f1	\N	{}	172.31.79.130	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-04 18:11:17.459876
9c3df665-bc8d-43e4-afc0-ddf4639a8f44	eca8fd8f-54b5-4497-825f-1b589f895554	auth.login	session	\N	\N	{"rememberMe":false,"method":"password"}	172.31.80.98	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	2026-02-05 00:59:02.650618
\.


--
-- Data for Name: backups; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.backups (id, filename, file_size, tables_included, record_counts, status, created_by, download_url, expires_at, notes, created_at) FROM stdin;
3b343753-7d3e-45c1-a76b-9e40eb9cbe8c	backup-airpipe-2026-02-02T16-45-58-112Z.json	203119	{distributors,products,customers,quotes,quoteItems,purchaseOrders,purchaseOrderItems,projects,projectUpdates,rebatePeriods,rebateRecords}	{"distributors":14,"products":370,"customers":2,"quotes":11,"quoteItems":25,"purchaseOrders":0,"purchaseOrderItems":0,"projects":0,"projectUpdates":0,"rebatePeriods":0,"rebateRecords":0}	completed	eca8fd8f-54b5-4497-825f-1b589f895554	/api/admin/backups/3b343753-7d3e-45c1-a76b-9e40eb9cbe8c/download	2026-02-09 16:45:58.112	Respaldo manual - 2/2/2026, 9:45:57 a.m.	2026-02-02 16:45:58.113967
\.


--
-- Data for Name: bulk_import_logs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.bulk_import_logs (id, category_id, file_name, total_rows, created_count, updated_count, deleted_count, error_count, errors, status, user_id, created_at, completed_at) FROM stdin;
\.


--
-- Data for Name: category_visibility; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.category_visibility (id, category_id, user_id, is_visible, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: chat_conversations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.chat_conversations (id, user_id, title, is_active, metadata, created_at, updated_at) FROM stdin;
b4031e11-e800-4c10-a04e-af9185d8d947	eca8fd8f-54b5-4497-825f-1b589f895554	¿Qué diámetro necesito para 100 metros, 150 CFM a 	t	\N	2026-02-02 06:00:55.601232	2026-02-02 06:01:16.789
82e54476-6b76-4aa9-a516-c46d06102d22	eca8fd8f-54b5-4497-825f-1b589f895554	Necesito dimensionar un sistema de 200 metros con 	t	\N	2026-02-02 06:19:42.836143	2026-02-02 06:20:05.175
a1bcff1f-e83e-4b0b-8f16-23b7b905a9e1	eca8fd8f-54b5-4497-825f-1b589f895554	¿Cuáles son las certificaciones de AIRpipe para us	t	\N	2026-02-02 07:14:26.205005	2026-02-02 07:14:26.224
3bd1f559-436c-418e-9896-e8f5c0645279	eca8fd8f-54b5-4497-825f-1b589f895554	¿Qué normas ISO cumple AIRpipe?	t	\N	2026-02-02 07:18:12.929942	2026-02-02 07:18:12.937
3392d880-f94d-4121-9bb5-7f05a5850805	eca8fd8f-54b5-4497-825f-1b589f895554	¿Cuáles son las certificaciones FDA de AIRpipe?	t	\N	2026-02-02 07:19:31.143111	2026-02-02 07:19:31.186
23d7a6c3-91cc-4f02-bf49-3aeb46d01bfb	eca8fd8f-54b5-4497-825f-1b589f895554	hola	t	\N	2026-02-03 02:42:39.97358	2026-02-03 02:42:39.989
\.


--
-- Data for Name: chat_messages; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.chat_messages (id, conversation_id, role, content, tool_calls, tool_results, tokens_used, created_at) FROM stdin;
b653630c-3959-46e0-9855-ffbfd5810cce	b4031e11-e800-4c10-a04e-af9185d8d947	user	¿Qué diámetro necesito para 100 metros, 150 CFM a 100 PSI?	\N	\N	\N	2026-02-02 06:00:55.60625
1d41d8a3-b1b5-4ad0-a20c-9a103095824f	b4031e11-e800-4c10-a04e-af9185d8d947	assistant	Para un sistema lineal de 100 metros con 150 CFM a 100 PSI, el diámetro recomendado es **DN50 (2")**. Este diámetro ofrece un margen de capacidad del 60% sobre el flujo requerido, con una longitud efectiva de 115 metros (factor de fittings incluido).\n\nSi necesitas optimizar costos, considera un diámetro menor, pero ten en cuenta la capacidad. ¿Te apoyo con la cotización?	\N	[{"tool":"calculate_sizing","result":{"success":true,"recommended":{"dn":50,"inches":"2\\"","outerDiameterMm":50.1,"innerDiameterMm":45.7,"maxFlowScfm":240,"capacityMarginPercent":60,"maxPressurePsi":232},"alternatives":[{"dn":63,"inches":"2-1/2\\"","maxFlowScfm":385,"capacityMarginPercent":157},{"dn":80,"inches":"3\\"","maxFlowScfm":628,"capacityMarginPercent":318}],"inputSummary":{"systemLengthM":100,"effectiveLengthM":115,"flowScfm":150,"pressurePsi":100,"systemType":"Lineal"},"notes":["Sistema lineal","Longitud efectiva: 115m (incluye factor de fittings)","Margen de capacidad: 60% sobre el flujo requerido","⚠️ Considere un diámetro menor para optimizar costos"]}}]	\N	2026-02-02 06:00:58.615718
1970401a-7cab-4c6f-8be6-49c36ef10ad7	b4031e11-e800-4c10-a04e-af9185d8d947	user	Cotiza 50 metros de DN40 con 4 codos y 2 tees	\N	\N	\N	2026-02-02 06:01:16.743036
88e52b30-817c-43a6-bede-a70f3af27cc9	b4031e11-e800-4c10-a04e-af9185d8d947	assistant	La pre-cotización para 50 metros de tubería DN40 con 4 codos y 2 tees es la siguiente:\n\n### Detalle de materiales:\n1. **Conectores rectos DN40**: 22 piezas - $40.86 c/u - **$898.92**\n2. **Codos 90° DN40**: 4 piezas - $78.32 c/u - **$313.28**\n3. **Tees DN40**: 2 piezas - $102.40 c/u - **$204.80**\n4. **Tapas DN40**: 2 piezas - $54.48 c/u - **$108.96**\n\n### Total: **$1,525.96 USD**  \n*Los precios no incluyen IVA.*\n\n#### Notas importantes:\n- Pre-cotización válida por **15 días**.\n- Sujeta a verificación en sitio.\n- Garantía de 10 años en productos.\n- Tiempos de entrega: consultar disponibilidad.\n\n¿Te preparo una cotización formal o necesitas agregar algo más?	\N	[{"tool":"generate_prequote","result":{"success":true,"quoteNumber":"PRE-ML4RHO0X","createdAt":"2026-02-02T06:01:17.793Z","items":[{"sku":"4002","description":"40 mm (1 1/2\\") Equal Union Connector","quantity":22,"unit":"pza","unitPrice":40.86,"total":898.92,"category":"Conectores"},{"sku":"4003","description":"40 mm (1 1/2\\") Equal 90° Elbow","quantity":4,"unit":"pza","unitPrice":78.32,"total":313.28,"category":"Fittings"},{"sku":"4005","description":"40 mm (1 1/2\\") Equal Tee","quantity":2,"unit":"pza","unitPrice":102.4,"total":204.8,"category":"Fittings"},{"sku":"4006","description":"40 mm (1 1/2\\") End Cap","quantity":2,"unit":"pza","unitPrice":54.48,"total":108.96,"category":"Fittings"}],"summary":{"materialsSubtotal":1525.96,"installationSubtotal":0,"subtotal":1525.96,"discountPercent":0,"discountAmount":0,"total":1525.96,"currency":"USD"},"specifications":{"pipeDiameter":"DN40","totalLengthM":50,"numSections":9,"components":{"Codos 90°":4,"Codos 45°":0,"Tees":2,"Quick Drops":0,"Válvulas":0,"Tapas":2}},"metadata":{"validityDays":15,"notes":["Pre-cotización sujeta a verificación en sitio","Precios no incluyen IVA","Garantía AIRpipe: 10 años en productos","Tiempos de entrega: consultar disponibilidad"]}}}]	\N	2026-02-02 06:01:22.317261
74f7d68f-0810-4dd7-a6d0-2cb9fd55b0ef	82e54476-6b76-4aa9-a516-c46d06102d22	user	Necesito dimensionar un sistema de 200 metros con 180 CFM a 100 PSI en loop	\N	\N	\N	2026-02-02 06:19:42.842041
fcbc07ff-3bed-4478-8cce-3dce348967a5	82e54476-6b76-4aa9-a516-c46d06102d22	assistant	Para el sistema que describes, aquí está el dimensionamiento recomendado:\n\n**Dimensionamiento óptimo:**\n- **Diámetro nominal:** DN 50 (2")\n- **Diámetro externo:** 50.1 mm\n- **Diámetro interno:** 45.7 mm\n- **Flujo máximo:** 240 SCFM\n- **Presión máxima:** 232 PSI\n- **Margen de capacidad:** 33% sobre el flujo requerido\n\n**Detalles del sistema:**\n- **Tipo de sistema:** Loop cerrado\n- **Longitud total:** 200 metros\n- **Longitud efectiva:** 115 metros (ajuste por flujo en ambas direcciones)\n- **Presión de operación:** 100 PSI\n- **Flujo requerido:** 180 SCFM\n\n**Alternativas posibles (si deseas mayor capacidad):**\n1. **DN 63 (2-1/2")**:\n   - Flujo máximo: 385 SCFM\n   - Margen de capacidad: 114%\n2. **DN 80 (3")**:\n   - Flujo máximo: 628 SCFM\n   - Margen de capacidad: 249%\n\n**Nota:** El DN 50 es suficiente para tu aplicación, con un margen de capacidad del 33%. Si planeas futuras expansiones de flujo, podrías considerar DN 63 o DN 80.\n\n¿Te gustaría ver la comparación de caída de presión y ahorro energético contra tubería de acero?	\N	[{"tool":"calculate_sizing","result":{"success":true,"recommended":{"dn":50,"inches":"2\\"","outerDiameterMm":50.1,"innerDiameterMm":45.7,"maxFlowScfm":240,"capacityMarginPercent":33,"maxPressurePsi":232},"alternatives":[{"dn":63,"inches":"2-1/2\\"","maxFlowScfm":385,"capacityMarginPercent":114},{"dn":80,"inches":"3\\"","maxFlowScfm":628,"capacityMarginPercent":249}],"inputSummary":{"systemLengthM":200,"effectiveLengthM":115,"flowScfm":180,"pressurePsi":100,"systemType":"Loop cerrado"},"notes":["Sistema cerrado (loop)","Longitud efectiva: 115m (incluye factor de fittings)","Margen de capacidad: 33% sobre el flujo requerido","✅ Dimensionamiento óptimo"]}}]	\N	2026-02-02 06:19:46.700229
658dcf82-9554-47d7-80fa-bd52e6e4c9f0	82e54476-6b76-4aa9-a516-c46d06102d22	user	Sí, muéstrame la comparación	\N	\N	\N	2026-02-02 06:20:05.170729
f111b4b1-8a97-45d6-8370-c86f922f74c8	82e54476-6b76-4aa9-a516-c46d06102d22	assistant	Aquí está la comparación entre el sistema **AIRpipe de aluminio** y diferentes estados de tubería de acero:\n\n**Especificaciones del sistema:**\n- **Diámetro:** DN 50 (ID: 45.7 mm)\n- **Longitud total:** 200 metros\n- **Longitud efectiva:** 115 metros (loop cerrado)\n- **Flujo:** 180 SCFM\n- **Presión de operación:** 100 PSI\n\n**Comparación de caída de presión y costos:**\n\n| Material                | Rugosidad (ε) | ΔP (PSI) | % vs Aluminio | Energía extra (%) | Costo anual extra |\n|-------------------------|---------------|----------|---------------|-------------------|-------------------|\n| **AIRpipe (Aluminio)** | 0.001 mm      | 4.68     | Base          | Base              | Base              |\n| **Acero nuevo**         | 0.045 mm      | 6.02     | +29%          | +9.4%             | $935              |\n| **Acero 5 años**        | 0.3 mm        | 13.81    | +103%         | +33.9%            | $3,390            |\n| **Acero 10 años**       | 1.0 mm        | 20.85    | +207%         | +67.9%            | $6,787            |\n| **Acero 15 años**       | 2.0 mm        | 27.81    | +310%         | +101.5%           | $10,147           |\n\n**Ahorros acumulados con AIRpipe:**\n- **Vs acero nuevo:**  \n  - **Anual:** $935  \n  - **10 años:** $9,350  \n  - **20 años:** $18,700  \n\n- **Vs acero corroído (10 años):**  \n  - **Anual:** $6,787  \n  - **10 años:** $67,870  \n  - **20 años:** $135,740  \n\n**Puntos clave:**\n1. **Rugosidad:** El aluminio tiene una rugosidad de **0.001 mm**, que es **45x menor que acero nuevo** y hasta **1000x menor que acero después de 10 años**.\n2. **Durabilidad:** El aluminio **NO se corroe**, mientras que el acero empeora progresivamente.\n3. **Energía adicional:** Cada **1 bar de caída de presión adicional** aumenta el consumo de energía en **7%**, incrementando costos.\n4. **Garantía AIRpipe:** 10 años respaldan la durabilidad del sistema.\n\n¿Te gustaría recibir cotización basada en este dimensionamiento?	\N	[{"tool":"compare_with_steel","result":{"success":true,"systemSpecs":{"diameter":"DN50 (45.7mm ID)","length":200,"effectiveLength":115,"flow":180,"pressure":100,"velocity":51.8,"reynoldsNumber":150768},"comparisons":[{"material":"AIRpipe (Aluminio)","roughness":0.001,"frictionFactor":0.0165,"pressureDrop":4.679,"pressureDropPsi":67.86,"percentageVsAluminum":0,"energyIncrease":0,"annualExtraCost":0},{"material":"Acero nuevo","roughness":0.045,"frictionFactor":0.0212,"pressureDrop":6.015,"pressureDropPsi":87.25,"percentageVsAluminum":29,"energyIncrease":9.4,"annualExtraCost":935},{"material":"Acero 5 años","roughness":0.3,"frictionFactor":0.0336,"pressureDrop":9.521,"pressureDropPsi":138.1,"percentageVsAluminum":103,"energyIncrease":33.9,"annualExtraCost":3390},{"material":"Acero 10 años","roughness":1,"frictionFactor":0.0507,"pressureDrop":14.375,"pressureDropPsi":208.5,"percentageVsAluminum":207,"energyIncrease":67.9,"annualExtraCost":6787},{"material":"Acero 15 años","roughness":2,"frictionFactor":0.0676,"pressureDrop":19.175,"pressureDropPsi":278.11,"percentageVsAluminum":310,"energyIncrease":101.5,"annualExtraCost":10147}],"savings":{"vsNewSteel":{"annual":935,"tenYear":9350,"twentyYear":18700},"vsOldSteel":{"annual":6787,"tenYear":67870,"twentyYear":135740}},"keyPoints":["La rugosidad del aluminio (0.001 mm) es 45x menor que el acero nuevo","El acero después de 10 años tiene rugosidad 1000x mayor que el aluminio","El aluminio NO se corroe y mantiene su eficiencia durante toda su vida útil","Ahorro estimado vs acero usado: $6,787/año","Garantía AIRpipe: 10 años - respaldamos la durabilidad"]}}]	\N	2026-02-02 06:20:12.682981
5f80dafd-36d8-4987-9c56-9c5d1e3843c2	a1bcff1f-e83e-4b0b-8f16-23b7b905a9e1	user	¿Cuáles son las certificaciones de AIRpipe para uso en industria alimenticia?	\N	\N	\N	2026-02-02 07:14:26.2218
6969eb5f-3c2b-48e3-91a0-9dcef9b56c30	a1bcff1f-e83e-4b0b-8f16-23b7b905a9e1	assistant	AIRpipe cuenta con las siguientes certificaciones relevantes para la industria alimenticia:\n\n1. **ISO 8573-1 Clase 1.1.1**:\n   - Garantiza la calidad del aire comprimido en términos de partículas, agua y aceite.\n   - Clase 1 es la más alta, asegurando que el aire esté libre de contaminantes peligrosos que puedan afectar los procesos alimenticios.\n\n2. **FDA**:\n   - Certificación de la Administración de Alimentos y Medicamentos (FDA), que asegura que los materiales son aptos para contacto indirecto con productos alimenticios.\n\n3. **CE**:\n   - Certificación europea que garantiza el cumplimiento de estándares de seguridad, salud y medio ambiente.\n\n4. **ISO 9001**:\n   - Certificación de gestión de calidad, asegurando que los procesos de fabricación cumplen con altos estándares para aplicaciones críticas como la industria alimenticia.\n\nEstas certificaciones aseguran que el sistema de tuberías AIRpipe es seguro, confiable y cumple con los requisitos exigidos por la industria alimenticia. Además, la composición de aluminio marino 6063-T5 evita la corrosión y contaminación del aire comprimido, lo que es esencial en este tipo de aplicaciones.	\N	\N	\N	2026-02-02 07:14:30.44454
00f2e530-757d-49fb-b2f3-9e2814318560	3bd1f559-436c-418e-9896-e8f5c0645279	user	¿Qué normas ISO cumple AIRpipe?	\N	\N	\N	2026-02-02 07:18:12.934872
f822f99a-7fa1-4214-8a07-901633dd6789	3bd1f559-436c-418e-9896-e8f5c0645279	assistant	AIRpipe cumple con las siguientes normas ISO:\n\n1. **ISO 8573-1:2010 Clase 1.1.1**  \n   - La norma más exigente para pureza de aire comprimido. Clase 1 asegura límites estrictos en partículas, agua y aceite.  \n   - Fuente: [Fuente 1: technical_specs]\n\n2. **ISO 9001 versión 2000**  \n   - Certificación de calidad en procesos de fabricación.  \n   - Fuente: [Fuente 2: AIRpipe_Catalog (página 1)]\n\n3. **ISO 14001 versión 2004**  \n   - Certificación de gestión ambiental.  \n   - Fuente: [Fuente 2: AIRpipe_Catalog (página 1)]	\N	\N	\N	2026-02-02 07:18:15.734905
48d5b639-6e68-40db-8026-d0800222db2f	3392d880-f94d-4121-9bb5-7f05a5850805	user	¿Cuáles son las certificaciones FDA de AIRpipe?	\N	\N	\N	2026-02-02 07:19:31.182644
905c5f14-bb2d-4c86-a3fd-f6000d81e008	3392d880-f94d-4121-9bb5-7f05a5850805	assistant	Las certificaciones FDA de AIRpipe están específicamente diseñadas para cumplir con los requisitos de la industria alimenticia. Según la documentación técnica, AIRpipe cumple con los siguientes estándares:\n\n1. **FDA CFR 21**:\n   - **Sellos NBR, EPDM y FKM** cumplen con FDA 21 CFR 177.2600 (artículos de caucho de uso repetido).\n   - **Recubrimiento de aluminio** cumple con FDA 21 CFR 175.300 (recubrimientos en contacto con alimentos).\n\n2. **GRAS (Generally Recognized As Safe)**: Certificación que asegura que los materiales son seguros para contacto repetido con alimentos.\n\n3. **EU Regulation 1935/2004**: Regulación europea para materiales en contacto con alimentos.\n\nEstas certificaciones garantizan que los sistemas AIRpipe son aptos para su uso en aplicaciones alimenticias, ofreciendo seguridad y cumplimiento global. Además, las pruebas se realizaron por TÜV Rheinland, incluyendo:\n- **Migración global**.\n- **Liberación de metales**.\n- **Examen sensorial**.\n\n**Fuente:** [technical_specs]	\N	\N	\N	2026-02-02 07:19:34.989494
6c8b5674-05b1-488b-991c-4e5800da59cd	23d7a6c3-91cc-4f02-bf49-3aeb46d01bfb	user	hola	\N	\N	\N	2026-02-03 02:42:39.982596
5205c740-917d-49c9-946f-b35dd9d3daf6	23d7a6c3-91cc-4f02-bf49-3aeb46d01bfb	assistant	¡Hola! ¿En qué puedo ayudarte hoy? ¿Necesitas apoyo con dimensionamiento, cotizaciones o información técnica sobre los sistemas de tubería AIRpipe?	\N	\N	\N	2026-02-03 02:42:41.592322
\.


--
-- Data for Name: customers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.customers (id, distributor_id, company_name, contact_name, email, phone, address, city, state, rfc, created_at) FROM stdin;
52cdf784-12f9-4df3-b8ee-0612dba809f6	eca8fd8f-54b5-4497-825f-1b589f895554	CR BARD	Ing. Jesus Rabago	jesus.rabago@bd.com	631 123 234	carr int Nogales	Nogales	Sonora	BARD9890298923	2026-02-02 02:38:10.095046
e9bd0ff2-4922-4e19-a310-7c8d0faa75a7	eca8fd8f-54b5-4497-825f-1b589f895554	Empresa Test E2E	Juan Test	test-e2e-1770019029666@test.com	+52 55 1234 5678	Av. Prueba 123	Ciudad Test	Estado Test		2026-02-02 07:57:21.559174
\.


--
-- Data for Name: distributors; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.distributors (id, email, company_name, contact_name, phone, address, city, state, country, is_active, created_at, logo_url, role, vip_discount_percent, status, approved_by, approved_at, updated_at, password_hash, password_changed_at, password_reset_token, password_reset_expires, email_verified, two_factor_enabled, two_factor_secret, two_factor_backup_codes, last_login_at, failed_login_attempts, locked_until, distributor_level, onboarding_completed) FROM stdin;
eca8fd8f-54b5-4497-825f-1b589f895554	jmq73@icloud.com	Proair JM	Jesus	6622335436	Naranjo 182	Hermosillo	Sonora	México	t	2026-02-01 21:46:17.271536	/logos/eca8fd8f-54b5-4497-825f-1b589f895554-1769984539823.png	superadmin	\N	active	\N	\N	2026-02-01 22:26:12.675	$2b$12$hRmOOgrdKK62RSMfsOVB6eIzMFpQummUk/rgt3P96eaUU/x8SkuKu	\N	a5854bcda5fc5a3423cd71da58c4530926a5101beb720f5b81c9236c87e8c430	2026-02-03 16:43:54.236	f	f	\N	\N	2026-02-05 00:59:02.525	0	\N	bronce	f
e30bdf9b-53c7-4283-9833-4e37991a17da	almacen@airpipe.com.mx	AIRpipe México	Almacén AIRpipe	+52 55 1234 5678	Av. Principal 123	Ciudad de México	CDMX	México	t	2026-01-31 16:40:55.371707	\N	superadmin	50.00	active	\N	\N	2026-01-31 16:40:55.371707	$2b$12$y08E9Vy/7jI5AhTeVeNKT.CWkhkeX/bp8CFP22CMFoDsOW1lk4Erq	\N	\N	\N	f	f	\N	\N	2026-02-03 14:02:09.854	0	\N	bronce	f
ef595e6a-a543-48dd-9054-7f6508f18bbe	jesus@airpipe.com.mx	AIRpipe México	Jesus	+52 55 1234 5678	Av. Principal 123	Ciudad de México	CDMX	México	t	2026-01-31 16:45:27.184588	\N	superadmin	50.00	active	\N	\N	2026-01-31 16:45:27.184588	$2b$12$bWNUFVRoIk04qrPzdVt4Pe1DALSzj9xgelRbzS8EH0bcSaO/LycrK	\N	\N	\N	t	f	KROT4TT3KRQWEM2QO54FGWTBIAQUOXKP	\N	2026-02-01 17:20:38.572	0	\N	partner	t
5db17ac4-2bed-4e6c-a1ed-9533951ecedf	test-distribuidor@airpipe.com	test-distribuidor	\N	\N	\N	\N	\N	México	t	2026-01-29 13:56:34.764514	\N	distribuidor	\N	active	\N	\N	2026-01-31 04:58:42.600409	\N	\N	\N	\N	f	f	\N	\N	\N	0	\N	bronce	f
db1dc5dc-ae7f-430c-a701-b8f3c08634e3	validation-test@airpipe.com	validation-test	\N	\N	\N	\N	\N	México	t	2026-01-29 13:59:43.978514	\N	distribuidor	\N	active	\N	\N	2026-01-31 04:58:42.600409	\N	\N	\N	\N	f	f	\N	\N	\N	0	\N	bronce	f
0f6971de-a034-4015-a71e-3c40ac0513d6	detail-test@airpipe.com	detail-test	\N	\N	\N	\N	\N	México	t	2026-01-29 14:02:58.077689	\N	distribuidor	\N	active	\N	\N	2026-01-31 04:58:42.600409	\N	\N	\N	\N	f	f	\N	\N	\N	0	\N	bronce	f
b0c55c99-fe3f-4a26-848f-00b2a94077a9	detail-fix-test@airpipe.com	detail-fix-test	\N	\N	\N	\N	\N	México	t	2026-01-29 14:06:23.373928	\N	distribuidor	\N	active	\N	\N	2026-01-31 04:58:42.600409	\N	\N	\N	\N	f	f	\N	\N	\N	0	\N	bronce	f
e3280c50-7883-48bc-9d8c-336992875e35	contacto@airpipe.com.mx	Proair nous	Manuel Molina	6622335436	Naranjo 182	hermosillo	sonora	México	t	2026-01-29 13:31:21.640316	/logos/e3280c50-7883-48bc-9d8c-336992875e35-1769714659684.png	distribuidor	\N	active	\N	\N	2026-01-31 04:58:42.600409	\N	\N	\N	\N	f	f	\N	\N	\N	0	\N	bronce	f
10d4919f-ee34-4cc7-b80e-2267d5901639	test@example.com	test	\N	\N	\N	\N	\N	México	t	2026-01-31 01:17:04.155266	\N	distribuidor	\N	active	\N	\N	2026-01-31 04:58:42.600409	\N	\N	\N	\N	f	f	\N	\N	\N	0	\N	bronce	f
d1816a45-a7dc-48d0-8090-49f40962e550	test_pdf_7vy8f-@example.com	test_pdf_7Vy8f-	\N	\N	\N	\N	\N	México	t	2026-01-29 06:06:51.682907	\N	distribuidor	\N	active	\N	\N	2026-01-31 04:58:42.600409	\N	\N	\N	\N	f	f	\N	\N	\N	0	\N	bronce	f
70324e12-60ee-4ac2-811a-dd4c3c5c4ff5	nuevo@distribuidor.com	Distribuidora Test	Juan Pérez	55 1234 5678	\N	Monterrey	Nuevo León	México	t	2026-02-01 17:21:19.99132	\N	asociado	\N	active	\N	\N	2026-02-01 22:46:53.637	$2b$12$zjaJ7LzIo/GjPI1LlaLqReeDJ7JsDrDrWf8RW1pgIRr1msaFiPMjm	2026-02-01 17:21:56.497	\N	\N	t	f	\N	\N	2026-02-01 17:22:24.181	0	\N	platino	f
97fe235e-795f-4492-9679-635652bf41af	test_8smcxx@ejemplo.com	Prueba Empresa 8SmCXX	Usuario Test	5512345678	Calle Test 123	CDMX	CDMX	México	t	2026-02-01 22:11:55.125971	\N	asociado	\N	rejected	\N	\N	2026-02-01 22:47:15.185	$2b$12$rmbY0dq6n67ozPN8NCaA4Or1QhOfH5jqvp/Asq6.ujCRoQqo2HwKG	\N	\N	\N	f	f	\N	\N	\N	0	\N	bronce	f
48daffae-d2b0-4993-8382-3ee0c79c2c76	admin@airpipe.com	ProAir USA	Admin AIRpipe	\N	\N	\N	\N	México	t	2026-02-02 05:39:06.695134	\N	admin	50.00	active	\N	\N	2026-02-02 05:39:06.695134	$2b$10$Rq/LshFDW26cXZ7wh8dTkOOtEyxI1MuAGh3040KfBuSGF04kdLmGG	\N	\N	\N	t	f	\N	\N	\N	0	\N	bronce	f
07eaa509-d7f9-419d-a456-b7a0635fd72a	hacker@fake.com	hacker	\N	\N	\N	\N	\N	México	t	2026-01-31 05:22:11.003345	\N	distribuidor	45.00	active	\N	\N	2026-02-03 17:02:22.152	\N	\N	\N	\N	f	f	\N	\N	\N	0	\N	bronce	f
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
-- Data for Name: product_audit_log; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.product_audit_log (id, entity_type, entity_id, action, changes, user_id, user_email, ip_address, created_at) FROM stdin;
\.


--
-- Data for Name: product_categories; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.product_categories (id, name, slug, description, icon, custom_fields, is_active, sort_order, created_at, updated_at, created_by, updated_by) FROM stdin;
b9c4ab18-46a0-4e30-a785-2c7b3d26861e	Tubería AIRpipe	airpipe	Sistema de tubería de aluminio para aire comprimido	pipe	[{"name": "dn", "type": "number", "label": "Diámetro Nominal (DN)", "required": true}, {"name": "od_mm", "type": "number", "label": "Diámetro Exterior (mm)", "required": false}, {"name": "id_mm", "type": "number", "label": "Diámetro Interior (mm)", "required": false}, {"name": "max_pressure_psi", "type": "number", "label": "Presión Máxima (PSI)", "required": false}, {"name": "length_m", "type": "number", "label": "Longitud (m)", "required": false}]	t	1	2026-02-02 22:07:02.861352	2026-02-02 22:07:02.861352	\N	\N
\.


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.products (id, item_code, description, category, nominal_diameter_inches, nominal_diameter_mm, list_price_usd, is_active, created_at, updated_at, category_id, custom_data, updated_by, dn, subcategoria) FROM stdin;
1c16c6de-7794-43a1-b9c1-f9d6480ee070	A921	200 mm to 150 mm (8" to 6") Reducing Connector	Connectors	8"	200	934.60	t	2026-02-03 14:35:48.095202	2026-02-03 14:35:48.095202	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
d12c8ede-3567-4eb5-aa15-3f4b1eb15977	A912	200 mm to 150 mm (8" to 6") Reducing Lateral Tee	Connectors	8"	200	1578.44	t	2026-02-03 14:35:48.107164	2026-02-03 14:35:48.107164	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
70f489c5-9f86-4732-9b74-890590fc8f42	A907	200 mm to 150 mm (8" to 6") Reducing Tee	Connectors	8"	200	1495.37	t	2026-02-03 14:35:48.112733	2026-02-03 14:35:48.112733	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
9d9ae7aa-32d0-4133-bbc0-b64b5d760836	A812	200 mm to 100 mm (8" to 4") Reducing Lateral Tee	Connectors	8"	200	1495.37	t	2026-02-03 14:35:48.119669	2026-02-03 14:35:48.119669	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
5cacae0b-72a4-4e31-af67-5e6e5efd581d	A807	200 mm to 100 mm (8" to 4") Reducing Tee	Connectors	8"	200	1412.29	t	2026-02-03 14:35:48.125947	2026-02-03 14:35:48.125947	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
216b9796-d97c-461e-9fe1-24d777cd80e1	A707	200 mm to 80 mm (8" to 3") Reducing Tee	Connectors	8"	200	1329.22	t	2026-02-03 14:35:48.130573	2026-02-03 14:35:48.130573	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
4c9083a1-0b01-43c4-b80b-20ee37c8e32c	A607	200 mm to 63 mm (8" to 2 1/2") Reducing Tee	Connectors	8"	200	1246.14	t	2026-02-03 14:35:48.135815	2026-02-03 14:35:48.135815	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
0ebef27c-2bdf-41a1-b788-992d03ec6114	A510	200 mm to 50 mm (8" to 2") Straight Quick Drop	Connectors	8"	200	623.07	t	2026-02-03 14:35:48.145008	2026-02-03 14:35:48.145008	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
10fa3e28-526b-4bb1-b40f-d7136edad663	A410	200 mm to 40 mm (8" to 1 1/2") Straight Quick Drop	Connectors	8"	200	623.07	t	2026-02-03 14:35:48.157255	2026-02-03 14:35:48.157255	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
84912cae-7d39-46d8-942d-028003b3adc3	A210	200 mm to 25 mm (8" to 1") Quick Drop	Connectors	8"	200	623.07	t	2026-02-03 14:35:48.163941	2026-02-03 14:35:48.163941	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
71a20fd1-5c74-4ccc-9458-bf49e66af395	A199	200 mm (8") Pipe to 3/4" Female NPT Straight Quick Drop	Connectors	8"	200	192.95	t	2026-02-03 14:35:48.168898	2026-02-03 14:35:48.168898	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
63c9f272-1f34-4456-a068-250c976b8107	A170	200 mm (8") ANSI Aluminum Flange	Flange connectors	8"	200	1246.14	t	2026-02-03 14:35:48.174291	2026-02-03 14:35:48.174291	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
ea5aed9c-be59-4c0c-9c75-212c0d56a072	A122	200 mm (8") Metal Pipe Hanger	Accessories	8"	200	33.23	t	2026-02-03 14:35:48.179403	2026-02-03 14:35:48.179403	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
fa4a4e0a-f3c8-4f4f-a52c-01432da8625e	A099	200 mm (8") Pipe to 1/2" Female NPT Straight Quick Drop	Connectors	8"	200	192.95	t	2026-02-03 14:35:48.183681	2026-02-03 14:35:48.183681	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
a62d1dc1-e464-4947-9655-2d073ca2627b	A062	200 mm (8") Pipe (L=19'): Gray Aluminum	Rigid Aluminum Pipe	8"	200	1796.42	t	2026-02-03 14:35:48.188831	2026-02-03 14:35:48.188831	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
6321932d-6fea-43e9-80ca-22e9273e68f4	A061	200 mm (8") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	8"	200	1796.42	t	2026-02-03 14:35:48.1941	2026-02-03 14:35:48.1941	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
ba2931fe-7e79-49f5-bcb3-c6ce618f7181	A055	200 mm (8") Braided Metal Flex Hose (L=33")	Flexible hoses	8"	200	2723.80	t	2026-02-03 14:35:48.199299	2026-02-03 14:35:48.199299	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
c8753e4c-3e5c-479b-9636-46e7f3017305	A051	200 mm (8") Butterfly Valve (Pre-assembled)	Valves	8"	200	2159.98	t	2026-02-03 14:35:48.205679	2026-02-03 14:35:48.205679	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
dc020edb-8da3-4068-945a-1a9761371a38	A009	200 mm (8") Equal Lateral Tee	Connectors	8"	200	1744.60	t	2026-02-03 14:35:48.211732	2026-02-03 14:35:48.211732	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
9687fa25-33d8-4d1f-a076-c98ce6d9e348	A006	200 mm (8") End Cap	Connectors	8"	200	664.60	t	2026-02-03 14:35:48.2167	2026-02-03 14:35:48.2167	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
b60a510c-2aef-43b8-843d-10ea00e77027	A005	200 mm (8") Equal Tee	Connectors	8"	200	1661.52	t	2026-02-03 14:35:48.222483	2026-02-03 14:35:48.222483	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f6125ca5-3f22-4202-b92c-386188813e06	A004	200 mm (8") Equal 45° Elbow	Connectors	8"	200	1079.98	t	2026-02-03 14:35:48.228508	2026-02-03 14:35:48.228508	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
d0493b19-ad60-477e-a373-f54448b14314	A003	200 mm (8") Equal 90° Elbow	Connectors	8"	200	1038.45	t	2026-02-03 14:35:48.233503	2026-02-03 14:35:48.233503	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
188ecddb-31f3-4722-ad4c-c6cd56ac67a5	A002	200 mm (8") Equal Union Connector	Connectors	8"	200	342.42	t	2026-02-03 14:35:48.239733	2026-02-03 14:35:48.239733	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
4174c635-9821-4b34-b98f-137af8dcf11b	A000	200 mm (8") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	8"	200	1796.42	t	2026-02-03 14:35:48.244989	2026-02-03 14:35:48.244989	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
c3f16874-fc0f-47e8-8fc5-07417ede4503	9871	150 mm to 100 mm (6" to 4") Reducing Alum. Flange	Flange connectors	6"	150	498.46	t	2026-02-03 14:35:48.248717	2026-02-03 14:35:48.248717	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
60f4f3fb-f5b7-45c0-a06b-414279d5c9a4	9821	150 mm to 100 mm (6" to 4") Reducing Connector	Connectors	6"	150	472.12	t	2026-02-03 14:35:48.252325	2026-02-03 14:35:48.252325	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
2193c320-07a0-423b-a78d-f9ff6106891c	9812	150 mm to 100 mm (6" to 4") Reducing Lateral Tee	Connectors	6"	150	749.70	t	2026-02-03 14:35:48.256085	2026-02-03 14:35:48.256085	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
74bc1eba-17db-4b6b-935f-9a669cf5f43e	9807	150 mm to 100 mm (6" to 4") Reducing Tee	Connectors	6"	150	797.53	t	2026-02-03 14:35:48.260527	2026-02-03 14:35:48.260527	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
0b2c4b1d-60b8-44f7-907b-5348d652e6fe	9779	150 mm (6") ANSI Flange to 3" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	6"	150	269.70	t	2026-02-03 14:35:48.264267	2026-02-03 14:35:48.264267	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
be0af235-0da1-436b-9d69-1d9506c74c0a	9770	150 mm (6") to 3" FNPT Stainless Steel Flange	Flange connectors	6"	150	513.31	t	2026-02-03 14:35:48.268908	2026-02-03 14:35:48.268908	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
890335ab-b274-4413-bd1b-e3cdaa5ed170	9721	150 mm to 80 mm (6" to 3") Reducing Connector	Connectors	6"	150	560.76	t	2026-02-03 14:35:48.274799	2026-02-03 14:35:48.274799	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8c7d22af-d11c-4f07-8df3-e5c4eaeee9ab	9712	150 mm to 80 mm (6" to 3") Reducing Lateral Tee	Connectors	6"	150	830.76	t	2026-02-03 14:35:48.280844	2026-02-03 14:35:48.280844	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f19e6803-37b7-4d58-a645-60ed53787179	9707	150 mm to 80 mm (6" to 3") Reducing Tee	Connectors	6"	150	830.76	t	2026-02-03 14:35:48.287424	2026-02-03 14:35:48.287424	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
49ab8272-04cf-4eeb-ab12-4dee205360db	9679	150 mm (6") ANSI Flange to 2 1/2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	6"	150	269.70	t	2026-02-03 14:35:48.291993	2026-02-03 14:35:48.291993	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
5ad9134d-2783-4753-bc67-c8c79bb571a7	9670	150 mm (6") to 2 1/2" FNPT Stainless Steel Flange	Flange connectors	6"	150	513.31	t	2026-02-03 14:35:48.295393	2026-02-03 14:35:48.295393	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
ac7e8d5b-25ed-471b-8915-6491e702832c	9607	150 mm to 63 mm (6" to 2 1/2") Reducing Tee	Connectors	6"	150	789.21	t	2026-02-03 14:35:48.298947	2026-02-03 14:35:48.298947	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
523947e6-6872-46eb-bd08-b5624015dcd4	9579	150 mm (6") ANSI Flange to 2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	6"	150	269.70	t	2026-02-03 14:35:48.301842	2026-02-03 14:35:48.301842	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
3ba48519-39cc-47fa-8c1c-0ac02544295c	9570	150 mm (6") to 2" FNPT Stainless Steel Flange	Flange connectors	6"	150	513.31	t	2026-02-03 14:35:48.306214	2026-02-03 14:35:48.306214	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
c4271bb5-1db1-4a24-bcb6-dd50d0fb38c4	9510	150 mm to 50 mm (6" to 2") Straight Quick Drop	Connectors	6"	150	255.35	t	2026-02-03 14:35:48.309827	2026-02-03 14:35:48.309827	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f857d56f-6b82-4678-b805-ebc2f29c357f	9479	150 mm (6") ANSI Flange to 1 1/2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	6"	150	269.70	t	2026-02-03 14:35:48.312842	2026-02-03 14:35:48.312842	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
075b96c1-92eb-402d-9777-7911517da1b7	9470	150 mm (6") to 1 1/2" FNPT Stainless Steel Flange	Flange connectors	6"	150	513.31	t	2026-02-03 14:35:48.317655	2026-02-03 14:35:48.317655	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
b850d077-8b56-4dd2-9a57-2940a5d40d98	9410	150 mm to 40 mm (6" to 1 1/2") Straight Quick Drop	Connectors	6"	150	255.35	t	2026-02-03 14:35:48.321622	2026-02-03 14:35:48.321622	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
aba903e5-316b-4814-96a0-4cc1eaa59f16	9279	150 mm (6") ANSI Flange to 1" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	6"	150	277.23	t	2026-02-03 14:35:48.325609	2026-02-03 14:35:48.325609	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
b0f36afc-ed27-40ac-8fe0-1cef1109777f	9210	150 mm to 25 mm (6" to 1") Quick Drop	Connectors	6"	150	255.35	t	2026-02-03 14:35:48.329451	2026-02-03 14:35:48.329451	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
83876a7a-f83a-4ef4-abea-7d9f1527283d	9199	150 mm (6") Pipe to 3/4" Female NPT Straight Quick Drop	Connectors	6"	150	109.98	t	2026-02-03 14:35:48.333411	2026-02-03 14:35:48.333411	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
492de601-677f-482b-b64f-5e2da6541ff0	9170	150 mm (6") ANSI Aluminum Flange	Flange connectors	6"	150	623.07	t	2026-02-03 14:35:48.337606	2026-02-03 14:35:48.337606	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
dd0ef3ee-e835-493a-9295-a35ee3429519	9122	150 mm (6") Metal Pipe Hanger	Accessories	6"	150	31.15	t	2026-02-03 14:35:48.342059	2026-02-03 14:35:48.342059	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
536a04d0-bde4-4458-9b08-f36c179f9896	9110	150 mm to 20 mm (6" to 3/4") Quick Drop	Connectors	6"	150	238.33	t	2026-02-03 14:35:48.347294	2026-02-03 14:35:48.347294	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
64c3060b-eedb-40d8-a0be-6e71cabfe7db	9099	150 mm (6") Pipe to 1/2" Female NPT Straight Quick Drop	Connectors	6"	150	109.98	t	2026-02-03 14:35:48.351628	2026-02-03 14:35:48.351628	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
664c9633-f215-401e-9e96-1f6ec18af192	9062	150 mm (6") Pipe (L=19'): Gray Aluminum	Rigid Aluminum Pipe	6"	150	885.24	t	2026-02-03 14:35:48.35554	2026-02-03 14:35:48.35554	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
28d3fdb0-6762-4081-bd49-0bcfec5e0d8e	9061	150 mm (6") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	6"	150	885.24	t	2026-02-03 14:35:48.360504	2026-02-03 14:35:48.360504	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
11efa646-2d26-4da3-b849-ce96efc7de35	9055	150 mm (6") Braided Metal Flex Hose (L=30")	Flexible hoses	6"	150	1361.90	t	2026-02-03 14:35:48.366782	2026-02-03 14:35:48.366782	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
e4ab3ed3-60aa-49a9-beac-450d157e569c	9051	150 mm (6") Butterfly Valve (Pre-assembled)	Valves	6"	150	1361.90	t	2026-02-03 14:35:48.371511	2026-02-03 14:35:48.371511	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
bb4a8b37-cfbb-4a2c-a077-51b227d4df4c	9011	150 mm to 1/2" Female NPT Quick Drop	Connectors	1/2"	150	255.35	t	2026-02-03 14:35:48.377088	2026-02-03 14:35:48.377088	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
42c383f3-33fb-4d94-adf0-38ee6433e292	9009	150 mm (6") Equal Lateral Tee	Connectors	6"	150	823.63	t	2026-02-03 14:35:48.381524	2026-02-03 14:35:48.381524	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
54797583-dff4-4e3a-af51-793b7359199f	9006	150 mm (6") End Cap	Connectors	6"	150	486.87	t	2026-02-03 14:35:48.388831	2026-02-03 14:35:48.388831	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
e477920f-df01-45c4-9417-61dfa82e4065	9005	150 mm (6") Equal Tee	Connectors	6"	150	893.08	t	2026-02-03 14:35:48.393201	2026-02-03 14:35:48.393201	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f21f5792-bb59-4776-92a2-262038adb201	9004	150 mm (6") Equal 45° Elbow	Connectors	6"	150	486.87	t	2026-02-03 14:35:48.397329	2026-02-03 14:35:48.397329	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
31cf8f2f-8f03-4cf7-b6e1-621285e1e5bf	9003	150 mm (6") Equal 90° Elbow	Connectors	6"	150	581.54	t	2026-02-03 14:35:48.401031	2026-02-03 14:35:48.401031	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
890854e4-7775-4b04-ac43-4ff993451720	9002-T	6" Transair to 6" AIRpipe Pipe Transition	Connectors	6"	\N	1080.33	t	2026-02-03 14:35:48.405106	2026-02-03 14:35:48.405106	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
3ae7bcd5-6aa8-4d38-874c-de7587f9fc7f	9002	150 mm (6") Equal Union Connector	Connectors	6"	150	187.26	t	2026-02-03 14:35:48.409368	2026-02-03 14:35:48.409368	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
901108d9-4f92-4a4f-a312-88ce29ceb305	9000	150 mm (6") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	6"	150	885.24	t	2026-02-03 14:35:48.413365	2026-02-03 14:35:48.413365	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
6d990e42-df79-4237-a5a9-dce5bbae8e51	8844	Tools Master Jaw Head	Tools	\N	\N	376.15	t	2026-02-03 14:35:48.417724	2026-02-03 14:35:48.417724	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
eac18fbf-a913-4ea4-9730-021902441a77	8771	100 mm to 80 mm (4" to 3") Reducing Alum. Flange	Flange connectors	4"	100	442.61	t	2026-02-03 14:35:48.421971	2026-02-03 14:35:48.421971	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
18ce70b0-d11a-433c-9905-cd5f02281fdc	8750	Aluminum Adapter: 1/2" Male NPT to 3/8" Female NPT	Connectors	1/2"	\N	4.06	t	2026-02-03 14:35:48.425455	2026-02-03 14:35:48.425455	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
7de6763a-48b1-4fd7-aa41-67ec1973c911	8721	100 mm to 80 mm (4" to 3") Reducing Connector	Connectors	4"	100	365.54	t	2026-02-03 14:35:48.43044	2026-02-03 14:35:48.43044	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
08054876-2bec-4c6e-90ed-b6fb45fc1b8a	8712	100 mm to 80 mm (4" to 3") Reducing Lateral Tee	Connectors	4"	100	539.99	t	2026-02-03 14:35:48.435358	2026-02-03 14:35:48.435358	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8cb75818-38c8-4f7e-8414-bd1b6f3a3941	8707	100 mm to 80 mm (4" to 3") Reducing Tee	Connectors	4"	100	519.22	t	2026-02-03 14:35:48.440062	2026-02-03 14:35:48.440062	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
bcf7aa13-4245-4931-8092-2b7b7132319f	8671	100 mm to 63 mm (4" to 2 1/2") Reducing Alum. Flange	Flange connectors	4"	100	442.61	t	2026-02-03 14:35:48.446242	2026-02-03 14:35:48.446242	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f7c1cf2a-fc96-4e3a-9ed0-2a700687f958	8670	100 mm (4") to 2 1/2" FNPT Stainless Steel Flange	Flange connectors	4"	100	356.69	t	2026-02-03 14:35:48.451275	2026-02-03 14:35:48.451275	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
a6b948c6-8b79-4c4a-838f-f6e99fd864e4	8650	Aluminum Adapter: 3/4" Male NPT to 1/2" Male NPT	Connectors	3/4"	\N	4.54	t	2026-02-03 14:35:48.457067	2026-02-03 14:35:48.457067	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
83b0bde9-6f9b-497d-bc2f-5cd101fde8a3	8621	100 mm to 63 mm (4" to 2 1/2") Reducing Connector	Connectors	4"	100	365.54	t	2026-02-03 14:35:48.46252	2026-02-03 14:35:48.46252	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
9fae14c1-1e4a-4c84-a9fe-1899d7bbd275	8607	100 mm to 63 mm (4" to 2 1/2") Reducing Tee	Connectors	4"	100	477.69	t	2026-02-03 14:35:48.46727	2026-02-03 14:35:48.46727	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
020c2f46-b6d9-4a93-910c-afcf32123a77	8579	100 mm (4") ANSI Flange to 2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	4"	100	169.19	t	2026-02-03 14:35:48.475603	2026-02-03 14:35:48.475603	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
3b205263-ab20-4801-b26a-4a4ca0acb534	8570	100 mm (4") to 2" FNPT Stainless Steel Flange	Flange connectors	4"	100	369.65	t	2026-02-03 14:35:48.480912	2026-02-03 14:35:48.480912	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
14b221b3-49b6-4702-b952-c55aa8b0087c	8550	Aluminum Adapter: 1" Male NPT to 1/2" Female NPT	Connectors	1"	\N	8.51	t	2026-02-03 14:35:48.487064	2026-02-03 14:35:48.487064	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
02e3ea74-dbeb-4af7-8a62-b60609fe9826	8507	100 mm to 50 mm (4" to 2") Reducing Tee	Connectors	4"	100	456.91	t	2026-02-03 14:35:48.492558	2026-02-03 14:35:48.492558	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
3f31be3f-4e98-4863-85f3-64ad280d6206	8479	100 mm (4") ANSI Flange to 1 1/2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	4"	100	169.19	t	2026-02-03 14:35:48.496227	2026-02-03 14:35:48.496227	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8d7e5f00-91b4-4a56-a913-4010be8a7db1	8470	100 mm (4") to 1 1/2" FNPT Stainless Steel Flange	Flange connectors	4"	100	343.72	t	2026-02-03 14:35:48.500427	2026-02-03 14:35:48.500427	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
12b8b05c-5490-4f64-9e87-5833da4deab7	8450	Aluminum Adapter: 1/2" Male NPT to 1/4" Male NPT	Connectors	1/2"	\N	3.41	t	2026-02-03 14:35:48.50475	2026-02-03 14:35:48.50475	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
b2f8204d-6640-42bb-9701-4bfc33ea6747	8410	100 mm to 40 mm (4" to 1 1/2") Straight Quick Drop	Connectors	4"	100	153.21	t	2026-02-03 14:35:48.510059	2026-02-03 14:35:48.510059	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8ee9d689-7ae2-45c7-80b2-c89aba7790fe	8350	Aluminum Adapter: 1/4" Male NPT to 1/2" Female NPT	Connectors	1/4"	\N	11.35	t	2026-02-03 14:35:48.514611	2026-02-03 14:35:48.514611	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
cf1e0e69-c9e5-45b2-9a22-d23851f59260	8284	3/8" Male NPT Automotive Nipple	Tools	3/8"	\N	8.10	t	2026-02-03 14:35:48.518297	2026-02-03 14:35:48.518297	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
3a8554f0-60dc-44f5-8017-469aec9b136a	8250	Aluminum Adapter: 3/4" Male to 1/2" Female NPT	Connectors	3/4"	\N	8.51	t	2026-02-03 14:35:48.524483	2026-02-03 14:35:48.524483	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
86dfb433-c448-4d6e-ab09-9e4e8d36f00e	8210	100 mm to 25 mm (4" to 1") Quick Drop	Connectors	4"	100	153.21	t	2026-02-03 14:35:48.528579	2026-02-03 14:35:48.528579	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
e03d3d23-b059-4d3d-a875-55a5941f8cdb	8199	100 mm (4") Pipe to 3/4" Female NPT Straight Quick Drop	Connectors	4"	100	103.17	t	2026-02-03 14:35:48.532349	2026-02-03 14:35:48.532349	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
25478aa3-4dfe-4116-8f67-cb895e696a1f	8184	3/8" Male NPT Industrial (ISO B) Nipple	Tools	3/8"	\N	8.10	t	2026-02-03 14:35:48.537845	2026-02-03 14:35:48.537845	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
c7ca2c67-300d-42e1-82f7-833b1a684302	8170	100 mm (4") ANSI Aluminum Flange	Flange connectors	4"	100	442.61	t	2026-02-03 14:35:48.542445	2026-02-03 14:35:48.542445	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f3ded53e-33b1-46ba-8df4-9bb78d5643bb	8155	100 mm (4") 30° Rubber Flex Hose (L=74.80")	Flexible hoses	4"	100	1361.90	t	2026-02-03 14:35:48.546248	2026-02-03 14:35:48.546248	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
4c31c90e-d7a0-4aad-aa96-c5b534137624	8150	Aluminum Adapter: 1" Male NPT to 3/4" Male NPT	Connectors	1"	\N	15.88	t	2026-02-03 14:35:48.550163	2026-02-03 14:35:48.550163	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8d104feb-5486-4f4a-8a8a-2f3178515742	8122	100 mm (4") Metal Pipe Hanger	Accessories	4"	100	23.87	t	2026-02-03 14:35:48.555141	2026-02-03 14:35:48.555141	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
363b26f0-4d4a-42e9-bf23-210156feb562	8110	100 mm to 20 mm (4" to 3/4") Quick Drop	Connectors	4"	100	153.21	t	2026-02-03 14:35:48.559471	2026-02-03 14:35:48.559471	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
6967c0eb-8e56-4157-b2d4-52554653e087	8099	100 mm (4") Pipe to 1/2" Female NPT Straight Quick Drop	Connectors	4"	100	103.17	t	2026-02-03 14:35:48.563604	2026-02-03 14:35:48.563604	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
d6d9524f-6352-451d-960a-fd329dc03ddd	8062	100 mm (4") Pipe (L=19'): Gray Aluminum	Rigid Aluminum Pipe	4"	100	408.57	t	2026-02-03 14:35:48.567724	2026-02-03 14:35:48.567724	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
329d5fc7-5ae6-4bd8-8965-0a5f89aa5b3d	8061	100 mm (4") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	4"	100	408.57	t	2026-02-03 14:35:48.57361	2026-02-03 14:35:48.57361	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
45ac63f3-3f26-4851-9233-3750d6ee26d8	8055	100 mm (4") SS304 Braided Flex Hose (L=25.98")	Flexible hoses	4"	100	851.19	t	2026-02-03 14:35:48.578407	2026-02-03 14:35:48.578407	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f98063f7-5a18-463c-a33e-87b341e64b5e	8051	100 mm (4") Butterfly Valve (Pre-assembled)	Valves	4"	100	1116.76	t	2026-02-03 14:35:48.583138	2026-02-03 14:35:48.583138	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
4ac43181-cdf9-4ab6-919e-9e9ca843996e	8022	100 mm (4") Pipe Clip	Accessories	4"	100	16.34	t	2026-02-03 14:35:48.586904	2026-02-03 14:35:48.586904	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f5a116f0-73fa-471a-80d5-f8700568b9b7	8011	100 mm to 1/2" Female NPT Quick Drop	Connectors	1/2"	100	153.21	t	2026-02-03 14:35:48.590542	2026-02-03 14:35:48.590542	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
a2785669-5be6-4d52-bb9a-d6454dcb296d	8009	100 mm (4") Equal Lateral Tee	Connectors	4"	100	524.33	t	2026-02-03 14:35:48.594136	2026-02-03 14:35:48.594136	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
4c5bec49-4741-40d8-b8b7-5e9485e8e14d	8006	100 mm (4") End Cap	Connectors	4"	100	249.22	t	2026-02-03 14:35:48.598097	2026-02-03 14:35:48.598097	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
7fff93d3-b389-4d5d-a542-e8b49c112a85	8005	100 mm (4") Equal Tee	Connectors	4"	100	602.30	t	2026-02-03 14:35:48.602807	2026-02-03 14:35:48.602807	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8c15f6b4-d282-4cea-84a1-853958ab062f	8004	100 mm (4") Equal 45° Elbow	Connectors	4"	100	386.30	t	2026-02-03 14:35:48.607727	2026-02-03 14:35:48.607727	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
68857464-e18e-42a9-bdde-54fb3537e40e	8003	100 mm (4") Equal 90° Elbow	Connectors	4"	100	373.83	t	2026-02-03 14:35:48.613818	2026-02-03 14:35:48.613818	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f03132e1-8e32-4ec1-933f-7265c0bb3923	8002	100 mm (4") Equal Union Connector	Connectors	4"	100	91.92	t	2026-02-03 14:35:48.618362	2026-02-03 14:35:48.618362	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
2280f0bb-0be0-42e1-90b0-314aa5340760	8000	100 mm (4") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	4"	100	408.57	t	2026-02-03 14:35:48.622194	2026-02-03 14:35:48.622194	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
0f7d6fcb-6f72-444a-a480-50cf267832b8	7871	80 mm (3") Flange to 100 mm (4") Pipe	Flange connectors	3"	80	408.57	t	2026-02-03 14:35:48.625861	2026-02-03 14:35:48.625861	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8a17bd85-3273-4990-be68-c68e3167b3c8	7844	Tools 200 mm Jaw (Requires Master Jaw Head for Lugging Machine)	Tools	\N	200	376.15	t	2026-02-03 14:35:48.629955	2026-02-03 14:35:48.629955	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
e338e1f7-44f6-4ff2-b13a-6787056e5209	7719	80 mm (3") to 3" Female NPT Adapter	Connectors	3"	80	199.38	t	2026-02-03 14:35:48.634404	2026-02-03 14:35:48.634404	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
38b78801-565f-428d-aec7-5657ea5c069d	7717	80 mm (3") to 3" Male NPT Adapter	Connectors	3"	80	199.38	t	2026-02-03 14:35:48.640763	2026-02-03 14:35:48.640763	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
51a4eb72-4e48-4a5f-853b-3f1093132efb	7679	80 mm (3") ANSI Flange to 2 1/2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	3"	80	125.64	t	2026-02-03 14:35:48.646197	2026-02-03 14:35:48.646197	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
4d114d81-c7a1-4bd5-bf52-39c93e2ccba0	7671	80 mm to 63 mm (3" to 2 1/2") Reducing Alum. Flange	Flange connectors	3"	80	408.57	t	2026-02-03 14:35:48.650432	2026-02-03 14:35:48.650432	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
d5defbe9-1143-4265-9ada-8ea2400fab9b	7670	80 mm (3") to 2 1/2" FNPT Stainless Steel Flange	Flange connectors	3"	80	211.42	t	2026-02-03 14:35:48.654658	2026-02-03 14:35:48.654658	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
3caa0260-4154-46ba-bd15-615e19768e69	7650	Aluminum Adapter: 3" Male NPT to 2 1/2" Female NPT	Connectors	3"	\N	64.86	t	2026-02-03 14:35:48.658939	2026-02-03 14:35:48.658939	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
e8c55fdb-370c-4f09-ba71-c4c7c284a21e	7621	80 mm to 63 mm (3" to 2 1/2") Reducing Connector	Connectors	3"	80	315.69	t	2026-02-03 14:35:48.662239	2026-02-03 14:35:48.662239	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
35a36cff-4b14-4499-8c91-e5d161f423a0	7617	80 mm (3") to 2 1/2" Male NPT Adapter	Connectors	3"	80	199.38	t	2026-02-03 14:35:48.666944	2026-02-03 14:35:48.666944	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
eb39b96a-d0fd-4bac-a930-c2c80f412890	7607	80 mm to 63 mm (3" to 2 1/2") Reducing Tee	Connectors	3"	80	353.07	t	2026-02-03 14:35:48.672366	2026-02-03 14:35:48.672366	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
4ba7bdb8-2db0-4a2f-84ff-615b9ed15a0b	7579	80 mm (3") ANSI Flange to 2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	3"	80	125.64	t	2026-02-03 14:35:48.676543	2026-02-03 14:35:48.676543	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
65f89c19-0118-4876-bd04-c45a23e27986	7570	80 mm (3") to 2" FNPT Stainless Steel Flange	Flange connectors	3"	80	211.42	t	2026-02-03 14:35:48.680213	2026-02-03 14:35:48.680213	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
10556d7b-8795-4290-b0f2-8c853ff48b86	7550	Aluminum Adapter: 3" Male NPT to 2" Female NPT	Connectors	3"	\N	79.44	t	2026-02-03 14:35:48.685926	2026-02-03 14:35:48.685926	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
6a5c8b80-33aa-4b41-8f5a-259754d99cd6	7521	80 mm to 50 mm (3" to 2") Reducing Connector	Connectors	3"	80	270.00	t	2026-02-03 14:35:48.69211	2026-02-03 14:35:48.69211	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
4927374b-5fa7-4ea3-af9d-67d127d5beab	7507	80 mm to 50 mm (3" to 2") Reducing Tee	Connectors	3"	80	344.77	t	2026-02-03 14:35:48.696169	2026-02-03 14:35:48.696169	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
0261f303-a115-4e1f-a8d9-23a168a85694	7479	80 mm (3") ANSI Flange to 1 1/2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	3"	80	125.64	t	2026-02-03 14:35:48.700246	2026-02-03 14:35:48.700246	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
aa6e6f7d-f048-4550-a10e-769b332fd999	7470	80 mm (3") to 1 1/2" FNPT Stainless Steel Flange	Flange connectors	3"	80	211.42	t	2026-02-03 14:35:48.706819	2026-02-03 14:35:48.706819	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
7e17308c-057f-46dd-900a-9bf285b1bb3f	7450	Aluminum Adapter: 3" Male NPT to 1 1/2" Female NPT	Connectors	3"	\N	81.06	t	2026-02-03 14:35:48.712384	2026-02-03 14:35:48.712384	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
934a546a-e290-42fe-9cde-0eff9ef368a0	7407	80 mm to 40 mm (3" to 1 1/2") Reducing Tee	Connectors	3"	80	365.54	t	2026-02-03 14:35:48.716186	2026-02-03 14:35:48.716186	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
0286724c-53f5-445b-a354-8a191d69a80a	7279	80 mm (3") ANSI Flange to 1" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	3"	80	133.93	t	2026-02-03 14:35:48.722275	2026-02-03 14:35:48.722275	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
7db6fc34-2b36-4f20-a527-1b6213a510b4	7270	80 mm (3") to 1" FNPT Stainless Steel Flange	Flange connectors	3"	80	179.00	t	2026-02-03 14:35:48.726812	2026-02-03 14:35:48.726812	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
410dc148-9448-4d2d-8d58-45d28560eb58	7250	Aluminum Adapter: 3" Male NPT to 1" Female NPT	Connectors	3"	\N	89.57	t	2026-02-03 14:35:48.732305	2026-02-03 14:35:48.732305	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
d31fee2c-4978-4056-a227-2a561bab2d25	7210	80 mm to 25 mm (3" to 1") Quick Drop	Connectors	3"	80	107.66	t	2026-02-03 14:35:48.738933	2026-02-03 14:35:48.738933	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
048abf16-1e1f-4a4b-84c6-812f3b2f5ce1	7199	80 mm (3") Pipe to 3/4" Female NPT Straight Quick Drop	Connectors	3"	80	94.69	t	2026-02-03 14:35:48.743303	2026-02-03 14:35:48.743303	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
4ed02382-5fd7-4d2b-ba6b-86af46053f30	7170	80 mm (3") ANSI Aluminum Flange	Flange connectors	3"	80	373.55	t	2026-02-03 14:35:48.747018	2026-02-03 14:35:48.747018	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
98dc181d-ee81-4d70-83b8-7e472263d9de	7155	80 mm (3") 30° Rubber Flex Hose (L=82"): Blue	Flexible hoses	3"	80	934.60	t	2026-02-03 14:35:48.753155	2026-02-03 14:35:48.753155	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
62e103cc-69fe-44e5-b079-0e6a6d11e6a7	7122	80 mm (3") Metal Pipe Hanger	Accessories	3"	80	20.75	t	2026-02-03 14:35:48.761398	2026-02-03 14:35:48.761398	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
53bcc99c-2175-4b7e-82cc-0cacfffcca3a	7111	80 mm to 3/4" Female NPT Quick Drop	Connectors	3/4"	80	94.69	t	2026-02-03 14:35:48.770684	2026-02-03 14:35:48.770684	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
5c032a0a-abf1-42db-bd43-5192b7aceaab	7110	80 mm to 20 mm (3" to 3/4") Quick Drop	Connectors	3"	80	115.44	t	2026-02-03 14:35:48.775238	2026-02-03 14:35:48.775238	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
aa00a919-3fc7-4a41-8928-c536eeee9d9d	7099	80 mm (3") Pipe to 1/2" Female NPT Straight Quick Drop	Connectors	3"	80	94.69	t	2026-02-03 14:35:48.778918	2026-02-03 14:35:48.778918	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8bb23822-5444-4e3e-a342-fe0eb5612037	7062	80 mm (3") Pipe (L=19'): Gray Aluminum	Rigid Aluminum Pipe	3"	80	272.38	t	2026-02-03 14:35:48.782926	2026-02-03 14:35:48.782926	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
ba47539b-391f-4abb-8e0f-a405b768f032	7061	80 mm (3") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	3"	80	272.38	t	2026-02-03 14:35:48.786867	2026-02-03 14:35:48.786867	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
0eaa2f8b-e46f-4919-b08b-077daeee4bfc	7055	80 mm (3") Braided Metal Flex Hose (L=28")	Flexible hoses	3"	80	726.92	t	2026-02-03 14:35:48.791487	2026-02-03 14:35:48.791487	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
48717e6a-dc17-46a2-9bbd-04fd769730b3	7051	80 mm (3") Butterfly Valve (Pre-assembled)	Valves	3"	80	850.86	t	2026-02-03 14:35:48.797358	2026-02-03 14:35:48.797358	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
fd7723ee-b708-43db-b4e2-1ea2bf6b4185	7022	80 mm (3") Pipe Clip	Accessories	3"	80	11.67	t	2026-02-03 14:35:48.802374	2026-02-03 14:35:48.802374	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f911930c-1253-4eed-bf11-83ce447b9b50	7011	80 mm to 1/2" Female NPT Quick Drop	Connectors	1/2"	80	107.66	t	2026-02-03 14:35:48.808245	2026-02-03 14:35:48.808245	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
24e8c233-e8ed-4ac3-a68b-c8b555ad9b68	7009	80 mm (3") Equal Lateral Tee	Connectors	3"	80	498.46	t	2026-02-03 14:35:48.813693	2026-02-03 14:35:48.813693	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
b1fd9829-5c9a-4a10-a70c-7dbca73d8329	7006	80 mm (3") End Cap	Connectors	3"	80	186.92	t	2026-02-03 14:35:48.820052	2026-02-03 14:35:48.820052	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
939f2c0a-7695-46d9-87c0-d255db1f0bd4	7005	80 mm (3") Equal Tee	Connectors	3"	80	456.91	t	2026-02-03 14:35:48.824576	2026-02-03 14:35:48.824576	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
9dd8dff6-b381-4c08-a175-449f22385f83	7004	80 mm (3") Equal 45° Elbow	Connectors	3"	80	278.30	t	2026-02-03 14:35:48.828579	2026-02-03 14:35:48.828579	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
baf892f7-8894-418b-ace2-e575c23f326b	7003	80 mm (3") Equal 90° Elbow	Connectors	3"	80	270.00	t	2026-02-03 14:35:48.833418	2026-02-03 14:35:48.833418	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
a69249a6-6ef9-4475-8309-cfb63bc86862	7002-T	3" Transair to 3" AIRpipe Pipe Transition	Connectors	3"	\N	539.92	t	2026-02-03 14:35:48.837755	2026-02-03 14:35:48.837755	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
ebe18018-150c-4ac0-9fa6-c5b375808fbd	7002	80 mm (3") Equal Union Connector	Connectors	3"	80	83.01	t	2026-02-03 14:35:48.842632	2026-02-03 14:35:48.842632	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
0e4889ab-4734-430b-970c-6362ca4fd295	7000	80 mm (3") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	3"	80	272.38	t	2026-02-03 14:35:48.846404	2026-02-03 14:35:48.846404	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
4dfa6f1d-46d8-4f54-8b01-8137fba51c37	6844	Tools 150 mm Jaw (Requires Master Jaw Head for Lugging Machine)	Tools	\N	150	376.15	t	2026-02-03 14:35:48.950349	2026-02-03 14:35:48.950349	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
baa57100-cd99-4677-bbdf-5549a1cfa1fb	6771	63 mm (2 1/2") Flange to 80 mm (3") Pipe	Flange connectors	2 1/2"	63	498.46	t	2026-02-03 14:35:48.953846	2026-02-03 14:35:48.953846	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
df399a9c-62e1-4e91-abef-7fe6bef00422	6619	63 mm (2 1/2") to 2 1/2" Female NPT Adapter	Connectors	2 1/2"	63	166.16	t	2026-02-03 14:35:48.957252	2026-02-03 14:35:48.957252	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
069331cb-b17f-45c6-8756-2a0b34abc811	6617	63 mm (2 1/2") to 2 1/2" Male NPT Adapter	Connectors	2 1/2"	63	166.16	t	2026-02-03 14:35:48.960607	2026-02-03 14:35:48.960607	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
dae3d895-4dc5-48e3-ae60-546490b4a160	6579	63 mm (2 1/2") ANSI Flange to 2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	2 1/2"	63	119.55	t	2026-02-03 14:35:48.963995	2026-02-03 14:35:48.963995	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
2a645221-3d0c-47ef-857f-5c0a41b3252c	6570	63 mm (2 1/2") to 2" FNPT Stainless Steel Flange	Flange connectors	2 1/2"	63	214.01	t	2026-02-03 14:35:48.967513	2026-02-03 14:35:48.967513	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
17bffc8e-b018-46dd-ba4c-f0aefbf45bff	6550	Aluminum Adapter: 2 1/2" Male NPT to 2" Female NPT	Connectors	2 1/2"	\N	56.75	t	2026-02-03 14:35:48.972536	2026-02-03 14:35:48.972536	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
d5683eb9-6cb4-4681-a836-82eec81b070b	6521	63 mm to 50 mm (2 1/2" to 2") Reducing Connector	Connectors	2 1/2"	63	207.68	t	2026-02-03 14:35:48.975764	2026-02-03 14:35:48.975764	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
e9fc685c-d827-4efe-ad55-d7e919c59ca6	6517	63 mm (2 1/2") to 2" Male NPT Adapter	Connectors	2 1/2"	63	166.15	t	2026-02-03 14:35:48.979165	2026-02-03 14:35:48.979165	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
7c070519-c24d-4db1-9bf1-9592ed06df7e	6507	63 mm to 50 mm (2 1/2" to 2") Reducing Tee	Connectors	2 1/2"	63	332.30	t	2026-02-03 14:35:48.983492	2026-02-03 14:35:48.983492	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
1555911d-cbb4-4d34-9ff3-5897942406c3	6479	63 mm (2 1/2") ANSI Flange to 1 1/2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	2 1/2"	63	119.55	t	2026-02-03 14:35:48.987981	2026-02-03 14:35:48.987981	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
5dfdeb9f-ce3e-47be-a528-0eca398a9392	6421	63 mm to 40 mm (2 1/2" to 1 1/2") Reducing Connector	Connectors	2 1/2"	63	169.47	t	2026-02-03 14:35:48.991729	2026-02-03 14:35:48.991729	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
97839690-2dc2-4342-ab7e-4694738e46ff	6407	63 mm to 40 mm (2 1/2" to 1 1/2") Reducing Tee	Connectors	2 1/2"	63	332.30	t	2026-02-03 14:35:48.995525	2026-02-03 14:35:48.995525	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f680786d-0ed2-4d43-804d-0baee88b41a4	6352	63 mm (2 1/2") Pipe to 2 1/2" Male NPT Ball Valve (Locking)	Valves	2 1/2"	63	367.19	t	2026-02-03 14:35:48.998807	2026-02-03 14:35:48.998807	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
e6e8a2b7-0d7e-406e-80c2-a1683fe2dfae	6279	63 mm (2 1/2") ANSI Flange to 1" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	2 1/2"	63	131.51	t	2026-02-03 14:35:49.003945	2026-02-03 14:35:49.003945	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
79e18acd-ea6c-4d17-b998-26bfb3064f45	6270	63 mm (2 1/2") to 1" FNPT Stainless Steel Flange	Flange connectors	2 1/2"	63	214.01	t	2026-02-03 14:35:49.007848	2026-02-03 14:35:49.007848	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
ed6139e8-7fbe-4dc9-b5bc-825606328068	6250	Aluminum Adapter: 2 1/2" Male NPT to 1" Male NPT	Connectors	2 1/2"	\N	48.64	t	2026-02-03 14:35:49.013222	2026-02-03 14:35:49.013222	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
99dffe95-27c3-468a-8a7a-8e809e6fd235	6210	63 mm to 25 mm (2 1/2" to 1") Quick Drop	Connectors	2 1/2"	63	70.04	t	2026-02-03 14:35:49.016525	2026-02-03 14:35:49.016525	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
5498a577-0315-4816-a13a-3d4fa57fba80	6199	63 mm (2 1/2") Pipe to 3/4" Female NPT Straight Quick Drop	Connectors	2 1/2"	63	75.23	t	2026-02-03 14:35:49.020036	2026-02-03 14:35:49.020036	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f2f74739-295e-4097-becf-ded491c1cd60	6170	63 mm (2 1/2") ANSI Aluminum Flange	Flange connectors	2 1/2"	63	373.84	t	2026-02-03 14:35:49.024031	2026-02-03 14:35:49.024031	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8ed03da4-3fc0-4f46-9569-30420d7899eb	6155	63 mm (2 1/2") 30° Rubber Flex Hose (L=60"): Blue	Flexible hoses	2 1/2"	63	747.68	t	2026-02-03 14:35:49.027901	2026-02-03 14:35:49.027901	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
05a9a128-54cc-4aa2-982d-8cd2a63290fa	6122	63 mm (2 1/2") Metal Pipe Hanger	Accessories	2 1/2"	63	15.56	t	2026-02-03 14:35:49.030989	2026-02-03 14:35:49.030989	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
52a8dc0e-c62d-404a-a32c-ba9aa6f31b70	6111	63 mm to 3/4" Female NPT Quick Drop	Connectors	3/4"	63	75.23	t	2026-02-03 14:35:49.034029	2026-02-03 14:35:49.034029	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
15488bd4-a29d-4a60-b208-6b292f5c1a3d	6110	63 mm to 20 mm (2 1/2" to 3/4") Quick Drop	Connectors	2 1/2"	63	75.23	t	2026-02-03 14:35:49.038954	2026-02-03 14:35:49.038954	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
dd7ab4af-e3ac-4944-8bee-b9dd0725064d	6099	63 mm (2 1/2") Pipe to 1/2" Female NPT Straight Quick Drop	Connectors	2 1/2"	63	75.23	t	2026-02-03 14:35:49.04291	2026-02-03 14:35:49.04291	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
29e1f036-8db0-4db4-b215-e3bb95dad716	6070	63 mm (2 1/2") Braided Metal Flex Hose (L=28") with ANSI Aluminum Flange - PREVOST	Flexible hoses	2 1/2"	63	1068.24	t	2026-02-03 14:35:49.046756	2026-02-03 14:35:49.046756	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
095a885f-c3ff-4277-a039-55b8b3f109fc	6062	63 mm (2 1/2") Pipe (L=19'): Gray Aluminum	Rigid Aluminum Pipe	2 1/2"	63	231.52	t	2026-02-03 14:35:49.051458	2026-02-03 14:35:49.051458	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
0de551f7-8e9e-4d96-8a33-f9b3b1a44042	6061	63 mm (2 1/2") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	2 1/2"	63	231.52	t	2026-02-03 14:35:49.057325	2026-02-03 14:35:49.057325	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
c76559eb-1578-4264-af67-3229464f14c7	6055	63 mm (2 1/2") Braided Metal Flex Hose (L=28")	Flexible hoses	2 1/2"	63	623.06	t	2026-02-03 14:35:49.063768	2026-02-03 14:35:49.063768	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
7cc6c885-ccfe-4834-9da8-3834fbcec65e	6052	63 mm (2 1/2") Pipe Quick Connect Ball Valve (Locking)	Valves	2 1/2"	63	502.61	t	2026-02-03 14:35:49.069359	2026-02-03 14:35:49.069359	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
d6e29b63-7b40-4810-bb9c-a8558905d9ed	6051	63 mm (2 1/2") Butterfly Valve (Pre-assembled)	Valves	2 1/2"	63	564.92	t	2026-02-03 14:35:49.073942	2026-02-03 14:35:49.073942	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
4eac3afd-1737-4c21-83bc-df79c03dc55f	6022	63 mm (2 1/2") Pipe Clip	Accessories	2 1/2"	63	9.40	t	2026-02-03 14:35:49.078713	2026-02-03 14:35:49.078713	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
9e15a59e-46a5-493b-accf-35b9cec8e411	6011	63 mm to 1/2" Female NPT Quick Drop	Connectors	1/2"	63	75.23	t	2026-02-03 14:35:49.083684	2026-02-03 14:35:49.083684	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8fe44b8d-4dbe-4385-86e1-ad537528c954	6009	63 mm (2 1/2") Equal Lateral Tee	Connectors	2 1/2"	63	290.76	t	2026-02-03 14:35:49.091842	2026-02-03 14:35:49.091842	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
1b4f1a48-d662-4c2a-97e4-062c8120cf41	6006	63 mm (2 1/2") End Cap	Connectors	2 1/2"	63	95.54	t	2026-02-03 14:35:49.096427	2026-02-03 14:35:49.096427	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
bb599850-595c-4d4f-98d8-17f9ec9efaff	6005	63 mm (2 1/2") Equal Tee	Connectors	2 1/2"	63	207.68	t	2026-02-03 14:35:49.100038	2026-02-03 14:35:49.100038	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
36ac6d00-46ac-4a38-8251-24d28c0dc17f	6004	63 mm (2 1/2") Equal 45° Elbow	Connectors	2 1/2"	63	186.92	t	2026-02-03 14:35:49.104569	2026-02-03 14:35:49.104569	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
4a622804-11de-47fa-b6e7-f00cce213bbd	6003	63 mm (2 1/2") Equal 90° Elbow	Connectors	2 1/2"	63	166.15	t	2026-02-03 14:35:49.10871	2026-02-03 14:35:49.10871	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
3fdcff2c-f280-4d62-b920-f3b0baf899c2	6002-T	2 1/2" Transair to 2 1/2" AIRpipe Pipe Transition	Connectors	2 1/2"	\N	279.02	t	2026-02-03 14:35:49.112472	2026-02-03 14:35:49.112472	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8a2262d1-b787-4e4b-9b6f-0d61e2660f64	6002	63 mm (2 1/2") Equal Union Connector	Connectors	2 1/2"	63	71.34	t	2026-02-03 14:35:49.116306	2026-02-03 14:35:49.116306	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
a6e53b8c-ebce-461a-aaa7-340958ff1ea5	6000	63 mm (2 1/2") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	2 1/2"	63	231.52	t	2026-02-03 14:35:49.120071	2026-02-03 14:35:49.120071	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
4cc9a538-a9ae-41ea-a139-9b9f632c5e47	5844	Tools 100 mm Jaw (Requires Master Jaw Head for Lugging Machine)	Tools	\N	100	376.14	t	2026-02-03 14:35:49.124219	2026-02-03 14:35:49.124219	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
6b9ffcb7-b453-43f1-a507-d56432c9ec13	5579	50 mm (2") ANSI Flange to 2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	2"	50	93.75	t	2026-02-03 14:35:49.128184	2026-02-03 14:35:49.128184	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
603a4c87-076b-4abf-8d24-3bca6acd8dcb	5570	50 mm (2") to 2" FNPT Stainless Steel Flange	Flange connectors	2"	50	136.41	t	2026-02-03 14:35:49.132559	2026-02-03 14:35:49.132559	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
65661066-28a2-4641-b99c-6ed71ac2b499	5552	50 mm (2") Pipe to 2" One-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	2"	50	233.90	t	2026-02-03 14:35:49.139091	2026-02-03 14:35:49.139091	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8721d5ae-90bf-4a3a-94fc-0c07c15e5bb8	5531	Aluminum Adapter: 2" Male to 2" Male NPT	Connectors	2"	\N	37.39	t	2026-02-03 14:35:49.143949	2026-02-03 14:35:49.143949	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
634d292b-edb3-44c5-a849-3ee32ada5fa9	5519	50 mm (2") to 2" Female NPT Adapter	Connectors	2"	50	102.14	t	2026-02-03 14:35:49.148917	2026-02-03 14:35:49.148917	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
24608b8e-8ba1-4f9e-a39a-05ce5904d8ac	5517	50 mm (2") to 2" Male NPT Adapter	Connectors	2"	50	102.14	t	2026-02-03 14:35:49.153614	2026-02-03 14:35:49.153614	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
ec3f0021-c653-461d-a370-f561d259c8ac	5515	50 mm (2") to 2" Male NPT Elbow	Connectors	2"	50	119.17	t	2026-02-03 14:35:49.158302	2026-02-03 14:35:49.158302	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
38e58752-f6f3-4ebc-804c-9bfc60ab9890	5513	50 mm (2") to 2" Female NPT Elbow	Connectors	2"	50	119.17	t	2026-02-03 14:35:49.161492	2026-02-03 14:35:49.161492	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8b69e67e-bd99-4f15-b47d-7fe7e0f89f66	5450	Aluminum Adapter: 2" Male NPT to 1 1/2" Female NPT	Connectors	2"	\N	32.43	t	2026-02-03 14:35:49.166618	2026-02-03 14:35:49.166618	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
66fa2eea-b07c-475d-bb5e-a3cd73a56431	5421	50 mm to 40 mm (2" to 1 1/2") Reducing Connector	Connectors	2"	50	102.14	t	2026-02-03 14:35:49.170788	2026-02-03 14:35:49.170788	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
31da0666-3072-4189-bc60-db8814060eea	5417	50 mm (2") to 1 1/2" Male NPT Adapter	Connectors	2"	50	102.14	t	2026-02-03 14:35:49.174971	2026-02-03 14:35:49.174971	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
b9fec30b-12d1-45ad-a6e0-92cadb7973ec	5407	50 mm to 40 mm (2" to 1 1/2") Reducing Tee	Connectors	2"	50	170.24	t	2026-02-03 14:35:49.178967	2026-02-03 14:35:49.178967	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
ab255fc7-bc93-45ac-a2b2-00be2844a7c1	5352	50 mm (2") Pipe to 2" Male NPT Ball Valve (Locking)	Valves	2"	50	231.30	t	2026-02-03 14:35:49.183583	2026-02-03 14:35:49.183583	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
e72a6960-9bec-4540-a81f-c2aa0a09608e	5221	50 mm to 25 mm (2" to 1") Reducing Connector	Connectors	2"	50	115.76	t	2026-02-03 14:35:49.188409	2026-02-03 14:35:49.188409	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
cf1fb828-df96-410a-b754-a50efaf1f9c0	5210	50 mm to 25 mm (2" to 1") Quick Drop	Connectors	2"	50	68.10	t	2026-02-03 14:35:49.194435	2026-02-03 14:35:49.194435	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
c2fc75ec-4130-4679-98bf-40bafa93d110	5207	50 mm to 25 mm (2" to 1") Reducing Tee	Connectors	2"	50	170.24	t	2026-02-03 14:35:49.198043	2026-02-03 14:35:49.198043	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
a24dbe42-c46d-4b88-8aed-d90ae5425cec	5199	50 mm (2") Pipe to 3/4" Female NPT Straight Quick Drop	Connectors	2"	50	58.86	t	2026-02-03 14:35:49.203311	2026-02-03 14:35:49.203311	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
74de0679-2dc1-4c86-a3ac-011798394b14	5155	50 mm (2") 30° Rubber Flex Hose (L=58"): Blue	Flexible hoses	2"	50	476.67	t	2026-02-03 14:35:49.208658	2026-02-03 14:35:49.208658	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
da02ae52-3339-40ef-bbef-e1f529955498	5122	50 mm (2") Metal Pipe Hanger	Accessories	2"	50	11.92	t	2026-02-03 14:35:49.21285	2026-02-03 14:35:49.21285	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
3baf2066-6470-480e-84d6-7ef5da60b318	5111	50 mm to 3/4" Female NPT Quick Drop	Connectors	3/4"	50	68.10	t	2026-02-03 14:35:49.216792	2026-02-03 14:35:49.216792	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
b6198540-0ab2-4b6f-aa88-1c7020edaa6f	5110	50 mm to 20 mm (2" to 3/4") Quick Drop	Connectors	2"	50	66.11	t	2026-02-03 14:35:49.224113	2026-02-03 14:35:49.224113	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
deabecf6-1db3-4b4b-8e78-1f37ca31008f	5099	50 mm (2") Pipe to 1/2" Female NPT Straight Quick Drop	Connectors	2"	50	58.86	t	2026-02-03 14:35:49.228195	2026-02-03 14:35:49.228195	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
795d2f79-ddf1-464d-a220-e11f64042bef	5073	2" NPT Double Female Nickel Plated Locking Ball Valve	Valves	2"	\N	221.32	t	2026-02-03 14:35:49.231978	2026-02-03 14:35:49.231978	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
69051ad9-44b2-4147-8dea-d5ff4e6d1b5f	5062	50 mm (2") Pipe (L=19'): Gray Aluminum	Rigid Aluminum Pipe	2"	50	187.27	t	2026-02-03 14:35:49.236439	2026-02-03 14:35:49.236439	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f987722d-367c-4f88-a09d-55c48010721f	5061	50 mm (2") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	2"	50	187.27	t	2026-02-03 14:35:49.240842	2026-02-03 14:35:49.240842	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8918718f-f51a-47a5-8e52-5d4fa21565cf	5055	50 mm (2") Rubber Flex Hose (L=25"): Blue	Flexible hoses	2"	50	408.57	t	2026-02-03 14:35:49.244912	2026-02-03 14:35:49.244912	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
dec64edb-c6d6-4511-b467-42698275e64d	5052	50 mm (2") Pipe Quick Connect Ball Valve (Locking)	Valves	2"	50	243.20	t	2026-02-03 14:35:49.248885	2026-02-03 14:35:49.248885	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
a3a5cdff-6287-46ff-ad98-125b7e7dd26d	5050	Aluminum Adapter: 2" Male NPT to 1" Female NPT	Connectors	2"	\N	40.53	t	2026-02-03 14:35:49.252953	2026-02-03 14:35:49.252953	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f5aaf21f-44e1-430a-b5fd-8db412a87556	5022	50 mm (2") Pipe Clip	Accessories	2"	50	5.95	t	2026-02-03 14:35:49.257174	2026-02-03 14:35:49.257174	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
b5a5a4e5-e772-43b1-966e-0bae68939c97	5011	50 mm to 1/2" Female NPT Quick Drop	Connectors	1/2"	50	68.10	t	2026-02-03 14:35:49.26148	2026-02-03 14:35:49.26148	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
2017a032-2fa3-4f6f-a0a7-d1a853d50b64	5006	50 mm (2") End Cap	Connectors	2"	50	65.55	t	2026-02-03 14:35:49.265408	2026-02-03 14:35:49.265408	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
18e81e68-c851-493e-bb84-f3dfa4ad7419	5005	50 mm (2") Equal Tee	Connectors	2"	50	123.04	t	2026-02-03 14:35:49.269234	2026-02-03 14:35:49.269234	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
9d1b0716-7107-42d5-a8d5-ad7dfcafaaa7	5004	50 mm (2") Equal 45° Elbow	Connectors	2"	50	104.87	t	2026-02-03 14:35:49.27355	2026-02-03 14:35:49.27355	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
d62e306c-ef51-45de-b9ed-f909facd6afa	5003	50 mm (2") Equal 90° Elbow	Connectors	2"	50	96.19	t	2026-02-03 14:35:49.276972	2026-02-03 14:35:49.276972	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
27c24673-29ce-4030-a2bc-eaa175355a02	5002	50 mm (2") Equal Union Connector	Connectors	2"	50	51.08	t	2026-02-03 14:35:49.280701	2026-02-03 14:35:49.280701	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
9ce96485-8122-4dd6-9ced-93a1dfe83460	5000	50 mm (2") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	2"	50	187.27	t	2026-02-03 14:35:49.284984	2026-02-03 14:35:49.284984	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
23551d10-bdd0-4ba3-a0ca-d0d24a45e2f9	4950	Aluminum Adapter: 1 1/2" Male NPT to 1" Female NPT	Connectors	1 1/2"	\N	34.05	t	2026-02-03 14:35:49.289151	2026-02-03 14:35:49.289151	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
a5fdf752-6610-4e9f-9d87-dd31bb29039e	4844	Tools 80 mm Jaw (Requires Master Jaw Head for Lugging Machine)	Tools	\N	80	376.14	t	2026-02-03 14:35:49.292932	2026-02-03 14:35:49.292932	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8e229e2c-e629-455a-af84-6550e398d4fe	4517	40 mm (1 1/2") to 2" Male NPT Adapter	Connectors	1 1/2"	40	142.35	t	2026-02-03 14:35:49.29796	2026-02-03 14:35:49.29796	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
9fbfbe91-d3ea-4f20-ae3f-b583e1f09df4	4479	40 mm (1 1/2") ANSI Flange to 1 1/2" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	1 1/2"	40	62.26	t	2026-02-03 14:35:49.302085	2026-02-03 14:35:49.302085	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
b295c7be-08ea-4e21-87bd-7d20443101cb	4470	40 mm (1 1/2") to 1 1/2" FNPT Stainless Steel Flange	Flange connectors	1 1/2"	40	119.65	t	2026-02-03 14:35:49.30633	2026-02-03 14:35:49.30633	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
9d84da82-3145-4bc0-98a6-fe1a238a436f	4452	40 mm (1 1/2") Pipe to 1 1/2" One-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	1 1/2"	40	162.13	t	2026-02-03 14:35:49.312845	2026-02-03 14:35:49.312845	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
582f382e-379d-4ab6-b24f-12beb1571b12	4431	Aluminum Adapter: 1 1/2" Male NPT to 1 1/2" Male NPT	Connectors	1 1/2"	\N	29.94	t	2026-02-03 14:35:49.320378	2026-02-03 14:35:49.320378	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
1ae75483-0804-491c-85e6-bd4807dbb3f1	4419	40 mm (1 1/2") to 1 1/2" Female NPT Adapter	Connectors	1 1/2"	40	102.14	t	2026-02-03 14:35:49.32439	2026-02-03 14:35:49.32439	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
7999fd1f-3cd2-46c7-89a3-0141ee1aaf89	4417	40 mm (1 1/2") to 1 1/2" Male NPT Adapter	Connectors	1 1/2"	40	68.10	t	2026-02-03 14:35:49.328209	2026-02-03 14:35:49.328209	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
4544279c-2681-47e0-8de6-0032c404e3a3	4415	40 mm (1 1/2") to 1 1/2" Male NPT Elbow	Connectors	1 1/2"	40	85.13	t	2026-02-03 14:35:49.33213	2026-02-03 14:35:49.33213	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
894f9bf0-5bdc-4d84-93ac-9e282347a76a	4413	40 mm (1 1/2") to 1 1/2" Female NPT Elbow	Connectors	1 1/2"	40	85.13	t	2026-02-03 14:35:49.336156	2026-02-03 14:35:49.336156	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
238cc55c-cc3a-4165-888a-148930baf85e	4352	40 mm (1 1/2") Pipe to 1 1/2" Male NPT Ball Valve (Locking)	Valves	1 1/2"	40	177.70	t	2026-02-03 14:35:49.340252	2026-02-03 14:35:49.340252	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
016622f2-da44-4427-a4e9-16938d749926	4317	40 mm (1 1/2") to 1 1/4" Male NPT Adapter	Connectors	1 1/2"	40	68.10	t	2026-02-03 14:35:49.344645	2026-02-03 14:35:49.344645	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
dde88796-dc9b-4cc8-8376-a223221eacf3	4284	1/4" Male NPT Automotive Nipple	Tools	1/4"	\N	8.11	t	2026-02-03 14:35:49.348441	2026-02-03 14:35:49.348441	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
d94b248a-d0f4-4e17-a323-589bc2b1d485	4221	40 mm to 25 mm (1 1/2" to 1") Reducing Connector	Connectors	1 1/2"	40	68.10	t	2026-02-03 14:35:49.352576	2026-02-03 14:35:49.352576	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
c95c0e19-82fb-4d69-9b3b-76e623e125c1	4217	40 mm (1 1/2") to 1" Male NPT Adapter	Connectors	1 1/2"	40	102.14	t	2026-02-03 14:35:49.356725	2026-02-03 14:35:49.356725	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
9031b068-0d5e-44c5-967c-ced2ec79de58	4210	40 mm to 25 mm (1 1/2" to 1") Quick Drop	Connectors	1 1/2"	40	54.48	t	2026-02-03 14:35:49.360281	2026-02-03 14:35:49.360281	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
2c450f07-84b3-4892-b27d-0b47f545dbeb	4207	40 mm to 25 mm (1 1/2" to 1") Reducing Tee	Connectors	1 1/2"	40	129.38	t	2026-02-03 14:35:49.364816	2026-02-03 14:35:49.364816	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
a3da7f1e-31df-4995-a46d-6cc8d4a75e60	4184	1/4" Male NPT Industrial (ISO B) Nipple	Tools	1/4"	\N	8.11	t	2026-02-03 14:35:49.368679	2026-02-03 14:35:49.368679	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
396c787a-b330-45ba-873a-f4d2d7e31cee	4155	40 mm (1 1/2") 30° Rubber Flex Hose (L=53"): Blue	Flexible hoses	1 1/2"	40	408.57	t	2026-02-03 14:35:49.373393	2026-02-03 14:35:49.373393	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
096e5a70-be76-4277-86f2-cfed4b77f69b	4122	40 mm (1 1/2") Metal Pipe Hanger	Accessories	1 1/2"	40	10.22	t	2026-02-03 14:35:49.377127	2026-02-03 14:35:49.377127	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
ce8591f8-7424-47c2-bdad-bc0d427de0d4	4111	40 mm to 3/4" Female NPT Quick Drop	Connectors	3/4"	40	61.29	t	2026-02-03 14:35:49.381371	2026-02-03 14:35:49.381371	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
7ce36ce0-ad22-49fa-bef6-f7945d432587	4110	40 mm to 20 mm (1 1/2" to 3/4") Quick Drop	Connectors	1 1/2"	40	51.08	t	2026-02-03 14:35:49.385065	2026-02-03 14:35:49.385065	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
6638f819-28f2-45f5-b9f2-998d1391f4c4	4073	1 1/2" NPT Double Female Nickel Plated Locking Ball Valve	Valves	1 1/2"	\N	163.43	t	2026-02-03 14:35:49.388819	2026-02-03 14:35:49.388819	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
b3070d3d-521d-4f59-8fcf-e9da3561c3db	4062	40 mm (1 1/2") Pipe (L=19'): Gray Aluminum	Rigid Aluminum Pipe	1 1/2"	40	136.19	t	2026-02-03 14:35:49.393176	2026-02-03 14:35:49.393176	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
a44a2ca5-a9db-4e88-9fa3-7b8d9e6ecdd2	4061	40 mm (1 1/2") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	1 1/2"	40	136.19	t	2026-02-03 14:35:49.39684	2026-02-03 14:35:49.39684	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
5645eea1-8395-49d2-a6a1-09358531f164	4055	40 mm (1 1/2") Rubber Flex Hose (L=25"): Blue	Flexible hoses	1 1/2"	40	255.10	t	2026-02-03 14:35:49.401266	2026-02-03 14:35:49.401266	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
e17281aa-f56c-46d5-a747-7ba7e064136c	4052	40 mm (1 1/2") Pipe Quick Connect Ball Valve (Locking)	Valves	1 1/2"	40	162.13	t	2026-02-03 14:35:49.405832	2026-02-03 14:35:49.405832	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
c89fee4c-ce00-4733-aabf-38101b08690f	4022	40 mm (1 1/2") Pipe Clip	Accessories	1 1/2"	40	5.11	t	2026-02-03 14:35:49.410604	2026-02-03 14:35:49.410604	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
0bdb1aa1-7204-4059-805a-cb4d07d88030	4011	40 mm to 1/2" Female NPT Quick Drop	Connectors	1/2"	40	61.29	t	2026-02-03 14:35:49.414004	2026-02-03 14:35:49.414004	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
bf2c175f-4015-493c-a227-79e9f65b2d2d	4006	40 mm (1 1/2") End Cap	Connectors	1 1/2"	40	54.48	t	2026-02-03 14:35:49.420173	2026-02-03 14:35:49.420173	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
6541df72-e5f0-495b-b39c-9d33aad17024	4005	40 mm (1 1/2") Equal Tee	Connectors	1 1/2"	40	102.40	t	2026-02-03 14:35:49.42357	2026-02-03 14:35:49.42357	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
b4db697f-036d-4883-bd27-4b78d3ae4791	4004	40 mm (1 1/2") Equal 45° Elbow	Connectors	1 1/2"	40	88.52	t	2026-02-03 14:35:49.429079	2026-02-03 14:35:49.429079	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
9063d651-9954-478b-a3c8-a3f9b5d2b70c	4003	40 mm (1 1/2") Equal 90° Elbow	Connectors	1 1/2"	40	78.32	t	2026-02-03 14:35:49.433342	2026-02-03 14:35:49.433342	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
766b7065-4c27-405a-abbd-4614d4ed8d45	4002	40 mm (1 1/2") Equal Union Connector	Connectors	1 1/2"	40	40.86	t	2026-02-03 14:35:49.437327	2026-02-03 14:35:49.437327	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
0aee674c-8730-467e-ac7e-9cf261ca31d2	4000	40 mm (1 1/2") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	1 1/2"	40	136.19	t	2026-02-03 14:35:49.441073	2026-02-03 14:35:49.441073	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
fb397497-c2e6-4bae-b4cf-6ce8af8bcba8	2844	Tools Portable Lugging Machine Only (No Jaw Sets)	Tools	\N	\N	6160.99	t	2026-02-03 14:35:49.445686	2026-02-03 14:35:49.445686	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
7a476596-5042-4673-8c97-cfe27060f4b2	2552	25 mm (1") Pipe to 1/2" Angled 2-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	1"	25	140.08	t	2026-02-03 14:35:49.450969	2026-02-03 14:35:49.450969	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
4383210e-38d2-40a2-ab85-bfaf9b1163bc	2452	25 mm (1") Pipe to 1/2" One-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	1"	25	140.08	t	2026-02-03 14:35:49.455455	2026-02-03 14:35:49.455455	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
5dd2e9b9-2125-4344-8fea-4a66dc94d7ba	2352	25 mm (1") Pipe to 1" Male NPT Ball Valve (Locking)	Valves	1"	25	127.58	t	2026-02-03 14:35:49.45926	2026-02-03 14:35:49.45926	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
c6dd4ac6-3cd9-4ae8-8a22-b2335689f0a7	2279	25 mm (1") ANSI Flange to 1" Female NPT (Cast Iron) (Bolts and Gasket Included)	Flange connectors	1"	25	28.72	t	2026-02-03 14:35:49.463104	2026-02-03 14:35:49.463104	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
dc1b0333-b5a7-4841-b0c7-0abb83eeb339	2270	25 mm (1") to 1" FNPT Stainless Steel Flange	Flange connectors	1"	25	69.41	t	2026-02-03 14:35:49.466586	2026-02-03 14:35:49.466586	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
0b895740-ee69-4941-918e-d78d8f4f53c2	2252	25 mm (1") Pipe to 1" One-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	1"	25	127.58	t	2026-02-03 14:35:49.477074	2026-02-03 14:35:49.477074	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
58b6b6c9-5cf6-4999-a2ea-f0c377cdb8f2	2231	Aluminum Adapter: 1" Male NPT to 1" Male NPT	Connectors	1"	\N	22.43	t	2026-02-03 14:35:49.483062	2026-02-03 14:35:49.483062	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
355627fc-3c6e-479c-b517-a789811ee176	2219	25 mm (1") to 1" Female NPT Adapter	Connectors	1"	25	51.08	t	2026-02-03 14:35:49.490449	2026-02-03 14:35:49.490449	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
1a94d044-bfb2-44ac-a23a-0c3fde88aed0	2217	25 mm (1") to 1" Male NPT Adapter	Connectors	1"	25	40.86	t	2026-02-03 14:35:49.494074	2026-02-03 14:35:49.494074	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f6e6810a-384d-4d18-97cb-71c64bef6465	2215	25 mm (1") to 1" Male NPT Elbow	Connectors	1"	25	51.08	t	2026-02-03 14:35:49.498951	2026-02-03 14:35:49.498951	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
bd45ae24-b7ec-4dc8-ad2e-12822a575db0	2213	25 mm (1") to 1" Female NPT Elbow	Connectors	1"	25	51.08	t	2026-02-03 14:35:49.502879	2026-02-03 14:35:49.502879	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
d8d02e96-add2-40c6-8b8c-a5f988abdb61	2210	25 mm to 25 mm (1" to 1") Quick Drop	Connectors	1"	25	40.86	t	2026-02-03 14:35:49.508393	2026-02-03 14:35:49.508393	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
145ba4ce-3df8-4212-8375-c4ed0bde8bc6	2152	25 mm (1") Pipe to 1/2" Two-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	1"	25	182.88	t	2026-02-03 14:35:49.513184	2026-02-03 14:35:49.513184	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
11ffeb1a-a758-4332-9b4c-f010787e2a04	2123	25 mm Non-valved Angled One-Port Female Wall Bracket	Valves	\N	25	76.60	t	2026-02-03 14:35:49.517142	2026-02-03 14:35:49.517142	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
fff43e2f-fdbe-4375-b5d0-c79ec698a6f6	2121	25 mm to 20 mm (1" to 3/4") Reducing Connector	Connectors	1"	25	45.12	t	2026-02-03 14:35:49.52147	2026-02-03 14:35:49.52147	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
9b22732c-2600-4a1e-aaab-78fc85dcde17	2117	25 mm (1") to 3/4" Male NPT Adapter	Connectors	1"	25	40.86	t	2026-02-03 14:35:49.528555	2026-02-03 14:35:49.528555	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
a09835e1-e7d4-4dce-9e69-20fd3258f9df	2110	25 mm to 20 mm (1" to 3/4") Quick Drop	Connectors	1"	25	37.46	t	2026-02-03 14:35:49.53293	2026-02-03 14:35:49.53293	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
efab1c94-9826-4b81-bef8-eedcfdbc54e4	2107	25 mm to 20 mm (1" to 3/4") Reducing Tee	Connectors	1"	25	88.52	t	2026-02-03 14:35:49.539093	2026-02-03 14:35:49.539093	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
a95096db-810b-4bd6-9c96-c92c10459e58	2073	1" NPT Double Female Nickel Plated Locking Ball Valve	Valves	1"	\N	61.29	t	2026-02-03 14:35:49.543204	2026-02-03 14:35:49.543204	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f8480286-b97f-4071-9ac3-6d5fefc76689	2062	25 mm (1") Pipe (L=19'): Gray Aluminum	Rigid Aluminum Pipe	1"	25	85.13	t	2026-02-03 14:35:49.548469	2026-02-03 14:35:49.548469	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
1028d0c3-657c-488c-9583-14160104276c	2061	25 mm (1") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	1"	25	85.13	t	2026-02-03 14:35:49.552997	2026-02-03 14:35:49.552997	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
399fa17b-e853-4554-8274-921155ff75e1	2055	25 mm (1") Rubber Flex Hose (L=43"): Blue	Flexible hoses	1"	25	204.29	t	2026-02-03 14:35:49.558331	2026-02-03 14:35:49.558331	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
d4fd6078-f822-46da-8adc-16b8f5356b80	2052	25 mm (1") Quick Connect Locking Valve	Valves	1"	25	151.99	t	2026-02-03 14:35:49.562865	2026-02-03 14:35:49.562865	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
6c2d15eb-8b21-42bc-b2cf-8f665749efb9	2023	25 mm Non-valved Angled Two-Port Female Wall Bracket	Valves	\N	25	91.93	t	2026-02-03 14:35:49.567309	2026-02-03 14:35:49.567309	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
89158cf9-90d2-4bdd-a5d1-17ac73d87c40	2022	25 mm (1") Pipe Clip	Accessories	1"	25	3.75	t	2026-02-03 14:35:49.57294	2026-02-03 14:35:49.57294	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8db384af-0a46-4a18-a79a-0a3d01f09ceb	2019	25 mm (1") to 1/2" Female NPT Adapter	Connectors	1"	25	61.29	t	2026-02-03 14:35:49.577609	2026-02-03 14:35:49.577609	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
526d1fde-5047-4f48-852c-0b63eda765ec	2017	25 mm (1") to 1/2" Male NPT Adapter	Connectors	1"	25	40.86	t	2026-02-03 14:35:49.585533	2026-02-03 14:35:49.585533	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
02aa3f20-57ec-4531-ad5b-762a5328b0de	2015	25 mm (1") to 1/2" Male NPT Elbow	Connectors	1"	25	51.08	t	2026-02-03 14:35:49.591129	2026-02-03 14:35:49.591129	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
4840a34c-f7de-4bde-af23-b7ece88f01e1	2013	25 mm (1") to 1/2" Female NPT Elbow	Connectors	1"	25	51.08	t	2026-02-03 14:35:49.595747	2026-02-03 14:35:49.595747	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
a351f3b0-5fcc-4700-adcb-f07c70c241ce	2011	25 mm (1") to 1/2" Female NPT Quick Drop	Connectors	1"	25	34.05	t	2026-02-03 14:35:49.602556	2026-02-03 14:35:49.602556	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
ced8917f-7a73-4465-9fe7-5ecb69f1d5ed	2006	25 mm (1") End Cap	Connectors	1"	25	34.05	t	2026-02-03 14:35:49.607823	2026-02-03 14:35:49.607823	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f8127ea1-2a48-48dd-a9a4-a8d6264fb173	2005	25 mm (1") Equal Tee	Connectors	1"	25	56.18	t	2026-02-03 14:35:49.617744	2026-02-03 14:35:49.617744	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
81ff3bf6-6bd2-4359-b79e-7fecbac2055a	2004	25 mm (1") Equal 45° Elbow	Connectors	1"	25	39.50	t	2026-02-03 14:35:49.623194	2026-02-03 14:35:49.623194	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
eb388431-270b-44a3-b564-358cec0beb8e	2003	25 mm (1") Equal 90° Elbow	Connectors	1"	25	37.46	t	2026-02-03 14:35:49.628623	2026-02-03 14:35:49.628623	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8df2d329-8bc2-4bd7-bec3-a3f201e97ef6	2002	25 mm (1") Equal Union Connector	Connectors	1"	25	27.24	t	2026-02-03 14:35:49.634307	2026-02-03 14:35:49.634307	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
7373df77-609f-407f-a8a4-05053e683146	2000	25 mm (1") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	1"	25	85.13	t	2026-02-03 14:35:49.639457	2026-02-03 14:35:49.639457	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
7b8cac35-ca4e-4278-a9e3-9458414e4dc1	1844	Tools Jaw Kit (Includes Master Jaw Head and All Jaw Sets)	Tools	\N	\N	1945.57	t	2026-02-03 14:35:49.64459	2026-02-03 14:35:49.64459	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
2f68edea-10f1-4303-98dd-f724b780de52	1552	20 mm (3/4") Pipe to 1/2" Angled 2-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	3/4"	20	132.26	t	2026-02-03 14:35:49.650142	2026-02-03 14:35:49.650142	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
44c7f2f2-7a7d-4890-9447-483bd54ff27d	1484	1/4" Universal quick coupler (ISO 6150B / Automotive) to 1/2" Male NPT	Accessories	1/4"	\N	25.94	t	2026-02-03 14:35:49.654046	2026-02-03 14:35:49.654046	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
63a4cf8a-f146-4a6e-8b0b-19437ab700e5	1352	20 mm (3/4") Pipe to 3/4" Male NPT Ball Valve (Locking)	Valves	3/4"	20	106.32	t	2026-02-03 14:35:49.659297	2026-02-03 14:35:49.659297	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
c34fa64f-a95b-43e5-95e7-21e80d42f389	1273	3/4" NPT Male to Female Nickel Plated Locking Ball Valve	Valves	3/4"	\N	34.05	t	2026-02-03 14:35:49.662554	2026-02-03 14:35:49.662554	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
3c6a116f-8e59-4dc7-94f5-16b8ba53e38a	1252	20 mm (3/4") Pipe to 1/2" One-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	3/4"	20	106.32	t	2026-02-03 14:35:49.666786	2026-02-03 14:35:49.666786	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
b80e8423-6da3-438c-be04-40b9ced2963b	1173	3/4" NPT Male Nickel Plated Locking Ball Valve	Valves	3/4"	\N	34.05	t	2026-02-03 14:35:49.670955	2026-02-03 14:35:49.670955	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
53d667f2-d923-42db-ba77-45d0ae2f26e4	1152	20 mm (3/4") Pipe to 1/2" Two-Port Female NPT Wall Bracket (With Locking Ball Valve)	Valves	3/4"	20	133.58	t	2026-02-03 14:35:49.674823	2026-02-03 14:35:49.674823	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
058fe2a4-3745-49ec-953a-3215ca141980	1131	Aluminum Adapter: 3/4" Male NPT to 3/4" Male NPT	Connectors	3/4"	\N	22.43	t	2026-02-03 14:35:49.679195	2026-02-03 14:35:49.679195	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
68923e2d-657d-4bd2-9d07-575ee719760a	1123	20 mm Non-valved Angled One-Port Female Wall Bracket	Valves	\N	20	61.29	t	2026-02-03 14:35:49.682963	2026-02-03 14:35:49.682963	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
427a4115-37a5-4d39-9b95-6fe785cf7907	1119	20 mm (3/4") to 3/4" Female NPT Adapter	Connectors	3/4"	20	37.46	t	2026-02-03 14:35:49.686595	2026-02-03 14:35:49.686595	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
34b96045-ee49-4d2b-895d-63d8bee928e7	1117	20 mm (3/4") to 3/4" Male NPT Adapter	Connectors	3/4"	20	44.27	t	2026-02-03 14:35:49.690437	2026-02-03 14:35:49.690437	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
52271566-b82e-4fb5-a558-e0773f5ee9f3	1115	20 mm (3/4") to 3/4" Male NPT Elbow	Connectors	3/4"	20	44.27	t	2026-02-03 14:35:49.694841	2026-02-03 14:35:49.694841	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
e45c5a32-7b68-445a-a085-e9c6f3832116	1113	20 mm (3/4") to 3/4" Female NPT Elbow	Connectors	3/4"	20	40.86	t	2026-02-03 14:35:49.699105	2026-02-03 14:35:49.699105	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
be3b6987-f45b-4663-9981-cdede47c38af	1073	1/2" NPT Male Nickel Plated Locking Ball Valve	Valves	1/2"	\N	27.24	t	2026-02-03 14:35:49.70679	2026-02-03 14:35:49.70679	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
e99f8454-d19a-4b77-b144-04a4a694c082	1062	20 mm (3/4") Pipe (L=19'): Gray Aluminum	Rigid Aluminum Pipe	3/4"	20	68.10	t	2026-02-03 14:35:49.71222	2026-02-03 14:35:49.71222	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
52fe6bc2-1a56-4417-a9f3-52dd06c53eca	1061	20 mm (3/4") Pipe (L=19'): Green Aluminum	Rigid Aluminum Pipe	3/4"	20	68.10	t	2026-02-03 14:35:49.720763	2026-02-03 14:35:49.720763	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
98bc3d35-b49b-4b3c-ad6e-7a8bae2c4671	1055	20 mm (3/4") Rubber Flex Hose (L=43"): Blue	Flexible hoses	3/4"	20	204.29	t	2026-02-03 14:35:49.725553	2026-02-03 14:35:49.725553	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
d7f0fdfd-962b-4eba-9f30-ee218943300f	1052	20 mm (3/4") Quick Connect Locking Valve	Valves	3/4"	20	107.25	t	2026-02-03 14:35:49.728872	2026-02-03 14:35:49.728872	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
aa038b93-a779-4d60-aff8-5468745afe05	1023	20 mm Non-valved Angled Two-Port Female Wall Bracket	Valves	\N	20	67.42	t	2026-02-03 14:35:49.732339	2026-02-03 14:35:49.732339	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
9c459fb3-004d-4e81-86c2-869ee3483ac7	1022	20 mm (3/4") Pipe Clip	Accessories	3/4"	20	3.41	t	2026-02-03 14:35:49.735953	2026-02-03 14:35:49.735953	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
e0464d84-acec-44f1-ab64-ed074957222d	1019	20 mm (3/4") to 1/2" Female NPT Adapter	Connectors	3/4"	20	37.46	t	2026-02-03 14:35:49.74199	2026-02-03 14:35:49.74199	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
f7c915fc-990f-4258-949b-70f79856efa8	1017	20 mm (3/4") to 1/2" Male NPT Adapter	Connectors	3/4"	20	37.46	t	2026-02-03 14:35:49.746386	2026-02-03 14:35:49.746386	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
d90c1210-b58f-48c0-939d-1df5832a6d42	1015	20 mm (3/4") to 1/2" Male NPT Elbow	Connectors	3/4"	20	44.27	t	2026-02-03 14:35:49.750229	2026-02-03 14:35:49.750229	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
14b34e62-53b6-454a-b73a-d6dcd49aa7d0	1013	20 mm (3/4") to 1/2" Female NPT Elbow	Connectors	3/4"	20	44.27	t	2026-02-03 14:35:49.754078	2026-02-03 14:35:49.754078	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
6c1f2414-3d33-4052-81b2-26ac4dd4326f	1006	20 mm (3/4") End Cap	Connectors	3/4"	20	44.27	t	2026-02-03 14:35:49.757708	2026-02-03 14:35:49.757708	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
d0319a7b-9072-4a6a-b099-aaf43d9f914a	1005	20 mm (3/4") Equal Tee	Connectors	3/4"	20	41.71	t	2026-02-03 14:35:49.762096	2026-02-03 14:35:49.762096	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
9ea61426-86cf-42fa-9f7b-e47e8f62db23	1004	20 mm (3/4") Equal 45° Elbow	Connectors	3/4"	20	44.27	t	2026-02-03 14:35:49.766558	2026-02-03 14:35:49.766558	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
afc78c5a-5442-49d6-955c-1e577dd4a2ea	1003	20 mm (3/4") Equal 90° Elbow	Connectors	3/4"	20	30.65	t	2026-02-03 14:35:49.770713	2026-02-03 14:35:49.770713	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
fc7401d8-883f-4ae6-8f7d-6666bc4d4c46	1002	20 mm (3/4") Equal Union Connector	Connectors	3/4"	20	20.43	t	2026-02-03 14:35:49.774125	2026-02-03 14:35:49.774125	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
7332273c-3c0b-41c1-ac2a-dc6c0bc62f44	1000	20 mm (3/4") Pipe (L=19'): Blue Aluminum	Rigid Aluminum Pipe	3/4"	20	68.10	t	2026-02-03 14:35:49.778039	2026-02-03 14:35:49.778039	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
e2eab588-cb5b-4978-bc9c-3ca248ce6cd9	0973	Tools Manual Water Drain Valve (Locking)	Tools	\N	\N	324.26	t	2026-02-03 14:35:49.782366	2026-02-03 14:35:49.782366	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
39f63f66-9949-4415-b2e1-369b6f889cdb	3884	1/4" Universal Quick Coupler Body (ISO 6150B & Automotive) to 1/4" Female NPT	Accessories	1/4"	\N	32.60	t	2026-02-03 14:35:49.787081	2026-02-03 14:35:49.787081	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
0a4933d0-3946-4035-a58f-369fe5c0559e	0971	150 mm (6") to 125 mm (5" Flange size) Reducing Alum. Flange	Flange connectors	6"	150	498.46	t	2026-02-03 14:35:49.790979	2026-02-03 14:35:49.790979	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
d8da60b2-e0d5-4d72-a3cb-5595e107070c	0883	Two 1/2" Female NPT Inlets to Five Port 3/8" Female NPT Manifold	Accessories	1/2"	\N	113.49	t	2026-02-03 14:35:49.79413	2026-02-03 14:35:49.79413	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
0a4c4f7a-df9b-4446-ae5f-3ff047dd1d8d	0873	Tools Electronic Water Drain Valve (Locking)	Tools	\N	\N	629.07	t	2026-02-03 14:35:49.798013	2026-02-03 14:35:49.798013	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
e05574c8-4713-4d21-8008-ac024dc95e91	0871	100 mm (4") to 125 mm (5" Flange size) Reducing Alum. Flange	Flange connectors	4"	100	420.24	t	2026-02-03 14:35:49.801097	2026-02-03 14:35:49.801097	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
55607739-bb60-415c-9fb0-e90dac363c96	0844	Tools Portable Lugging Machine for 63	Tools	\N	\N	7782.30	t	2026-02-03 14:35:49.805002	2026-02-03 14:35:49.805002	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
601b2ef9-b438-4ef0-9e2e-49d9f6a466a5	0843	22 mm Hole Saw Bit for 40 mm (1 1/2") Quick Drops	Accessories	1 1/2"	22	64.85	t	2026-02-03 14:35:49.80883	2026-02-03 14:35:49.80883	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
bb8aac9a-8c90-4db1-b1a4-94d1e7e8c66f	0783	1/2" Male NPT to Four Port 1/2" Female NPT Manifold	Accessories	1/2"	\N	81.07	t	2026-02-03 14:35:49.812498	2026-02-03 14:35:49.812498	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
4d3411b8-c5d0-4496-8884-2b8b07a7e55f	0771	80 mm (3") to 125 mm (5" Flange size) Reducing Alum. Flange	Flange connectors	3"	80	408.57	t	2026-02-03 14:35:49.816417	2026-02-03 14:35:49.816417	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
0716d419-e7bb-4346-98ec-f52f9cfef994	0743	16 mm Hole Saw Bit for 25 mm (1") Quick Drops	Accessories	1"	16	64.85	t	2026-02-03 14:35:49.820207	2026-02-03 14:35:49.820207	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
3e8cab23-d76a-4460-9a38-41eed186ac29	0643	Drill Arbor & Pilot Bit for 32 mm - 152 mm Hole Saw Bits	Tools	\N	32	81.07	t	2026-02-03 14:35:49.826104	2026-02-03 14:35:49.826104	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8ebec600-845d-4187-840a-5b7cc8ce0321	0543	51 mm Hole Saw Bit for 150 mm to 200 mm (4" to 8") Pipe	Tools	4"	51	81.07	t	2026-02-03 14:35:49.830026	2026-02-03 14:35:49.830026	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
7cce0eed-a64f-4c7f-b194-38276cb9e3ea	0443	38 mm Hole Saw Bit for 100 mm to 200 mm (4" to 8") Pipe	Tools	4"	38	81.07	t	2026-02-03 14:35:49.833831	2026-02-03 14:35:49.833831	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
89f2e8d4-42cc-466c-a3ac-895938075baa	0383	1/2" Male NPT to Three Port 1/2" Female NPT Manifold	Accessories	1/2"	\N	61.61	t	2026-02-03 14:35:49.838024	2026-02-03 14:35:49.838024	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
34f2d1a8-05db-4f19-9d11-09397ea32337	0344	63 mm (2 1/2") - 200 mm (8") Electric Pipe Cutter	Tools	2 1/2"	63	6791.82	t	2026-02-03 14:35:49.841861	2026-02-03 14:35:49.841861	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
e7f311b5-074a-4aeb-8991-804307e93105	0343	25 mm Hole Saw Bit for 63 mm to 200 mm (2 1/2" to 8") Pipe	Tools	2 1/2"	25	64.85	t	2026-02-03 14:35:49.847118	2026-02-03 14:35:49.847118	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
e376562b-aec9-4b6c-8a8c-7c5141326ee2	0340	Pipe cutter blade for PN 0140	Tools	\N	\N	50.49	t	2026-02-03 14:35:49.851038	2026-02-03 14:35:49.851038	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
7438bef7-9442-4246-9db1-75efaba60e87	0283	1/2" Male NPT to Two Port 1/2" Female NPT Manifold	Accessories	1/2"	\N	55.12	t	2026-02-03 14:35:49.854963	2026-02-03 14:35:49.854963	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
8706e92e-4344-41af-832b-9237175196d9	0273	1/2" NPT Male to Female Nickel Plated Locking Ball Valve	Valves	1/2"	\N	32.43	t	2026-02-03 14:35:49.859561	2026-02-03 14:35:49.859561	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
d04bc949-8744-4959-9228-90c9babc5ccc	0243	Drill Arbor & Pilot Bit for 14 mm - 30 mm Hole Saw Bits	Tools	\N	14	64.85	t	2026-02-03 14:35:49.86317	2026-02-03 14:35:49.86317	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
abe08a19-beb8-4505-9735-7f0fe7b1850b	0240	Pipe cutter blade for PN 0040	Tools	\N	\N	50.49	t	2026-02-03 14:35:49.86722	2026-02-03 14:35:49.86722	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
39527db0-75d8-431d-9f26-330e863c2623	0227	Unistrud nut, 3/8in - 16 Threaded Rod Port	Accessories	\N	\N	18.81	t	2026-02-03 14:35:49.871135	2026-02-03 14:35:49.871135	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
791f6c3e-cc75-4b15-bfe9-352216b1491f	0173	3/4" NPT Double Female Nickel Plated Locking Ball Valve	Valves	3/4"	\N	32.43	t	2026-02-03 14:35:49.875435	2026-02-03 14:35:49.875435	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
bdad1a4d-5eea-4df7-8953-1eaac3711bab	0146	AIRpipe Demo Case	Tools	\N	\N	1259.49	t	2026-02-03 14:35:49.881049	2026-02-03 14:35:49.881049	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
30c8a5af-0585-4156-b623-f21bd9a448f1	0141	20 mm - 50 mm (3/4" - 2") Aluminum Pipe Deburrer	Tools	3/4"	20	210.77	t	2026-02-03 14:35:49.886178	2026-02-03 14:35:49.886178	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
c8946fe2-d283-48dc-ab68-0df3b43f8da1	0140	40 mm - 100 mm (1 1/2" - 4") Aluminum Pipe Cutter	Tools	1 1/2"	40	740.67	t	2026-02-03 14:35:49.892067	2026-02-03 14:35:49.892067	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
6837e0d6-d605-4c9b-b562-3d792b2e07e3	0127	Spacer for 40 mm, 50 mm, & 63 mm	Accessories	\N	40	7.13	t	2026-02-03 14:35:49.897748	2026-02-03 14:35:49.897748	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
092dd81b-3111-4754-8878-f9cae8348cd4	0073	1/2" NPT Double Female Nickel Plated Locking Ball Valve	Valves	1/2"	\N	25.94	t	2026-02-03 14:35:49.901489	2026-02-03 14:35:49.901489	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
0b16bd6f-98ed-41f8-90da-b80eb0f76930	0045	AIRpipe Tool Kit	Tools	\N	\N	2163.52	t	2026-02-03 14:35:49.905462	2026-02-03 14:35:49.905462	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
fadaf41f-2dfc-446b-942c-4aff20dd48dc	0044	Pipe Insertion Depth Gauge	Tools	\N	\N	53.87	t	2026-02-03 14:35:49.909836	2026-02-03 14:35:49.909836	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
a3735e8e-59d0-4de9-9fe1-60278360536c	0042	20 mm - 200 mm (3/4" - 8") Hole Deburrer	Tools	3/4"	20	38.91	t	2026-02-03 14:35:49.91761	2026-02-03 14:35:49.91761	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
9f03e327-79ab-4db0-a99c-d42e6afe403a	0040	20 mm - 63 mm (3/4" - 2 1/2") Aluminum Pipe Cutter	Tools	3/4"	20	269.33	t	2026-02-03 14:35:49.923777	2026-02-03 14:35:49.923777	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
b6603a69-d382-4dcb-8208-fa327ff5a0aa	0012	25 mm (1") O-Ring Kit (Pack of 10)	Accessories	1"	25	10.22	t	2026-02-03 14:35:49.950852	2026-02-03 14:35:49.950852	b9c4ab18-46a0-4e30-a785-2c7b3d26861e	{}	\N	\N	\N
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

COPY public.purchase_order_items (id, purchase_order_id, product_id, item_code, description, quantity, list_price_usd, discount_percent, cost_price_usd, line_total_usd) FROM stdin;
\.


--
-- Data for Name: purchase_orders; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.purchase_orders (id, order_number, distributor_id, project_id, payment_type, discount_percent, subtotal_usd, total_usd, notes, status, created_at) FROM stdin;
\.


--
-- Data for Name: quote_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.quote_items (id, quote_id, product_id, item_code, description, quantity, list_price_usd, cost_price_usd, sale_price_usd, margin_percent, line_total_usd, discount_percent) FROM stdin;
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
14321727-9da8-4d24-979f-65b616a29959	COT-2026-00007	e3280c50-7883-48bc-9d8c-336992875e35	\N	Avent	frontdesk@avanos.com	632 343 2343	828.54	0.00	0.00	961.10		2026-03-02 05:54:20.245	sent	2026-01-31 05:54:20.248495	0.00	0.00	\N	30.00	0.00	0.00	30.00	\N	f	t	16.00	132.57
a1c285a0-512e-4e25-8c63-c81a44b1dfac	COT-2026-00008	e3280c50-7883-48bc-9d8c-336992875e35	\N	Patito de Prueba	pati@industriaspato.com	55 768 2637	6370.66	10.00	827.36	7389.96		2026-03-02 15:20:06.488	sent	2026-01-31 15:20:06.494452	0.00	0.00	\N	30.00	0.00	0.00	30.00	\N	f	t	16.00	1019.31
634409e9-163c-4e23-9316-0c79e422f7be	COT-2026-00006	07eaa509-d7f9-419d-a456-b7a0635fd72a	\N	CRBARD	jesus.rabago@bd.com		23332.88	5.00	1515.12	27732.88		2026-03-02 05:24:54.798	sent	2026-01-31 05:24:54.80938	2900.00	1500.00	\N	30.00	0.00	0.00	30.00	\N	f	t	16.00	0.00
64a4c48d-2797-42da-ac94-eac560a18a66	COT-2026-00009	e3280c50-7883-48bc-9d8c-336992875e35	\N	maquilas	wason@maquilas.com	622 2394003	6757.44	0.00	0.00	7838.63		2026-03-02 15:23:33.781	sent	2026-01-31 15:23:33.787358	0.00	0.00	\N	30.00	0.00	0.00	30.00	\N	f	t	16.00	1081.19
d87d8116-4754-4958-bec8-b6d74d3948f7	COT-2026-00010	e3280c50-7883-48bc-9d8c-336992875e35	\N	maquilas	wason@maquilas.com	622 2394003	1665.91	0.00	0.00	1932.46		2026-03-02 15:29:10.713	draft	2026-01-31 15:29:10.715217	0.00	0.00	\N	30.00	0.00	0.00	30.00	\N	f	t	16.00	266.55
dafdd949-b7d7-4ada-bdfa-39366281eeec	COT-2026-00011	eca8fd8f-54b5-4497-825f-1b589f895554	52cdf784-12f9-4df3-b8ee-0612dba809f6	CR BARD	jesus.rabago@bd.com	631 123 234	5084.68	0.00	0.00	5898.23		2026-03-04 02:39:24.505	sent	2026-02-02 02:39:24.516771	0.00	0.00	\N	55.00	0.00	0.00	55.00	\N	f	t	16.00	813.55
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

COPY public.sessions (id, distributor_id, token, expires_at, created_at, remember_me, user_agent, ip_address, last_activity_at) FROM stdin;
8041135e-8bff-4a38-98a5-3191483ac244	ef595e6a-a543-48dd-9054-7f6508f18bbe	bad1ec8e25b54708be8332d68262a76c34fbe72313ba781330f738edaca7c05f2288e1e05ff608f7c6eeea61cc148e07	2026-03-03 17:05:27.84	2026-02-01 17:05:27.841855	t	curl/8.14.1	127.0.0.1	2026-02-01 17:05:27.84
c09d75f8-7d9a-47a3-8e2a-e87318c2ea87	eca8fd8f-54b5-4497-825f-1b589f895554	5c61138a5f21d75e1cf8d327021771fe9f374c30ae5e68a22f3509b5fc4ce4e05ff664297aab982825fa821da108ce53	2026-03-03 22:07:36.902	2026-02-01 22:07:36.903918	t	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	172.31.101.66	2026-02-01 22:07:36.902
21ab493f-14cc-404d-8e64-6e818d5f1c67	eca8fd8f-54b5-4497-825f-1b589f895554	d38c70e4726644375a5747690bb2b1f9db875f15efcdd31fe29f367b4c94f55305cbb02c641fde272029a14c12ef2096	2026-02-05 17:49:39.019	2026-02-04 17:49:39.020381	f	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	172.31.79.130	2026-02-04 17:49:39.019
4afefa90-53c7-45b4-af88-8f24a22ba721	eca8fd8f-54b5-4497-825f-1b589f895554	ac584fdf7e90d34b0cb301b05d61d23ad41cc1523e499f2cd8c479a05f8cfb66d6b217269422243c8e5107aa51230c3e	2026-02-05 17:55:30.09	2026-02-04 17:55:30.091575	f	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	172.31.79.130	2026-02-04 17:55:30.09
19bb971b-9675-4d74-82ca-5c1e89deddcf	eca8fd8f-54b5-4497-825f-1b589f895554	974fc00a4eb2bff63d38c89ffa5815037ebe9aeb4f1a61c1a34e2b974e77a1c091d88b3da321281749052f3e86679936	2026-02-05 18:10:39.209	2026-02-04 18:10:39.211208	f	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	172.31.79.130	2026-02-04 18:10:39.209
51cb7464-61f3-4440-a654-1bc9b14af640	eca8fd8f-54b5-4497-825f-1b589f895554	6ab1990d45d729ce59c9309ed161eeb4f44333cc41b64923d386b4433febafbc8051169effde9a2a9cf5906659193052	2026-02-06 00:59:02.617	2026-02-05 00:59:02.624626	f	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36	172.31.80.98	2026-02-05 00:59:02.617
\.


--
-- Data for Name: verification_codes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.verification_codes (id, distributor_id, code, type, channel, destination, expires_at, used, attempts, created_at) FROM stdin;
\.


--
-- Name: access_requests access_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.access_requests
    ADD CONSTRAINT access_requests_pkey PRIMARY KEY (id);


--
-- Name: analytics_daily_summary analytics_daily_summary_date_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.analytics_daily_summary
    ADD CONSTRAINT analytics_daily_summary_date_unique UNIQUE (date);


--
-- Name: analytics_daily_summary analytics_daily_summary_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.analytics_daily_summary
    ADD CONSTRAINT analytics_daily_summary_pkey PRIMARY KEY (id);


--
-- Name: analytics_events analytics_events_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.analytics_events
    ADD CONSTRAINT analytics_events_pkey PRIMARY KEY (id);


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
-- Name: bulk_import_logs bulk_import_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bulk_import_logs
    ADD CONSTRAINT bulk_import_logs_pkey PRIMARY KEY (id);


--
-- Name: category_visibility category_visibility_category_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.category_visibility
    ADD CONSTRAINT category_visibility_category_id_user_id_key UNIQUE (category_id, user_id);


--
-- Name: category_visibility category_visibility_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.category_visibility
    ADD CONSTRAINT category_visibility_pkey PRIMARY KEY (id);


--
-- Name: chat_conversations chat_conversations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chat_conversations
    ADD CONSTRAINT chat_conversations_pkey PRIMARY KEY (id);


--
-- Name: chat_messages chat_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chat_messages
    ADD CONSTRAINT chat_messages_pkey PRIMARY KEY (id);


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
-- Name: product_audit_log product_audit_log_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_audit_log
    ADD CONSTRAINT product_audit_log_pkey PRIMARY KEY (id);


--
-- Name: product_categories product_categories_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_categories
    ADD CONSTRAINT product_categories_name_key UNIQUE (name);


--
-- Name: product_categories product_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_categories
    ADD CONSTRAINT product_categories_pkey PRIMARY KEY (id);


--
-- Name: product_categories product_categories_slug_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_categories
    ADD CONSTRAINT product_categories_slug_key UNIQUE (slug);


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
-- Name: idx_audit_created; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_audit_created ON public.product_audit_log USING btree (created_at);


--
-- Name: idx_audit_entity; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_audit_entity ON public.product_audit_log USING btree (entity_type, entity_id);


--
-- Name: idx_audit_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_audit_user ON public.product_audit_log USING btree (user_id);


--
-- Name: idx_import_category; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_import_category ON public.bulk_import_logs USING btree (category_id);


--
-- Name: idx_import_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_import_status ON public.bulk_import_logs USING btree (status);


--
-- Name: idx_product_categories_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_product_categories_active ON public.product_categories USING btree (is_active);


--
-- Name: idx_products_category; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_products_category ON public.products USING btree (category_id);


--
-- Name: idx_products_dn; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_products_dn ON public.products USING btree (nominal_diameter_mm);


--
-- Name: idx_visibility_category; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_visibility_category ON public.category_visibility USING btree (category_id);


--
-- Name: idx_visibility_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_visibility_user ON public.category_visibility USING btree (user_id);


--
-- Name: access_requests access_requests_reviewed_by_distributors_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.access_requests
    ADD CONSTRAINT access_requests_reviewed_by_distributors_id_fk FOREIGN KEY (reviewed_by) REFERENCES public.distributors(id);


--
-- Name: analytics_events analytics_events_user_id_distributors_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.analytics_events
    ADD CONSTRAINT analytics_events_user_id_distributors_id_fk FOREIGN KEY (user_id) REFERENCES public.distributors(id) ON DELETE SET NULL;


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
-- Name: bulk_import_logs bulk_import_logs_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bulk_import_logs
    ADD CONSTRAINT bulk_import_logs_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.product_categories(id);


--
-- Name: bulk_import_logs bulk_import_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bulk_import_logs
    ADD CONSTRAINT bulk_import_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.distributors(id);


--
-- Name: category_visibility category_visibility_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.category_visibility
    ADD CONSTRAINT category_visibility_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.product_categories(id) ON DELETE CASCADE;


--
-- Name: category_visibility category_visibility_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.category_visibility
    ADD CONSTRAINT category_visibility_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.distributors(id) ON DELETE CASCADE;


--
-- Name: chat_conversations chat_conversations_user_id_distributors_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chat_conversations
    ADD CONSTRAINT chat_conversations_user_id_distributors_id_fk FOREIGN KEY (user_id) REFERENCES public.distributors(id) ON DELETE CASCADE;


--
-- Name: chat_messages chat_messages_conversation_id_chat_conversations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chat_messages
    ADD CONSTRAINT chat_messages_conversation_id_chat_conversations_id_fk FOREIGN KEY (conversation_id) REFERENCES public.chat_conversations(id) ON DELETE CASCADE;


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
-- Name: product_audit_log product_audit_log_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_audit_log
    ADD CONSTRAINT product_audit_log_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.distributors(id);


--
-- Name: product_categories product_categories_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_categories
    ADD CONSTRAINT product_categories_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.distributors(id);


--
-- Name: product_categories product_categories_updated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_categories
    ADD CONSTRAINT product_categories_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES public.distributors(id);


--
-- Name: products products_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.product_categories(id);


--
-- Name: products products_updated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES public.distributors(id);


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

\unrestrict mtu5QvJmA9RICvLyogkRKHhdZdye5HVW7wcCaSQCEl3VGlzoxCnosiDVYsLmKZy

