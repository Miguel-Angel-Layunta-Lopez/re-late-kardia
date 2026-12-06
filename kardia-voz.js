// kardia-voz.js - Versión robusta
const KardiaVoz = {
    iniciar: function(inputElement) {
        if (!('webkitSpeechRecognition' in window)) {
            alert("Dictado no disponible.");
            return;
        }
        const recognition = new webkitSpeechRecognition();
        recognition.lang = 'es-ES';
        recognition.onstart = () => { inputElement.style.backgroundColor = '#e0f7fa'; };
        recognition.onend = () => { inputElement.style.backgroundColor = ''; };
        recognition.onresult = (event) => {
            inputElement.value = event.results[0][0].transcript;
            // Disparamos un evento de entrada para que tu app se entere de que el texto cambió
            inputElement.dispatchEvent(new Event('input', { bubbles: true }));
        };
        recognition.start();
    },
    
    procesar: function() {
        const campos = document.querySelectorAll('textarea, input[type="text"]');
        campos.forEach(campo => {
            // Evitamos duplicados
            if (campo.nextElementSibling?.classList.contains('btn-voz')) return;
            
            const btn = document.createElement('button');
            btn.innerHTML = '🎤';
            btn.className = 'btn-voz';
            btn.style.marginLeft = '5px';
            btn.style.cursor = 'pointer';
            btn.type = 'button';
            btn.onclick = (e) => { e.preventDefault(); this.iniciar(campo); };
            
            campo.parentNode.insertBefore(btn, campo.nextSibling);
        });
    }
};

// Ejecución persistente: revisa cada 2 segundos por si aparecen nuevos campos
setInterval(() => KardiaVoz.procesar(), 2000);
