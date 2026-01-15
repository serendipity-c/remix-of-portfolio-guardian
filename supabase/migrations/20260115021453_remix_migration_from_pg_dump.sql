CREATE EXTENSION IF NOT EXISTS "pg_graphql";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "plpgsql";
CREATE EXTENSION IF NOT EXISTS "supabase_vault";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";
BEGIN;

--
-- PostgreSQL database dump
--


-- Dumped from database version 17.6
-- Dumped by pg_dump version 18.1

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
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--



--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


SET default_table_access_method = heap;

--
-- Name: ai_recommendations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ai_recommendations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    symbol text NOT NULL,
    name text NOT NULL,
    action text NOT NULL,
    confidence integer NOT NULL,
    reason text,
    urgency text,
    key_factors jsonb,
    price_at_recommendation numeric(10,4) NOT NULL,
    price_after_1d numeric(10,4),
    price_after_3d numeric(10,4),
    price_after_7d numeric(10,4),
    outcome text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ai_recommendations_action_check CHECK ((action = ANY (ARRAY['buy'::text, 'sell'::text, 'reduce'::text, 'add'::text, 'hold'::text, 'watch'::text]))),
    CONSTRAINT ai_recommendations_outcome_check CHECK ((outcome = ANY (ARRAY['correct'::text, 'incorrect'::text, 'neutral'::text, 'pending'::text]))),
    CONSTRAINT ai_recommendations_urgency_check CHECK ((urgency = ANY (ARRAY['immediate'::text, 'today'::text, 'week'::text, 'none'::text])))
);


--
-- Name: evaluation_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.evaluation_reports (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    report_type text NOT NULL,
    period_start date NOT NULL,
    period_end date NOT NULL,
    summary text,
    best_performing_strategy text,
    worst_performing_strategy text,
    key_findings jsonb,
    recommendations jsonb,
    all_ai_return numeric(10,4),
    critical_only_return numeric(10,4),
    buy_hold_return numeric(10,4),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT evaluation_reports_report_type_check CHECK ((report_type = ANY (ARRAY['daily'::text, 'weekly'::text, 'monthly'::text])))
);


--
-- Name: paper_positions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.paper_positions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    account_id uuid NOT NULL,
    symbol text NOT NULL,
    name text NOT NULL,
    quantity integer DEFAULT 0 NOT NULL,
    avg_cost numeric(10,4) NOT NULL,
    current_price numeric(10,4),
    market_value numeric(15,2),
    unrealized_pnl numeric(15,2),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id uuid
);


--
-- Name: paper_trades; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.paper_trades (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    account_id uuid NOT NULL,
    symbol text NOT NULL,
    name text NOT NULL,
    action text NOT NULL,
    quantity integer NOT NULL,
    price numeric(10,4) NOT NULL,
    total_amount numeric(15,2) NOT NULL,
    ai_recommendation_id uuid,
    ai_confidence integer,
    ai_reason text,
    trade_date date DEFAULT CURRENT_DATE NOT NULL,
    executed_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id uuid,
    CONSTRAINT paper_trades_action_check CHECK ((action = ANY (ARRAY['buy'::text, 'sell'::text, 'reduce'::text, 'add'::text])))
);


--
-- Name: paper_trading_accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.paper_trading_accounts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    description text,
    initial_capital numeric(15,2) DEFAULT 1000000 NOT NULL,
    current_capital numeric(15,2) DEFAULT 1000000 NOT NULL,
    strategy_type text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id uuid,
    CONSTRAINT paper_trading_accounts_strategy_type_check CHECK ((strategy_type = ANY (ARRAY['all_ai'::text, 'critical_only'::text, 'buy_and_hold'::text])))
);


--
-- Name: strategy_metrics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.strategy_metrics (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    account_id uuid NOT NULL,
    metric_date date DEFAULT CURRENT_DATE NOT NULL,
    total_return_pct numeric(10,4),
    daily_return_pct numeric(10,4),
    max_drawdown_pct numeric(10,4),
    sharpe_ratio numeric(10,4),
    total_trades integer DEFAULT 0,
    winning_trades integer DEFAULT 0,
    losing_trades integer DEFAULT 0,
    correct_alerts integer DEFAULT 0,
    incorrect_alerts integer DEFAULT 0,
    neutral_alerts integer DEFAULT 0,
    avg_daily_alerts numeric(5,2),
    critical_alert_ratio numeric(5,4),
    warning_alert_ratio numeric(5,4),
    info_alert_ratio numeric(5,4),
    portfolio_value numeric(15,2),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id uuid
);


--
-- Name: user_watchlist; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_watchlist (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    symbol text NOT NULL,
    name text NOT NULL,
    added_at timestamp with time zone DEFAULT now() NOT NULL,
    sort_order integer DEFAULT 0
);


--
-- Name: ai_recommendations ai_recommendations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_recommendations
    ADD CONSTRAINT ai_recommendations_pkey PRIMARY KEY (id);


--
-- Name: evaluation_reports evaluation_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.evaluation_reports
    ADD CONSTRAINT evaluation_reports_pkey PRIMARY KEY (id);


--
-- Name: paper_positions paper_positions_account_id_symbol_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.paper_positions
    ADD CONSTRAINT paper_positions_account_id_symbol_key UNIQUE (account_id, symbol);


--
-- Name: paper_positions paper_positions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.paper_positions
    ADD CONSTRAINT paper_positions_pkey PRIMARY KEY (id);


--
-- Name: paper_trades paper_trades_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.paper_trades
    ADD CONSTRAINT paper_trades_pkey PRIMARY KEY (id);


--
-- Name: paper_trading_accounts paper_trading_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.paper_trading_accounts
    ADD CONSTRAINT paper_trading_accounts_pkey PRIMARY KEY (id);


--
-- Name: strategy_metrics strategy_metrics_account_id_metric_date_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.strategy_metrics
    ADD CONSTRAINT strategy_metrics_account_id_metric_date_key UNIQUE (account_id, metric_date);


--
-- Name: strategy_metrics strategy_metrics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.strategy_metrics
    ADD CONSTRAINT strategy_metrics_pkey PRIMARY KEY (id);


--
-- Name: user_watchlist user_watchlist_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_watchlist
    ADD CONSTRAINT user_watchlist_pkey PRIMARY KEY (id);


--
-- Name: user_watchlist user_watchlist_user_id_symbol_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_watchlist
    ADD CONSTRAINT user_watchlist_user_id_symbol_key UNIQUE (user_id, symbol);


--
-- Name: idx_ai_recommendations_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ai_recommendations_date ON public.ai_recommendations USING btree (created_at);


--
-- Name: idx_ai_recommendations_symbol; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ai_recommendations_symbol ON public.ai_recommendations USING btree (symbol);


--
-- Name: idx_paper_trades_account; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_paper_trades_account ON public.paper_trades USING btree (account_id);


--
-- Name: idx_paper_trades_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_paper_trades_date ON public.paper_trades USING btree (trade_date);


--
-- Name: idx_strategy_metrics_account_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_strategy_metrics_account_date ON public.strategy_metrics USING btree (account_id, metric_date);


--
-- Name: idx_user_watchlist_symbol; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_watchlist_symbol ON public.user_watchlist USING btree (symbol);


--
-- Name: idx_user_watchlist_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_watchlist_user_id ON public.user_watchlist USING btree (user_id);


--
-- Name: paper_positions update_paper_positions_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_paper_positions_updated_at BEFORE UPDATE ON public.paper_positions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: paper_trading_accounts update_paper_trading_accounts_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_paper_trading_accounts_updated_at BEFORE UPDATE ON public.paper_trading_accounts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: paper_positions paper_positions_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.paper_positions
    ADD CONSTRAINT paper_positions_account_id_fkey FOREIGN KEY (account_id) REFERENCES public.paper_trading_accounts(id) ON DELETE CASCADE;


--
-- Name: paper_positions paper_positions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.paper_positions
    ADD CONSTRAINT paper_positions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: paper_trades paper_trades_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.paper_trades
    ADD CONSTRAINT paper_trades_account_id_fkey FOREIGN KEY (account_id) REFERENCES public.paper_trading_accounts(id) ON DELETE CASCADE;


--
-- Name: paper_trades paper_trades_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.paper_trades
    ADD CONSTRAINT paper_trades_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: paper_trading_accounts paper_trading_accounts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.paper_trading_accounts
    ADD CONSTRAINT paper_trading_accounts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: strategy_metrics strategy_metrics_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.strategy_metrics
    ADD CONSTRAINT strategy_metrics_account_id_fkey FOREIGN KEY (account_id) REFERENCES public.paper_trading_accounts(id) ON DELETE CASCADE;


--
-- Name: strategy_metrics strategy_metrics_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.strategy_metrics
    ADD CONSTRAINT strategy_metrics_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: ai_recommendations Allow public insert for ai_recommendations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Allow public insert for ai_recommendations" ON public.ai_recommendations FOR INSERT WITH CHECK (true);


--
-- Name: evaluation_reports Allow public insert for evaluation_reports; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Allow public insert for evaluation_reports" ON public.evaluation_reports FOR INSERT WITH CHECK (true);


--
-- Name: ai_recommendations Allow public read for ai_recommendations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Allow public read for ai_recommendations" ON public.ai_recommendations FOR SELECT USING (true);


--
-- Name: evaluation_reports Allow public read for evaluation_reports; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Allow public read for evaluation_reports" ON public.evaluation_reports FOR SELECT USING (true);


--
-- Name: ai_recommendations Allow public update for ai_recommendations; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Allow public update for ai_recommendations" ON public.ai_recommendations FOR UPDATE USING (true);


--
-- Name: user_watchlist Users can add to their own watchlist; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can add to their own watchlist" ON public.user_watchlist FOR INSERT WITH CHECK ((auth.uid() = user_id));


--
-- Name: strategy_metrics Users can create their own metrics; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create their own metrics" ON public.strategy_metrics FOR INSERT TO authenticated WITH CHECK ((auth.uid() = user_id));


--
-- Name: paper_positions Users can create their own positions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create their own positions" ON public.paper_positions FOR INSERT TO authenticated WITH CHECK ((auth.uid() = user_id));


--
-- Name: paper_trades Users can create their own trades; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create their own trades" ON public.paper_trades FOR INSERT TO authenticated WITH CHECK ((auth.uid() = user_id));


--
-- Name: paper_trading_accounts Users can create their own trading accounts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can create their own trading accounts" ON public.paper_trading_accounts FOR INSERT TO authenticated WITH CHECK ((auth.uid() = user_id));


--
-- Name: user_watchlist Users can delete from their own watchlist; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can delete from their own watchlist" ON public.user_watchlist FOR DELETE USING ((auth.uid() = user_id));


--
-- Name: paper_positions Users can delete their own positions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can delete their own positions" ON public.paper_positions FOR DELETE TO authenticated USING ((auth.uid() = user_id));


--
-- Name: paper_trading_accounts Users can delete their own trading accounts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can delete their own trading accounts" ON public.paper_trading_accounts FOR DELETE TO authenticated USING ((auth.uid() = user_id));


--
-- Name: strategy_metrics Users can update their own metrics; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own metrics" ON public.strategy_metrics FOR UPDATE TO authenticated USING ((auth.uid() = user_id));


--
-- Name: paper_positions Users can update their own positions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own positions" ON public.paper_positions FOR UPDATE TO authenticated USING ((auth.uid() = user_id));


--
-- Name: paper_trading_accounts Users can update their own trading accounts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own trading accounts" ON public.paper_trading_accounts FOR UPDATE TO authenticated USING ((auth.uid() = user_id));


--
-- Name: user_watchlist Users can update their own watchlist; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own watchlist" ON public.user_watchlist FOR UPDATE USING ((auth.uid() = user_id));


--
-- Name: strategy_metrics Users can view their own metrics; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own metrics" ON public.strategy_metrics FOR SELECT TO authenticated USING ((auth.uid() = user_id));


--
-- Name: paper_positions Users can view their own positions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own positions" ON public.paper_positions FOR SELECT TO authenticated USING ((auth.uid() = user_id));


--
-- Name: paper_trades Users can view their own trades; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own trades" ON public.paper_trades FOR SELECT TO authenticated USING ((auth.uid() = user_id));


--
-- Name: paper_trading_accounts Users can view their own trading accounts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own trading accounts" ON public.paper_trading_accounts FOR SELECT TO authenticated USING ((auth.uid() = user_id));


--
-- Name: user_watchlist Users can view their own watchlist; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own watchlist" ON public.user_watchlist FOR SELECT USING ((auth.uid() = user_id));


--
-- Name: ai_recommendations; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.ai_recommendations ENABLE ROW LEVEL SECURITY;

--
-- Name: evaluation_reports; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.evaluation_reports ENABLE ROW LEVEL SECURITY;

--
-- Name: paper_positions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.paper_positions ENABLE ROW LEVEL SECURITY;

--
-- Name: paper_trades; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.paper_trades ENABLE ROW LEVEL SECURITY;

--
-- Name: paper_trading_accounts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.paper_trading_accounts ENABLE ROW LEVEL SECURITY;

--
-- Name: strategy_metrics; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.strategy_metrics ENABLE ROW LEVEL SECURITY;

--
-- Name: user_watchlist; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.user_watchlist ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--




COMMIT;