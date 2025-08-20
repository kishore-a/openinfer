#!/bin/bash

# Domain setup script for openinfer.click
set -e

DOMAIN="openinfer.click"
EC2_IP="18.222.149.137"

echo "🌐 Setting up domain: $DOMAIN -> $EC2_IP"

# Update system
echo "📦 Updating system packages..."
sudo apt update && sudo apt upgrade -y

# Install Nginx if not installed
if ! command -v nginx &> /dev/null; then
    echo "🌐 Installing Nginx..."
    sudo apt install nginx -y
fi

# Install Certbot
echo "🔒 Installing Certbot..."
sudo apt install certbot python3-certbot-nginx -y

# Create Nginx configuration
echo "📝 Creating Nginx configuration..."
sudo tee /etc/nginx/sites-available/$DOMAIN << 'EOF'
server {
    listen 80;
    server_name openinfer.click;
    
    # React app
    location / {
        root /var/www/html;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # Ollama API proxy
    location /api/ {
        proxy_pass http://localhost:11434/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # CORS headers
        add_header 'Access-Control-Allow-Origin' '*' always;
        add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range' always;
        add_header 'Access-Control-Expose-Headers' 'Content-Length,Content-Range' always;
        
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

# Enable the site
sudo ln -s /etc/nginx/sites-available/$DOMAIN /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# Test Nginx configuration
sudo nginx -t

# Start Nginx
sudo systemctl restart nginx
sudo systemctl enable nginx

# Get SSL certificate
echo "🔒 Getting SSL certificate..."
sudo certbot --nginx -d $DOMAIN --non-interactive --agree-tos --email your-email@example.com

# Test auto-renewal
echo "🧪 Testing SSL auto-renewal..."
sudo certbot renew --dry-run

# Create web root directory
sudo mkdir -p /var/www/html

# Create a simple test page
sudo tee /var/www/html/index.html << EOF
<!DOCTYPE html>
<html>
<head>
    <title>OpenInfer - Coming Soon</title>
    <style>
        body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
        .container { max-width: 600px; margin: 0 auto; }
        .status { color: green; font-weight: bold; }
    </style>
</head>
<body>
    <div class="container">
        <h1>🚀 OpenInfer</h1>
        <p>Your AI-powered Tic Tac Toe game is being deployed...</p>
        <p class="status">✅ Domain configured successfully!</p>
        <p>Domain: <strong>$DOMAIN</strong></p>
        <p>IP: <strong>$EC2_IP</strong></p>
        <p>SSL: <strong>✅ Active</strong></p>
    </div>
</body>
</html>
EOF

echo "✅ Domain setup completed!"
echo "🌐 Your domain is available at: https://$DOMAIN"
echo "📝 Next steps:"
echo "   1. Deploy your React app to /var/www/html"
echo "   2. Make sure Ollama is running on port 11434"
echo "   3. Test the API at: https://$DOMAIN/api/tags"
