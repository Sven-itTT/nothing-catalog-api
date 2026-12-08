-- ============================================================
-- NOTHING / CATALOG API - pgAdmin setup script
-- Запускать в Query Tool ТОЛЬКО в базе nothing_catalog.
-- Скрипт очищает схему public и создаёт 5 таблиц + тестовые данные.
-- ============================================================

-- Dumped from database version 17.12
-- Dumped by pg_dump version 17.12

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
-- Clean demo schema (fresh start)
--
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


--
-- Name: Role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Role" AS ENUM (
    'USER',
    'ADMIN'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


--
-- Name: attributes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.attributes (
    id uuid NOT NULL,
    product_id uuid NOT NULL,
    key character varying(64) NOT NULL,
    value character varying(255) NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.categories (
    id uuid NOT NULL,
    slug character varying(80) NOT NULL,
    name character varying(120) NOT NULL,
    description text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


--
-- Name: products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.products (
    id uuid NOT NULL,
    slug character varying(80) NOT NULL,
    name character varying(160) NOT NULL,
    description text,
    price numeric(12,2) NOT NULL,
    category_id uuid NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


--
-- Name: stock; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.stock (
    id uuid NOT NULL,
    product_id uuid NOT NULL,
    quantity integer DEFAULT 0 NOT NULL,
    reserved integer DEFAULT 0 NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid NOT NULL,
    name character varying(80) NOT NULL,
    email character varying(160) NOT NULL,
    password_hash character varying(255) NOT NULL,
    role public."Role" DEFAULT 'USER'::public."Role" NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) VALUES ('eb22b027-d233-42d2-aec6-a4a9432dc338', '5661dc2e9d762c9acad260547374a583355b89f53b578c3219fd1ba3b0bf7f9e', '2026-11-30 08:41:37.908235+05', '20261129140000_init', NULL, NULL, '2026-11-30 08:41:37.768545+05', 1);


--
-- Data for Name: attributes; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.attributes (id, product_id, key, value, created_at) VALUES ('4bc2cf7d-9e57-4fb6-a54f-157bd05012b8', '9d5d3299-0d80-4fd2-ad70-b64fd670e4ab', 'driver', '11 mm custom dynamic', '2026-11-30 03:42:02.653');
INSERT INTO public.attributes (id, product_id, key, value, created_at) VALUES ('057aa4a4-8f4c-4697-b04f-6ba6a94c23b3', '9d5d3299-0d80-4fd2-ad70-b64fd670e4ab', 'anc', 'Adaptive noise cancellation', '2026-11-30 03:42:02.66');
INSERT INTO public.attributes (id, product_id, key, value, created_at) VALUES ('9b4f8f67-dca2-40f4-9118-124ea1ea63ed', '9d5d3299-0d80-4fd2-ad70-b64fd670e4ab', 'battery', 'Up to 36 hours with case', '2026-11-30 03:42:02.662');
INSERT INTO public.attributes (id, product_id, key, value, created_at) VALUES ('0a71c9f5-955a-4aab-be8c-3f228f8f913e', '9d5d3299-0d80-4fd2-ad70-b64fd670e4ab', 'connectivity', 'Bluetooth 5.3', '2026-11-30 03:42:02.663');
INSERT INTO public.attributes (id, product_id, key, value, created_at) VALUES ('7f18fc04-0afc-4c39-a716-0d81f75a5926', '8764a345-9ba6-4a9d-aee8-8ff6b4d9b4fa', 'driver', '40 mm custom dynamic', '2026-11-30 03:42:02.672');
INSERT INTO public.attributes (id, product_id, key, value, created_at) VALUES ('d223ce20-74a9-470c-9550-abb2ae76a216', '8764a345-9ba6-4a9d-aee8-8ff6b4d9b4fa', 'anc', 'Hybrid adaptive ANC', '2026-11-30 03:42:02.672');
INSERT INTO public.attributes (id, product_id, key, value, created_at) VALUES ('42789487-f285-4b0f-8afb-1aeec45700de', '8764a345-9ba6-4a9d-aee8-8ff6b4d9b4fa', 'battery', 'Up to 80 hours', '2026-11-30 03:42:02.673');
INSERT INTO public.attributes (id, product_id, key, value, created_at) VALUES ('a8480f36-5c8f-4753-8346-540462addf14', '8764a345-9ba6-4a9d-aee8-8ff6b4d9b4fa', 'connectivity', 'Bluetooth 5.3 / 3.5 mm', '2026-11-30 03:42:02.674');
INSERT INTO public.attributes (id, product_id, key, value, created_at) VALUES ('01530c69-ab03-48ed-b48f-d4590293cff6', '167ab998-2890-457e-9f04-d1529bed4551', 'display', '1.43" AMOLED', '2026-11-30 03:42:02.676');
INSERT INTO public.attributes (id, product_id, key, value, created_at) VALUES ('8a2532ce-19af-455f-9987-d9c91c6b1752', '167ab998-2890-457e-9f04-d1529bed4551', 'battery', 'Up to 11 days', '2026-11-30 03:42:02.677');
INSERT INTO public.attributes (id, product_id, key, value, created_at) VALUES ('fb77c51a-374c-4f83-94e5-3ce8ece33427', '167ab998-2890-457e-9f04-d1529bed4551', 'water_resistance', '5 ATM', '2026-11-30 03:42:02.677');
INSERT INTO public.attributes (id, product_id, key, value, created_at) VALUES ('63b194db-1331-40f6-ab7d-8e522924f45e', '167ab998-2890-457e-9f04-d1529bed4551', 'connectivity', 'Bluetooth 5.3 / GPS', '2026-11-30 03:42:02.678');
INSERT INTO public.attributes (id, product_id, key, value, created_at) VALUES ('d94bc3bc-6f46-4621-9013-35dde847dd38', '308f146b-7809-4b48-83aa-567fafcf50ae', 'display', '6.7" AMOLED 120 Hz', '2026-11-30 03:42:02.68');
INSERT INTO public.attributes (id, product_id, key, value, created_at) VALUES ('783ed012-6ae7-437e-aa86-00db916140db', '308f146b-7809-4b48-83aa-567fafcf50ae', 'chipset', 'MediaTek Dimensity 7350 Pro', '2026-11-30 03:42:02.681');
INSERT INTO public.attributes (id, product_id, key, value, created_at) VALUES ('49afc6b2-bda0-48d8-86c3-a91c3faeb047', '308f146b-7809-4b48-83aa-567fafcf50ae', 'camera', '50 MP main / 50 MP front', '2026-11-30 03:42:02.682');
INSERT INTO public.attributes (id, product_id, key, value, created_at) VALUES ('5a924f71-dd9d-4d76-80ad-5fa970afd69a', '308f146b-7809-4b48-83aa-567fafcf50ae', 'charging', '50 W wired', '2026-11-30 03:42:02.682');


--
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.categories (id, slug, name, description, created_at, updated_at) VALUES ('14cb259b-9430-4568-aad7-e210938b6122', 'audio', 'Audio', 'Headphones and earbuds.', '2026-11-30 03:42:02.635', '2026-11-30 03:42:02.635');
INSERT INTO public.categories (id, slug, name, description, created_at, updated_at) VALUES ('6c09f31d-7f3c-4c48-8e30-2616418cf95a', 'wearables', 'Wearables', 'Watches and connected devices.', '2026-11-30 03:42:02.642', '2026-11-30 03:42:02.642');
INSERT INTO public.categories (id, slug, name, description, created_at, updated_at) VALUES ('7b478fe6-0386-47f6-96ec-1d91fff0505e', 'phones', 'Phones', 'Nothing smartphones.', '2026-11-30 03:42:02.643', '2026-11-30 03:42:02.643');


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.products (id, slug, name, description, price, category_id, created_at, updated_at) VALUES ('9d5d3299-0d80-4fd2-ad70-b64fd670e4ab', 'nothing-ear-2', 'Nothing Ear (2)', 'Wireless earbuds with adaptive noise cancellation and a transparent design.', 149.00, '14cb259b-9430-4568-aad7-e210938b6122', '2026-11-30 03:42:02.644', '2026-11-30 03:42:02.644');
INSERT INTO public.products (id, slug, name, description, price, category_id, created_at, updated_at) VALUES ('8764a345-9ba6-4a9d-aee8-8ff6b4d9b4fa', 'nothing-headphone-1', 'Nothing Headphone (1)', 'Over-ear headphones with 40 mm drivers and a transparent shell.', 299.00, '14cb259b-9430-4568-aad7-e210938b6122', '2026-11-30 03:42:02.671', '2026-11-30 03:42:02.671');
INSERT INTO public.products (id, slug, name, description, price, category_id, created_at, updated_at) VALUES ('167ab998-2890-457e-9f04-d1529bed4551', 'nothing-watch-pro-2', 'Nothing Watch Pro 2', 'AMOLED smartwatch with GPS and a glyph interface.', 99.00, '6c09f31d-7f3c-4c48-8e30-2616418cf95a', '2026-11-30 03:42:02.675', '2026-11-30 03:42:02.675');
INSERT INTO public.products (id, slug, name, description, price, category_id, created_at, updated_at) VALUES ('308f146b-7809-4b48-83aa-567fafcf50ae', 'nothing-phone-2a-plus', 'Nothing Phone (2a) Plus', 'Smartphone with Glyph Interface and a MediaTek Dimensity processor.', 399.00, '7b478fe6-0386-47f6-96ec-1d91fff0505e', '2026-11-30 03:42:02.68', '2026-11-30 03:42:02.68');


--
-- Data for Name: stock; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.stock (id, product_id, quantity, reserved, updated_at) VALUES ('1169e444-da80-4beb-8fdc-eba27b0a223a', '9d5d3299-0d80-4fd2-ad70-b64fd670e4ab', 42, 3, '2026-11-30 03:42:02.664');
INSERT INTO public.stock (id, product_id, quantity, reserved, updated_at) VALUES ('f9f28b4e-d72b-43f3-8346-3164b867860c', '8764a345-9ba6-4a9d-aee8-8ff6b4d9b4fa', 18, 1, '2026-11-30 03:42:02.675');
INSERT INTO public.stock (id, product_id, quantity, reserved, updated_at) VALUES ('4d596914-7ab5-4c73-9337-7a56b1025f86', '167ab998-2890-457e-9f04-d1529bed4551', 65, 5, '2026-11-30 03:42:02.679');
INSERT INTO public.stock (id, product_id, quantity, reserved, updated_at) VALUES ('c87b3dc8-5ebe-4da9-babe-f601df67b917', '308f146b-7809-4b48-83aa-567fafcf50ae', 24, 2, '2026-11-30 03:42:02.683');


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.users (id, name, email, password_hash, role, created_at, updated_at) VALUES ('671f4f9a-0420-4a6f-8cec-268d4d161411', 'Admin', 'admin@nothing.local', '$argon2id$v=19$m=65536,t=3,p=4$34dK2qeCjh1/ciJuaSD2rA$vREXZnJ4Og/pYF/N6j9CI/o1t6i3lVz52W21lR+FIkA', 'ADMIN', '2026-11-30 03:42:02.623', '2026-11-30 03:42:02.623');
INSERT INTO public.users (id, name, email, password_hash, role, created_at, updated_at) VALUES ('af0fe0dc-5ba0-42b7-8e4f-48d5e8d72887', 'Demo User', 'user@nothing.local', '$argon2id$v=19$m=65536,t=3,p=4$iYZXATbqbYGmvin5Bq2Eyg$QE7h+KVLNPvLhL5XP4UitSEeisZaSdZYGP1JexusupY', 'USER', '2026-11-30 03:42:02.634', '2026-11-30 03:42:02.634');


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: attributes attributes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attributes
    ADD CONSTRAINT attributes_pkey PRIMARY KEY (id);


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: stock stock_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stock
    ADD CONSTRAINT stock_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: attributes_product_id_key_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX attributes_product_id_key_key ON public.attributes USING btree (product_id, key);


--
-- Name: categories_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX categories_slug_key ON public.categories USING btree (slug);


--
-- Name: products_category_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX products_category_id_idx ON public.products USING btree (category_id);


--
-- Name: products_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX products_slug_key ON public.products USING btree (slug);


--
-- Name: stock_product_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX stock_product_id_key ON public.stock USING btree (product_id);


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- Name: attributes attributes_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attributes
    ADD CONSTRAINT attributes_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: products products_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: stock stock_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stock
    ADD CONSTRAINT stock_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- SETUP COMPLETE: 5 tables, seed data, foreign keys, indexes.
-- Next: open sql/pgadmin_queries.sql and run the demo SELECTs.
--

