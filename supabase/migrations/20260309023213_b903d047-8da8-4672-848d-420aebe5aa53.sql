
-- Rewards table for SEN system
CREATE TABLE public.rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sen_balance bigint NOT NULL DEFAULT 0,
  total_earned bigint NOT NULL DEFAULT 0,
  total_redeemed bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE public.rewards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own rewards" ON public.rewards FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own rewards" ON public.rewards FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own rewards" ON public.rewards FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Auto-create rewards row for new users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), COALESCE(NEW.raw_user_meta_data->>'phone', ''));
  
  INSERT INTO public.wallets (user_id, balance, currency)
  VALUES (NEW.id, 25000.00, 'XOF');
  
  INSERT INTO public.rewards (user_id, sen_balance, total_earned, total_redeemed)
  VALUES (NEW.id, 0, 0, 0);
  
  RETURN NEW;
END;
$$;

-- Function to convert SEN to FCFA
CREATE OR REPLACE FUNCTION public.convert_sen_to_fcfa(p_user_id uuid, p_sen_amount bigint)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_current_sen bigint;
  v_fcfa_amount numeric;
BEGIN
  IF p_sen_amount < 100 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Minimum 100 SEN requis');
  END IF;

  SELECT sen_balance INTO v_current_sen FROM public.rewards WHERE user_id = p_user_id FOR UPDATE;
  
  IF v_current_sen IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Compte récompenses introuvable');
  END IF;

  IF v_current_sen < p_sen_amount THEN
    RETURN jsonb_build_object('success', false, 'error', 'Solde SEN insuffisant');
  END IF;

  v_fcfa_amount := p_sen_amount;

  UPDATE public.rewards 
  SET sen_balance = sen_balance - p_sen_amount, 
      total_redeemed = total_redeemed + p_sen_amount,
      updated_at = now()
  WHERE user_id = p_user_id;

  UPDATE public.wallets SET balance = balance + v_fcfa_amount WHERE user_id = p_user_id;

  INSERT INTO public.transactions (user_id, amount, type, category, description)
  VALUES (p_user_id, v_fcfa_amount, 'received', 'rewards', 'Conversion ' || p_sen_amount || ' SEN → FCFA');

  RETURN jsonb_build_object('success', true, 'fcfa_credited', v_fcfa_amount);
END;
$$;

-- Function to credit SEN after a transaction (1 SEN per 100 FCFA spent)
CREATE OR REPLACE FUNCTION public.credit_sen_on_transaction()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_sen_earned bigint;
BEGIN
  IF NEW.type = 'received' OR NEW.category = 'rewards' THEN
    RETURN NEW;
  END IF;

  v_sen_earned := floor(NEW.amount / 100);
  
  IF v_sen_earned > 0 THEN
    INSERT INTO public.rewards (user_id, sen_balance, total_earned, total_redeemed)
    VALUES (NEW.user_id, v_sen_earned, v_sen_earned, 0)
    ON CONFLICT (user_id) 
    DO UPDATE SET 
      sen_balance = rewards.sen_balance + v_sen_earned,
      total_earned = rewards.total_earned + v_sen_earned,
      updated_at = now();
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_credit_sen
AFTER INSERT ON public.transactions
FOR EACH ROW
EXECUTE FUNCTION public.credit_sen_on_transaction();
