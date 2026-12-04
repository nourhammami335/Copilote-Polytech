# decathlon-smart-description – Description Produit Caméléon (Nuit de l'Info 2026 × Decathlon)

Fiche produit dont l'interface, le discours et les fonctions changent selon l'article
(chaussettes RS 100 vs vélo gravel Van Rysel GRVL AF).

## Lancer
```bash
cd back_end && npm install && npm start          # API sur :3000
cd front_end/front_end && npm install && npm start # Angular sur :4200 (proxy /api)
```
IA optionnelle (Groq) : copiez `back_end/.env.example` en `back_end/.env` et renseignez `GROQ_API_KEY` (le fichier `.env` est ignoré par git). Alternative : `ANTHROPIC_API_KEY`. Modèle réglable via `LLM_MODEL`.
Sans clé, tout fonctionne en **mode dégradé** (règles locales), l'interface l'indique.

## Niveaux du défi
1. **Interface variable** : `archetype` `everyday` (lots/couleurs, résistance, pointure) vs `technical` (onglets : géométrie, composants, atelier/dispo, terrain).
2. **UX & écosystème** : guide des tailles intelligent, accessoires, seconde vie / réparabilité / CO₂, mises en situation.
3. **Accessibilité** : navigation clavier, lien d'évitement, tablist ARIA, contrastes, lecture épurée, taille du texte, police facile, synthèse vocale.
4. **IA contextuelle (Groq)** : fiche reformulée débutant/expert (résumé, conseils, glossaire), tri des avis expliqué avec synthèse points forts / réserves, et questions libres répondues uniquement à partir de la fiche. Sans clé, la fiche officielle reste affichée sans les blocs IA.

## Données
`back_end/data/products.json` est généré depuis les JSON du défi par `back_end/scripts/build-data.py`.
Avis, accessoires, services d'atelier et scores de réparabilité sont des **données de démonstration**.
