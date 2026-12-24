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
	docker build -t $(SERVICE) -f apps/$(SERVICE)/Dockerfile .

docker-build-all:
	@pids=""; \
	for svc in auth jobs executor; do \
		echo "Building $$svc..."; \
		docker build -t $$svc -f apps/$$svc/Dockerfile . & \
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
