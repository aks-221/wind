-- Vault savings table with maturity lock and secure withdrawal flow
CREATE TABLE IF NOT EXISTS public.vault_savings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'other',
  amount NUMERIC NOT NULL,
  target_amount NUMERIC NOT NULL,
  maturity_date TIMESTAMPTZ,
  is_locked BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.vault_savings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own vault savings"
ON public.vault_savings
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own vault savings"
ON public.vault_savings
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own vault savings"
ON public.vault_savings
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_vault_savings_user_id ON public.vault_savings(user_id);
CREATE INDEX IF NOT EXISTS idx_vault_savings_status ON public.vault_savings(status);
CREATE INDEX IF NOT EXISTS idx_vault_savings_maturity ON public.vault_savings(maturity_date);

DROP TRIGGER IF EXISTS update_vault_savings_updated_at ON public.vault_savings;
CREATE TRIGGER update_vault_savings_updated_at
BEFORE UPDATE ON public.vault_savings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create a new vault saving and debit wallet atomically
CREATE OR REPLACE FUNCTION public.create_vault_saving(
  p_user_id UUID,
  p_name TEXT,
  p_category TEXT,
  p_amount NUMERIC,
  p_target_amount NUMERIC,
  p_is_locked BOOLEAN,
  p_maturity_date TIMESTAMPTZ
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance NUMERIC;
  v_id UUID;
BEGIN
  IF p_amount <= 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Montant invalide');
  END IF;

  IF p_is_locked AND (p_maturity_date IS NULL OR p_maturity_date <= now()) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Date de maturité invalide');
  END IF;

  SELECT balance INTO v_balance
  FROM public.wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF v_balance IS NULL OR v_balance < p_amount THEN
    RETURN jsonb_build_object('success', false, 'error', 'Solde insuffisant');
  END IF;

  UPDATE public.wallets
  SET balance = balance - p_amount
  WHERE user_id = p_user_id;

  INSERT INTO public.vault_savings (user_id, name, category, amount, target_amount, is_locked, maturity_date)
  VALUES (p_user_id, p_name, COALESCE(NULLIF(p_category, ''), 'other'), p_amount, p_target_amount, p_is_locked, p_maturity_date)
  RETURNING id INTO v_id;

  INSERT INTO public.transactions (user_id, amount, type, category, description)
  VALUES (p_user_id, p_amount, 'sent', 'other', 'Épargne coffre: ' || p_name);

  RETURN jsonb_build_object('success', true, 'vault_id', v_id);
END;
$$;

-- Withdraw matured vault and credit wallet atomically
CREATE OR REPLACE FUNCTION public.withdraw_matured_vault(
  p_user_id UUID,
  p_vault_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_amount NUMERIC;
  v_name TEXT;
  v_is_locked BOOLEAN;
  v_maturity TIMESTAMPTZ;
  v_status TEXT;
BEGIN
  SELECT amount, name, is_locked, maturity_date, status
  INTO v_amount, v_name, v_is_locked, v_maturity, v_status
  FROM public.vault_savings
  WHERE id = p_vault_id AND user_id = p_user_id
  FOR UPDATE;

  IF v_amount IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Coffre introuvable');
  END IF;

  IF v_status <> 'active' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Coffre déjà retiré');
  END IF;

  IF v_is_locked AND (v_maturity IS NULL OR now() < v_maturity) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Coffre non arrivé à maturité');
  END IF;

  UPDATE public.wallets
  SET balance = balance + v_amount
  WHERE user_id = p_user_id;

  UPDATE public.vault_savings
  SET status = 'withdrawn'
  WHERE id = p_vault_id;

  INSERT INTO public.transactions (user_id, amount, type, category, description)
  VALUES (p_user_id, v_amount, 'received', 'other', 'Retrait coffre: ' || v_name);

  RETURN jsonb_build_object('success', true, 'amount', v_amount, 'name', v_name);
END;
$$;