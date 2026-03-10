#!/bin/bash

set -e

export GO111MODULE="on"
go test -tags 's3 metadata' -v -race -coverprofile=coverage.txt -covermode=atomic -coverpkg github.com/erdincyilmaz/mercury-chrome,github.com/erdincyilmaz/mercury-chrome/session,github.com/erdincyilmaz/mercury-chrome/config,github.com/erdincyilmaz/mercury-chrome/protect,github.com/erdincyilmaz/mercury-chrome/service,github.com/erdincyilmaz/mercury-chrome/upload,github.com/erdincyilmaz/mercury-chrome/info,github.com/erdincyilmaz/mercury-chrome/jsonerror

go install golang.org/x/vuln/cmd/govulncheck@latest
"$(go env GOPATH)"/bin/govulncheck -tags production ./...
