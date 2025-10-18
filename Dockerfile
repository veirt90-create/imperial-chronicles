# Use a lightweight Node image
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files first
COPY package*.json ./

# Install only production dependencies
RUN npm install --production

# Copy the rest of your app
COPY . .

# Expose Fly.io port
EXPOSE 8080

# Start the server
CMD ["npm", "start"]

