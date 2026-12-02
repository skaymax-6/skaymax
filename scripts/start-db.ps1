$ErrorActionPreference = "Stop"

# Ensure Ubuntu WSL keeps running in the background so Postgres (5433) and Redis (6379) stay active
$existingKeepalive = Get-CimInstance Win32_Process -Filter "Name = 'wsl.exe'" -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -match "skaymax-db-keepalive" }

if (-not $existingKeepalive) {
  Start-Process -WindowStyle Hidden -FilePath "wsl.exe" -ArgumentList "-d", "Ubuntu", "-u", "root", "-e", "bash", "-c", "exec -a skaymax-db-keepalive tail -f /dev/null"
  Start-Sleep -Seconds 2
}

wsl -d Ubuntu -u root bash /mnt/c/projects/skaymax/scripts/wsl-db-setup.sh
