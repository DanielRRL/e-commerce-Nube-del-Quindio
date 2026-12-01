.PHONY: db-up db-down db-reset run migrate adminpass test test-integration fmt vet build

db-up:
	docker compose up -d db

db-down:
	docker compose down

db-reset:
	docker compose down -v
	docker compose up -d db

run:
	cd backend && go run ./cmd/api

migrate:
	cd backend && go run ./cmd/migrate

adminpass:
	cd backend && go run ./cmd/adminpass

test:
	cd backend && go test ./...

test-integration: db-up
	docker compose exec -T db psql -U postgres -tAc "SELECT 1 FROM pg_database WHERE datname='nube_test'" | grep -q 1 || docker compose exec -T db createdb -U postgres nube_test
	cd backend && TEST_DATABASE_URL='postgres://postgres:postgres@localhost:5434/nube_test?sslmode=disable' go test -p 1 ./...

fmt:
	cd backend && gofmt -w .

vet:
	cd backend && go vet ./...

build:
	cd backend && go build ./...
