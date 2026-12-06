// kardia-voz.js - Módulo de dictado por voz mejorado
const KardiaVoz = {
    iniciar: function(inputElement) {
        if (!('webkitSpeechRecognition' in window)) {
            alert("El dictado por voz no está disponible en este navegador.");
            return;
        }
        const recognition = new webkitSpeechRecognition();
        recognition.lang = 'es-ES';
        recognition.continuous = false;
        recognition.interimResults = false;
        
        recognition.onstart = () => { inputElement.style.backgroundColor = '#e0f7fa'; };
        recognition.onend = () => { inputElement.style.backgroundColor = ''; };
        recognition.onresult = (event) => {
            inputElement.value = event.results[0][0].transcript;
        };
        recognition.start();
    },
    activarEnCampos: function() {
        // Busca todos los campos de texto (textarea o input tipo texto)
        const campos = document.querySelectorAll('textarea, input[type="text"]');
        campos.forEach(campo => {
            if (!campo.nextElementSibling?.classList.contains('btn-voz')) {
                const btn = document.createElement('button');
                btn.innerHTML = '🎤';
                btn.className = 'btn-voz';
                btn.style.marginLeft = '5px';
                btn.onclick = (e) => { e.preventDefault(); this.iniciar(campo); };
                campo.parentNode.insertBefore(btn, campo.nextSibling);
            }
        });
    }
};

// Se ejecuta automáticamente al cargar la página
window.addEventListener('load', () => {
    setTimeout(() => KardiaVoz.activarEnCampos(), 1000);
});
