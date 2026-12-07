const lienzo = document.querySelector('#lienzo-juego');
const contexto = lienzo.getContext('2d');
const ancho = lienzo.width;
const alto = lienzo.height;
const suelo = 286;
const altoPersonaje = 72;
const anchoPersonaje = 52;
const claveRecord = 'carreraBosqueMejorMarca';
const spriteQuieto = new Image();
spriteQuieto.src = 'imagenes/personaje-quieto.png';
const spriteSalto = new Image();
spriteSalto.src = 'imagenes/personaje-salto.png';

const marcadorDistancia = document.querySelector('#marcador-distancia');
const marcadorRecord = document.querySelector('#marcador-record');
const estadoPartida = document.querySelector('#estado-partida');
const capaJuego = document.querySelector('#capa-juego');
const mensajeEtiqueta = document.querySelector('#mensaje-etiqueta');
const mensajeTitulo = document.querySelector('#mensaje-titulo');
const mensajeDescripcion = document.querySelector('#mensaje-descripcion');
const botonAccion = document.querySelector('#boton-accion');
const botonPausa = document.querySelector('#boton-pausa');
const botonSaltar = document.querySelector('#boton-saltar');
const botonReiniciar = document.querySelector('#boton-reiniciar');
const botonAudio = document.querySelector('#boton-audio');
const anuncioJuego = document.querySelector('#anuncio-juego');
const ConstructorAudio = window.AudioContext || window.webkitAudioContext;

if (!contexto) {
    mensajeDescripcion.textContent = 'Este navegador no pudo iniciar el área de juego.';
    botonAccion.disabled = true;
    throw new Error('No se pudo crear el contexto de dibujo del juego.');
}

const personaje = {
    x: 112,
    y: suelo - altoPersonaje,
    velocidadY: 0,
    enSuelo: true
};

let estado = 'listo';
let distancia = 0;
let record = leerRecord();
let velocidad = 300;
let tiempoTranscurrido = 0;
let tiempoHastaArbol = 1.25;
let desplazamiento = 0;
let ultimoFotograma = 0;
let tiempoAnimacion = 0;
let arboles = [];
let particulas = [];
let contextoAudio = null;
let gananciaAudio = null;
let audioActivado = Boolean(ConstructorAudio);
let temporizadorMusica = null;
let temporizadorInicioMusica = null;
let pasoMusica = 0;

const notasMusica = [
    523.25, 659.25, 783.99, null,
    698.46, 659.25, 587.33, null,
    523.25, 659.25, 783.99, null,
    880, 783.99, 659.25, null
];

const notasBajo = [
    130.81, null, null, null,
    174.61, null, null, null,
    196, null, null, null,
    174.61, null, null, null
];

marcadorRecord.textContent = formatearPuntaje(record);

if (!ConstructorAudio) {
    botonAudio.disabled = true;
    botonAudio.textContent = 'Audio no disponible';
    botonAudio.setAttribute('aria-pressed', 'false');
}

function leerRecord() {
    try {
        return Number(window.localStorage.getItem(claveRecord)) || 0;
    } catch (error) {
        console.warn('No se pudo leer el récord guardado.', error);
        return 0;
    }
}

function guardarRecord(valor) {
    try {
        window.localStorage.setItem(claveRecord, String(valor));
    } catch (error) {
        console.warn('No se pudo guardar el récord.', error);
    }
}

function formatearPuntaje(valor) {
    return String(Math.floor(valor)).padStart(5, '0');
}

function detenerMusica() {
    if (temporizadorMusica !== null) {
        window.clearTimeout(temporizadorMusica);
        temporizadorMusica = null;
    }

    if (temporizadorInicioMusica !== null) {
        window.clearTimeout(temporizadorInicioMusica);
        temporizadorInicioMusica = null;
    }

    pasoMusica = 0;
}

function mostrarErrorAudio(error) {
    console.error('No se pudo iniciar el audio del juego.', error);
    audioActivado = false;
    detenerMusica();
    botonAudio.disabled = true;
    botonAudio.textContent = 'Audio no disponible';
    botonAudio.setAttribute('aria-pressed', 'false');
    anuncioJuego.textContent = 'El audio no está disponible; puedes seguir jugando sin sonido.';
}

function crearContextoAudio() {
    if (contextoAudio) {
        return true;
    }

    if (!ConstructorAudio) {
        return false;
    }

    try {
        contextoAudio = new ConstructorAudio();
        gananciaAudio = contextoAudio.createGain();
        gananciaAudio.gain.value = audioActivado ? 0.42 : 0;
        gananciaAudio.connect(contextoAudio.destination);
        return true;
    } catch (error) {
        mostrarErrorAudio(error);
        return false;
    }
}

function tocarTono(frecuencia, duracion, onda, volumen, inicio, frecuenciaFinal) {
    if (!contextoAudio || !gananciaAudio || !audioActivado) {
        return;
    }

    const momento = inicio === undefined ? contextoAudio.currentTime : inicio;
    const oscilador = contextoAudio.createOscillator();
    const envolvente = contextoAudio.createGain();

    oscilador.type = onda;
    oscilador.frequency.setValueAtTime(frecuencia, momento);
    if (frecuenciaFinal) {
        oscilador.frequency.exponentialRampToValueAtTime(
            frecuenciaFinal,
            momento + duracion
        );
    }

    envolvente.gain.setValueAtTime(0.0001, momento);
    envolvente.gain.exponentialRampToValueAtTime(volumen, momento + 0.012);
    envolvente.gain.exponentialRampToValueAtTime(0.0001, momento + duracion);
    oscilador.connect(envolvente);
    envolvente.connect(gananciaAudio);
    oscilador.start(momento);
    oscilador.stop(momento + duracion + 0.02);
}

function efectoInicio() {
    const ahora = contextoAudio.currentTime;
    tocarTono(523.25, 0.1, 'square', 0.08, ahora);
    tocarTono(659.25, 0.1, 'square', 0.08, ahora + 0.09);
    tocarTono(783.99, 0.16, 'square', 0.08, ahora + 0.18);
}

function efectoSalto() {
    tocarTono(380, 0.14, 'square', 0.1, undefined, 760);
}

function efectoAterrizaje() {
    tocarTono(180, 0.08, 'triangle', 0.05, undefined, 105);
}

function efectoChoque() {
    const ahora = contextoAudio.currentTime;
    tocarTono(270, 0.24, 'sawtooth', 0.1, ahora, 65);
    tocarTono(145, 0.16, 'triangle', 0.06, ahora, 75);
}

function iniciarMusica() {
    if (
        temporizadorMusica !== null ||
        !contextoAudio ||
        !audioActivado ||
        estado !== 'corriendo'
    ) {
        return;
    }

    function reproducirPaso() {
        temporizadorMusica = null;

        if (!audioActivado || estado !== 'corriendo') {
            return;
        }

        const ahora = contextoAudio.currentTime;
        const nota = notasMusica[pasoMusica];
        const bajo = notasBajo[pasoMusica];

        if (nota !== null) {
            tocarTono(nota, 0.14, 'square', 0.06, ahora);
        }
        if (bajo !== null) {
            tocarTono(bajo, 0.28, 'triangle', 0.045, ahora);
        }

        pasoMusica = (pasoMusica + 1) % notasMusica.length;
        temporizadorMusica = window.setTimeout(reproducirPaso, 190);
    }

    reproducirPaso();
}

function activarAudioPartida(tocarInicio) {
    if (!audioActivado || !crearContextoAudio()) {
        return;
    }

    const comenzar = () => {
        if (!audioActivado || estado !== 'corriendo') {
            return;
        }

        const ahora = contextoAudio.currentTime;
        gananciaAudio.gain.cancelScheduledValues(ahora);
        gananciaAudio.gain.setTargetAtTime(0.42, ahora, 0.03);

        if (tocarInicio) {
            efectoInicio();
            temporizadorInicioMusica = window.setTimeout(() => {
                temporizadorInicioMusica = null;
                iniciarMusica();
            }, 420);
        } else {
            iniciarMusica();
        }
    };

    if (contextoAudio.state === 'running') {
        comenzar();
    } else {
        contextoAudio.resume().then(comenzar).catch(mostrarErrorAudio);
    }
}

function cambiarAudio() {
    audioActivado = !audioActivado;
    botonAudio.textContent = audioActivado
        ? 'Sonido: activado'
        : 'Sonido: desactivado';
    botonAudio.setAttribute('aria-pressed', String(audioActivado));

    if (!audioActivado) {
        detenerMusica();
        if (gananciaAudio) {
            const ahora = contextoAudio.currentTime;
            gananciaAudio.gain.cancelScheduledValues(ahora);
            gananciaAudio.gain.setTargetAtTime(0, ahora, 0.02);
        }
    } else if (estado === 'corriendo') {
        activarAudioPartida(false);
    }
}

function mostrarCapa(etiqueta, titulo, descripcion, accion) {
    mensajeEtiqueta.textContent = etiqueta;
    mensajeTitulo.textContent = titulo;
    mensajeDescripcion.textContent = descripcion;
    botonAccion.textContent = accion;
    capaJuego.hidden = false;
}

function iniciarPartida() {
    detenerMusica();
    estado = 'corriendo';
    distancia = 0;
    velocidad = 300;
    tiempoTranscurrido = 0;
    tiempoHastaArbol = 1.2;
    desplazamiento = 0;
    arboles = [];
    particulas = [];
    personaje.y = suelo - altoPersonaje;
    personaje.velocidadY = 0;
    personaje.enSuelo = true;
    marcadorDistancia.textContent = formatearPuntaje(distancia);
    estadoPartida.textContent = 'EN CARRERA';
    botonPausa.disabled = false;
    botonSaltar.disabled = false;
    botonPausa.textContent = 'Pausar';
    capaJuego.hidden = true;
    anuncioJuego.textContent = 'La carrera comenzó. ¡Salta los árboles!';
    lienzo.focus({ preventScroll: true });
    activarAudioPartida(true);
}

function pausarPartida() {
    if (estado !== 'corriendo') {
        return;
    }

    detenerMusica();
    estado = 'pausado';
    estadoPartida.textContent = 'EN PAUSA';
    botonPausa.textContent = 'Continuar';
    mostrarCapa(
        'DESCANSO EN EL SENDERO',
        'Partida en pausa',
        `Llevas ${formatearPuntaje(distancia)} puntos. Continúa cuando quieras.`,
        'Continuar'
    );
    anuncioJuego.textContent = 'Juego en pausa.';
}

function continuarPartida() {
    estado = 'corriendo';
    estadoPartida.textContent = 'EN CARRERA';
    botonPausa.textContent = 'Pausar';
    capaJuego.hidden = true;
    anuncioJuego.textContent = 'La carrera continúa.';
    ultimoFotograma = performance.now();
    activarAudioPartida(false);
}

function terminarPartida() {
    detenerMusica();
    estado = 'terminado';
    botonPausa.disabled = true;
    botonSaltar.disabled = true;
    estadoPartida.textContent = 'FIN DE LA CARRERA';
    efectoChoque();

    const puntajeFinal = Math.floor(distancia);
    let descripcion = `Recorriste ${formatearPuntaje(puntajeFinal)} puntos.`;

    if (puntajeFinal > record) {
        record = puntajeFinal;
        marcadorRecord.textContent = formatearPuntaje(record);
        guardarRecord(record);
        descripcion += ' ¡Nuevo récord!';
    }

    mostrarCapa(
        'CARRERA TERMINADA',
        '¡Buen intento!',
        descripcion,
        'Jugar de nuevo'
    );
    anuncioJuego.textContent = `${descripcion} Puedes intentarlo de nuevo.`;
}

function saltar() {
    if (estado !== 'corriendo' || !personaje.enSuelo) {
        return;
    }

    personaje.velocidadY = -660;
    personaje.enSuelo = false;
    efectoSalto();

    for (let indice = 0; indice < 6; indice += 1) {
        particulas.push({
            x: personaje.x + 10 + Math.random() * 32,
            y: suelo - 3,
            velocidadX: -45 - Math.random() * 90,
            velocidadY: -35 - Math.random() * 95,
            vida: 0.35 + Math.random() * 0.2
        });
    }
}

function generarArbol() {
    const anchoArbol = 36 + Math.floor(Math.random() * 20);
    const altoArbol = 64 + Math.floor(Math.random() * 34);

    arboles.push({
        x: ancho + 20,
        ancho: anchoArbol,
        alto: altoArbol
    });

    tiempoHastaArbol = Math.max(0.92, 1.48 - (velocidad - 300) / 1600)
        + Math.random() * 0.55;
}

function hayColision(arbol) {
    const personajeIzquierda = personaje.x + 5;
    const personajeDerecha = personaje.x + anchoPersonaje - 5;
    const personajeArriba = personaje.y + 5;
    const personajeAbajo = personaje.y + altoPersonaje - 2;
    const arbolIzquierda = arbol.x + 5;
    const arbolDerecha = arbol.x + arbol.ancho - 5;
    const arbolArriba = suelo - arbol.alto + 8;

    return personajeDerecha > arbolIzquierda
        && personajeIzquierda < arbolDerecha
        && personajeAbajo > arbolArriba
        && personajeArriba < suelo;
}

function actualizar(delta) {
    if (estado !== 'corriendo') {
        return;
    }

    tiempoTranscurrido += delta;
    velocidad = Math.min(300 + distancia * 0.42, 560);
    desplazamiento += velocidad * delta;
    distancia += velocidad * delta / 30;
    tiempoHastaArbol -= delta;
    tiempoAnimacion += delta;

    if (tiempoHastaArbol <= 0) {
        generarArbol();
    }

    personaje.velocidadY += 1850 * delta;
    personaje.y += personaje.velocidadY * delta;

    if (personaje.y >= suelo - altoPersonaje) {
        const aterrizo = !personaje.enSuelo;
        personaje.y = suelo - altoPersonaje;
        personaje.velocidadY = 0;
        personaje.enSuelo = true;
        if (aterrizo) {
            efectoAterrizaje();
        }
    }

    arboles.forEach((arbol) => {
        arbol.x -= velocidad * delta;
    });
    arboles = arboles.filter((arbol) => arbol.x + arbol.ancho > -10);

    particulas.forEach((particula) => {
        particula.x += particula.velocidadX * delta;
        particula.y += particula.velocidadY * delta;
        particula.velocidadY += 360 * delta;
        particula.vida -= delta;
    });
    particulas = particulas.filter((particula) => particula.vida > 0);

    marcadorDistancia.textContent = formatearPuntaje(distancia);

    if (arboles.some(hayColision)) {
        terminarPartida();
    }
}

function dibujarNube(x, y, escala) {
    contexto.fillStyle = 'rgba(255, 255, 245, 0.76)';
    contexto.fillRect(x + 15 * escala, y, 44 * escala, 13 * escala);
    contexto.fillRect(x + 5 * escala, y + 9 * escala, 67 * escala, 13 * escala);
    contexto.fillRect(x + 19 * escala, y + 19 * escala, 43 * escala, 9 * escala);
}

function dibujarArbolLejano(x, base, escala, color) {
    const unidad = escala;
    contexto.fillStyle = color;
    contexto.fillRect(x + 12 * unidad, base - 34 * unidad, 7 * unidad, 34 * unidad);
    contexto.fillRect(x + 7 * unidad, base - 24 * unidad, 17 * unidad, 5 * unidad);
    contexto.fillRect(x + 3 * unidad, base - 17 * unidad, 25 * unidad, 5 * unidad);
    contexto.fillRect(x, base - 10 * unidad, 31 * unidad, 6 * unidad);
}

function dibujarFondo() {
    contexto.fillStyle = '#a9dcd0';
    contexto.fillRect(0, 0, ancho, alto);

    contexto.fillStyle = '#f6d575';
    contexto.fillRect(772, 48, 48, 48);
    contexto.fillStyle = '#ffe99b';
    contexto.fillRect(780, 56, 16, 8);
    contexto.fillRect(788, 64, 8, 8);

    const nubeMovimiento = (desplazamiento * 0.08) % (ancho + 150);
    dibujarNube(80 - nubeMovimiento, 55, 1);
    dibujarNube(520 - nubeMovimiento * 0.65, 92, 0.72);
    dibujarNube(960 - nubeMovimiento * 0.8, 40, 0.85);

    contexto.fillStyle = '#a8cf9b';
    contexto.fillRect(0, 216, ancho, suelo - 216);
    const colinaLejana = (desplazamiento * 0.12) % 192;
    for (let indice = 0; indice < 7; indice += 1) {
        const x = indice * 192 - colinaLejana;
        contexto.fillRect(x + 32, 200, 96, 16);
        contexto.fillRect(x + 16, 216, 128, 16);
    }

    contexto.fillStyle = '#77ad79';
    contexto.fillRect(0, 250, ancho, suelo - 250);
    const colinaCercana = (desplazamiento * 0.22) % 224;
    for (let indice = 0; indice < 6; indice += 1) {
        const x = indice * 224 - colinaCercana;
        contexto.fillRect(x + 48, 226, 96, 12);
        contexto.fillRect(x + 24, 238, 144, 12);
    }

    for (let indice = 0; indice < 9; indice += 1) {
        const separacion = 145;
        const movimiento = (desplazamiento * 0.32) % (ancho + separacion);
        const x = ((indice * separacion - movimiento + ancho + separacion)
            % (ancho + separacion)) - 30;
        dibujarArbolLejano(x, suelo + 1, 1.2, '#4d8c68');
    }
}

function dibujarSuelo() {
    contexto.fillStyle = '#bd8a55';
    contexto.fillRect(0, suelo, ancho, alto - suelo);
    contexto.fillStyle = '#477c4a';
    contexto.fillRect(0, suelo, ancho, 12);
    contexto.fillStyle = '#78a956';
    contexto.fillRect(0, suelo, ancho, 4);

    const movimiento = desplazamiento % 68;
    for (let indice = 0; indice < 17; indice += 1) {
        const x = indice * 68 - movimiento;
        contexto.fillStyle = indice % 2 === 0 ? '#d9ab70' : '#a97547';
        contexto.fillRect(x, suelo + 32 + (indice % 3) * 11, 24, 4);
        contexto.fillStyle = '#56804d';
        contexto.fillRect(x + 35, suelo - 5, 5, 3);
    }
}

function dibujarArbol(arbol) {
    const base = suelo;
    const copa = base - arbol.alto + 13;
    const centro = arbol.x + arbol.ancho / 2;

    contexto.fillStyle = '#795034';
    contexto.fillRect(centro - 5, copa + arbol.alto * 0.48, 10, arbol.alto * 0.52);
    contexto.fillStyle = '#4c3627';
    contexto.fillRect(centro - 8, base - 5, 16, 5);

    const capas = [
        { ancho: arbol.ancho * 0.42, y: 0, alto: 16 },
        { ancho: arbol.ancho * 0.68, y: 12, alto: 17 },
        { ancho: arbol.ancho * 0.86, y: 25, alto: 18 },
        { ancho: arbol.ancho, y: 39, alto: 18 }
    ];

    capas.forEach((capa, indice) => {
        contexto.fillStyle = indice % 2 === 0 ? '#397b4e' : '#438b51';
        contexto.fillRect(
            centro - capa.ancho / 2,
            copa + capa.y,
            capa.ancho,
            capa.alto
        );
    });

    contexto.fillStyle = '#8dbb5d';
    contexto.fillRect(centro - 3, copa + 18, 5, 5);
    contexto.fillRect(centro + 8, copa + 42, 5, 5);
}

function dibujarPersonaje() {
    const sprite = personaje.enSuelo ? spriteQuieto : spriteSalto;
    if (!sprite.complete || sprite.naturalWidth === 0) {
        return;
    }

    const rebote = personaje.enSuelo && estado === 'corriendo'
        ? Math.floor(Math.sin(tiempoAnimacion * 18) * 2)
        : 0;
    contexto.drawImage(
        sprite,
        personaje.x,
        personaje.y + rebote,
        anchoPersonaje,
        altoPersonaje
    );
}

function dibujarParticulas() {
    particulas.forEach((particula) => {
        contexto.fillStyle = '#f4e3b2';
        contexto.fillRect(particula.x, particula.y, 4, 4);
    });
}

function dibujar() {
    contexto.clearRect(0, 0, ancho, alto);
    dibujarFondo();
    dibujarSuelo();
    arboles.forEach(dibujarArbol);
    dibujarParticulas();
    dibujarPersonaje();
}

function fotograma(marcaDeTiempo) {
    const delta = ultimoFotograma === 0
        ? 0
        : Math.min((marcaDeTiempo - ultimoFotograma) / 1000, 0.04);

    ultimoFotograma = marcaDeTiempo;
    actualizar(delta);
    dibujar();
    window.requestAnimationFrame(fotograma);
}

botonAccion.addEventListener('click', () => {
    if (estado === 'pausado') {
        continuarPartida();
    } else {
        iniciarPartida();
    }
});

botonPausa.addEventListener('click', () => {
    if (estado === 'pausado') {
        continuarPartida();
    } else {
        pausarPartida();
    }
});

botonSaltar.addEventListener('click', saltar);
botonReiniciar.addEventListener('click', iniciarPartida);
botonAudio.addEventListener('click', cambiarAudio);
lienzo.addEventListener('pointerdown', saltar);

window.addEventListener('keydown', (evento) => {
    if (evento.code === 'Escape') {
        if (estado === 'corriendo') {
            pausarPartida();
        } else if (estado === 'pausado') {
            continuarPartida();
        }
        return;
    }

    if (!['Space', 'ArrowUp', 'KeyW'].includes(evento.code) || evento.repeat) {
        return;
    }

    if (evento.target instanceof HTMLElement && evento.target.closest('button, a')) {
        return;
    }

    if (estado === 'listo' || estado === 'terminado') {
        evento.preventDefault();
        iniciarPartida();
    } else if (estado === 'corriendo') {
        evento.preventDefault();
        saltar();
    }
});

window.addEventListener('blur', pausarPartida);

document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        pausarPartida();
    }
});

mostrarCapa(
    'AVENTURA DE PIXELES',
    '¿Listo para correr?',
    'Salta los árboles y no pierdas el ritmo. Cada carrera aumenta un poco la velocidad.',
    'Empezar carrera'
);
window.requestAnimationFrame(fotograma);
