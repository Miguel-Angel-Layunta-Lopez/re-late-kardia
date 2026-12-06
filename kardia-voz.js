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
        };
        recognition.start();
    },
    activarEnCampos: function() {
        const campos = document.querySelectorAll('textarea, input[type="text"]');
        campos.forEach(campo => {
            if (campo.nextElementSibling?.classList.contains('btn-voz')) return;
            const btn = document.createElement('button');
            btn.innerHTML = '🎤';
            btn.className = 'btn-voz';
            btn.style.marginLeft = '5px';
            btn.type = 'button'; // Importante para que no envíe formularios
            btn.onclick = (e) => { e.preventDefault(); this.iniciar(campo); };
            campo.parentNode.insertBefore(btn, campo.nextSibling);
        });
    }
};

// Escucha cada vez que el DOM cambia (cuando cambias de sección)
const observer = new MutationObserver(() => {
    KardiaVoz.activarEnCampos();
});

// Observa toda la página
observer.observe(document.body, { childList: true, subtree: true });

// Ejecución inicial
window.addEventListener('load', KardiaVoz.activarEnCampos);
