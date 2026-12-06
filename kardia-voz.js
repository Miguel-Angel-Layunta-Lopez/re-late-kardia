// kardia-voz.js - Botón flotante universal
(function() {
    const btn = document.createElement('button');
    btn.innerHTML = '🎤 Dictar';
    btn.style.position = 'fixed';
    btn.style.bottom = '20px';
    btn.style.right = '20px';
    btn.style.zIndex = '9999';
    btn.style.padding = '10px 20px';
    btn.style.backgroundColor = '#ff4081';
    btn.style.color = 'white';
    btn.style.borderRadius = '20px';
    btn.style.border = 'none';
    btn.style.boxShadow = '0 4px 6px rgba(0,0,0,0.3)';
    btn.style.cursor = 'pointer';
    document.body.appendChild(btn);

    btn.onclick = () => {
        const activeEl = document.activeElement;
        // Comprobamos si el elemento seleccionado es un input o textarea
        if (activeEl && (activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'INPUT')) {
            const recognition = new webkitSpeechRecognition();
            recognition.lang = 'es-ES';
            recognition.onstart = () => { btn.innerText = 'Escuchando...'; btn.style.backgroundColor = '#2196f3'; };
            recognition.onend = () => { btn.innerText = '🎤 Dictar'; btn.style.backgroundColor = '#ff4081'; };
            recognition.onresult = (event) => {
                activeEl.value = event.results[0][0].transcript;
                activeEl.dispatchEvent(new Event('input', { bubbles: true }));
            };
            recognition.start();
        } else {
            alert("Por favor, haz clic primero en el campo donde quieres escribir.");
        }
    };
})();
