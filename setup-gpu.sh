#!/bin/bash

# GPU setup script for EC2
set -e

echo "🎮 Setting up GPU support..."

# Check if we're on a GPU instance
INSTANCE_TYPE=$(curl -s http://169.254.169.254/latest/meta-data/instance-type)
echo "Instance type: $INSTANCE_TYPE"

# Check for GPU hardware
if lspci | grep -i nvidia > /dev/null; then
    echo "✅ NVIDIA GPU detected"
else
    echo "❌ No NVIDIA GPU detected. Make sure you're using a GPU instance (g4dn.xlarge, g5.xlarge, etc.)"
    exit 1
fi

# Install NVIDIA drivers
echo "📦 Installing NVIDIA drivers..."
sudo apt update
sudo apt install -y nvidia-driver-535 nvidia-utils-535

# Install NVIDIA Docker runtime
echo "🐳 Installing NVIDIA Docker runtime..."
distribution=$(. /etc/os-release;echo $ID$VERSION_ID)
curl -s -L https://nvidia.github.io/nvidia-docker/gpgkey | sudo apt-key add -
curl -s -L https://nvidia.github.io/nvidia-docker/$distribution/nvidia-docker.list | sudo tee /etc/apt/sources.list.d/nvidia-docker.list
sudo apt update
sudo apt install -y nvidia-docker2

# Restart Docker
sudo systemctl restart docker

# Test NVIDIA Docker
echo "🧪 Testing NVIDIA Docker..."
sudo docker run --rm --gpus all nvidia/cuda:11.0-base nvidia-smi

echo "✅ GPU setup completed!"
echo "🔄 Rebooting to ensure drivers are loaded..."
echo "After reboot, run: ./deploy.sh"
