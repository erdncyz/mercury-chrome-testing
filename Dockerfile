FROM --platform=$BUILDPLATFORM alpine:3

RUN apk add -U ca-certificates tzdata mailcap && rm -Rf /var/cache/apk/*

ARG TARGETARCH
COPY dist/mercury_linux_$TARGETARCH /usr/bin/mercury-chrome

EXPOSE 4444
ENTRYPOINT ["/usr/bin/mercury-chrome", "-listen", ":4444", "-conf", "/etc/mercury-chrome/browsers.json", "-video-output-dir", "/opt/mercury-chrome/video/"]
