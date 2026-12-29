SERVICE=jobs
LIB=grpc

setup-ci:
	npx nx g @nx/workspace:ci-workflow --ci=github

approve-scripts:
	npm install-scripts approve @parcel/watcher @prisma/engines nx prisma esbuild fsevents protobufjs pulsar-client @swc/core

prisma-init:
	npx prisma init --datasource-provider postgresql --output ../generated/prisma

check-affected:
	npx nx affected -t lint test build --base=origin/main --head=HEAD

generate-types:
	npx nx generate-types $(SERVICE)

migrate-db:
	npx nx migrate-db $(SERVICE)

prisma-studio:
	npx nx prisma-studio $(SERVICE)

run:
	npx nx serve $(SERVICE)

run-all:
	npx nx run-many -t serve -p auth jobs executor

build-all:
	npx nx run-many -t build

lint-all:
	npx nx run-many -t lint

test-all:
	npx nx run-many -t test

install-all:
	@for pkg in apps/*/package.json libs/*/package.json; do \
		if [ -f "$$pkg" ]; then \
			dir=$$(dirname "$$pkg"); \
			echo "Installing dependencies in $$dir..."; \
			(cd "$$dir" && npm install) || exit 1; \
		fi; \
	done

run-script:
	node ./scripts/gen-fibonacci.mjs

build:
	npx nx build $(SERVICE)

format:
	npx nx format $(SERVICE)

lint:
	npx nx lint $(SERVICE)

up:
	docker compose up -d

down:
	docker compose down -v

gen-app:
	cd ./apps && npx nx g application $(SERVICE)

gen-lib:
	cd ./libs && npx nx g lib $(LIB)

gen-proto:
	npx nx generate-proto $(SERVICE)

remove-app:
	npx nx generate @nx/workspace:remove --projectName=$(SERVICE) --no-interactive

docker-build:
	docker build -t $(SERVICE) --build-arg SERVICE=$(SERVICE) .

docker-build-all:
	@pids=""; \
	for svc in auth jobs executor; do \
		echo "Building $$svc..."; \
		docker build -t $$svc --build-arg SERVICE=$$svc . & \
		pids="$$pids $$!"; \
	done; \
	status=0; \
	for pid in $$pids; do \
		wait $$pid || status=1; \
	done; \
	exit $$status

docker-run:
	docker run --env-file apps/$(SERVICE)/.env $(SERVICE)

docker-run-all:
	@trap 'kill 0' INT TERM; \
	for svc in auth jobs executor; do \
		echo "Running $$svc..."; \
		docker run --rm --env-file apps/$$svc/.env $$svc & \
	done; \
	wait

run-ci:
	act --container-architecture linux/arm64

### FLOCI DOCKER REGISTRY ###
FLOCI_IMAGE ?= floci/floci:latest
FLOCI_CONTAINER ?= floci
FLOCI_NETWORK ?= floci-net
FLOCI_PORT ?= 4566
FLOCI_ENDPOINT ?= http://localhost:$(FLOCI_PORT)
FLOCI_DATA_VOLUME ?= floci-data

AWS_REGION ?= us-east-1
AWS_ACCOUNT_ID ?= 000000000000
AWS_ACCESS_KEY_ID ?= test
AWS_SECRET_ACCESS_KEY ?= test

ECR_REGISTRY ?= $(AWS_ACCOUNT_ID).dkr.ecr.$(AWS_REGION).localhost:$(FLOCI_PORT)
SERVICE ?= jobs
SERVICES ?= auth jobs executor
TAG ?= latest

FLOCI_AWS := AWS_ACCESS_KEY_ID=$(AWS_ACCESS_KEY_ID) \
	AWS_SECRET_ACCESS_KEY=$(AWS_SECRET_ACCESS_KEY) \
	AWS_DEFAULT_REGION=$(AWS_REGION) \
	aws --endpoint-url $(FLOCI_ENDPOINT)

.PHONY: floci-up floci-down floci-logs \
	floci-ecr-login floci-ecr-create-repo floci-ecr-create-repos \
	floci-ecr-push floci-ecr-push-all \
	floci-ecr-repos floci-ecr-images floci-ecr-gc

floci-up:
	@docker network inspect $(FLOCI_NETWORK) >/dev/null 2>&1 || docker network create $(FLOCI_NETWORK)
	@if docker ps -a --format '{{.Names}}' | grep -qx '$(FLOCI_CONTAINER)'; then \
		docker start $(FLOCI_CONTAINER); \
	else \
		docker run -d \
			--name $(FLOCI_CONTAINER) \
			--network $(FLOCI_NETWORK) \
			-p $(FLOCI_PORT):4566 \
			-e FLOCI_SERVICES_ECR_DOCKER_NETWORK=$(FLOCI_NETWORK) \
			-v $(FLOCI_DATA_VOLUME):/app/data \
			-v /var/run/docker.sock:/var/run/docker.sock \
			$(FLOCI_IMAGE); \
	fi
	@for i in $$(seq 1 30); do \
		curl -sf $(FLOCI_ENDPOINT)/ >/dev/null 2>&1 && break; \
		sleep 1; \
	done
	@$(FLOCI_AWS) ecr create-repository --repository-name floci-reconcile-probe >/dev/null 2>&1 || true
	@$(FLOCI_AWS) ecr delete-repository --repository-name floci-reconcile-probe --force >/dev/null 2>&1 || true

floci-down:
	-@docker rm -f $(FLOCI_CONTAINER) >/dev/null 2>&1 || true
	@ids=$$(docker ps -aq --filter 'name=ecr-registry'); \
	if [ -n "$$ids" ]; then docker rm -f $$ids >/dev/null 2>&1 || true; fi

floci-logs:
	docker logs -f $(FLOCI_CONTAINER)

floci-ecr-login:
	$(FLOCI_AWS) ecr get-login-password \
		| docker login --username AWS --password-stdin $(firstword $(subst /, ,$(ECR_REGISTRY)))

floci-ecr-create-repo:
	@$(FLOCI_AWS) ecr describe-repositories --repository-names $(SERVICE) >/dev/null 2>&1 \
		|| $(FLOCI_AWS) ecr create-repository --repository-name $(SERVICE) >/dev/null 2>&1 \
		|| $(FLOCI_AWS) ecr describe-repositories --repository-names $(SERVICE) >/dev/null

floci-ecr-create-repos:
	@for svc in $(SERVICES); do \
		$(MAKE) floci-ecr-create-repo SERVICE=$$svc || exit 1; \
	done

floci-ecr-push: floci-ecr-create-repo floci-ecr-login
	docker build -t $(SERVICE):$(TAG) --build-arg SERVICE=$(SERVICE) .
	docker tag $(SERVICE):$(TAG) $(ECR_REGISTRY)/$(SERVICE):$(TAG)
	docker push $(ECR_REGISTRY)/$(SERVICE):$(TAG)

floci-ecr-push-all: floci-ecr-create-repos floci-ecr-login
	@pids=""; \
	for svc in $(SERVICES); do \
		{ \
			docker build -t $$svc:$(TAG) --build-arg SERVICE=$$svc . && \
			docker tag $$svc:$(TAG) $(ECR_REGISTRY)/$$svc:$(TAG) && \
			docker push $(ECR_REGISTRY)/$$svc:$(TAG); \
		} & \
		pids="$$pids $$!"; \
	done; \
	status=0; \
	for pid in $$pids; do \
		wait $$pid || status=1; \
	done; \
	exit $$status

floci-ecr-repos:
	$(FLOCI_AWS) ecr describe-repositories

floci-ecr-images:
	@$(FLOCI_AWS) ecr list-images --repository-name $(SERVICE) \
		|| { $(FLOCI_AWS) ecr create-repository --repository-name floci-reconcile-probe >/dev/null 2>&1; \
			$(FLOCI_AWS) ecr delete-repository --repository-name floci-reconcile-probe --force >/dev/null 2>&1; \
			$(FLOCI_AWS) ecr list-images --repository-name $(SERVICE); }

floci-ecr-gc:
	curl -sf -X POST $(FLOCI_ENDPOINT)/_floci/ecr/gc

setup-minikube:
	@minikube status --format='{{.Host}}' 2>/dev/null | grep -q Running || minikube start --memory 6144 --cpus 4 --insecure-registry="$(ECR_REGISTRY)"
	@ECR_HOST=$(firstword $(subst :, ,$(ECR_REGISTRY))); \
	minikube ssh "HOST_IP=\$$(getent hosts host.minikube.internal | awk '{print \$$1}'); \
		grep -q '$$ECR_HOST' /etc/hosts || echo \"\$$HOST_IP $$ECR_HOST\" | sudo tee -a /etc/hosts >/dev/null; \
		sudo mkdir -p /etc/containerd/certs.d/$(ECR_REGISTRY); \
		printf 'server = \"http://$(ECR_REGISTRY)\"\n\n[host.\"http://$(ECR_REGISTRY)\"]\n  capabilities = [\"pull\", \"resolve\"]\n  skip_verify = true\n' | sudo tee /etc/containerd/certs.d/$(ECR_REGISTRY)/hosts.toml >/dev/null"

helm-dependency-update:
	helm dependency update ./helm/dispatcher

install-helm: helm-dependency-update floci-up floci-ecr-push-all setup-minikube
	helm upgrade --install dispatcher ./helm/dispatcher -n dispatcher --create-namespace

uninstall-helm:
	helm uninstall dispatcher --namespace dispatcher

upgrade-helm: helm-dependency-update
	helm upgrade dispatcher ./helm/dispatcher --namespace dispatcher

rollback-helm:
	helm rollback dispatcher --namespace dispatcher

expose-service:
	minikube service $(SERVICE) --namespace dispatcher
