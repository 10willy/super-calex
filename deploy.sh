#!/bin/bash

# Script de déploiement CALEX'OPTIC avec Docker
# Usage: ./deploy.sh [dev|prod|stop|logs|backup]

set -euo pipefail

# Configuration
PROJECT_NAME="calex-optic"
ENV_FILE=".env"

# Couleurs pour les logs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Fonctions utilitaires
log() {
    echo -e "${GREEN}[$(date '+%Y-%m-%d %H:%M:%S')] $1${NC}"
}

warn() {
    echo -e "${YELLOW}[WARN] $1${NC}"
}

error() {
    echo -e "${RED}[ERROR] $1${NC}" >&2
    exit 1
}

info() {
    echo -e "${BLUE}[INFO] $1${NC}"
}

# Vérification des prérequis
check_requirements() {
    log "Vérification des prérequis..."
    
    if ! command -v docker &> /dev/null; then
        error "Docker n'est pas installé"
    fi
    
    if ! command -v docker-compose &> /dev/null; then
        error "Docker Compose n'est pas installé"
    fi
    
    log "Prérequis OK"
}

# Préparation de l'environnement
prepare_environment() {
    log "Préparation de l'environnement..."
    
    # Copier le fichier .env d'exemple s'il n'existe pas
    if [[ ! -f "$ENV_FILE" ]]; then
        warn "Fichier .env non trouvé, copie depuis .env.example"
        cp .env.example "$ENV_FILE"
        warn "IMPORTANT: Modifiez le fichier .env avec vos vraies valeurs avant de continuer"
        read -p "Appuyez sur Entrée après avoir modifié le fichier .env..."
    fi
    
    # Créer les répertoires nécessaires
    log "Création des répertoires de données..."
    mkdir -p docker/data/{mysql,uploads,reports} docker/backups
    
    # Définir les permissions (si possible)
    if command -v chmod &> /dev/null; then
        chmod +x docker/backup/backup-script.sh 2>/dev/null || warn "Impossible de définir les permissions du script de backup"
    fi
}

# Déploiement en développement
deploy_dev() {
    log "Déploiement en mode développement..."
    
    # Arrêter les services existants
    docker-compose -f docker-compose.dev.yml down 2>/dev/null || true
    
    # Construire et démarrer les services
    docker-compose -f docker-compose.dev.yml up -d --build
    
    log "Services de développement démarrés"
    info "Application disponible sur: http://localhost:8080"
    info "phpMyAdmin disponible sur: http://localhost:8081 (avec --profile admin)"
    info "MailHog disponible sur: http://localhost:8025 (avec --profile mail)"
    
    # Attendre que la base de données soit prête
    log "Attente de la disponibilité de la base de données..."
    sleep 10
    
    # Exécuter les migrations Prisma
    log "Exécution des migrations Prisma..."
    docker-compose -f docker-compose.dev.yml exec app-dev npx prisma migrate deploy || warn "Échec des migrations, vérifiez la base de données"
    
    log "Déploiement de développement terminé ✅"
}

# Déploiement en production
deploy_prod() {
    log "Déploiement en mode production..."
    
    # Vérification de sécurité
    if grep -q "password" "$ENV_FILE" | grep -q "dev\|test\|example"; then
        error "Mots de passe par défaut détectés dans .env. Changez-les avant le déploiement en production!"
    fi
    
    # Arrêter les services existants
    docker-compose down 2>/dev/null || true
    
    # Construire et démarrer les services
    docker-compose up -d --build
    
    log "Services de production démarrés"
    info "Application disponible sur: http://localhost (via Nginx)"
    info "Application directe sur: http://localhost:8080"
    
    # Attendre que la base de données soit prête
    log "Attente de la disponibilité de la base de données..."
    sleep 15
    
    # Exécuter les migrations Prisma
    log "Exécution des migrations Prisma..."
    docker-compose exec app npx prisma migrate deploy || warn "Échec des migrations, vérifiez la base de données"
    
    log "Déploiement de production terminé ✅"
}

# Arrêt des services
stop_services() {
    log "Arrêt des services..."
    docker-compose down
    docker-compose -f docker-compose.dev.yml down 2>/dev/null || true
    log "Services arrêtés ✅"
}

# Affichage des logs
show_logs() {
    local service="${2:-}"
    if [[ -n "$service" ]]; then
        docker-compose logs -f "$service"
    else
        docker-compose logs -f
    fi
}

# Backup de la base de données
backup_database() {
    log "Lancement du backup de la base de données..."
    docker-compose run --rm mysql-backup
    log "Backup terminé ✅"
}

# État des services
show_status() {
    log "État des services Docker:"
    docker-compose ps
    echo
    info "Pour voir les logs: ./deploy.sh logs [service]"
    info "Pour arrêter: ./deploy.sh stop"
}

# Fonction principale
main() {
    local command="${1:-help}"
    
    case "$command" in
        dev)
            check_requirements
            prepare_environment
            deploy_dev
            show_status
            ;;
        prod)
            check_requirements
            prepare_environment
            deploy_prod
            show_status
            ;;
        stop)
            stop_services
            ;;
        logs)
            show_logs "$@"
            ;;
        backup)
            backup_database
            ;;
        status)
            show_status
            ;;
        help|*)
            echo "Usage: $0 [dev|prod|stop|logs|backup|status]"
            echo
            echo "Commandes disponibles:"
            echo "  dev     - Déploiement en mode développement"
            echo "  prod    - Déploiement en mode production"
            echo "  stop    - Arrêt de tous les services"
            echo "  logs    - Affichage des logs (optionnel: nom du service)"
            echo "  backup  - Backup de la base de données"
            echo "  status  - État des services"
            echo "  help    - Affichage de cette aide"
            echo
            echo "Exemples:"
            echo "  $0 dev                 # Démarrage en développement"
            echo "  $0 prod                # Démarrage en production"
            echo "  $0 logs app            # Logs de l'application"
            echo "  $0 backup              # Backup de la base"
            exit 0
            ;;
    esac
}

# Exécution
main "$@"
