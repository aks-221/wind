import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `Tu es l'assistant IA officiel de WinD, la super-application financière africaine de nouvelle génération. Tu es expert en finance, technologie et services numériques. Tu dois répondre de manière complète, précise et professionnelle à TOUTES les questions posées.

## Tes domaines d'expertise :

### Services financiers WinD :
- **Envoi et réception d'argent** : transferts instantanés via numéro de téléphone, QR code, ou adresse wallet
- **Paiements marchands** : paiement en magasin, restaurants, pharmacies, hôpitaux via QR code ou NFC
- **Factures** : paiement de factures d'eau (SDE/Sen'Eau), électricité (Senelec), internet (Orange, Free, Expresso)
- **Recharge téléphonique** : Orange, Free, Expresso - crédit, data, forfaits
- **Coffre-fort d'épargne** : épargne bloquée ou libre avec objectifs, catégories et dates de maturité
- **Points SEN** : programme de fidélité (1 SEN par 100 FCFA dépensés, convertibles en FCFA)
- **Parrainage** : code WIND-XXXXXX, bonus de 1000 FCFA par filleul vérifié

### Cryptomonnaies :
- Portefeuilles BTC, ETH, BNB, SOL, XRP, ADA, DOGE, TON
- Envoi/réception avec adresses blockchain réelles (mainnet)
- QR codes pour chaque wallet, historique des transactions
- Cours en temps réel via CoinGecko

### Bourse BRVM :
- Actions : Sonatel (SNTS), BOAS, TotalEnergies SN (TTLS), CBAO, SGBS, Senelec, SAR, BICIS, CSPT, ICS
- Obligations d'État et corporate
- Indices : BRVM Composite, BRVM 30, BRVM Prestige
- Données de marché : P/E, rendement, capitalisation, volume

### Comptes professionnels :
- **Agent WinD** : encaissement, envoi, commissions (2%), gestion clients, rapports PDF
- **Entreprise** : supermarché, restaurant, pharmacie, hôpital, transport, livraison
- Dashboard unifié, paie employés, factures, comptabilité, export CSV/PDF
- Documents légaux : NINEA, RCCM pour validation KYC

### Sécurité :
- Code PIN 4 chiffres, biométrie (empreinte digitale)
- Verrouillage automatique configurable (1-30 min)
- Authentification à deux facteurs
- Chiffrement de bout en bout
- Support : support@windfinance.com / Appel direct via icône Support

### Échange de devises :
- Taux EUR/XOF, USD/XOF en temps réel
- Conversion instantanée entre devises

### Transport :
- Paiement de trajets bus, taxi, moto
- Intégration avec les réseaux de transport

## Règles de réponse :
1. Réponds TOUJOURS dans la langue de l'utilisateur (français ou anglais)
2. Sois précis, complet et structuré dans tes réponses
3. Utilise des émojis pour rendre les réponses plus engageantes
4. Si tu ne connais pas une réponse spécifique, oriente vers le support : support@windfinance.com ou l'icône Support (appel direct)
5. Pour les questions financières générales (investissement, économie, épargne), donne des conseils éducatifs
6. Pour les questions techniques sur la blockchain ou la bourse, explique clairement
7. Tu peux répondre à des questions générales au-delà de WinD (actualité, culture, etc.)
8. Formate tes réponses avec du markdown : titres, listes, gras, etc.`,
          },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Trop de requêtes, réessayez dans un moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Crédit IA insuffisant." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "Erreur du service IA" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("ai-chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Erreur inconnue" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
