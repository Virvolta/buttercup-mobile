# Projet — buttercup-mobile (fork à maintenir)

Relance du mobile Buttercup (projet upstream **fermé**, dernier commit « Announce project closure »).
But : zéro crash, build fonctionnel, puis **parité de fonctionnalités avec buttercup-desktop**
(fork `buttercup-fork/buttercup-desktop`, v3.1.0, activement maintenu — la référence).

## Stack
React Native 0.72.7 / React 18.2.0 / TypeScript 4.8.4 / buttercup core 7.3.0 (npm)
UI : `@ui-kitten/components` (Eva Design) · Navigation : react-navigation · État : obstate
Cibles : Android (`android/`) + iOS (`ios/`, CocoaPods)

## Commandes
- Lint : `npm run lint`
- Tests : `npm test` (jest, `__tests__/`)
- Metro : `npm start` / `npm run start:nocache`
- Android : `npm run android` · iOS : `npm run ios` (+ `npm run pods:install`)
- Bundle iOS : `npm run build:ios`

## Stratégie de fork (mêmes conventions que buttercup-desktop)
- Remplacer les deps npm `@buttercup/*` et `buttercup` par les forks git au pattern
  `git+https://github.com/buttercup-fork/<repo>.git#master`
  (core, generator, importer, exporter, dropbox-client, googledrive-client, file-interface, fetch, channel-queue)
- L'org `buttercup-fork` existe déjà avec 17 repos — pas encore de `buttercup-mobile` :
  le forker dedans avant les premiers commits
- Docs : `docs/moving-from-upstream.md` (à écrire) + CHANGELOG.md tenu à jour
- Tickets : référence amont `B-xxx` / issue GitHub dans le message de commit

## Feuille de route de parité (analyse déc. 2026)
### Phase 0 — rendre l'app saine (branche `fix/base-modernisation`)
1. ~~TS 5.x~~ ✅ 5.4.5 + `@types/react-native` 0.72.8 (RN 0.72 ne bundle pas ses types)
   + `tsc --noEmit` à 0 erreur — commit b137f3f
2. ~~Deps buttercup-fork~~ ✅ core 8.2.0 via git+https, tests verts (la suite était
   cassée en amont : presets ESM, mocks natifs, import défaut d'App — tout réparé)
3. ~~`otpauth` 7.1.3 → 9.x~~ ✅ 9.6.0 (`@noble/hashes`, pur JS) + otpauth/@noble ajoutés
   aux transform patterns jest — API `URI.parse`/`generate` inchangée, aucun code à adapter
4. ~~`react-native-touch-id` → `react-native-biometrics`~~ ✅ 3.0.1 — `isSensorAvailable`
   + `simplePrompt` dans `source/services/biometrics.ts` (bonus : Android supporté,
   touch-id était iOS-only) ; mock jest adapté ; crash teardown spinner ui-kitten fixé
5. Note : `.npmrc` avec `legacy-peer-deps=true` (l'upstream forçait en CI)

### Phase 1 — fonctionnalités manquantes critiques (desktop → mobile)
- **Import** de coffres externes (Bitwarden/KeePass/LastPass/1Password/CSV) — via `@buttercup/importer` — ✅
  Picker de fichiers câblé : `FilePickerModal` (LocalFileSystemInterface, racine = dossier Documents).
- **Export CSV** — via `@buttercup/exporter` — ✅
  `shareVaultCSV()` avec fallback notification chemin si Share.share échoue sur Android.
- **Changement du mot de passe maître** (+ backup local auto) — ✅
  Flow 6 étapes : vérification → validation nouveau → backup chiffré → changement → sync biométrie → autofill.
- **Corbeille** : vue Trash, restaurer/vider (mobile force `isTrash: false` dans SearchScreen) — ✅
  Ecran dédié + menu "View Trash" + hooks react live. Limitation : restauration place en 1er groupe top-level
  (l'original parent group n'est pas persisté par le core buttercup).
- **Mise à niveau format A → B** du coffre — ✅

### Phase 2 — parité de confort
- Pièces jointes (UI + `supportsAttachments()` → true) — L
- Générateur mode « passphrase » (radio Words `disabled` en dur, PasswordGeneratorScreen:202) — M
- Préférences globales (langue, thème, timeout, verrouillage système) — L
- Biométrie avancée : `biometricForcePasswordCount` / `biometricForcePasswordMaxInterval` — S
- Lock/unlock par coffre individuel + réordonnancement des coffres — S
- WebDAV HTTP (insecure) avec dialogue d'avertissement — S
- OneDrive : absent des DEUX côtés (utiliser `buttercup-fork/onedrive-client`) — M

### Non portable (ne pas viser)
- electron-updater (distribution par stores), file-host/accès navigateur (spécifique desktop)

## Notes d'intégration Phase 1
- **Import** : `ImportExportCard` ouvre `FilePickerModal` (source/components/prompts/) —
  navigation dans le `LocalFileSystemInterface` (racine = DocumentDirectoryPath), filtre
  l'extension du format choisi puis appelle `importVaultFile(sourceID, path, formatIndex)`.
- **Corbeille** : `trash.ts` utilise `storeAutofillCredentials` après chaque mutation — pattern cohérent avec `buttercup.ts`.
  La restauration place toujours dans le 1er groupe top-level hors corbeille (limitation du core buttercup).
- **Mot de passe maître** : le backup est écrit avec `writePasswordChangeBackup` → nom fichier hyphens
  (`HH-mm-ss`) pour compatibilité Android. `dehydrateSource(source)` impératif après `changeMasterPassword`.
- **Exports/imports** : ESM transform via jest `transformIgnorePatterns` (`@buttercup` inclus).
- **Biometrics** : `updateBiometricPasswordForSource` remplace la clef SecureStorage JSON au changement de mdp;
  fallback en cas d'erreur = `disableBiometicsForSource`.

## Conventions
- Commits : conventional commits FR (`feat:`, `fix:`, `docs:`, `chore:`)
- Branches : `fix/<sujet>`, `feat/<sujet>` ; une feature de parité = une branche
- Docs et réponses en français ; identifiants de code en anglais
- Toujours vérifier le comportement desktop correspondant avant d'implémenter
  (source dans `/home/lilian/Documents/Dev/buttercup-desktop/source/`)

## Travail avec Claude Code
- Recherche large (plusieurs fichiers) → agent `explorer` ; point précis → Grep direct
- Tests → agent `test-runner` ; review du diff → agent `reviewer`
- `/ship` pour finaliser : lint + tests ciblés + review + commit

@.claude/rules-efficacite.md
