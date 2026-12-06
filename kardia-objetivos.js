// kardia-objetivos.js
const KardiaObjetivos = {
    campos: ['tabaco', 'alcohol', 'otras'],
    
    guardar: function() {
        const datos = {};
        this.campos.forEach(id => {
            datos[id] = document.getElementById('obj-' + id).value;
        });
        localStorage.setItem('relate_objetivos_vida', JSON.stringify(datos));
        alert("Objetivos de estilo de vida guardados correctamente.");
    },

    cargar: function() {
        const guardados = JSON.parse(localStorage.getItem('relate_objetivos_vida') || '{}');
        this.campos.forEach(id => {
            const el = document.getElementById('obj-' + id);
            if (el) el.value = guardados[id] || '';
        });
    },

    // Esta función será llamada por tu generador de informes
    obtenerParaInforme: function() {
        return JSON.parse(localStorage.getItem('relate_objetivos_vida') || '{}');
    }
};
