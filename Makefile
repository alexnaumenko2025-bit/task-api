COMPOSE := docker compose
DEV := $(COMPOSE) -f compose.yaml -f compose.dev.yaml
TOOLS := $(DEV) run --rm --build tools
MIGRATE := $(DEV) run --rm --build migrate
# A project of its own for each run, named after the recipe's shell process, so
# that concurrent runs never share or stop each other's containers.
TEST := $(COMPOSE) -p task-api-test-$$$$ --profile test
# Removes the test containers and network whether the run passes or fails.
TEST_RUN = trap '$(TEST) down --remove-orphans' EXIT; trap 'exit 130' INT TERM; $(TEST) run --rm --build

export HOST_UID := $(shell id -u)
export HOST_GID := $(shell id -g)

.DEFAULT_GOAL := help
.PHONY: help up dev down build token install test test-unit test-integration explain audit lint format migrate migration revert logs shell

help: ## Show this help
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F ':.*## ' '{printf "  %-18s %s\n", $$1, $$2}'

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

test: ## Run unit and integration tests
	@$(TEST_RUN) test

test-unit: ## Run unit tests, without a database
	@$(TEST_RUN) --no-deps test npm run test:unit

test-integration: ## Run integration tests against a throwaway database
	@$(TEST_RUN) test npm run test:integration

explain: ## Record query plans of the task list on a throwaway database
	@trap '$(TEST) down --remove-orphans >&2' EXIT; trap 'exit 130' INT TERM; \
	$(TEST) run --rm --build test sh -c 'npm run build && npm run migration:run' >&2 && \
	$(TEST) exec -T db-test psql -X -q -v ON_ERROR_STOP=1 -U task_test -d task_api_test < scripts/explain-list.sql

audit: ## Fail on a high-severity advisory in a production dependency
	$(DEV) run --rm --build deps npm audit --omit=dev --audit-level=high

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
