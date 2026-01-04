# Quiz en Línea - Aplicación Interactiva de Cuestionarios

Una aplicación web completa para crear, gestionar y realizar cuestionarios interactivos con soporte de IA para generación automática de preguntas.

![Quiz App](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-GPLv3-green.svg)

## Características Principales

### 4 Tipos de Preguntas
- **Selección Única**: Preguntas con una sola respuesta correcta
- **Selección Múltiple**: Preguntas con múltiples respuestas correctas (puntuación parcial)
- **Respuesta Escrita**: Preguntas de texto libre
- **Asociación**: Conecta elementos relacionados con cables visuales interactivos

### Generación con IA
- Genera automáticamente cuestionarios desde texto usando NVIDIA AI (Llama 3.1 405B)
- Detecta inteligentemente el tipo de pregunta más apropiado
- Crea distractores plausibles para opciones múltiples
- Incluye retroalimentación educativa automática

### Gestión de Quiz
- Importa cuestionarios desde JSON manualmente
- Almacenamiento local (localStorage) - no requiere base de datos
- Previsualización antes de realizar el quiz
- Editor JSON integrado para modificar preguntas
- Distingue entre quiz generados por IA y manuales

### Sistema de Calificación Inteligente
- **Puntuación parcial** en preguntas múltiples y asociaciones
- Cada respuesta correcta vale puntos individuales
- Resultados detallados con retroalimentación
- Porcentaje y puntuación total

### Características Visuales
- Diseño moderno con Tailwind CSS- Iconografía profesional con Lucide Icons- Cables SVG animados para preguntas de asociación
- Interfaz responsive y accesible
- Indicadores de progreso en tiempo real
- Navegación fluida entre preguntas

## Instalación y Uso

### Requisitos Previos
- Node.js (solo para funcionalidad de IA)
- API Key de NVIDIA AI (gratuita en https://build.nvidia.com/)
- Navegador web moderno

### Configuración Rápida

1. **Clona el repositorio:**
```bash
git clone https://github.com/santydesignscr/quiz-app.git
cd quiz-app
```

2. **Configura la API Key para IA:**
Edita `proxy-server.js` línea 6:
```javascript
const NVIDIA_API_KEY = 'tu-api-key-aqui';
```

3. **Inicia el servidor proxy (solo para usar IA):**
```bash
node proxy-server.js
```

4. **Abre la aplicación:**
Abre `index.html` en tu navegador o usa un servidor local:
```bash
# Con Python
python -m http.server 8000

# Con Node.js (npx)
npx http-server
```

## Uso de la Aplicación

### Método 1: Importar JSON Manualmente
1. Prepara tu quiz en formato JSON (ver esquema abajo)
2. Pega el JSON en el formulario "Importar Quiz"
3. Dale un nombre y guarda

### Método 2: Generar con IA
1. Asegúrate de que el servidor proxy esté corriendo
2. Pega el texto de tu práctica/examen en "Generar Quiz con IA"
3. La IA creará automáticamente las preguntas
4. Revisa y edita si es necesario

### Realizar un Quiz
1. Selecciona un quiz de la lista
2. Responde cada pregunta
3. Navega con los botones Anterior/Siguiente
4. Finaliza para ver tu calificación y retroalimentación

## Esquema JSON

```json
[
  {
    "pregunta_id": 1,
    "tipo": "unica",
    "enunciado": "¿Cuál es la capital de Francia?",
    "opciones": [
      {"opcion_id": "a", "texto": "Londres"},
      {"opcion_id": "b", "texto": "París"},
      {"opcion_id": "c", "texto": "Madrid"}
    ],
    "respuesta_correcta": ["b"],
    "retroalimentacion": "París es la capital de Francia."
  },
  {
    "pregunta_id": 2,
    "tipo": "multiple",
    "enunciado": "¿Cuáles son lenguajes de programación?",
    "opciones": [
      {"opcion_id": "a", "texto": "Python"},
      {"opcion_id": "b", "texto": "JavaScript"},
      {"opcion_id": "c", "texto": "HTML"}
    ],
    "respuesta_correcta": ["a", "b"],
    "retroalimentacion": "Python y JavaScript son lenguajes de programación."
  },
  {
    "pregunta_id": 3,
    "tipo": "escrita",
    "enunciado": "¿Cuánto es 2 + 2?",
    "respuesta_correcta": ["4", "cuatro"],
    "retroalimentacion": "2 + 2 = 4"
  },
  {
    "pregunta_id": 4,
    "tipo": "asociar",
    "enunciado": "Asocia cada país con su capital",
    "asociaciones": [
      {"lado_izquierdo": "España", "lado_derecho": "Madrid"},
      {"lado_izquierdo": "Francia", "lado_derecho": "París"},
      {"lado_izquierdo": "Italia", "lado_derecho": "Roma"}
    ],
    "respuesta_correcta": [
      {"left": 0, "right": 0},
      {"left": 1, "right": 1},
      {"left": 2, "right": 2}
    ],
    "retroalimentacion": "Capitales correctas: España-Madrid, Francia-París, Italia-Roma"
  }
]
```

## Sistema de Puntuación

### Selección Única
- **1 punto** por pregunta
- Todo o nada

### Selección Múltiple
- **N puntos** (N = cantidad de respuestas correctas)
- **Fórmula**: Correctas seleccionadas (sin penalización por incorrectas)
- Ejemplo: 3 correctas, seleccionas 2 correctas + 1 incorrecta = **2 puntos**

### Respuesta Escrita
- **1 punto** por pregunta
- Todo o nada
- No distingue mayúsculas/minúsculas

### Asociación
- **N puntos** (N = cantidad de elementos únicos del lado izquierdo)
- **1 punto** por cada asociación correcta
- Permite múltiples asociaciones al mismo elemento

## Tecnologías Utilizadas

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Estilos**: Tailwind CSS (CDN)
- **Iconos**: Lucide Icons (CDN) - Iconografía moderna y consistente
- **Almacenamiento**: localStorage
- **IA**: NVIDIA AI API (Llama 3.1 405B Instruct)
- **Servidor Proxy**: Node.js (HTTP/HTTPS nativo)
- **Gráficos**: SVG para cables de asociación

## 🔧 Configuración Avanzada

### Cambiar Modelo de IA
Edita `proxy-server.js`:
```javascript
const AI_MODEL = 'meta/llama-3.1-405b-instruct'; // Cambia aquí
const AI_API_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';
```

### Personalizar Puerto del Proxy
```javascript
const PORT = 3001; // Cambia aquí
```

## Estructura del Proyecto

```
quiz-app/
├── index.html           # Interfaz principal
├── app.js              # Lógica de la aplicación
├── proxy-server.js     # Servidor proxy para IA
├── ejemplo-quiz.json   # Quiz de ejemplo
└── README.md           # Este archivo
```

## Contribuciones

Las contribuciones son bienvenidas. Para cambios importantes:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## Licencia

Este proyecto está bajo la Licencia GNU GPLv3. Ver `LICENSE` para más detalles.

## Reporte de Bugs

Si encuentras un bug, por favor abre un issue con:
- Descripción del problema
- Pasos para reproducirlo
- Comportamiento esperado
- Capturas de pantalla (si aplica)

## Autor

Creado con ❤️ para facilitar el aprendizaje interactivo por **Santiago Rodriguez** ([@santydesignscr](https://github.com/santydesignscr)) 

## Agradecimientos

- NVIDIA por proporcionar acceso gratuito a su API de IA
- Tailwind CSS por el framework de diseño
- Lucide Icons por la biblioteca de iconos moderna y accesible

---

Si este proyecto te ayudó, considera darle una estrella en GitHub!