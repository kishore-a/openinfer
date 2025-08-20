#!/bin/bash

# Management script for Docker services
set -e

case "$1" in
    start)
        echo "🚀 Starting services..."
        sudo docker-compose up -d
        echo "✅ Services started"
        ;;
    stop)
        echo "🛑 Stopping services..."
        sudo docker-compose down
        echo "✅ Services stopped"
        ;;
    restart)
        echo "🔄 Restarting services..."
        sudo docker-compose restart
        echo "✅ Services restarted"
        ;;
    logs)
        echo "📋 Showing logs..."
        sudo docker-compose logs -f
        ;;
    status)
        echo "📊 Service status:"
        sudo docker-compose ps
        ;;
    pull-model)
        echo "📥 Pulling Qwen model..."
        sudo docker exec ollama ollama pull qwen3:8b
        echo "✅ Model pulled"
        ;;
    test)
        echo "🧪 Testing API..."
        curl -f http://localhost/api/tags && echo "✅ API is working" || echo "❌ API test failed"
        ;;
    update)
        echo "🔄 Updating services..."
        sudo docker-compose pull
        sudo docker-compose up -d --build
        echo "✅ Services updated"
        ;;
    *)
        echo "Usage: $0 {start|stop|restart|logs|status|pull-model|test|update}"
        echo ""
        echo "Commands:"
        echo "  start      - Start all services"
        echo "  stop       - Stop all services"
        echo "  restart    - Restart all services"
        echo "  logs       - Show service logs"
        echo "  status     - Show service status"
        echo "  pull-model - Pull the Qwen model"
        echo "  test       - Test the API"
        echo "  update     - Update and rebuild services"
        exit 1
        ;;
esac
