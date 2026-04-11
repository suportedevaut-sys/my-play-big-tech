.PHONY: up down build test logs

# Docker Compose dev
up:
	docker-compose -f docker-compose.dev.yml up

up-d:
	docker-compose -f docker-compose.dev.yml up -d

down:
	docker-compose -f docker-compose.dev.yml down

build:
	docker-compose -f docker-compose.dev.yml build

# Backend (Spring Boot)
run-backend:
	cd backend && ./mvnw spring-boot:run

compile:
	cd backend && ./mvnw compile

test:
	cd backend && ./mvnw test

package:
	cd backend && ./mvnw package -DskipTests

# Logs
logs:
	docker-compose -f docker-compose.dev.yml logs -f

logs-backend:
	docker-compose -f docker-compose.dev.yml logs -f backend

logs-frontend:
	docker-compose -f docker-compose.dev.yml logs -f frontend
