#!/bin/bash

# Configuration verification script for containerized deployment
echo "=== Configuration Verification ==="
echo "Environment: ${VITE_ENVIRONMENT:-development}"
echo "Node Version: $(node --version)"
echo "Container ID: $(hostname)"
echo "Time: $(date)"

# Check if config files exist
echo ""
echo "=== Config Files Check ==="
if [ -d "/app/dist" ]; then
    echo "✓ Dist directory exists"
    ls -la /app/dist/
else
    echo "✗ Dist directory not found"
fi

# Check source config files (if available during build)
echo ""
echo "=== Source Config Files ==="
if [ -d "/app/src/config" ]; then
    echo "✓ Source config directory found:"
    find /app/src/config -type f -name "*.ts" | while read file; do
        echo ""
        echo "📁 File: $file"
        echo "--- Content ---"
        cat "$file" | head -20
        echo "--- End of $file ---"
    done
else
    echo "ℹ️ Source config directory not found (expected in production build)"
fi

# Check built/bundled config (in dist)
echo ""
echo "=== Built Config Files ==="
if [ -d "/app/dist/assets" ]; then
    echo "✓ Checking built assets for config:"
    find /app/dist -name "*.js" | head -3 | while read jsfile; do
        echo ""
        echo "🔍 Searching for config in: $jsfile"
        # Look for API URLs and environment-specific strings
        grep -n -A2 -B2 -E "(apiV[1-6]Url|aryaApiUrl|appUrl|accountsClient|clientId|poolId)" "$jsfile" 2>/dev/null | head -10 || echo "No config patterns found"
    done
else
    echo "✗ Built assets directory not found"
fi

# Check environment-specific config loading
echo ""
echo "=== Runtime Config Selection ==="
echo "Current VITE_ENVIRONMENT: ${VITE_ENVIRONMENT:-development}"
echo "Expected config file: config.${VITE_ENVIRONMENT:-development}.ts"

# Run the detailed config extraction
echo ""
if [ -f "/app/extract-real-config.sh" ]; then
    echo "🔍 Running detailed config extraction..."
    /app/extract-real-config.sh
else
    echo "⚠️ Detailed config extraction script not found"
fi

# Check if there are any config-related environment variables
echo ""
echo "=== Config-related Environment Variables ==="
env | grep -iE "(config|api|url|client)" | sort

# Check environment variables
echo ""
echo "=== Environment Variables ==="
env | grep -E "(VITE_|NODE_|PORT)" | sort

echo ""
echo "=== Network Configuration ==="
echo "Listening on: ${HOSTNAME}:${PORT:-3000}"

# Try to extract actual runtime config (if the app is running)
echo ""
echo "=== Runtime Config Extraction ==="
if command -v node >/dev/null 2>&1; then
    echo "✓ Node.js available, attempting to extract runtime config..."
    
    # Create a temporary script to extract the actual config being used
    cat > /tmp/extract-config.js << 'EOF'
try {
    // Simulate the environment variable that would be used
    process.env.VITE_ENVIRONMENT = process.env.VITE_ENVIRONMENT || 'development';
    console.log('\n🔧 Extracting Runtime Configuration...');
    console.log('Environment:', process.env.VITE_ENVIRONMENT);
    
    // Note: In a real build, this would be bundled differently
    // This is just to show what the config selector logic looks like
    const configMap = {
        development: { note: 'Development config would be loaded here' },
        qa: { note: 'QA config would be loaded here' },
        staging: { note: 'Staging config would be loaded here' },
        production: { note: 'Production config would be loaded here' }
    };
    
    const selectedConfig = configMap[process.env.VITE_ENVIRONMENT] || configMap.development;
    console.log('Selected config:', JSON.stringify(selectedConfig, null, 2));
    
} catch (error) {
    console.log('❌ Error extracting config:', error.message);
}
EOF
    
    node /tmp/extract-config.js 2>/dev/null || echo "❌ Could not extract runtime config"
    rm -f /tmp/extract-config.js
else
    echo "❌ Node.js not available for runtime config extraction"
fi

# Check for any mounted config volumes or files
echo ""
echo "=== Mounted Volumes and Config Files ==="
echo "Checking for any mounted configuration..."
mount | grep -E "(config|etc)" || echo "No config-related mounts found"

# Show final summary
echo ""
echo "=== Configuration Summary ==="
echo "🏗️  Build Environment: ${VITE_ENVIRONMENT:-development}"
echo "🌍 Runtime Environment: ${VITE_ENVIRONMENT:-development}"
echo "📦 Container: $(hostname)"
echo "⏰ Verification Time: $(date)"
echo "✅ Verification Complete"
