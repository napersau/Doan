# Bat web + Cloudflare quick tunnel va in link cong khai. Chi khoi dong lai cloudflared khi link da chet.
# Chay bang cach bam dup lay-link.bat o thu muc goc. (Viet khong dau vi Windows PowerShell 5.1 doc sai UTF-8.)
Set-Location (Split-Path $PSScriptRoot -Parent)
$container = 'vetclinic-cloudflared-1'
$pattern = 'https://[a-z0-9-]+\.trycloudflare\.com'

function Get-TunnelLog { cmd /c "docker logs $container 2>&1" }
function Get-TunnelLink {
    $hit = Get-TunnelLog | Select-String $pattern | Select-Object -Last 1
    if ($hit) { $hit.Matches[0].Value }
}

cmd /c "docker info >nul 2>&1"
if ($LASTEXITCODE -ne 0) {
    Write-Host 'Docker chua chay. Mo Docker Desktop, doi no san sang roi bam lai.' -ForegroundColor Yellow
    exit 1
}

Write-Host 'Dang bat he thong (lan dau sau khi mo may co the mat vai phut)...'
docker compose -f docker-compose.yml -f docker-compose.tunnel.yml up -d
if ($LASTEXITCODE -ne 0) {
    Write-Host 'Khong bat duoc he thong, xem loi o tren.' -ForegroundColor Red
    exit 1
}

# Cloudflare da xoa tunnel tam (mat mang lau, may ngu) thi dong trang thai cuoi cung la "Tunnel not found".
$state = Get-TunnelLog | Select-String 'Registered tunnel connection|Tunnel not found' | Select-Object -Last 1
if ($state -and $state.Line -match 'Tunnel not found') {
    Write-Host 'Link cu da chet, dang lay link moi...'
    $old = Get-TunnelLink
    docker restart $container | Out-Null
} else {
    $old = $null
}

$link = $null
foreach ($i in 1..30) {
    $link = Get-TunnelLink
    if ($link -and $link -ne $old) { break }
    Start-Sleep -Seconds 2
}

if (-not $link -or $link -eq $old) {
    Write-Host 'Chua lay duoc link. Kiem tra mang roi bam lai.' -ForegroundColor Red
    exit 1
}

Set-Clipboard -Value $link
Write-Host ''
Write-Host "Link web: $link" -ForegroundColor Green
Write-Host '(Da sao chep, chi can Ctrl+V. Link moi co the can 1-2 phut moi mo duoc.)'
