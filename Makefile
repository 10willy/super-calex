# Makefile pour CALEX'OPTIC Docker
# Facilite l'exécution des commandes Docker courantes

.PHONY: help install dev prod stop logs clean test backup status

# Variables
COMPOSE_DEV = docker-compose -f docker-compose.dev.yml
COMPOSE_PROD = docker-compose
PROJECT_NAME = calex-optic

# Couleurs pour l'affichage
BLUE = \033[0;34m
GREEN = \033[0;32m
YELLOW = \033[1;33m
RED = \033[0;31m
NC = \033[0m # No Color

##@ Aide
help: ## Afficher cette aide
	@echo -e "$(BLUE)🐳 CALEX'OPTIC Docker Commands$(NC)"
	@echo ""
	@awk 'BEGIN {FS = ":.*##"; printf "Usage: make $(GREEN)<target>$(NC)\n"} /^[a-zA-Z_-]+:.*?##/ { printf "  $(GREEN)%-15s$(NC) %s\n", $$1, $$2 } /^##@/ { printf "\n$(BLUE)%s$(NC)\n", substr($$0, 5) } ' $(MAKEFILE_LIST)

##@ Installation et Configuration
install: ## Installer et configurer l'environnement Docker
	@echo -e "$(BLUE)📦 Installation de l'environnement Docker...$(NC)"
	@if [ ! -f .env ]; then \
		echo -e "$(YELLOW)Copie du fichier .env.example vers .env$(NC)"; \
		cp .env.example .env; \
		echo -e "$(RED)⚠️  IMPORTANT: Modifiez le fichier .env avec vos vraies valeurs!$(NC)"; \
	fi
	@mkdir -p docker/data/{mysql,uploads,reports} docker/backups
	@echo -e "$(GREEN)✅ Environnement configuré$(NC)"

##@ Développement
dev: install ## Démarrer en mode développement
	@echo -e "$(BLUE)🚀 Démarrage en mode développement...$(NC)"
	$(COMPOSE_DEV) up -d --build
	@echo -e "$(GREEN)✅ Services de développement démarrés$(NC)"
	@echo -e "$(BLUE)🌐 Application: http://localhost:8080$(NC)"
	@echo -e "$(BLUE)📊 phpMyAdmin: make admin$(NC)"
	@echo -e "$(BLUE)📧 MailHog: make mail$(NC)"

dev-build: ## Rebuilder les images de développement
	@echo -e "$(BLUE)🔨 Reconstruction des images de développement...$(NC)"
	$(COMPOSE_DEV) build --no-cache

dev-logs: ## Afficher les logs de développement
	$(COMPOSE_DEV) logs -f

admin: ## Démarrer phpMyAdmin pour le développement
	@echo -e "$(BLUE)📊 Démarrage de phpMyAdmin...$(NC)"
	$(COMPOSE_DEV) --profile admin up -d phpmyadmin
	@echo -e "$(GREEN)📊 phpMyAdmin: http://localhost:8081$(NC)"

mail: ## Démarrer MailHog pour le développement
	@echo -e "$(BLUE)📧 Démarrage de MailHog...$(NC)"
	$(COMPOSE_DEV) --profile mail up -d mailhog
	@echo -e "$(GREEN)📧 MailHog: http://localhost:8025$(NC)"

##@ Production
prod: install ## Démarrer en mode production
	@echo -e "$(BLUE)🚀 Démarrage en mode production...$(NC)"
	@if grep -q "dev\|test\|example" .env 2>/dev/null; then \
		echo -e "$(RED)❌ Mots de passe par défaut détectés dans .env!$(NC)"; \
		echo -e "$(YELLOW)Changez-les avant le déploiement en production.$(NC)"; \
		exit 1; \
	fi
	$(COMPOSE_PROD) up -d --build
	@echo -e "$(GREEN)✅ Services de production démarrés$(NC)"
	@echo -e "$(BLUE)🌐 Application (Nginx): http://localhost$(NC)"
	@echo -e "$(BLUE)🌐 Application (Direct): http://localhost:8080$(NC)"

prod-build: ## Rebuilder les images de production
	@echo -e "$(BLUE)🔨 Reconstruction des images de production...$(NC)"
	$(COMPOSE_PROD) build --no-cache

prod-logs: ## Afficher les logs de production
	$(COMPOSE_PROD) logs -f

##@ Base de données
migrate: ## Exécuter les migrations Prisma
	@echo -e "$(BLUE)🗃️  Exécution des migrations Prisma...$(NC)"
	@if docker ps | grep -q calex-app-dev; then \
		$(COMPOSE_DEV) exec app-dev npx prisma migrate deploy; \
	elif docker ps | grep -q calex-app; then \
		$(COMPOSE_PROD) exec app npx prisma migrate deploy; \
	else \
		echo -e "$(RED)❌ Aucun container d'application en cours d'exécution$(NC)"; \
		exit 1; \
	fi

db-shell: ## Accéder au shell MySQL
	@echo -e "$(BLUE)🗃️  Connexion à la base de données...$(NC)"
	@if docker ps | grep -q calex-mysql-dev; then \
		$(COMPOSE_DEV) exec db-dev mysql -u calex_user -p calex_optic_dev; \
	elif docker ps | grep -q calex-mysql; then \
		$(COMPOSE_PROD) exec db mysql -u calex_user -p calex_optic; \
	else \
		echo -e "$(RED)❌ Aucun container MySQL en cours d'exécution$(NC)"; \
		exit 1; \
	fi

backup: ## Effectuer un backup de la base de données
	@echo -e "$(BLUE)💾 Backup de la base de données...$(NC)"
	$(COMPOSE_PROD) run --rm mysql-backup
	@echo -e "$(GREEN)✅ Backup terminé$(NC)"

##@ Gestion des services
stop: ## Arrêter tous les services
	@echo -e "$(BLUE)🛑 Arrêt des services...$(NC)"
	$(COMPOSE_PROD) down 2>/dev/null || true
	$(COMPOSE_DEV) down 2>/dev/null || true
	@echo -e "$(GREEN)✅ Services arrêtés$(NC)"

restart: stop ## Red��marrer les services (détecte le mode automatiquement)
	@echo -e "$(BLUE)🔄 Redémarrage des services...$(NC)"
	@if [ -f .env ] && grep -q "development" .env; then \
		make dev; \
	else \
		make prod; \
	fi

status: ## Afficher l'état des services
	@echo -e "$(BLUE)📊 État des services Docker:$(NC)"
	@echo ""
	@echo -e "$(YELLOW)Services de production:$(NC)"
	@$(COMPOSE_PROD) ps 2>/dev/null || echo "  Aucun service de production en cours"
	@echo ""
	@echo -e "$(YELLOW)Services de développement:$(NC)"
	@$(COMPOSE_DEV) ps 2>/dev/null || echo "  Aucun service de développement en cours"

logs: ## Afficher les logs (production par défaut)
	@if docker ps | grep -q calex-app-dev; then \
		$(COMPOSE_DEV) logs -f; \
	else \
		$(COMPOSE_PROD) logs -f; \
	fi

##@ Maintenance
clean: ## Nettoyer les containers et images non utilisés
	@echo -e "$(BLUE)🧹 Nettoyage Docker...$(NC)"
	docker system prune -f
	docker volume prune -f
	@echo -e "$(GREEN)✅ Nettoyage terminé$(NC)"

clean-all: stop ## Nettoyage complet (containers, images, volumes)
	@echo -e "$(RED)⚠️  Nettoyage complet - TOUTES les données seront perdues!$(NC)"
	@read -p "Êtes-vous sûr? [y/N] " -n 1 -r; \
	echo ""; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		docker-compose down -v --remove-orphans; \
		docker-compose -f docker-compose.dev.yml down -v --remove-orphans; \
		docker system prune -af --volumes; \
		echo -e "$(GREEN)✅ Nettoyage complet terminé$(NC)"; \
	else \
		echo -e "$(YELLOW)Nettoyage annulé$(NC)"; \
	fi

##@ Tests et Debug
test: ## Exécuter les tests Docker
	@echo -e "$(BLUE)🧪 Exécution des tests Docker...$(NC)"
	@chmod +x docker-test.sh 2>/dev/null || true
	./docker-test.sh all

test-config: ## Tester seulement la configuration
	@echo -e "$(BLUE)🔍 Test de la configuration Docker...$(NC)"
	docker-compose config --quiet
	docker-compose -f docker-compose.dev.yml config --quiet
	@echo -e "$(GREEN)✅ Configuration Docker valide$(NC)"

shell: ## Accéder au shell du container d'application
	@echo -e "$(BLUE)🐚 Accès au shell de l'application...$(NC)"
	@if docker ps | grep -q calex-app-dev; then \
		$(COMPOSE_DEV) exec app-dev sh; \
	elif docker ps | grep -q calex-app; then \
		$(COMPOSE_PROD) exec app sh; \
	else \
		echo -e "$(RED)❌ Aucun container d'application en cours d'exécution$(NC)"; \
		exit 1; \
	fi

##@ Raccourcis rapides
up: dev ## Alias pour 'make dev'
down: stop ## Alias pour 'make stop'
build: dev-build ## Alias pour 'make dev-build'
ps: status ## Alias pour 'make status'

# Définir 'help' comme cible par défaut
.DEFAULT_GOAL := help
