#!/bin/bash

# Complete EC2 setup script for openinfer.click backend
set -e

echo "🚀 Setting up EC2 backend for openinfer.click..."

# Update system
echo "📦 Updating system packages..."
sudo apt update && sudo apt upgrade -y

# Install essential packages
echo "📦 Installing essential packages..."
sudo apt install -y curl wget git htop nvtop nginx certbot python3-certbot-nginx

# Install Ollama
echo "🤖 Installing Ollama..."
curl -fsSL https://ollama.ai/install.sh | sh

# Configure Ollama for external access
echo "⚙️ Configuring Ollama..."
sudo mkdir -p /etc/systemd/system/ollama.service.d
sudo tee /etc/systemd/system/ollama.service.d/override.conf << EOF
[Service]
Environment="OLLAMA_HOST=0.0.0.0:11434"
Environment="OLLAMA_ORIGINS=*"
EOF

# Start Ollama
sudo systemctl daemon-reload
sudo systemctl start ollama
sudo systemctl enable ollama

# Pull model
echo "📥 Pulling Qwen model..."
ollama pull qwen3:8b

# Configure Nginx
echo "🌐 Configuring Nginx..."
sudo tee /etc/nginx/sites-available/openinfer.click << 'EOF'
server {
    listen 80;
    server_name openinfer.click;
    
    # CORS headers
    add_header 'Access-Control-Allow-Origin' '*' always;
    add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS' always;
    add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range' always;
    add_header 'Access-Control-Expose-Headers' 'Content-Length,Content-Range' always;

    # Ollama API proxy
    location / {
        proxy_pass http://localhost:11434/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Handle preflight requests
        if ($request_method = 'OPTIONS') {
            add_header 'Access-Control-Allow-Origin' '*';
            add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS';
            add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range';
            add_header 'Access-Control-Max-Age' 1728000;
            add_header 'Content-Type' 'text/plain; charset=utf-8';
            add_header 'Content-Length' 0;
            return 204;
        }
    }
}
EOF

# Enable site
sudo ln -s /etc/nginx/sites-available/openinfer.click /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# Test and start Nginx
sudo nginx -t
sudo systemctl restart nginx
sudo systemctl enable nginx

# Get SSL certificate
echo "🔒 Getting SSL certificate..."
echo "Please make sure your DNS is pointing to this IP: $(curl -s http://169.254.169.254/latest/meta-data/public-ipv4)"
echo "Press Enter when DNS is configured..."
read

sudo certbot --nginx -d openinfer.click --non-interactive --agree-tos --email your-email@example.com

# Test auto-renewal
sudo certbot renew --dry-run

echo "✅ EC2 backend setup completed!"
echo "🌐 Your API is available at: https://openinfer.click"
echo "🔧 To test: curl https://openinfer.click/api/tags"
echo "📝 Update your Amplify environment variable: REACT_APP_LLM_API_URL=https://openinfer.click"
