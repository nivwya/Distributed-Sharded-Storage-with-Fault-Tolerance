# Use a slim version of Node to keep the image small
FROM node:18-alpine

# Create app directory
WORKDIR /usr/src/app

# Install app dependencies
# We copy package.json AND package-lock.json first to leverage Docker cache
COPY package*.json ./

# Install dependencies (use 'npm ci' for more reliable builds in Docker)
RUN npm install --production

# Copy the rest of your app source code
COPY . .

# Your app runs on 8080 (based on your env vars)
EXPOSE 8080

# Start the application
CMD [ "node", "server.js" ]
