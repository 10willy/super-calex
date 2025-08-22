#!/bin/bash

# Script de test pour la configuration Docker de CALEX'OPTIC

set -euo pipefail

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Compteurs
TESTS_TOTAL=0
TESTS_PASSED=0
TESTS_FAILED=0

# Fonctions utilitaires
log() {
    echo -e "${GREEN}[TEST] $1${NC}"
}

error() {
    echo -e "${RED}[FAIL] $1${NC}"
    ((TESTS_FAILED++))
}

success() {
    echo -e "${GREEN}[PASS] $1${NC}"
    ((TESTS_PASSED++))
}

warn() {
    echo -e "${YELLOW}[WARN] $1${NC}"
}

info() {
    echo -e "${BLUE}[INFO] $1${NC}"
}

# Test une commande
test_command() {
    local description="$1"
    local command="$2"
    local expected_exit_code="${3:-0}"
    
    ((TESTS_TOTAL++))
    
    if eval "$command" &>/dev/null; then
        local exit_code=0
    else
        local exit_code=$?
    fi
    
    if [[ $exit_code -eq $expected_exit_code ]]; then
        success "$description"
        return 0
    else
        error "$description (exit code: $exit_code, expected: $expected_exit_code)"
        return 1
    fi
}

# Test un service HTTP
test_http_service() {
    local description="$1"
    local url="$2"
    local expected_status="${3:-200}"
    local timeout="${4:-10}"
    
    ((TESTS_TOTAL++))
    
    local status_code
    if status_code=$(curl -s -o /dev/null -w "%{http_code}" --max-time "$timeout" "$url" 2>/dev/null); then
        if [[ "$status_code" == "$expected_status" ]]; then
            success "$description (HTTP $status_code)"
            return 0
        else
            error "$description (HTTP $status_code, expected: $expected_status)"
            return 1
        fi
    else
        error "$description (connexion impossible)"
        return 1
    fi
}

# Test de connectivité base de données
test_database_connection() {
    local description="$1"
    local container="$2"
    local db_name="$3"
    local user="$4"
    local password="$5"
    
    ((TESTS_TOTAL++))
    
    if docker-compose exec -T "$container" mysql -u "$user" -p"$password" -e "SELECT 1" "$db_name" &>/dev/null; then
        success "$description"
        return 0
    else
        error "$description"
        return 1
    fi
}

# Tests de prérequis
test_prerequisites() {
    log "=== Tests des prérequis ==="
    
    test_command "Docker installé" "command -v docker"
    test_command "Docker Compose installé" "command -v docker-compose"
    test_command "Docker daemon en cours d'exécution" "docker info"
    
    echo
}

# Tests de configuration
test_configuration() {
    log "=== Tests de configuration ==="
    
    test_command "Dockerfile existe" "test -f Dockerfile"
    test_command "docker-compose.yml existe" "test -f docker-compose.yml"
    test_command "docker-compose.dev.yml existe" "test -f docker-compose.dev.yml"
    test_command ".dockerignore existe" "test -f .dockerignore"
    test_command "Configuration MySQL existe" "test -f docker/mysql/my.cnf"
    test_command "Configuration Nginx existe" "test -f docker/nginx/nginx.conf"
    test_command "Script de backup existe" "test -f docker/backup/backup-script.sh"
    
    # Test de syntaxe Docker Compose
    test_command "docker-compose.yml syntaxe valide" "docker-compose config --quiet"
    test_command "docker-compose.dev.yml syntaxe valide" "docker-compose -f docker-compose.dev.yml config --quiet"
    
    echo
}

# Tests de build
test_build() {
    local mode="$1"
    log "=== Tests de build ($mode) ==="
    
    if [[ "$mode" == "dev" ]]; then
        test_command "Build image développement" "docker-compose -f docker-compose.dev.yml build --no-cache"
    else
        test_command "Build image production" "docker-compose build --no-cache"
    fi
    
    echo
}

# Tests des services
test_services() {
    local mode="$1"
    log "=== Tests des services ($mode) ==="
    
    local compose_file=""
    local app_service="app"
    local db_service="db"
    
    if [[ "$mode" == "dev" ]]; then
        compose_file="-f docker-compose.dev.yml"
        app_service="app-dev"
        db_service="db-dev"
    fi
    
    # Démarrer les services
    info "Démarrage des services..."
    if eval "docker-compose $compose_file up -d"; then
        success "Services démarrés"
        ((TESTS_PASSED++))
    else
        error "Échec du démarrage des services"
        ((TESTS_FAILED++))
        return 1
    fi
    ((TESTS_TOTAL++))
    
    # Attendre que les services soient prêts
    info "Attente de la disponibilité des services..."
    sleep 15
    
    # Tests de santé des containers
    test_command "Container application en cours d'exécution" "docker-compose $compose_file ps $app_service | grep -q 'Up'"
    test_command "Container base de données en cours d'exécution" "docker-compose $compose_file ps $db_service | grep -q 'Up'"
    
    # Tests de connectivité
    if [[ "$mode" == "dev" ]]; then
        test_http_service "Application accessible (dev)" "http://localhost:8080"
        test_database_connection "Base de données accessible (dev)" "$db_service" "calex_optic_dev" "calex_user" "calex_dev_password"
    else
        test_http_service "Application accessible (prod)" "http://localhost:8080"
        test_http_service "Nginx accessible" "http://localhost:80"
        test_database_connection "Base de données accessible (prod)" "$db_service" "calex_optic" "calex_user" "\${MYSQL_PASSWORD:-calex_secure_password}"
    fi
    
    echo
}

# Tests de nettoyage
test_cleanup() {
    local mode="$1"
    log "=== Nettoyage ($mode) ==="
    
    local compose_file=""
    if [[ "$mode" == "dev" ]]; then
        compose_file="-f docker-compose.dev.yml"
    fi
    
    test_command "Arrêt des services" "docker-compose $compose_file down"
    
    echo
}

# Tests de volumes
test_volumes() {
    log "=== Tests des volumes ==="
    
    test_command "Répertoire data existe" "test -d docker/data"
    test_command "Répertoire mysql existe" "test -d docker/data/mysql"
    test_command "Répertoire uploads existe" "test -d docker/data/uploads"
    test_command "Répertoire reports existe" "test -d docker/data/reports"
    test_command "Répertoire backups existe" "test -d docker/backups"
    
    echo
}

# Tests de sécurité
test_security() {
    log "=== Tests de sécurité ==="
    
    # Vérifier que les mots de passe par défaut ne sont pas utilisés
    if [[ -f .env ]]; then
        if grep -q "password.*dev\|password.*test\|password.*example" .env; then
            error "Mots de passe par défaut détectés dans .env"
        else
            success "Pas de mots de passe par défaut dans .env"
        fi
        ((TESTS_TOTAL++))
    else
        warn "Fichier .env non trouvé - créez-le depuis .env.example"
    fi
    
    # Vérifier que les ports sensibles ne sont pas exposés
    if docker-compose config | grep -q "3306:3306"; then
        warn "Port MySQL exposé publiquement (3306) - considérez la restriction"
    else
        success "Port MySQL non exposé publiquement"
        ((TESTS_PASSED++))
    fi
    ((TESTS_TOTAL++))
    
    echo
}

# Rapport final
show_report() {
    echo
    log "=== RAPPORT FINAL ==="
    echo -e "Tests exécutés: ${BLUE}$TESTS_TOTAL${NC}"
    echo -e "Tests réussis:  ${GREEN}$TESTS_PASSED${NC}"
    echo -e "Tests échoués:  ${RED}$TESTS_FAILED${NC}"
    
    local success_rate=$((TESTS_PASSED * 100 / TESTS_TOTAL))
    echo -e "Taux de réussite: ${BLUE}$success_rate%${NC}"
    
    if [[ $TESTS_FAILED -eq 0 ]]; then
        echo -e "${GREEN}✅ Tous les tests ont réussi ! Configuration Docker OK${NC}"
        return 0
    else
        echo -e "${RED}❌ $TESTS_FAILED test(s) ont échoué. Vérifiez la configuration.${NC}"
        return 1
    fi
}

# Fonction principale
main() {
    local mode="${1:-all}"
    
    echo -e "${BLUE}🐳 Tests Docker pour CALEX'OPTIC${NC}"
    echo -e "${BLUE}Mode: $mode${NC}"
    echo
    
    case "$mode" in
        "prerequisites"|"prereq")
            test_prerequisites
            ;;
        "config")
            test_configuration
            ;;
        "build")
            test_configuration
            test_build "prod"
            ;;
        "dev")
            test_prerequisites
            test_configuration
            test_volumes
            test_build "dev"
            test_services "dev"
            test_cleanup "dev"
            ;;
        "prod")
            test_prerequisites
            test_configuration
            test_volumes
            test_security
            test_build "prod"
            test_services "prod"
            test_cleanup "prod"
            ;;
        "all")
            test_prerequisites
            test_configuration
            test_volumes
            test_security
            
            # Test développement
            test_build "dev"
            test_services "dev"
            test_cleanup "dev"
            
            # Test production
            test_build "prod"
            test_services "prod"
            test_cleanup "prod"
            ;;
        *)
            echo "Usage: $0 [prerequisites|config|build|dev|prod|all]"
            echo
            echo "Modes disponibles:"
            echo "  prerequisites - Tests des prérequis seulement"
            echo "  config       - Tests de configuration seulement"
            echo "  build        - Tests de build seulement"
            echo "  dev          - Tests complets en mode développement"
            echo "  prod         - Tests complets en mode production"
            echo "  all          - Tous les tests (par défaut)"
            exit 1
            ;;
    esac
    
    show_report
}

# Gestion des signaux
trap 'echo -e "\n${YELLOW}Tests interrompus${NC}"; exit 130' INT TERM

# Exécution
main "$@"
