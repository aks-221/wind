
-- Referral system table
CREATE TABLE public.referrals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  referrer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referred_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  reward_credited BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(referred_id)
);

-- Add referral_code to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS referral_code TEXT UNIQUE;

-- Enable RLS
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view own referrals" ON public.referrals
  FOR SELECT TO authenticated USING (referrer_id = auth.uid() OR referred_id = auth.uid());

CREATE POLICY "Users can insert referrals" ON public.referrals
  FOR INSERT TO authenticated WITH CHECK (referred_id = auth.uid());

-- Generate referral code for new users
CREATE OR REPLACE FUNCTION public.generate_referral_code()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles 
  SET referral_code = 'WIND-' || upper(substr(md5(NEW.id::text), 1, 6))
  WHERE id = NEW.id AND referral_code IS NULL;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_profile_created_generate_code
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.generate_referral_code();

-- Function to credit referrer when KYC is validated
CREATE OR REPLACE FUNCTION public.credit_referral_bonus()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_referrer_id UUID;
  v_referral_id UUID;
BEGIN
  IF NEW.is_verified = true AND (OLD.is_verified IS NULL OR OLD.is_verified = false) THEN
    SELECT r.id, r.referrer_id INTO v_referral_id, v_referrer_id
    FROM public.referrals r
    WHERE r.referred_id = NEW.id AND r.reward_credited = false
    LIMIT 1;

    IF v_referrer_id IS NOT NULL THEN
      UPDATE public.wallets SET balance = balance + 1000 WHERE user_id = v_referrer_id;
      
      INSERT INTO public.transactions (user_id, amount, type, category, description)
      VALUES (v_referrer_id, 1000, 'received', 'referral', 'Bonus parrainage - filleul vérifié');

      UPDATE public.referrals SET status = 'completed', reward_credited = true WHERE id = v_referral_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_kyc_validated_credit_referrer
  AFTER UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.credit_referral_bonus();
