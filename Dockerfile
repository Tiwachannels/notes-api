# ------------ Stage 1: install the production packages ---------------
    FROM node:22-alpine AS deps
    WORKDIR /app
    # Copy only the package files first. Docker caches this layer, so packages are not reinstalled
    # unless package.json or package-lock.json change.
    COPY package*.json ./
    #npm ci installs exactly what package-lock.json says. --omit=dev leaves out test and lint tools.
    RUN npm ci --omit=dev

    # ---------------- Stage 2: the small image that actually runs ----------------
        FROM node:22-alpine
        ENV NODE_ENV=production
        WORKDIR /app
        COPY --from=deps /app/node_modules ./node_modules
        COPY package*.json ./
        COPY src ./src
        COPY docs ./docs
        # Do not run as root. The node user already exists in this image.
        USER node
        EXPOSE 3000
        # Docker uses this to know whether the contaner is healthy.
        HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
            CMD node -e "fetch('http://localhost:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
        CMD ["node", "src/server.js"]