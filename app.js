// ==================== CONFIGURACIÓN API IA ====================
// Ahora usamos un servidor proxy local para evitar problemas de CORS
const PROXY_URL = 'http://localhost:3001/ai-request';

// Estado de la aplicación
let currentQuiz = null;
let currentQuestionIndex = 0;
let userAnswers = [];
let associations = [];

// Inicializar la aplicación
document.addEventListener('DOMContentLoaded', () => {
    loadQuizList();
});

// ==================== MODAL DE EJEMPLO JSON ====================

function openExampleModal() {
    document.getElementById('exampleModal').classList.remove('hidden');
    // Reinicializar iconos en el modal
    setTimeout(() => lucide.createIcons(), 10);
}

function closeExampleModal() {
    document.getElementById('exampleModal').classList.add('hidden');
}

function copyExampleToClipboard() {
    const exampleJson = document.getElementById('exampleJson').textContent;
    navigator.clipboard.writeText(exampleJson).then(() => {
        alert('Ejemplo copiado al portapapeles');
    }).catch(err => {
        console.error('Error al copiar:', err);
        alert('No se pudo copiar. Intenta seleccionar y copiar manualmente.');
    });
}

function useExampleJson() {
    const exampleJson = document.getElementById('exampleJson').textContent;
    document.getElementById('jsonInput').value = exampleJson;
    document.getElementById('quizName').value = 'Quiz de Ejemplo';
    closeExampleModal();
    // Scroll al textarea
    document.getElementById('jsonInput').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// ==================== GESTIÓN DE QUIZ ====================

function importQuiz() {
    const name = document.getElementById('quizName').value.trim();
    const jsonText = document.getElementById('jsonInput').value.trim();

    if (!name) {
        alert('Por favor ingresa un nombre para el quiz');
        return;
    }

    if (!jsonText) {
        alert('Por favor pega el JSON del quiz');
        return;
    }

    try {
        const questions = JSON.parse(jsonText);
        
        if (!Array.isArray(questions) || questions.length === 0) {
            alert('El JSON debe ser un array de preguntas');
            return;
        }

        // Validar estructura básica
        for (let q of questions) {
            if (!q.pregunta_id || !q.tipo || !q.enunciado || !q.respuesta_correcta) {
                alert('Cada pregunta debe tener: pregunta_id, tipo, enunciado y respuesta_correcta');
                return;
            }
        }

        // Guardar en localStorage
        const quizzes = getQuizzes();
        const quizId = Date.now().toString();
        quizzes[quizId] = {
            id: quizId,
            name: name,
            questions: questions,
            createdAt: new Date().toISOString()
        };
        localStorage.setItem('quizzes', JSON.stringify(quizzes));

        // Limpiar formulario
        document.getElementById('quizName').value = '';
        document.getElementById('jsonInput').value = '';

        // Recargar lista
        loadQuizList();
        alert(`Quiz "${name}" guardado exitosamente con ${questions.length} preguntas`);
    } catch (error) {
        alert('Error al procesar el JSON: ' + error.message);
    }
}

function getQuizzes() {
    const data = localStorage.getItem('quizzes');
    return data ? JSON.parse(data) : {};
}

function loadQuizList() {
    const quizzes = getQuizzes();
    const quizList = document.getElementById('quizList');
    const noQuizMessage = document.getElementById('noQuizMessage');

    quizList.innerHTML = '';

    const quizArray = Object.values(quizzes);
    
    if (quizArray.length === 0) {
        noQuizMessage.classList.remove('hidden');
    } else {
        noQuizMessage.classList.add('hidden');
        
        quizArray.forEach(quiz => {
            const div = document.createElement('div');
            div.className = 'flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition';
            const aiBadge = quiz.generatedWithAI 
                ? '<span class="inline-flex items-center bg-purple-100 text-purple-800 text-xs font-semibold px-2 py-1 rounded-full mr-2"><i data-lucide="brain-circuit" class="w-3 h-3 mr-1"></i> IA</span>'
                : '<span class="inline-flex items-center bg-blue-100 text-blue-800 text-xs font-semibold px-2 py-1 rounded-full mr-2"><i data-lucide="pencil" class="w-3 h-3 mr-1"></i> Manual</span>';
            div.innerHTML = `
                <div class="flex-1">
                    <div class="flex items-center">
                        ${aiBadge}
                        <h3 class="font-semibold text-lg">${quiz.name}</h3>
                    </div>
                    <p class="text-sm text-gray-600 mt-1">${quiz.questions.length} preguntas</p>
                </div>
                <div class="flex gap-2">
                    <button onclick="previewQuiz('${quiz.id}')" 
                        class="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg">
                        <i data-lucide="eye" class="inline-block w-4 h-4 mr-1"></i> Ver
                    </button>
                    <button onclick="startQuiz('${quiz.id}')" 
                        class="bg-green-500 hover:bg-green-600 text-white px-6 py-2 rounded-lg font-semibold inline-flex items-center">
                        <i data-lucide="play" class="w-4 h-4 mr-1"></i> Iniciar
                    </button>
                    <button onclick="deleteQuiz('${quiz.id}')" 
                        class="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg">
                        <i data-lucide="trash-2" class="w-4 h-4"></i>
                    </button>
                </div>
            `;
            quizList.appendChild(div);
        });
        // Inicializar iconos en los elementos recién agregados
        lucide.createIcons();
    }
}

function deleteQuiz(quizId) {
    if (confirm('¿Estás seguro de eliminar este quiz?')) {
        const quizzes = getQuizzes();
        delete quizzes[quizId];
        localStorage.setItem('quizzes', JSON.stringify(quizzes));
        loadQuizList();
    }
}

// ==================== INICIAR QUIZ ====================

function startQuiz(quizId) {
    const quizzes = getQuizzes();
    currentQuiz = quizzes[quizId];
    currentQuestionIndex = 0;
    userAnswers = new Array(currentQuiz.questions.length).fill(null);
    associations = [];

    document.getElementById('importView').classList.add('hidden');
    document.getElementById('aiGenerateView').classList.add('hidden');
    document.getElementById('quizListView').classList.add('hidden');
    document.getElementById('previewView').classList.add('hidden');
    document.getElementById('quizView').classList.remove('hidden');
    document.getElementById('resultsView').classList.add('hidden');

    document.getElementById('currentQuizTitle').textContent = currentQuiz.name;
    document.getElementById('totalQuestions').textContent = currentQuiz.questions.length;

    showQuestion(0);
}

function exitQuiz() {
    currentQuiz = null;
    currentQuestionIndex = 0;
    userAnswers = [];
    associations = [];

    document.getElementById('importView').classList.remove('hidden');
    document.getElementById('aiGenerateView').classList.remove('hidden');
    document.getElementById('quizListView').classList.remove('hidden');
    document.getElementById('previewView').classList.add('hidden');
    document.getElementById('quizView').classList.add('hidden');
    document.getElementById('resultsView').classList.add('hidden');

    loadQuizList();
}

// ==================== NAVEGACIÓN ====================

function showQuestion(index) {
    currentQuestionIndex = index;
    const question = currentQuiz.questions[index];

    document.getElementById('currentQuestion').textContent = index + 1;
    
    const progress = ((index + 1) / currentQuiz.questions.length) * 100;
    document.getElementById('progressBar').style.width = progress + '%';
    document.getElementById('progressText').textContent = Math.round(progress) + '%';

    // Actualizar botones
    document.getElementById('prevBtn').disabled = index === 0;
    
    const isLast = index === currentQuiz.questions.length - 1;
    document.getElementById('nextBtn').classList.toggle('hidden', isLast);
    document.getElementById('submitBtn').classList.toggle('hidden', !isLast);

    // Renderizar pregunta
    renderQuestion(question);
}

function previousQuestion() {
    if (currentQuestionIndex > 0) {
        showQuestion(currentQuestionIndex - 1);
    }
}

function nextQuestion() {
    if (currentQuestionIndex < currentQuiz.questions.length - 1) {
        saveCurrentAnswer();
        showQuestion(currentQuestionIndex + 1);
    }
}

// ==================== RENDERIZAR PREGUNTAS ====================

function renderQuestion(question) {
    const container = document.getElementById('questionContainer');
    
    let html = `
        <div class="mb-6">
            <h3 class="text-xl font-semibold mb-4">${question.enunciado}</h3>
            <div class="bg-yellow-50 px-3 py-1 rounded inline-block text-sm mb-4">
                Tipo: ${getTipoLabel(question.tipo)}
            </div>
        </div>
    `;

    switch (question.tipo) {
        case 'unica':
            html += renderUnicaQuestion(question);
            break;
        case 'multiple':
            html += renderMultipleQuestion(question);
            break;
        case 'escrita':
            html += renderEscritaQuestion(question);
            break;
        case 'asociar':
            html += renderAsociarQuestion(question);
            break;
    }

    container.innerHTML = html;

    // Restaurar respuesta previa si existe
    restoreAnswer(question);
}

function getTipoLabel(tipo) {
    const labels = {
        'unica': '☑ Opción Única',
        'multiple': '☑ Opción Múltiple',
        'escrita': '✏ Respuesta Escrita',
        'asociar': '🔗 Asociar Elementos'
    };
    return labels[tipo] || tipo;
}

function renderUnicaQuestion(question) {
    let html = '<div class="space-y-3">';
    question.opciones.forEach(opcion => {
        html += `
            <label class="flex items-center p-4 border-2 rounded-lg cursor-pointer hover:bg-blue-50 transition">
                <input type="radio" name="answer" value="${opcion.opcion_id}" 
                    class="w-5 h-5 text-blue-600 mr-3">
                <span class="text-lg">${opcion.texto}</span>
            </label>
        `;
    });
    html += '</div>';
    return html;
}

function renderMultipleQuestion(question) {
    let html = '<div class="space-y-3">';
    question.opciones.forEach(opcion => {
        html += `
            <label class="flex items-center p-4 border-2 rounded-lg cursor-pointer hover:bg-blue-50 transition">
                <input type="checkbox" name="answer" value="${opcion.opcion_id}" 
                    class="w-5 h-5 text-blue-600 mr-3">
                <span class="text-lg">${opcion.texto}</span>
            </label>
        `;
    });
    html += '</div>';
    return html;
}

function renderEscritaQuestion(question) {
    return `
        <div>
            <textarea id="writtenAnswer" rows="4" placeholder="Escribe tu respuesta aquí..."
                class="w-full px-4 py-3 border-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg"></textarea>
        </div>
    `;
}

function renderAsociarQuestion(question) {
    // Extraer elementos únicos del lado izquierdo
    const leftItems = question.asociaciones
        .map((a, i) => ({id: i, text: a.lado_izquierdo}))
        .filter((item, index, self) => 
            index === self.findIndex(t => t.text === item.text)
        )
        .sort(() => Math.random() - 0.5); // Mezclar lado izquierdo también

    // Extraer elementos únicos del lado derecho
    const rightItems = question.asociaciones
        .map((a, i) => ({id: i, text: a.lado_derecho}))
        .filter((item, index, self) => 
            index === self.findIndex(t => t.text === item.text)
        )
        .sort(() => Math.random() - 0.5); // Mezclar lado derecho

    let html = `
        <div class="mb-4 text-sm text-gray-600">
            Haz clic en un elemento de la izquierda y luego en su correspondiente de la derecha. Puedes hacer múltiples asociaciones. Para desconectar, haz click dos veces seguidas en el mismo elemento.
        </div>
        <div class="association-container" id="associationContainer">
            <svg class="connection-svg" id="connectionSvg"></svg>
            <div class="grid grid-cols-2 gap-6" style="position: relative; z-index: 2;">
                <div class="space-y-3" id="leftColumn">
                    <h4 class="font-semibold mb-2 text-center">Elementos</h4>
                    ${leftItems.map(item => `
                        <div class="association-item p-4 border-2 rounded-lg text-center" 
                            data-side="left" data-id="${item.id}" 
                            onclick="selectAssociation('left', ${item.id})">
                            ${item.text}
                        </div>
                    `).join('')}
                </div>
                <div class="space-y-3" id="rightColumn">
                    <h4 class="font-semibold mb-2 text-center">Propiedades</h4>
                    ${rightItems.map(item => `
                        <div class="association-item p-4 border-2 rounded-lg text-center" 
                            data-side="right" data-id="${item.id}"
                            onclick="selectAssociation('right', ${item.id})">
                            ${item.text}
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
    return html;
}

// ==================== ASOCIACIONES ====================

let selectedAssociation = null;

function selectAssociation(side, id) {
    // Verificar si el elemento ya está asociado - permitir desasociar con doble click
    const hasAssociations = associations.some(pair => 
        (side === 'left' && pair.left === id) || (side === 'right' && pair.right === id)
    );

    if (!selectedAssociation) {
        // Si el elemento ya tiene asociaciones y hacemos click sin selección previa, podemos preparar para desasociar
        if (hasAssociations) {
            // Mostrar que está seleccionado para desasociar
            selectedAssociation = {side, id, isDesassociating: true};
            document.querySelectorAll('.association-item').forEach(el => {
                el.classList.remove('selected');
            });
            const element = document.querySelector(`[data-side="${side}"][data-id="${id}"]`);
            if (element) element.classList.add('selected');
        } else {
            // Primera selección normal - marcar como seleccionado
            selectedAssociation = {side, id};
            document.querySelectorAll('.association-item').forEach(el => {
                el.classList.remove('selected');
            });
            const element = document.querySelector(`[data-side="${side}"][data-id="${id}"]`);
            if (element) element.classList.add('selected');
        }
    } else {
        // Ya hay una selección pendiente
        if (selectedAssociation.side === side && selectedAssociation.id === id) {
            // Click en el mismo elemento
            if (selectedAssociation.isDesassociating) {
                // Segundo click - desasociar todas las conexiones de este elemento
                associations = associations.filter(pair => 
                    !((side === 'left' && pair.left === id) || (side === 'right' && pair.right === id))
                );
                drawConnections();
                updateMatchedStatus();
            }
            
            // Cancelar selección
            document.querySelectorAll('.association-item').forEach(el => {
                el.classList.remove('selected');
            });
            selectedAssociation = null;
        } else if (selectedAssociation.side !== side) {
            // Click en el lado opuesto - crear asociación
            const pair = {
                left: side === 'left' ? id : selectedAssociation.id,
                right: side === 'right' ? id : selectedAssociation.id
            };
            
            // Verificar si esta combinación exacta ya existe
            const exists = associations.some(a => a.left === pair.left && a.right === pair.right);
            if (!exists) {
                associations.push(pair);
                drawConnections();
                updateMatchedStatus();
            }
            
            document.querySelectorAll('.association-item').forEach(el => {
                el.classList.remove('selected');
            });
            selectedAssociation = null;
        } else {
            // Click en otro elemento del mismo lado - cambiar selección
            const otherHasAssociations = associations.some(pair => 
                (side === 'left' && pair.left === id) || (side === 'right' && pair.right === id)
            );
            
            document.querySelectorAll('.association-item').forEach(el => {
                el.classList.remove('selected');
            });
            selectedAssociation = {side, id, isDesassociating: otherHasAssociations};
            const element = document.querySelector(`[data-side="${side}"][data-id="${id}"]`);
            if (element) element.classList.add('selected');
        }
    }
}

function drawConnections() {
    const svg = document.getElementById('connectionSvg');
    if (!svg) return;

    const container = document.getElementById('associationContainer');
    if (!container) return;

    // Limpiar SVG
    svg.innerHTML = '';

    // Dibujar cada conexión
    associations.forEach(pair => {
        const leftElement = document.querySelector(`[data-side="left"][data-id="${pair.left}"]`);
        const rightElement = document.querySelector(`[data-side="right"][data-id="${pair.right}"]`);

        if (leftElement && rightElement) {
            const containerRect = container.getBoundingClientRect();
            const leftRect = leftElement.getBoundingClientRect();
            const rightRect = rightElement.getBoundingClientRect();

            // Calcular posiciones relativas al contenedor
            const x1 = leftRect.right - containerRect.left;
            const y1 = leftRect.top + leftRect.height / 2 - containerRect.top;
            const x2 = rightRect.left - containerRect.left;
            const y2 = rightRect.top + rightRect.height / 2 - containerRect.top;

            // Crear curva bezier para el cable
            const midX = (x1 + x2) / 2;
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            const d = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
            path.setAttribute('d', d);
            path.setAttribute('class', 'connection-line');
            svg.appendChild(path);

            // Añadir círculos en los extremos
            const circle1 = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle1.setAttribute('cx', x1);
            circle1.setAttribute('cy', y1);
            circle1.setAttribute('r', '5');
            circle1.setAttribute('class', 'connection-circle');
            svg.appendChild(circle1);

            const circle2 = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle2.setAttribute('cx', x2);
            circle2.setAttribute('cy', y2);
            circle2.setAttribute('r', '5');
            circle2.setAttribute('class', 'connection-circle');
            svg.appendChild(circle2);
        }
    });
}

function updateMatchedStatus() {
    document.querySelectorAll('.association-item').forEach(el => {
        const side = el.dataset.side;
        const id = parseInt(el.dataset.id);
        const isMatched = associations.some(pair => 
            (side === 'left' && pair.left === id) || (side === 'right' && pair.right === id)
        );
        
        if (isMatched) {
            el.classList.add('matched');
        } else {
            el.classList.remove('matched');
        }
    });
}

function markAsMatched(leftId, rightId) {
    // Esta función ahora es manejada por updateMatchedStatus()
    updateMatchedStatus();
}

function updateAssociationsList() {
    // Esta función ya no es necesaria ya que usamos conexiones visuales
    // Pero la mantenemos vacía para compatibilidad
}

function removeAssociation(index) {
    associations.splice(index, 1);
    
    // Re-renderizar la pregunta para limpiar el estado
    const question = currentQuiz.questions[currentQuestionIndex];
    renderQuestion(question);
    
    // Restaurar asociaciones
    setTimeout(() => {
        drawConnections();
        updateMatchedStatus();
    }, 10);
}

// ==================== GUARDAR RESPUESTAS ====================

function saveCurrentAnswer() {
    const question = currentQuiz.questions[currentQuestionIndex];
    
    switch (question.tipo) {
        case 'unica':
            const radio = document.querySelector('input[name="answer"]:checked');
            userAnswers[currentQuestionIndex] = radio ? radio.value : null;
            break;
            
        case 'multiple':
            const checkboxes = document.querySelectorAll('input[name="answer"]:checked');
            userAnswers[currentQuestionIndex] = Array.from(checkboxes).map(cb => cb.value);
            break;
            
        case 'escrita':
            const text = document.getElementById('writtenAnswer').value.trim();
            userAnswers[currentQuestionIndex] = text || null;
            break;
            
        case 'asociar':
            userAnswers[currentQuestionIndex] = [...associations];
            break;
    }
}

function restoreAnswer(question) {
    const answer = userAnswers[currentQuestionIndex];
    if (!answer) {
        associations = [];
        return;
    }

    switch (question.tipo) {
        case 'unica':
            const radio = document.querySelector(`input[name="answer"][value="${answer}"]`);
            if (radio) radio.checked = true;
            break;
            
        case 'multiple':
            answer.forEach(val => {
                const checkbox = document.querySelector(`input[name="answer"][value="${val}"]`);
                if (checkbox) checkbox.checked = true;
            });
            break;
            
        case 'escrita':
            document.getElementById('writtenAnswer').value = answer;
            break;
            
        case 'asociar':
            associations = [...answer];
            setTimeout(() => {
                drawConnections();
                updateMatchedStatus();
            }, 10);
            break;
    }
}

// ==================== CALIFICACIÓN ====================

function submitQuiz() {
    if (confirm('¿Estás seguro de finalizar el quiz? No podrás modificar tus respuestas.')) {
        saveCurrentAnswer();
        calculateResults();
    }
}

function calculateResults() {
    let totalPoints = 0;
    let earnedPoints = 0;
    const results = [];

    currentQuiz.questions.forEach((question, index) => {
        const userAnswer = userAnswers[index];
        const correctAnswer = question.respuesta_correcta;
        let isCorrect = false;
        let questionPoints = 1; // Por defecto para unica y escrita
        let earnedQuestionPoints = 0;

        switch (question.tipo) {
            case 'unica':
                isCorrect = userAnswer === correctAnswer[0];
                questionPoints = 1;
                earnedQuestionPoints = isCorrect ? 1 : 0;
                break;
                
            case 'multiple':
                // Cada opción correcta vale 1 punto
                questionPoints = correctAnswer.length;
                if (userAnswer && userAnswer.length > 0) {
                    // Contar cuántas respuestas correctas seleccionó
                    const correctSelected = userAnswer.filter(a => correctAnswer.includes(a)).length;
                    // Solo dar puntos por las correctas, sin penalizar incorrectas
                    earnedQuestionPoints = correctSelected;
                }
                isCorrect = earnedQuestionPoints === questionPoints;
                break;
                
            case 'escrita':
                // Comparación flexible (sin case-sensitive y trimmed)
                const userText = (userAnswer || '').toLowerCase().trim();
                isCorrect = correctAnswer.some(ans => 
                    ans.toLowerCase().trim() === userText
                );
                questionPoints = 1;
                earnedQuestionPoints = isCorrect ? 1 : 0;
                break;
                
            case 'asociar':
                // Cada asociación correcta vale 1 punto
                const correctTexts = question.asociaciones.map(a => ({
                    left: a.lado_izquierdo.toLowerCase().trim(),
                    right: a.lado_derecho.toLowerCase().trim()
                }));
                
                // Total de asociaciones únicas requeridas
                const uniqueLeftItems = [...new Set(question.asociaciones.map(a => a.lado_izquierdo.toLowerCase().trim()))];
                questionPoints = uniqueLeftItems.length;
                
                if (!userAnswer || userAnswer.length === 0) {
                    earnedQuestionPoints = 0;
                } else {
                    // Contar cuántas asociaciones son correctas
                    let correctAssociations = 0;
                    const verifiedLeftItems = new Set();
                    
                    userAnswer.forEach(pair => {
                        const leftText = question.asociaciones[pair.left].lado_izquierdo.toLowerCase().trim();
                        const rightText = question.asociaciones[pair.right].lado_derecho.toLowerCase().trim();
                        
                        // Verificar si esta combinación es correcta
                        const isCorrectPair = correctTexts.some(correct => 
                            correct.left === leftText && correct.right === rightText
                        );
                        
                        // Solo contar si es correcta y no hemos contado este elemento izquierdo antes
                        if (isCorrectPair && !verifiedLeftItems.has(leftText)) {
                            correctAssociations++;
                            verifiedLeftItems.add(leftText);
                        }
                    });
                    
                    earnedQuestionPoints = correctAssociations;
                }
                
                isCorrect = earnedQuestionPoints === questionPoints;
                break;
        }

        totalPoints += questionPoints;
        earnedPoints += earnedQuestionPoints;

        results.push({
            question: question,
            userAnswer: userAnswer,
            isCorrect: isCorrect,
            index: index,
            maxPoints: questionPoints,
            earnedPoints: earnedQuestionPoints
        });
    });

    showResults(earnedPoints, totalPoints, results);
}

function showResults(earnedPoints, totalPoints, results) {
    document.getElementById('quizView').classList.add('hidden');
    document.getElementById('resultsView').classList.remove('hidden');

    const percentage = Math.round((earnedPoints / totalPoints) * 100);

    document.getElementById('scorePercentage').textContent = percentage + '%';
    document.getElementById('scoreCorrect').textContent = earnedPoints;
    document.getElementById('scoreTotal').textContent = totalPoints;

    // Mensaje según el porcentaje
    const messageEl = document.getElementById('scoreMessage');
    if (percentage === 100) {
        messageEl.innerHTML = '<i data-lucide="party-popper" class="inline-block w-5 h-5 mr-1"></i> ¡Perfecto! ¡Excelente trabajo!';
        messageEl.className = 'text-lg font-semibold text-green-600 flex items-center justify-center';
    } else if (percentage >= 80) {
        messageEl.innerHTML = '<i data-lucide="trophy" class="inline-block w-5 h-5 mr-1"></i> ¡Muy bien! Buen desempeño';
        messageEl.className = 'text-lg font-semibold text-blue-600 flex items-center justify-center';
    } else if (percentage >= 60) {
        messageEl.innerHTML = '<i data-lucide="thumbs-up" class="inline-block w-5 h-5 mr-1"></i> Bien, pero puedes mejorar';
        messageEl.className = 'text-lg font-semibold text-yellow-600 flex items-center justify-center';
    } else {
        messageEl.innerHTML = '<i data-lucide="book-open" class="inline-block w-5 h-5 mr-1"></i> Sigue practicando';
        messageEl.className = 'text-lg font-semibold text-red-600 flex items-center justify-center';
    }

    // Resultados detallados
    const detailedResults = document.getElementById('detailedResults');
    detailedResults.innerHTML = results.map(result => {
        const statusClass = result.isCorrect ? 'bg-green-50 border-green-500' : 'bg-red-50 border-red-500';
        const statusIcon = result.isCorrect 
            ? '<i data-lucide="check-circle" class="inline-block w-4 h-4 text-green-600"></i>' 
            : '<i data-lucide="x-circle" class="inline-block w-4 h-4 text-red-600"></i>';
        const pointsDisplay = result.maxPoints > 1 ? ` (${result.earnedPoints}/${result.maxPoints} pts)` : '';

        return `
            <div class="border-l-4 ${statusClass} p-4 rounded">
                <div class="flex items-start justify-between mb-2">
                    <h4 class="font-semibold">Pregunta ${result.index + 1}: ${result.question.enunciado}${pointsDisplay}</h4>
                    <span class="text-xl">${statusIcon}</span>
                </div>
                <div class="text-sm space-y-2">
                    <div>
                        <span class="font-semibold">Tu respuesta:</span> 
                        ${formatAnswer(result.question, result.userAnswer)}
                    </div>
                    ${!result.isCorrect ? `
                        <div>
                            <span class="font-semibold">Respuesta correcta:</span> 
                            ${formatCorrectAnswer(result.question)}
                        </div>
                    ` : ''}
                    ${result.question.retroalimentacion ? `
                        <div class="bg-white p-3 rounded mt-2">
                            <span class="font-semibold flex items-center gap-1"><i data-lucide="lightbulb" class="w-4 h-4"></i> Retroalimentación:</span> 
                            ${result.question.retroalimentacion}
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
    
    // Inicializar iconos en los resultados
    lucide.createIcons();
}

function formatAnswer(question, answer) {
    if (!answer) return '<span class="text-gray-500">Sin respuesta</span>';

    switch (question.tipo) {
        case 'unica':
            const opcion = question.opciones.find(o => o.opcion_id === answer);
            return opcion ? opcion.texto : answer;
            
        case 'multiple':
            return answer.map(id => {
                const opcion = question.opciones.find(o => o.opcion_id === id);
                return opcion ? opcion.texto : id;
            }).join(', ');
            
        case 'escrita':
            return answer;
            
        case 'asociar':
            return answer.map(pair => {
                const left = question.asociaciones[pair.left].lado_izquierdo;
                const right = question.asociaciones[pair.right].lado_derecho;
                return `${left} ↔ ${right}`;
            }).join(', ');
    }
}

function formatCorrectAnswer(question) {
    const answer = question.respuesta_correcta;

    switch (question.tipo) {
        case 'unica':
            const opcion = question.opciones.find(o => o.opcion_id === answer[0]);
            return opcion ? opcion.texto : answer[0];
            
        case 'multiple':
            return answer.map(id => {
                const opcion = question.opciones.find(o => o.opcion_id === id);
                return opcion ? opcion.texto : id;
            }).join(', ');
            
        case 'escrita':
            return Array.isArray(answer) ? answer.join(' / ') : answer;
            
        case 'asociar':
            return answer.map(pair => {
                const left = question.asociaciones[pair.left].lado_izquierdo;
                const right = question.asociaciones[pair.right].lado_derecho;
                return `${left} ↔ ${right}`;
            }).join(', ');
    }
}

function retakeQuiz() {
    currentQuestionIndex = 0;
    userAnswers = new Array(currentQuiz.questions.length).fill(null);
    associations = [];

    document.getElementById('resultsView').classList.add('hidden');
    document.getElementById('quizView').classList.remove('hidden');

    showQuestion(0);
}

// ==================== PREVISUALIZACIÓN Y EDICIÓN ====================

let currentPreviewQuizId = null;

function previewQuiz(quizId) {
    const quizzes = getQuizzes();
    const quiz = quizzes[quizId];
    currentPreviewQuizId = quizId;

    document.getElementById('importView').classList.add('hidden');
    document.getElementById('aiGenerateView').classList.add('hidden');
    document.getElementById('quizListView').classList.add('hidden');
    document.getElementById('previewView').classList.remove('hidden');

    document.getElementById('previewQuizTitle').textContent = quiz.name;
    document.getElementById('previewQuestionCount').textContent = `${quiz.questions.length} preguntas`;

    // Badge de IA o Manual
    const badge = document.getElementById('previewQuizBadge');
    if (quiz.generatedWithAI) {
        badge.innerHTML = '<i data-lucide="brain-circuit" class="inline-block w-4 h-4 mr-1"></i> Generado con IA';
        badge.className = 'inline-block px-3 py-1 rounded-full text-sm font-semibold bg-purple-100 text-purple-800';
    } else {
        badge.innerHTML = '<i data-lucide="pencil" class="inline-block w-4 h-4 mr-1"></i> Ingresado Manualmente';
        badge.className = 'inline-block px-3 py-1 rounded-full text-sm font-semibold bg-blue-100 text-blue-800';
    }

    // Mostrar preguntas
    const container = document.getElementById('previewQuestions');
    container.innerHTML = quiz.questions.map((q, index) => {
        let content = '';
        
        switch (q.tipo) {
            case 'unica':
            case 'multiple':
                content = q.opciones.map(op => `
                    <div class="ml-6 text-sm text-gray-700">
                        ${op.opcion_id}) ${op.texto}
                        ${q.respuesta_correcta.includes(op.opcion_id) ? '<i data-lucide="check" class="inline-block w-4 h-4 text-green-600 font-semibold"></i>' : ''}
                    </div>
                `).join('');
                break;
            case 'escrita':
                content = `
                    <div class="ml-6 text-sm bg-green-50 p-2 rounded">
                        <strong>Respuesta correcta:</strong> ${Array.isArray(q.respuesta_correcta) ? q.respuesta_correcta.join(' / ') : q.respuesta_correcta}
                    </div>
                `;
                break;
            case 'asociar':
                content = q.asociaciones.map((a, i) => `
                    <div class="ml-6 text-sm text-gray-700">
                        ${a.lado_izquierdo} ↔ ${a.lado_derecho}
                    </div>
                `).join('');
                break;
        }

        return `
            <div class="border-l-4 border-blue-500 bg-gray-50 p-4 rounded">
                <div class="flex items-start justify-between mb-2">
                    <h4 class="font-semibold">Pregunta ${index + 1}</h4>
                    <span class="text-xs bg-yellow-100 px-2 py-1 rounded">${getTipoLabel(q.tipo)}</span>
                </div>
                <p class="mb-3 text-gray-800">${q.enunciado}</p>
                ${content}
                ${q.retroalimentacion ? `
                    <div class="mt-3 text-sm bg-blue-50 p-2 rounded flex items-start gap-1">
                        <i data-lucide="lightbulb" class="w-4 h-4 mt-0.5 flex-shrink-0"></i>
                        <span><strong>Retroalimentación:</strong> ${q.retroalimentacion}</span>
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');

    // Resetear modo de edición
    document.getElementById('viewMode').classList.remove('hidden');
    document.getElementById('editMode').classList.add('hidden');
    document.getElementById('editToggleBtn').innerHTML = '<i data-lucide="pencil" class="inline-block w-4 h-4 mr-1"></i> Editar JSON';
    
    // Inicializar iconos
    lucide.createIcons();
}

function closePreview() {
    currentPreviewQuizId = null;
    document.getElementById('previewView').classList.add('hidden');
    document.getElementById('importView').classList.remove('hidden');
    document.getElementById('aiGenerateView').classList.remove('hidden');
    document.getElementById('quizListView').classList.remove('hidden');
}

function toggleEditMode() {
    const viewMode = document.getElementById('viewMode');
    const editMode = document.getElementById('editMode');
    const btn = document.getElementById('editToggleBtn');

    if (editMode.classList.contains('hidden')) {
        // Cambiar a modo edición
        const quizzes = getQuizzes();
        const quiz = quizzes[currentPreviewQuizId];
        document.getElementById('editJsonInput').value = JSON.stringify(quiz.questions, null, 2);
        
        viewMode.classList.add('hidden');
        editMode.classList.remove('hidden');
        btn.innerHTML = '<i data-lucide="eye" class="inline-block w-4 h-4 mr-1"></i> Ver Previsualización';
    } else {
        // Volver a modo vista
        viewMode.classList.remove('hidden');
        editMode.classList.add('hidden');
        btn.innerHTML = '<i data-lucide="pencil" class="inline-block w-4 h-4 mr-1"></i> Editar JSON';
    }
    
    // Inicializar iconos
    lucide.createIcons();
}

function saveEditedQuiz() {
    const jsonText = document.getElementById('editJsonInput').value.trim();

    try {
        const questions = JSON.parse(jsonText);
        
        if (!Array.isArray(questions) || questions.length === 0) {
            alert('El JSON debe ser un array de preguntas');
            return;
        }

        // Validar estructura básica
        for (let q of questions) {
            if (!q.pregunta_id || !q.tipo || !q.enunciado || !q.respuesta_correcta) {
                alert('Cada pregunta debe tener: pregunta_id, tipo, enunciado y respuesta_correcta');
                return;
            }
        }

        // Actualizar el quiz
        const quizzes = getQuizzes();
        quizzes[currentPreviewQuizId].questions = questions;
        localStorage.setItem('quizzes', JSON.stringify(quizzes));

        alert('Quiz actualizado exitosamente');
        
        // Recargar la previsualización
        previewQuiz(currentPreviewQuizId);
        loadQuizList();

    } catch (error) {
        alert('Error al procesar el JSON: ' + error.message);
    }
}

function cancelEdit() {
    document.getElementById('viewMode').classList.remove('hidden');
    document.getElementById('editMode').classList.add('hidden');
    document.getElementById('editToggleBtn').innerHTML = '<i data-lucide="pencil" class="inline-block w-4 h-4 mr-1"></i> Editar JSON';
    lucide.createIcons();
}

// ==================== GENERACIÓN CON IA ====================

async function generateQuizWithAI() {
    const name = document.getElementById('aiQuizName').value.trim();
    const practiceText = document.getElementById('practiceText').value.trim();

    if (!name) {
        alert('Por favor ingresa un nombre para el quiz');
        return;
    }

    if (!practiceText) {
        alert('Por favor pega el texto de tu práctica');
        return;
    }

    const generateBtn = document.getElementById('generateBtn');
    const aiStatus = document.getElementById('aiStatus');
    
    generateBtn.disabled = true;
    generateBtn.textContent = '⏳ Generando...';
    aiStatus.classList.remove('hidden');

    try {
        const prompt = `Eres un generador de quizzes universales. Te voy a dar un texto con preguntas o prácticas de cualquier materia y debes transformarlo en un JSON listo para mi app. El JSON debe contener preguntas de **selección única**, **selección múltiple**, **respuesta escrita** y **asociación**, según corresponda. Debe cumplir este formato:

{
  "pregunta_id": número único,
  "tipo": "unica/multiple/escrita/asociar",
  "enunciado": "Aquí va la pregunta",
  "opciones": [
    {"opcion_id": "a", "texto": "Opción A"},
    {"opcion_id": "b", "texto": "Opción B"}
  ],
  "asociaciones": [
    {"lado_izquierdo": "Elemento 1", "lado_derecho": "Propiedad X"}
  ],
  "respuesta_correcta": ["a"], 
  "retroalimentacion": "Explicación de la respuesta"
}

Instrucciones adicionales:
1. **Reglas para elegir el tipo de pregunta**:

   **1) Selección única ("unica")**:  
   - Si solo hay **una respuesta correcta entre varias opciones**, incluso si son 2, usa "unica".  
   - Por ejemplo, si se debe elegir entre Física o Química para una propiedad, **crea una pregunta por propiedad**, usando “Física” y “Química” como opciones.

   **2) Selección múltiple ("multiple")**:  
   - Si hay **una lista de elementos que pertenecen a 2-4 categorías** y hay **más de 2 elementos por categoría**, usa "multiple".  
   - Todas las opciones correctas deben ir en "respuesta_correcta".

   **3) Asociación ("asociar")**:  
   - Solo usar cuando haya **3 o más pares únicos** que se deben emparejar uno a uno.  
   - Cada elemento tiene un solo emparejamiento correcto.  
   - No usar “asociar” si hay menos de 3 pares.

   **4) Respuesta escrita ("escrita")**:  
   - Si hay **muchas respuestas posibles** (más de 6-7), cálculos, desarrollo o numérico, usar "escrita".  
   - Dejar "opciones" vacío y colocar la respuesta exacta en "respuesta_correcta".

2. **Prioridad**: unica > multiple > asociar > escrita.  

3. Para preguntas de selección única, pon solo una opción en "respuesta_correcta".  
4. Para preguntas de selección múltiple, pon todas las opciones correctas en "respuesta_correcta".  
5. Para preguntas de respuesta escrita, deja "opciones" vacío y coloca la respuesta exacta en "respuesta_correcta".  
6. Para preguntas de asociación, llena la lista de "asociaciones" y deja "opciones" vacío.  
7. Genera "pregunta_id" consecutivo empezando en 1.  
8. Incluye siempre la retroalimentación explicando por qué la respuesta es correcta.  
9. Si hay opciones posibles, genera de 3 a 5 opciones incluyendo distractores plausibles.  
10. Devuelve **solo el JSON en formato de array**, sin explicaciones ni texto extra. El JSON debe empezar con [ y terminar con ].

**Regla especial para propiedades físicas y químicas:**  
- Si la práctica incluye propiedades a clasificar en física o química, **genera una pregunta por propiedad**, usando **selección única** con opciones “Física” y “Química”.

Transforma el siguiente texto en un JSON siguiendo estas reglas:

${practiceText}`;

        // Hacer petición al servidor proxy local
        const response = await fetch(PROXY_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                prompt: prompt
            })
        });

        if (!response.ok) {
            const errorData = await response.text();
            throw new Error(`Error de la API: ${response.status} - ${errorData}`);
        }

        const data = await response.json();
        const generatedText = data.choices[0].message.content;

        // Extraer el JSON del texto generado
        let jsonText = generatedText.trim();
        
        // Intentar encontrar el array JSON en la respuesta
        const jsonMatch = jsonText.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
            jsonText = jsonMatch[0];
        }

        // Parsear el JSON
        const questions = JSON.parse(jsonText);

        if (!Array.isArray(questions) || questions.length === 0) {
            throw new Error('El JSON generado no es válido o está vacío');
        }

        // Guardar el quiz
        const quizzes = getQuizzes();
        const quizId = Date.now().toString();
        quizzes[quizId] = {
            id: quizId,
            name: name,
            questions: questions,
            createdAt: new Date().toISOString(),
            generatedWithAI: true
        };
        localStorage.setItem('quizzes', JSON.stringify(quizzes));

        // Limpiar formulario
        document.getElementById('aiQuizName').value = '';
        document.getElementById('practiceText').value = '';

        // Recargar lista
        loadQuizList();

        alert(`Quiz "${name}" generado exitosamente con ${questions.length} preguntas usando IA`);

    } catch (error) {
        console.error('Error:', error);
        alert('Error al generar el quiz con IA: ' + error.message + '\n\nAsegúrate de que tu API key es válida y tienes acceso a la API de NVIDIA.');
    } finally {
        generateBtn.disabled = false;
        generateBtn.textContent = '✨ Generar Quiz con IA';
        aiStatus.classList.add('hidden');
    }
}