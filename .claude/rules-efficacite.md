# Règles d'efficacité (tokens)

- Ne jamais lire node_modules/, dist/, build/, coverage/, venv/, __pycache__/, target/, *.lock, *.min.js
- Cibler avec Grep/Glob avant de lire un fichier entier
- Recherche large (plusieurs fichiers) → agent explorer ; point précis → Grep direct
- Question de structure ou de rôle des fichiers : noms + ls suffisent, sans lecture ni délégation
- Réponses concises, pas de récapitulatif des actions effectuées
- Lancer uniquement les tests concernés, pas toute la suite
- Ne pas relire un fichier déjà lu sauf s'il a changé
- Style télégraphique : phrases courtes, pas d'intro ni de conclusion
- Jamais de blocs de code inchangés dans les réponses, seulement les diffs/lignes modifiées
- Pas d'explication sauf si demandée explicitement
- Skills : celle utilisée < 2×/semaine → off, celle qu'on veut voir mais rare → name-only (skillOverrides, settings global)
- MCP server non utilisé cette semaine → désactivé via /config (ses schemas coûtent chaque tour)
- Avant d'ajouter réglage, skill ou MCP : regarder /context pour mesurer son poids réel
