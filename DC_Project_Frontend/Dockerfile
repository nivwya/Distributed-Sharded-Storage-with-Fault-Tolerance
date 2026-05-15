# Stage 1: Build the React app
FROM node:22-alpine AS build-stage
WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm install

# Copy source and build
COPY . .

# Set environment variables for the build process
ARG VITE_AUTH_API_URL
ARG VITE_SERVER_SHARDER_API
ENV VITE_AUTH_API_URL=$VITE_AUTH_API_URL
ENV VITE_SERVER_SHARDER_API=$VITE_SERVER_SHARDER_API

RUN npm run build

# Stage 2: Serve with Nginx
FROM nginx:stable-alpine
# Copy build files from stage 1 to nginx
COPY --from=build-stage /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]