
CREATE OR REPLACE FUNCTION public.activate_admin_role(p_activation_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF p_activation_code != 'WIND-ADMIN-2024' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid activation code');
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (auth.uid(), 'admin')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN jsonb_build_object('success', true);
END;
$$;
