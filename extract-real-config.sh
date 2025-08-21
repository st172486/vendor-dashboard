#!/bin/bash

# Real-time config extraction script
echo "=== Real-time Config Values Extraction ==="

# Function to safely extract config values
extract_config_values() {
    local env=${1:-development}
    local config_file="/app/src/config/env/config.${env}.ts"
    
    echo "📋 Extracting values from: $config_file"
    
    if [ -f "$config_file" ]; then
        echo "✅ Config file found"
        echo ""
        echo "🔧 Key Configuration Values:"
        echo "----------------------------------------"
        
        # Extract API URLs
        grep -E "apiV[1-6]Url|aryaApiUrl" "$config_file" | sed 's/[[:space:]]*//g' | sed 's/,$//' || echo "No API URLs found"
        
        echo ""
        echo "🌐 App URLs:"
        echo "----------------------------------------"
        grep -E "appUrl|accountsClient" "$config_file" | sed 's/[[:space:]]*//g' | sed 's/,$//' || echo "No app URLs found"
        
        echo ""
        echo "🔐 Auth Configuration:"
        echo "----------------------------------------"
        grep -E "clientId|poolId|region" "$config_file" | sed 's/[[:space:]]*//g' | sed 's/,$//' || echo "No auth config found"
        
        echo ""
        echo "📊 App Configuration:"
        echo "----------------------------------------"
        grep -E "appId" "$config_file" | sed 's/[[:space:]]*//g' | sed 's/,$//' || echo "No app ID found"
        
    else
        echo "❌ Config file not found: $config_file"
        echo "Available config files:"
        ls -la /app/src/config/env/ 2>/dev/null || echo "Config directory not accessible"
    fi
}

# Extract config for current environment
current_env=${VITE_ENVIRONMENT:-development}
echo "Current Environment: $current_env"
echo ""

extract_config_values "$current_env"

# Also show what other environments are available
echo ""
echo "=== Available Environment Configs ==="
if [ -d "/app/src/config/env" ]; then
    ls -la /app/src/config/env/*.ts 2>/dev/null | while read line; do
        filename=$(echo "$line" | awk '{print $9}')
        env_name=$(basename "$filename" .ts | sed 's/config\.//')
        if [ "$env_name" = "$current_env" ]; then
            echo "👉 $env_name (CURRENT)"
        else
            echo "   $env_name"
        fi
    done
else
    echo "❌ Config directory not found"
fi
