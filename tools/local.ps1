param([ValidateSet('start','stop','setup','test','test-roles','build','status')][string]$Action='start')
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent

$local=Join-Path $root 'data\phase2'
$pg=Join-Path $local 'pg'
$nodeHome=Join-Path $env:LOCALAPPDATA 'nvm\v24.18.0'
$env:PATH="$nodeHome;C:\Program Files\PostgreSQL\18\bin;$env:PATH"
$env:NEXT_TELEMETRY_DISABLED='1'
$env:PGCLIENTENCODING='UTF8'
$env:NODE_ENV=$null
$env:DATABASE_URL=$null
$env:JWT_SECRET=$null
$env:DIRECT_DATABASE_URL=$null
Set-Location -LiteralPath $root
function Invoke-ProjectNpm([string[]]$Arguments){
    & npm.cmd @Arguments
    if($LASTEXITCODE -ne 0){throw "npm $Arguments failed"}
}
function Test-LocalDatabase {
    if(!(Test-Path -LiteralPath "$pg\PG_VERSION")){return $false}
    pg_ctl.exe status -D $pg *> $null
    return $LASTEXITCODE -eq 0
}
if($Action -eq 'status'){
    Write-Output "PostgreSQL 127.0.0.1:55432 running = $(Test-LocalDatabase)"
    try {Invoke-RestMethod 'http://127.0.0.1:3100/api/health' -TimeoutSec 5} catch {Write-Output 'Web offline'}
    return
}
$stateFile=Join-Path $local 'web.json'
function Get-LocalWeb {
    if(!(Test-Path -LiteralPath $stateFile)){return}
    $state=Get-Content -LiteralPath $stateFile -Raw | ConvertFrom-Json
    $process=Get-Process -Id $state.pid -ErrorAction SilentlyContinue
    if($process -and $process.ProcessName -eq 'node' -and $process.StartTime.ToUniversalTime().Ticks.ToString() -eq $state.started){
        return $process
    }
}
if($Action -eq 'stop'){
    $server=Get-LocalWeb
    if($server){Stop-Process -InputObject $server; $server.WaitForExit(10000) | Out-Null}
    if(Test-LocalDatabase){
        pg_ctl.exe stop -D $pg -m fast -w
        if($LASTEXITCODE){throw 'PostgreSQL stop failed'}
    }
    return
}
if(($Action -eq 'build') -and (Get-LocalWeb)){throw 'Stop the local app first: pwsh -File tools/local.ps1 stop'}
if(!(Test-Path -LiteralPath 'node_modules\next\package.json')){Invoke-ProjectNpm @('ci')}
if($Action -eq 'build'){Invoke-ProjectNpm @('run','build');return}
if($Action -eq 'test-roles'){Invoke-ProjectNpm @('run','test:roles');return}
if($Action -eq 'test'){Invoke-ProjectNpm @('test');return}
[IO.Directory]::CreateDirectory($local) | Out-Null
$pass=Join-Path $local 'owner-password'
if(!(Test-Path -LiteralPath "$pg\PG_VERSION")){
    if(!(Test-Path -LiteralPath $pass)){
        [IO.File]::WriteAllText($pass,[Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32)))
    }
    initdb.exe -D $pg -U gp_owner --auth=scram-sha-256 "--pwfile=$pass" --encoding=UTF8 --locale=C
    if($LASTEXITCODE){throw 'initdb failed'}
}
if(!(Test-LocalDatabase)){
    pg_ctl.exe start -D $pg -l "$local\postgres.log" -o "-h 127.0.0.1 -p 55432" -w
    if($LASTEXITCODE){throw "PostgreSQL start failed. See $local\postgres.log"}
}
Invoke-ProjectNpm @('run','db:local:migrate')
Invoke-ProjectNpm @('run','db:local:seed')
if($Action -eq 'setup'){return}
Write-Output "http://127.0.0.1:3100   |   $local\tai-khoan-don-vi.txt"
if(!(Test-Path -LiteralPath '.next\BUILD_ID')){Invoke-ProjectNpm @('run','build')}
if(Get-LocalWeb){Write-Output 'Web already running';return}
$server=Start-Process -FilePath (Get-Command node.exe).Source -ArgumentList 'node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3100' -WorkingDirectory $root -WindowStyle Hidden -PassThru -RedirectStandardOutput "$local\web.log" -RedirectStandardError "$local\web-error.log"
@{pid=$server.Id;started=$server.StartTime.ToUniversalTime().Ticks.ToString()} | ConvertTo-Json | Set-Content -LiteralPath $stateFile -Encoding ascii
for($i=0;$i -lt 30;$i++){
    Start-Sleep -Milliseconds 500
    if($server.HasExited){break}
    try{
        $health=Invoke-RestMethod 'http://127.0.0.1:3100/api/health' -TimeoutSec 3
        if($health.status -eq 'ok'){Write-Output 'Web ready';return}
    }catch{}
}
throw "Startup failed. See $local\web-error.log"
