SERVICE=products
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

drizzle-generate:
	cd apps/$(SERVICE) && npx drizzle-kit generate

drizzle-migrate:
	cd apps/$(SERVICE) && npx drizzle-kit migrate
	
drizzle-studio:
	cd apps/$(SERVICE) && npx drizzle-kit studio

prisma-studio:
	npx nx prisma-studio $(SERVICE)

run:
	npx nx serve $(SERVICE)

run-all:
	npx nx run-many -t serve -p auth jobs executor products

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
	for svc in auth jobs executor products; do \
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
	for svc in auth jobs executor products; do \
		echo "Running $$svc..."; \
		docker run --rm --env-file apps/$$svc/.env $$svc & \
	done; \
	wait

GITHUB_TOKEN ?= $(shell command -v gh >/dev/null 2>&1 && gh auth token 2>/dev/null || true)

run-ci:
	@GITHUB_TOKEN="$(GITHUB_TOKEN)" act --container-architecture linux/arm64 \
		--cache-server-addr 127.0.0.1 \
		--cache-server-port 34569 \
		--cache-server-external-url http://host.docker.internal:34569 \
		$(if $(GITHUB_TOKEN),--secret GITHUB_TOKEN)

### FLOCI DOCKER REGISTRY ###
FLOCI_IMAGE ?= floci/floci:latest
FLOCI_CONTAINER ?= floci
FLOCI_NETWORK ?= floci-net
FLOCI_PORT ?= 4566
FLOCI_ENDPOINT ?= http://localhost:$(FLOCI_PORT)
FLOCI_DATA_VOLUME ?= floci-data

AWS_REGION ?= us-east-1
AWS_ACCOUNT_ID ?= 000000000000

ECR_REGISTRY ?= $(AWS_ACCOUNT_ID).dkr.ecr.$(AWS_REGION).localhost:$(FLOCI_PORT)
ECR_KEEP_IMAGES ?= 3
SERVICE ?= jobs
SERVICES ?= auth jobs executor products
ifndef TAG
TAG := $(shell git rev-parse --short HEAD)$(shell test -z "$$(git status --porcelain --untracked-files=no)" || echo "-dirty-$$(date +%s)")
endif

FLOCI_ECR := FLOCI_ENDPOINT=$(FLOCI_ENDPOINT) node scripts/floci-ecr.mjs

.PHONY: floci-up floci-down floci-logs \
	floci-ecr-login floci-ecr-create-repo floci-ecr-create-repos \
	floci-ecr-push floci-ecr-push-all floci-ecr-prune \
	floci-ecr-repos floci-ecr-images floci-ecr-gc

floci-up:
	@if [ "$$(docker inspect -f '{{.State.Running}}' $(FLOCI_CONTAINER) 2>/dev/null)" = "true" ] && curl -sf $(FLOCI_ENDPOINT)/ >/dev/null 2>&1; then \
		echo "Floci is already running"; \
	else \
		docker network inspect $(FLOCI_NETWORK) >/dev/null 2>&1 || docker network create $(FLOCI_NETWORK); \
		if docker ps -a --format '{{.Names}}' | grep -qx '$(FLOCI_CONTAINER)'; then \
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
		fi; \
		for i in $$(seq 1 30); do \
			curl -sf $(FLOCI_ENDPOINT)/ >/dev/null 2>&1 && break; \
			sleep 1; \
		done; \
		$(FLOCI_ECR) create-repository --repository-name floci-reconcile-probe >/dev/null 2>&1 || true; \
		$(FLOCI_ECR) delete-repository --repository-name floci-reconcile-probe --force >/dev/null 2>&1 || true; \
	fi

floci-down:
	-@docker rm -f $(FLOCI_CONTAINER) >/dev/null 2>&1 || true
	@ids=$$(docker ps -aq --filter 'name=ecr-registry'); \
	if [ -n "$$ids" ]; then docker rm -f $$ids >/dev/null 2>&1 || true; fi

floci-logs:
	docker logs -f $(FLOCI_CONTAINER)

floci-ecr-login:
	@if grep -Fq '$(ECR_REGISTRY)' "$${DOCKER_CONFIG:-$$HOME/.docker}/config.json" 2>/dev/null; then \
		echo "Already logged in to $(ECR_REGISTRY)"; \
	else \
		$(FLOCI_ECR) get-login-password \
			| docker login --username AWS --password-stdin $(firstword $(subst /, ,$(ECR_REGISTRY))); \
	fi

floci-ecr-create-repo:
	@$(FLOCI_ECR) describe-repositories --repository-names $(SERVICE) >/dev/null 2>&1 \
		|| $(FLOCI_ECR) create-repository --repository-name $(SERVICE) >/dev/null 2>&1 \
		|| $(FLOCI_ECR) describe-repositories --repository-names $(SERVICE) >/dev/null

floci-ecr-create-repos:
	@for svc in $(SERVICES); do \
		$(MAKE) floci-ecr-create-repo SERVICE=$$svc || exit 1; \
	done

floci-ecr-push: floci-ecr-create-repo floci-ecr-login
	@if $(FLOCI_ECR) list-images --repository-name $(SERVICE) 2>/dev/null | grep -q "\"imageTag\": \"$(TAG)\""; then \
		echo "Image $(SERVICE):$(TAG) already exists in ECR"; \
	else \
		docker build -t $(SERVICE):$(TAG) --build-arg SERVICE=$(SERVICE) . && \
		docker tag $(SERVICE):$(TAG) $(ECR_REGISTRY)/$(SERVICE):$(TAG) && \
		docker push $(ECR_REGISTRY)/$(SERVICE):$(TAG) && \
		$(FLOCI_ECR) prune-images --repository-name $(SERVICE) --keep $(ECR_KEEP_IMAGES); \
	fi

floci-ecr-push-all: floci-ecr-create-repos floci-ecr-login
	@pids=""; \
	for svc in $(SERVICES); do \
		{ \
			if $(FLOCI_ECR) list-images --repository-name $$svc 2>/dev/null | grep -q "\"imageTag\": \"$(TAG)\""; then \
				echo "Image $$svc:$(TAG) already exists in ECR"; \
			else \
				docker build -t $$svc:$(TAG) --build-arg SERVICE=$$svc . && \
				docker tag $$svc:$(TAG) $(ECR_REGISTRY)/$$svc:$(TAG) && \
				docker push $(ECR_REGISTRY)/$$svc:$(TAG) && \
				$(FLOCI_ECR) prune-images --repository-name $$svc --keep $(ECR_KEEP_IMAGES); \
			fi; \
		} & \
		pids="$$pids $$!"; \
	done; \
	status=0; \
	for pid in $$pids; do \
		wait $$pid || status=1; \
	done; \
	exit $$status

floci-ecr-prune:
	@$(FLOCI_ECR) prune-images --repository-name $(SERVICE) --keep $(ECR_KEEP_IMAGES)

floci-ecr-repos:
	$(FLOCI_ECR) describe-repositories

floci-ecr-images:
	@$(FLOCI_ECR) list-images --repository-name $(SERVICE) \
		|| { $(FLOCI_ECR) create-repository --repository-name floci-reconcile-probe >/dev/null 2>&1; \
			$(FLOCI_ECR) delete-repository --repository-name floci-reconcile-probe --force >/dev/null 2>&1; \
			$(FLOCI_ECR) list-images --repository-name $(SERVICE); }

floci-ecr-gc:
	curl -sf -X POST $(FLOCI_ENDPOINT)/_floci/ecr/gc

setup-minikube:
	@minikube status --format='{{.Host}}' 2>/dev/null | grep -q Running || minikube start --memory 6144 --cpus 4 --insecure-registry="$(ECR_REGISTRY)"
	@ECR_HOST=$(firstword $(subst :, ,$(ECR_REGISTRY))); \
	if minikube ssh "grep -q '$$ECR_HOST' /etc/hosts && test -f /etc/containerd/certs.d/$(ECR_REGISTRY)/hosts.toml" >/dev/null 2>&1; then \
		echo "Minikube registry already configured"; \
	else \
		minikube ssh "HOST_IP=\$$(getent hosts host.minikube.internal | awk '{print \$$1}'); \
			grep -q '$$ECR_HOST' /etc/hosts || echo \"\$$HOST_IP $$ECR_HOST\" | sudo tee -a /etc/hosts >/dev/null; \
			sudo mkdir -p /etc/containerd/certs.d/$(ECR_REGISTRY); \
			printf 'server = \"http://$(ECR_REGISTRY)\"\n\n[host.\"http://$(ECR_REGISTRY)\"]\n  capabilities = [\"pull\", \"resolve\"]\n  skip_verify = true\n' | sudo tee /etc/containerd/certs.d/$(ECR_REGISTRY)/hosts.toml >/dev/null"; \
	fi

helm-dependency-update:
	@if helm dependency list ./helm/dispatcher | awk 'NR > 1 && NF > 0 && $$NF != "ok" { bad = 1 } END { exit bad }'; then \
		echo "Helm dependencies already up to date"; \
	else \
		helm dependency update ./helm/dispatcher; \
	fi

deploy: helm-dependency-update floci-up floci-ecr-push-all setup-minikube
	helm upgrade --install dispatcher ./helm/dispatcher --namespace dispatcher --create-namespace \
		--set auth.image=$(ECR_REGISTRY)/auth:$(TAG) \
		--set jobs.image=$(ECR_REGISTRY)/jobs:$(TAG) \
		--set executor.image=$(ECR_REGISTRY)/executor:$(TAG)
	@for deployment in $$(kubectl get deployments --namespace dispatcher -o name); do \
		kubectl rollout status $$deployment --namespace dispatcher --timeout=120s || exit 1; \
	done

uninstall-helm:
	helm uninstall dispatcher --namespace dispatcher

rollback-helm:
	helm rollback dispatcher --namespace dispatcher

expose-service:
	minikube service $(SERVICE) --namespace dispatcher

scale-service-up:
	kubectl scale deployment $(SERVICE) --namespace dispatcher --replicas 5

scale-service-down:
	kubectl scale deployment $(SERVICE) --namespace dispatcher --replicas 0
