
-- Create a secure function for transferring money between users
CREATE OR REPLACE FUNCTION public.transfer_money(
  p_sender_id uuid,
  p_recipient_phone text,
  p_amount numeric
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_recipient_id uuid;
  v_sender_balance numeric;
  v_recipient_name text;
  v_sender_name text;
BEGIN
  -- Validate amount
  IF p_amount <= 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Montant invalide');
  END IF;

  -- Find recipient by phone
  SELECT id, full_name INTO v_recipient_id, v_recipient_name
  FROM public.profiles
  WHERE phone = p_recipient_phone;

  IF v_recipient_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Destinataire introuvable');
  END IF;

  IF v_recipient_id = p_sender_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'Vous ne pouvez pas vous envoyer de l''argent');
  END IF;

  -- Check sender balance
  SELECT balance INTO v_sender_balance FROM public.wallets WHERE user_id = p_sender_id FOR UPDATE;
  IF v_sender_balance IS NULL OR v_sender_balance < p_amount THEN
    RETURN jsonb_build_object('success', false, 'error', 'Solde insuffisant');
  END IF;

  -- Get sender name
  SELECT full_name INTO v_sender_name FROM public.profiles WHERE id = p_sender_id;

  -- Debit sender
  UPDATE public.wallets SET balance = balance - p_amount WHERE user_id = p_sender_id;
  -- Credit recipient
  UPDATE public.wallets SET balance = balance + p_amount WHERE user_id = v_recipient_id;

  -- Record transactions
  INSERT INTO public.transactions (user_id, amount, type, category, description, recipient)
  VALUES (p_sender_id, p_amount, 'sent', 'transfer', 'Envoi à ' || COALESCE(v_recipient_name, p_recipient_phone), p_recipient_phone);

  INSERT INTO public.transactions (user_id, amount, type, category, description, recipient)
  VALUES (v_recipient_id, p_amount, 'received', 'transfer', 'Reçu de ' || COALESCE(v_sender_name, 'Utilisateur'), NULL);

  RETURN jsonb_build_object('success', true, 'recipient_name', v_recipient_name);
END;
$$;
