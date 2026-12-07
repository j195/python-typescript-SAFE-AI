$pythonHome = 'C:\python\Python314'
if (-not (Test-Path -LiteralPath (Join-Path $pythonHome 'python.exe'))) {
    throw "Python was not found at $pythonHome"
}

$userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
$entries = @($userPath -split ';' | Where-Object {
    $_ -and $_.TrimEnd('\\') -ine $pythonHome.TrimEnd('\\')
})
$newPath = (@($pythonHome) + $entries) -join ';'
[Environment]::SetEnvironmentVariable('PYTHON_HOME', $pythonHome, 'User')
[Environment]::SetEnvironmentVariable('Path', $newPath, 'User')
Write-Host "PYTHON_HOME set to $pythonHome"
Write-Host 'Python was added to your user PATH. Open a new terminal to use it.'