
-- Create announcements table for dynamic banner
CREATE TABLE public.announcements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  emoji TEXT NOT NULL DEFAULT '📢',
  title TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description TEXT NOT NULL,
  description_en TEXT NOT NULL,
  link TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'promo',
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

-- Everyone can read active announcements
CREATE POLICY "Anyone can view active announcements"
ON public.announcements
FOR SELECT
TO authenticated
USING (is_active = true);

-- Only admins can manage announcements
CREATE POLICY "Admins can manage announcements"
ON public.announcements
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Seed default announcements
INSERT INTO public.announcements (emoji, title, title_en, description, description_en, link, type, sort_order) VALUES
('🎁', 'Bonus de bienvenue', 'Welcome bonus', 'Envoyez votre 1er transfert et gagnez 500 FCFA', 'Send your first transfer and earn 500 FCFA', '/send', 'promo', 1),
('📈', 'BRVM en direct', 'Live BRVM', 'Suivez la bourse sénégalaise en temps réel', 'Follow the Senegalese stock market live', '/bourse', 'news', 2),
('💰', 'Cashback 5%', '5% Cashback', 'Sur tous vos paiements marchands ce mois', 'On all your merchant payments this month', '/payments', 'promo', 3),
('🔒', 'Coffre d''épargne', 'Savings vault', 'Épargnez et gagnez des intérêts automatiquement', 'Save and earn interest automatically', '/vault', 'news', 4),
('📍', 'Trouvez une agence', 'Find an agency', 'Localisez l''agence WinD la plus proche', 'Find the nearest WinD agency', '#gps', 'alert', 5),
('🎉', 'Parrainage', 'Referral', 'Invitez un ami et gagnez 1 000 FCFA chacun', 'Invite a friend and earn 1,000 FCFA each', '/referral', 'promo', 6);
