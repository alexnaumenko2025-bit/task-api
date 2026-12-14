COMPOSE := docker compose
DEV := $(COMPOSE) -f compose.yaml -f compose.dev.yaml
TOOLS := $(DEV) run --rm --build tools
MIGRATE := $(DEV) run --rm --build migrate

export HOST_UID := $(shell id -u)
export HOST_GID := $(shell id -g)

.DEFAULT_GOAL := help
.PHONY: help up dev down build token install test lint format migrate migration revert logs shell

help: ## Show this help
	@grep -E '^[a-z]+:.*## ' $(MAKEFILE_LIST) | awk -F ':.*## ' '{printf "  %-12s %s\n", $$1, $$2}'

up: ## Start the production-like environment
	$(COMPOSE) up --build

dev: ## Start development with reload
	$(DEV) up --build

down: ## Stop containers, keep database data
	$(DEV) down

build: ## Build the production image
	$(COMPOSE) build

token: ## Print an access token: make token USER=alice
	$(if $(filter command line,$(origin USER)),,$(error Usage: make token USER=alice))
	@$(COMPOSE) build --quiet keys >&2
	@$(COMPOSE) run --rm -T token '$(USER)'

install: ## Update the lockfile; add packages with PKG="name" or PKG="-D name"
	$(DEV) run --rm --build deps npm install --package-lock-only --no-audit --no-fund $(PKG)
	$(DEV) build api
	@echo 'If "make dev" is running, restart it to load the new dependencies.'

test: ## Run tests
	$(TOOLS) npm test

lint: ## Lint, check formatting and types
	$(TOOLS) npm run lint

format: ## Format sources
	$(TOOLS) npm run format

migrate: ## Apply migrations built from the current sources
	$(MIGRATE)

migration: ## Generate a migration: make migration NAME=AddPriority
	$(if $(NAME),,$(error Usage: make migration NAME=AddPriority))
	$(MIGRATE) npm run migration:generate -- src/database/migrations/$(NAME)

revert: ## Revert the last applied migration
	$(MIGRATE) sh -c 'npm run build && npm run migration:revert'

logs: ## Follow logs
	$(DEV) logs -f

shell: ## Open a shell in a development container
	$(TOOLS) sh
