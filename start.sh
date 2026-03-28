#!/bin/bash
# Kill anything on our ports to start clean
for port in 3001 5000; do
  inode=$(cat /proc/net/tcp /proc/net/tcp6 2>/dev/null | awk -v port="$(printf '%04X' $port)" '$2 ~ ":"port"$" {print $10}')
  if [ -n "$inode" ]; then
    for pid in /proc/[0-9]*/fd; do
      pid_num=$(echo $pid | cut -d/ -f3)
      if ls -la $pid 2>/dev/null | grep -q "socket:\[$inode\]"; then
        kill -9 "$pid_num" 2>/dev/null
      fi
    done
  fi
done

sleep 0.5

# Start API in background
tsx server.ts &
API_PID=$!

# Wait for API to be ready
for i in {1..20}; do
  if cat /proc/net/tcp /proc/net/tcp6 2>/dev/null | grep -q "$(printf '%04X' 3001)"; then
    break
  fi
  sleep 0.5
done

# Start Vite in foreground
vite

# If vite exits, kill the API too
kill $API_PID 2>/dev/null
