FROM registry.access.redhat.com/ubi8/ubi-minimal

RUN update-ca-trust

ADD mercury-chrome-ui /

ADD licenses /

EXPOSE 8080
ENTRYPOINT ["/mercury-chrome-ui"]
