.PHONY: build test vet install

build:
	CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -o bin/worker ./cmd/worker

test:
	go test -race ./...

vet:
	go vet ./...

# Run by the operator on the home server only; never in CI.
install: build
	install -D -m 0755 bin/worker /opt/hourglass/bin/worker
	install -D -m 0644 deploy/hourglass-worker.service /etc/systemd/system/hourglass-worker.service
	systemctl daemon-reload
