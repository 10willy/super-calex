#!/bin/bash

# Script de backup automatique pour CALEX'OPTIC MySQL
# Ce script peut être exécuté via cron ou en mode one-shot

set -euo pipefail

# Configuration
DB_HOST="db"
DB_NAME="calex_optic"
DB_USER="root"
DB_PASSWORD="${MYSQL_ROOT_PASSWORD:-root_secure_password}"
BACKUP_DIR="/backups"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"

# Fonctions utilitaires
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1"
}

error() {
    log "ERROR: $1" >&2
    exit 1
}

# Vérification de la connectivité
check_connection() {
    log "Vérification de la connexion à la base de données..."
    if ! mysqladmin ping -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASSWORD" --silent; then
        error "Impossible de se connecter à la base de données"
    fi
    log "Connexion à la base de données OK"
}

# Création du répertoire de backup
prepare_backup_dir() {
    log "Préparation du répertoire de backup..."
    mkdir -p "$BACKUP_DIR"
    if [[ ! -w "$BACKUP_DIR" ]]; then
        error "Le répertoire de backup n'est pas accessible en écriture: $BACKUP_DIR"
    fi
}

# Fonction de backup
perform_backup() {
    local timestamp=$(date '+%Y%m%d_%H%M%S')
    local backup_file="${BACKUP_DIR}/calex_optic_backup_${timestamp}.sql.gz"
    
    log "Début du backup: $backup_file"
    
    # Dump de la base de données avec compression
    if mysqldump \
        -h "$DB_HOST" \
        -u "$DB_USER" \
        -p"$DB_PASSWORD" \
        --single-transaction \
        --routines \
        --triggers \
        --events \
        --add-drop-database \
        --databases "$DB_NAME" | gzip > "$backup_file"; then
        
        log "Backup réussi: $backup_file"
        log "Taille du backup: $(du -h "$backup_file" | cut -f1)"
        
        # Vérification de l'intégrité
        if gunzip -t "$backup_file"; then
            log "Vérification de l'intégrité OK"
        else
            error "Échec de la vérification de l'intégrité du backup"
        fi
    else
        error "Échec du backup"
    fi
}

# Nettoyage des anciens backups
cleanup_old_backups() {
    log "Nettoyage des backups anciens (plus de ${RETENTION_DAYS} jours)..."
    
    local deleted_count=0
    while IFS= read -r -d '' file; do
        log "Suppression: $(basename "$file")"
        rm "$file"
        ((deleted_count++))
    done < <(find "$BACKUP_DIR" -name "calex_optic_backup_*.sql.gz" -type f -mtime +${RETENTION_DAYS} -print0)
    
    if [[ $deleted_count -gt 0 ]]; then
        log "Supprimé $deleted_count ancien(s) backup(s)"
    else
        log "Aucun ancien backup à supprimer"
    fi
}

# Liste des backups existants
list_backups() {
    log "Backups disponibles:"
    find "$BACKUP_DIR" -name "calex_optic_backup_*.sql.gz" -type f -printf "%T@ %Tc %s %p\n" | sort -n | while read -r timestamp date_str size path; do
        size_human=$(numfmt --to=iec "$size")
        echo "  $(basename "$path") - $date_str ($size_human)"
    done
}

# Fonction principale
main() {
    local mode="${1:-backup}"
    
    case "$mode" in
        backup)
            log "=== Début du backup automatique CALEX'OPTIC ==="
            check_connection
            prepare_backup_dir
            perform_backup
            cleanup_old_backups
            list_backups
            log "=== Backup terminé avec succès ==="
            ;;
        list)
            list_backups
            ;;
        cleanup)
            cleanup_old_backups
            ;;
        *)
            echo "Usage: $0 [backup|list|cleanup]"
            echo "  backup  - Effectue un backup complet (défaut)"
            echo "  list    - Liste les backups disponibles"
            echo "  cleanup - Nettoie les anciens backups"
            exit 1
            ;;
    esac
}

# Gestion des signaux pour un arrêt propre
trap 'log "Script interrompu"; exit 130' INT TERM

# Exécution
main "$@"
