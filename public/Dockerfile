# Dockerfile — Fly.io build for Imperial Chronicles
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy dependency files first for efficient caching
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy the rest of the app
COPY . .

# Create data directory (for volume)
RUN mkdir -p /data

# Set environment variables
ENV NODE_ENV=production
ENV FLY_DATA_DIR=/data
ENV PORT=8080

# Expose port
EXPOSE 8080

# Run the server
CMD ["npm", "start"]
