# 🐳 Docker Setup pour CALEX'OPTIC

Cette documentation explique comment déployer l'application CALEX'OPTIC avec Docker et Docker Compose.

## 📋 Prérequis

- **Docker** (version 20.10+)
- **Docker Compose** (version 2.0+)
- **Git** pour cloner le repository
- **Au moins 2GB de RAM libre** pour MySQL

### Installation Docker (Ubuntu/Debian)
```bash
# Installer Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Installer Docker Compose
sudo apt-get update
sudo apt-get install docker-compose-plugin

# Ajouter votre utilisateur au groupe docker
sudo usermod -aG docker $USER
# Redémarrer la session ou exécuter: newgrp docker
```

## 🚀 Démarrage Rapide

### 1. Cloner le projet
```bash
git clone <votre-repo>
cd calex-optic
```

### 2. Configuration des variables d'environnement
```bash
# Copier le fichier d'exemple
cp .env.example .env

# Éditer le fichier .env avec vos valeurs
nano .env
```

**⚠️ IMPORTANT**: Changez **tous** les mots de passe par défaut dans le fichier `.env` !

### 3. Déploiement

#### Mode Développement
```bash
# Méthode 1: Script automatique
./deploy.sh dev

# Méthode 2: Docker Compose manuel
docker-compose -f docker-compose.dev.yml up -d --build
```

#### Mode Production
```bash
# Méthode 1: Script automatique  
./deploy.sh prod

# Méthode 2: Docker Compose manuel
docker-compose up -d --build
```

## 🏗️ Architecture Docker

### Services Développement (`docker-compose.dev.yml`)
- **app-dev**: Application Node.js avec hot reload
- **db-dev**: MySQL 8.0 pour développement
- **phpmyadmin**: Interface web MySQL (optionnel avec `--profile admin`)
- **mailhog**: Serveur mail de test (optionnel avec `--profile mail`)

### Services Production (`docker-compose.yml`)
- **app**: Application Node.js optimisée
- **db**: MySQL 8.0 avec configuration production
- **nginx**: Reverse proxy avec SSL et cache
- **mysql-backup**: Service de backup automatique

## 🌐 URLs d'Accès

### Développement
- **Application**: http://localhost:8080
- **phpMyAdmin**: http://localhost:8081 (si activé)
- **MailHog**: http://localhost:8025 (si activé)
- **MySQL Direct**: localhost:3307

### Production
- **Application (Nginx)**: http://localhost
- **Application (Direct)**: http://localhost:8080
- **MySQL Direct**: localhost:3306

## 🔧 Commandes Utiles

### Gestion des Services
```bash
# Démarrer en développement
./deploy.sh dev

# Démarrer en production
./deploy.sh prod

# Arrêter tous les services
./deploy.sh stop

# Voir l'état des services
./deploy.sh status

# Voir les logs
./deploy.sh logs
./deploy.sh logs app  # Logs d'un service spécifique
```

### Base de Données
```bash
# Backup de la base de données
./deploy.sh backup

# Exécuter les migrations Prisma
docker-compose exec app npx prisma migrate deploy

# Accéder à la base de données
docker-compose exec db mysql -u calex_user -p calex_optic

# Réinitialiser la base de données
docker-compose exec app npx prisma migrate reset
```

### Développement
```bash
# Accéder au container de l'app
docker-compose -f docker-compose.dev.yml exec app-dev sh

# Installer de nouvelles dépendances
docker-compose -f docker-compose.dev.yml exec app-dev npm install package-name

# Générer le client Prisma
docker-compose -f docker-compose.dev.yml exec app-dev npx prisma generate

# Démarrer avec des services optionnels
docker-compose -f docker-compose.dev.yml --profile admin --profile mail up -d
```

## 📁 Structure des Fichiers Docker

```
docker/
├── backup/
│   └── backup-script.sh          # Script de backup MySQL
├── mysql/
│   ├── my.cnf                     # Configuration MySQL production
│   ├── dev.cnf                    # Configuration MySQL développement
│   └── init/                      # Scripts d'initialisation
├── nginx/
│   ├── nginx.conf                 # Configuration Nginx principale
│   └── conf.d/
│       └── calex.conf             # Configuration serveur CALEX'OPTIC
└── data/                          # Volumes de données persistantes
    ├── mysql/                     # Données MySQL
    ├── uploads/                   # Fichiers uploadés
    └── reports/                   # Rapports générés
```

## 🔒 Configuration SSL (Production)

Pour activer HTTPS en production:

1. **Obtenir des certificats SSL**
```bash
# Avec Let's Encrypt (recommandé)
sudo apt install certbot
sudo certbot certonly --standalone -d votre-domaine.com
```

2. **Copier les certificats**
```bash
mkdir -p docker/nginx/certs
sudo cp /etc/letsencrypt/live/votre-domaine.com/fullchain.pem docker/nginx/certs/cert.pem
sudo cp /etc/letsencrypt/live/votre-domaine.com/privkey.pem docker/nginx/certs/key.pem
```

3. **Décommenter la configuration HTTPS** dans `docker/nginx/conf.d/calex.conf`

4. **Redémarrer Nginx**
```bash
docker-compose restart nginx
```

## 💾 Backup et Restauration

### Backup Automatique
```bash
# Backup manuel
./deploy.sh backup

# Backup via Docker Compose
docker-compose run --rm mysql-backup

# Lister les backups
docker-compose run --rm mysql-backup list
```

### Restauration
```bash
# Restaurer depuis un backup
docker-compose exec db mysql -u root -p < backup_file.sql

# Ou utiliser les volumes Docker
docker run --rm -v calex-mysql-data:/var/lib/mysql mysql:8.0 mysql_restore_command
```

## 🔧 Dépannage

### Problèmes Courants

#### 1. Port déjà utilisé
```bash
# Vérifier les ports utilisés
sudo netstat -tlnp | grep :8080

# Changer le port dans docker-compose.yml
ports:
  - "8081:8080"  # Utiliser 8081 au lieu de 8080
```

#### 2. Problèmes de permissions
```bash
# Corriger les permissions des volumes
sudo chown -R $USER:$USER docker/data/
```

#### 3. Base de données inaccessible
```bash
# Vérifier les logs MySQL
docker-compose logs db

# Recréer le volume MySQL
docker-compose down -v
docker volume prune
./deploy.sh prod
```

#### 4. Application ne démarre pas
```bash
# Vérifier les logs de l'application
docker-compose logs app

# Reconstruire l'image sans cache
docker-compose build --no-cache app
```

### Logs de Débogage
```bash
# Logs en temps réel
docker-compose logs -f

# Logs d'un service spécifique
docker-compose logs -f app
docker-compose logs -f db

# Logs avec horodatage
docker-compose logs -f -t
```

## 📊 Monitoring

### Santé des Services
```bash
# Vérifier l'état de santé
docker-compose ps

# Statistiques d'utilisation
docker stats

# Logs de santé Nginx
curl http://localhost/health
```

### Métriques de Performance
```bash
# Utilisation mémoire/CPU
docker-compose exec app top

# Espace disque des volumes
docker system df
docker volume ls
```

## 🔄 Mise à Jour

### Mise à Jour de l'Application
```bash
# Arrêter les services
./deploy.sh stop

# Récupérer les dernières modifications
git pull origin main

# Reconstruire et redémarrer
./deploy.sh prod
```

### Mise à Jour des Images Docker
```bash
# Récupérer les dernières images
docker-compose pull

# Reconstruire avec les nouvelles images
docker-compose up -d --build
```

## ⚡ Optimisations

### Performance
- **Volumes SSD**: Utilisez des SSD pour les volumes MySQL
- **RAM**: Allouez au moins 2GB à MySQL
- **CPU**: Utilisez plusieurs cœurs pour Node.js

### Sécurité
- **Mots de passe forts**: Changez tous les mots de passe par défaut
- **Firewall**: Configurez un firewall pour limiter l'accès
- **SSL**: Utilisez HTTPS en production
- **Backups chiffrés**: Chiffrez vos backups

## 📞 Support

Si vous rencontrez des problèmes:

1. **Vérifiez les logs**: `./deploy.sh logs`
2. **Consultez la documentation**: Ce fichier README
3. **Vérifiez les issues GitHub**: Problèmes connus
4. **Contactez l'équipe**: support technique

---

**🎉 Votre application CALEX'OPTIC est maintenant containerisée et prête pour le déploiement !**
