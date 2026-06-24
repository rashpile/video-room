.PHONY: help start stop logs clean dev

.DEFAULT_GOAL := help

help: ## Show this help message
	@echo "Usage: make [target]"
	@echo ""
	@echo "Targets:"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-8s\033[0m %s\n", $$1, $$2}'

start: ## Rebuild and start docker compose
	docker compose up --build -d

stop: ## Stop docker compose
	docker compose down

logs: ## View logs
	docker compose logs -f

clean: ## Stop and remove volumes
	docker compose down -v

dev: ## Start development servers (frontend + backend)
	@echo "Starting backend on :3001 and frontend on :5173"
	@echo "Run 'npm run server' in one terminal and 'npm run dev' in another"
