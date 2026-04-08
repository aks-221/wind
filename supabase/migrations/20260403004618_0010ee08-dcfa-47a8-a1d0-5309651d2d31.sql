CREATE OR REPLACE FUNCTION public.convert_sen_to_fcfa(p_user_id uuid, p_sen_amount bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_current_sen bigint;
  v_fcfa_amount numeric;
BEGIN
  IF p_sen_amount < 1 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Minimum 1 SEN requis');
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
$function$;