# 📁 Fichiers Legacy CommonJS

Ce dossier contient les anciens scripts en syntaxe CommonJS qui ont été remplacés par des versions ESM.

## 🔄 Correspondance des Fichiers

| Ancien Fichier (CommonJS) | Nouveau Fichier (ESM) | Status |
|---------------------------|------------------------|---------|
| `setup-complete-application.js` | `../setup-complete-application.mjs` | ✅ Migré |
| `validate-all-modules.js` | `../validate-all-modules.mjs` | ✅ Migré |
| `quick-db-test.js` | `../quick-db-test.mjs` | ✅ Migré |
| `test-workshop-prescriptions.js` | `../test-workshop-prescriptions.mjs` | ✅ Migré |

## ⚠️ Important

Ces fichiers sont conservés pour référence uniquement. **Utilisez les nouvelles versions ESM** dans le répertoire racine.

### Utilisation des Nouveaux Scripts

```bash
# Ancien (ne plus utiliser)
node setup-complete-application.js

# Nouveau (à utiliser)
node setup-complete-application.mjs
# ou
npm run setup:complete
```

## 🗑️ Suppression

Ces fichiers peuvent être supprimés en toute sécurité une fois que vous avez confirmé que les nouvelles versions ESM fonctionnent correctement.

```bash
# Pour supprimer ce dossier complet
rm -rf legacy-commonjs/
```
