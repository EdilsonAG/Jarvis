FROM eclipse-temurin:25-jdk
RUN apt-get update && apt-get install -y curl git ca-certificates \
    && rm -rf /var/lib/apt/lists/*
RUN useradd -m -s /bin/bash jarvis
USER jarvis
RUN curl -fsSL https://claude.ai/install.sh | bash \
    && mkdir -p /home/jarvis/.claude
ENV PATH="/home/jarvis/.local/bin:${PATH}"
WORKDIR /workspace
CMD ["sleep", "infinity"]