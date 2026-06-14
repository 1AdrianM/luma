const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// Root del proyecto
const ROOT = path.resolve(__dirname, '../../');

function startService(name, command, args, relativeCwd) {
    const cwd = path.join(ROOT, relativeCwd);
    
    console.log(`[${name}] Intentando iniciar en: ${cwd}`);
    
    // Verificamos si el directorio existe
    if (!fs.existsSync(cwd)) {
        console.error(`[${name}] ERROR: El directorio no existe: ${cwd}`);
        return null;
    }

    // Usamos spawn sin shell: true para evitar el error de ENOENT /bin/sh
    // En Linux, si queremos ejecutar algo como ./gradlew, a veces es mejor llamar a bash directamente
    let finalCommand = command;
    let finalArgs = args;

    if (command === './gradlew') {
        finalCommand = 'bash';
        finalArgs = ['gradlew', ...args];
    }

    const proc = spawn(finalCommand, finalArgs, { 
        cwd, 
        stdio: 'inherit',
        env: { ...process.env, FORCE_COLOR: 'true' }
    });

    proc.on('error', (err) => {
        console.error(`[${name}] Fallo crítico al iniciar:`, err.message);
        if (err.code === 'ENOENT') {
            console.error(`[${name}] Tip: Asegúrate de que '${finalCommand}' esté en tu PATH.`);
        }
    });

    proc.on('exit', (code) => {
        if (code !== 0 && code !== null) {
            console.log(`[${name}] El proceso terminó con código: ${code}`);
        }
    });

    return proc;
}

console.log('🚀 Preparando Luma para desarrollo...');
console.log(`📂 Directorio Raíz: ${ROOT}\n`);

// 1. AI Service (Python)
const ai = startService('AI-SERVICE', 'python3', ['main.py'], 'services/ai-service');

// 2. Core API (Java)
const core = startService('CORE-API', './gradlew', ['bootRun'], 'services/core-api');

// 3. Desktop App (Electron) - Esperamos 8 segundos para dar tiempo al Core API
setTimeout(() => {
    console.log('\n💻 Lanzando Desktop App...');
    startService('DESKTOP', 'npm', ['run', 'dev'], 'apps/desktop');
}, 8000);

// Manejo de cierre limpio
process.on('SIGINT', () => {
    console.log('\n🛑 Cerrando servicios...');
    if (ai) ai.kill();
    if (core) core.kill();
    process.exit();
});
