// kardia-voz.js - Módulo de dictado por voz
const KardiaVoz = {
    iniciar: function(inputElement) {
        if (!('webkitSpeechRecognition' in window)) {
            alert("Tu navegador no soporta dictado por voz.");
            return;
        }
        const recognition = new webkitSpeechRecognition();
        recognition.lang = 'es-ES';
        recognition.onresult = (event) => {
            inputElement.value = event.results[0][0].transcript;
        };
        recognition.start();
    },
    agregarIcono: function(inputElement) {
        if (inputElement.nextElementSibling?.classList.contains('btn-voz')) return;
        const btn = document.createElement('button');
        btn.innerHTML = '🎤';
        btn.className = 'btn-voz';
        btn.style.marginLeft = '5px';
        btn.onclick = () => this.iniciar(inputElement);
        inputElement.parentNode.insertBefore(btn, inputElement.nextSibling);
    }
};
