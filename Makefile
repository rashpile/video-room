.PHONY: start stop logs clean dev

# Rebuild and start docker compose
start:
	docker compose up --build -d

# Stop docker compose
stop:
	docker compose down

# View logs
logs:
	docker compose logs -f

# Stop and remove volumes
clean:
	docker compose down -v

# Start development servers (frontend + backend)
dev:
	@echo "Starting backend on :3001 and frontend on :5173"
	@echo "Run 'npm run server' in one terminal and 'npm run dev' in another"
