---
name: ship
description: Workflow de finalisation - lint, tests ciblés via test-runner, review via reviewer, commit. À utiliser quand l'utilisateur dit "ship" ou veut finaliser/commit une feature.
---
1. Lance le lint sur les fichiers modifiés uniquement
2. Délègue les tests à l'agent test-runner (fichiers concernés seulement)
3. Délègue la review du git diff à l'agent reviewer
4. Si tout est vert : propose un message de commit conventionnel court
5. Réponse finale : 5 lignes max, pas de récapitulatif détaillé
