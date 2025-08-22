Write-Host "🧹 Nettoyage complet de Prisma et Node_modules..." -ForegroundColor Yellow

# 1. Stopper tous les processus Node.js
taskkill /F /IM node.exe /T 2>$null

# 2. Supprimer node_modules et package-lock.json
if (Test-Path "node_modules") {
    Remove-Item -Recurse -Force "node_modules"
}
if (Test-Path "package-lock.json") {
    Remove-Item -Force "package-lock.json"
}

# 3. Supprimer le cache Prisma local
$prismaCache = "$env:LOCALAPPDATA\Prisma"
if (Test-Path $prismaCache) {
    Remove-Item -Recurse -Force $prismaCache
}

Write-Host "✅ Nettoyage terminé, réinstallation en cours..." -ForegroundColor Green

# 4. Réinstaller les dépendances
npm install

# 5. Forcer la génération du client Prisma
npx prisma generate --force

Write-Host "🚀 Réparation terminée ! Prisma est prêt à l'emploi." -ForegroundColor Cyan
