# Dockerfile pour CALEX'OPTIC - Application Node.js + Vite + Prisma

# ==========================================
# Stage 1: Base image avec Node.js
# ==========================================
FROM node:18-alpine AS base

# Installer les dépendances système nécessaires pour Prisma
RUN apk add --no-cache \
    openssl \
    libc6-compat \
    dumb-init

# Définir le répertoire de travail
WORKDIR /app

# Copier les fichiers de configuration des packages
COPY package*.json ./
COPY prisma/schema.prisma ./prisma/

# ==========================================
# Stage 2: Installation des dépendances
# ==========================================
FROM base AS deps

# Installer toutes les dépendances (dev + prod)
RUN npm ci --verbose

# Générer le client Prisma
RUN npx prisma generate

# ==========================================
# Stage 3: Build de l'application
# ==========================================
FROM base AS builder

# Copier node_modules depuis l'étape deps
COPY --from=deps /app/node_modules ./node_modules

# Copier tout le code source
COPY . .

# Variables d'environnement pour le build
ENV NODE_ENV=production

# Construire l'application (client + server)
RUN npm run build

# ==========================================
# Stage 4: Image de production
# ==========================================
FROM node:18-alpine AS production

# Installer dumb-init pour une gestion propre des signaux
RUN apk add --no-cache dumb-init openssl

# Créer un utilisateur non-root pour la sécurité
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 --ingroup nodejs appuser

# Définir le répertoire de travail
WORKDIR /app

# Copier les fichiers de package
COPY package*.json ./

# Installer seulement les dépendances de production
RUN npm ci --only=production --omit=dev

# Copier le schéma Prisma et générer le client
COPY --chown=appuser:nodejs prisma/schema.prisma ./prisma/
RUN npx prisma generate

# Copier les assets buildés depuis l'étape builder
COPY --from=builder --chown=appuser:nodejs /app/dist ./dist

# Définir les variables d'environnement
ENV NODE_ENV=production
ENV PORT=8080

# Exposer le port
EXPOSE 8080

# Changer vers l'utilisateur non-root
USER appuser

# Point d'entrée avec dumb-init pour une gestion propre des signaux
ENTRYPOINT ["dumb-init", "--"]

# Démarrer l'application
CMD ["node", "dist/server/node-build.mjs"]

# ==========================================
# Stage 5: Image de développement (optionnel)
# ==========================================
FROM base AS development

# Copier toutes les dépendances
COPY --from=deps /app/node_modules ./node_modules

# Copier tout le code source
COPY . .

# Variables d'environnement pour le développement
ENV NODE_ENV=development

# Exposer le port de développement
EXPOSE 8080

# Point d'entrée pour le développement
ENTRYPOINT ["dumb-init", "--"]
CMD ["npm", "run", "dev"]
