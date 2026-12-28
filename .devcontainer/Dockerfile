FROM mcr.microsoft.com/devcontainers/javascript-node:5-26-trixie
ARG MONGO_TOOLS_VERSION=100.20.1

RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates && \
    case "$(uname -m)" in \
        aarch64) MONGO_TOOLS_PLATFORM="ubuntu2404-arm64" ;; \
        x86_64) MONGO_TOOLS_PLATFORM="debian13-x86_64" ;; \
        *) echo "Unsupported architecture: $(uname -m)" >&2; exit 1 ;; \
    esac && \
    curl -fsSL "https://fastdl.mongodb.org/tools/db/mongodb-database-tools-${MONGO_TOOLS_PLATFORM}-${MONGO_TOOLS_VERSION}.deb" -o /tmp/mongo-tools.deb && \
    apt-get install -y /tmp/mongo-tools.deb && \
    rm -rf /tmp/mongo-tools.deb /var/lib/apt/lists/*
