---
description: Initialiser CLAUDE.md d'un projet neuf ou resté au stade template, en économisant le contexte.
---

Objectif : sortir CLAUDE.md du stade template sans lire tout le repo en conversation principale.

1. Délègue à l'agent `explorer` : fichiers racine, manifestes (package.json / pyproject.toml / go.mod / Cargo.toml), presence de Makefile, CI, dossier de tests.
2. Remplis SANS redemander les sections Stack et Commandes à partir du retour d'explorer et des scripts réellement présents.
3. Pose ensuite MAXIMUM 4 questions, en une seule fois, uniquement sur l'irréductible :
   - but du projet en 2-3 lignes
   - conventions de commits/branches si `git log --oneline -20` ne permet pas de les deviner
   - zones sensibles ou interdites
   - langue des docs et des réponses
4. Écris CLAUDE.md en place : ne jamais supprimer une section déjà remplie à la main, garder la ligne `@.claude/rules-efficacite.md`.
5. Réponse finale : 5 lignes max — ce qui est rempli, ce qui reste en `<!-- ... -->`.
