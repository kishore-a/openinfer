#!/bin/bash

# Deployment script for EC2
set -e

echo "🚀 Starting deployment..."

# Update system
echo "📦 Updating system packages..."
sudo apt update && sudo apt upgrade -y

# Install Docker if not installed
if ! command -v docker &> /dev/null; then
    echo "🐳 Installing Docker..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo usermod -aG docker $USER
    rm get-docker.sh
fi

# Install Docker Compose if not installed
if ! command -v docker-compose &> /dev/null; then
    echo "📦 Installing Docker Compose..."
    sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose
fi

# Check for GPU and install NVIDIA Docker runtime if available
if command -v nvidia-smi &> /dev/null; then
    echo "🎮 GPU detected, installing NVIDIA Docker runtime..."
    distribution=$(. /etc/os-release;echo $ID$VERSION_ID)
    curl -s -L https://nvidia.github.io/nvidia-docker/gpgkey | sudo apt-key add -
    curl -s -L https://nvidia.github.io/nvidia-docker/$distribution/nvidia-docker.list | sudo tee /etc/apt/sources.list.d/nvidia-docker.list
    sudo apt update
    sudo apt install -y nvidia-docker2
    sudo systemctl restart docker
    echo "✅ NVIDIA Docker runtime installed"
else
    echo "⚠️  No GPU detected, will run in CPU mode"
fi

# Create app directory
echo "📁 Setting up application directory..."
mkdir -p ~/openinfer
cd ~/openinfer

# Copy application files (assuming they're uploaded or cloned)
echo "📋 Copying application files..."

# Build and start services
echo "🔨 Building and starting services..."
sudo docker-compose down --volumes --remove-orphans
sudo docker-compose build --no-cache
sudo docker-compose up -d

# Wait for services to be ready
echo "⏳ Waiting for services to start..."
sleep 30

# Pull the model
echo "📥 Pulling Qwen model..."
sudo docker exec ollama ollama pull qwen3:8b

# Test the setup
echo "🧪 Testing the setup..."
curl -f http://localhost/api/tags || echo "❌ API test failed"

echo "✅ Deployment completed!"
echo "🌐 Your app is available at: http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4)"
echo "🔧 To view logs: sudo docker-compose logs -f"
echo "🛑 To stop: sudo docker-compose down"
