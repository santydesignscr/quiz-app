const http = require('http');
const https = require('https');

// ==================== CONFIGURACIÓN ====================
const PORT = 3001;
const NVIDIA_API_KEY = 'nvapi-YOUR_API_KEY_HERE'; // Reemplaza con tu clave de API de NVIDIA
const AI_MODEL = 'meta/llama-3.1-405b-instruct';
const AI_API_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';

const server = http.createServer((req, res) => {
    // Log de peticiones recibidas
    console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);

    // Configurar CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // Manejar preflight request
    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    if (req.method === 'POST' && req.url === '/ai-request') {
        let body = '';
        
        req.on('data', chunk => {
            body += chunk.toString();
        });

        req.on('end', () => {
            try {
                const requestData = JSON.parse(body);
                
                const postData = JSON.stringify({
                    model: AI_MODEL,
                    messages: [
                        {
                            role: 'user',
                            content: requestData.prompt
                        }
                    ],
                    temperature: 0.2,
                    top_p: 0.7,
                    max_tokens: 4096,
                    stream: false
                });

                const url = new URL(AI_API_URL);
                const options = {
                    hostname: url.hostname,
                    port: 443,
                    path: url.pathname,
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${NVIDIA_API_KEY}`,
                        'Content-Type': 'application/json',
                        'Content-Length': Buffer.byteLength(postData)
                    }
                };

                const proxyReq = https.request(options, (proxyRes) => {
                    let responseBody = '';

                    proxyRes.on('data', chunk => {
                        responseBody += chunk;
                    });

                    proxyRes.on('end', () => {
                        console.log(`[${new Date().toLocaleTimeString()}] ✓ Respuesta enviada (${proxyRes.statusCode})`);
                        res.writeHead(proxyRes.statusCode, {
                            'Content-Type': 'application/json',
                            'Access-Control-Allow-Origin': '*'
                        });
                        res.end(responseBody);
                    });
                });

                proxyReq.on('error', (error) => {
                    console.error(`[${new Date().toLocaleTimeString()}] ✗ Error:`, error.message);
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Error al conectar con la API de NVIDIA' }));
                });

                proxyReq.write(postData);
                proxyReq.end();

            } catch (error) {
                console.error(`[${new Date().toLocaleTimeString()}] ✗ Error al procesar:`, error.message);
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Petición inválida' }));
            }
        });
    } else {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Endpoint no encontrado' }));
    }
});

server.listen(PORT, () => {
    console.log(`🚀 Servidor proxy corriendo en http://localhost:${PORT}`);
    console.log(`� Endpoint: http://localhost:${PORT}/ai-request`);
    console.log(`🔑 API Key: ${NVIDIA_API_KEY.substring(0, 15)}...`);
    console.log(`🤖 Modelo: ${AI_MODEL}`);
    console.log(`🌐 API URL: ${AI_API_URL}`);
    console.log(`✅ Listo para recibir peticiones\n`);
});
