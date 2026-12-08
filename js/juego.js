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
const audioRisaPesadilla = document.querySelector('#audio-risa-pesadilla');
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
let puntosExtra = 0;
let record = leerRecord();
let velocidad = 300;
let tiempoTranscurrido = 0;
let tiempoHastaObstaculo = 1.25;
let desplazamiento = 0;
let ultimoFotograma = 0;
let tiempoAnimacion = 0;
let obstaculos = [];
let particulas = [];
let escenario = 'dia';
let tiempoEscenario = 0;
let tiempoFaseSanta = 0;
let faseSanta = 'oculto';
let reproduccionesRisaPesadilla = 0;
let papaNoelX = -96;
let papaNoelY = 28;
let escalaPapaNoel = 1;
let proximoUmbralEtapa = 500;
let contextoAudio = null;
let gananciaAudio = null;
let audioActivado = Boolean(ConstructorAudio);
let temporizadorMusica = null;
let temporizadorInicioMusica = null;
let pasoMusica = 0;

const duracionTransicionEscenario = 3;
const duracionEtapaNoche = 60;
const duracionEntradaPapaNoel = 3.6;
const duracionAmagoRegalo = 0.75;
const probabilidadAmagoRegalo = 0.35;
const probabilidadDobleRegalo = 0.25;
const tiempoEntreRegalosDobles = 0.82;
const aumentoMaximoVelocidadRegaloEtapa = 0.2;
const aumentoMaximoDobleEtapa = 0.2;
const reduccionMaximaIntervaloEtapa = 0.25;
const capasArbol = [
    { proporcion: 0.42, y: 0, alto: 16 },
    { proporcion: 0.68, y: 12, alto: 17 },
    { proporcion: 0.86, y: 25, alto: 18 },
    { proporcion: 1, y: 39, alto: 18 }
];
const anchoPapaNoel = 76;
const altoPapaNoel = 88;
const estrellasNoche = [
    { x: 54, y: 42, tamano: 3 }, { x: 168, y: 78, tamano: 2 },
    { x: 276, y: 38, tamano: 3 }, { x: 403, y: 93, tamano: 2 },
    { x: 532, y: 52, tamano: 2 }, { x: 650, y: 85, tamano: 3 },
    { x: 789, y: 36, tamano: 2 }, { x: 902, y: 97, tamano: 3 },
    { x: 102, y: 139, tamano: 2 }, { x: 335, y: 132, tamano: 3 },
    { x: 578, y: 147, tamano: 2 }, { x: 846, y: 129, tamano: 2 }
];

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

if (audioRisaPesadilla) {
    audioRisaPesadilla.loop = false;
    audioRisaPesadilla.preload = 'auto';
    audioRisaPesadilla.volume = 0.68;
    audioRisaPesadilla.addEventListener('ended', () => {
        if (
            reproduccionesRisaPesadilla === 1
            && audioActivado
            && estado === 'corriendo'
            && (escenario === 'transicion-noche' || escenario === 'noche')
        ) {
            reproducirRisaPesadilla();
        }
    });
}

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

function puntajeActual() {
    return distancia + puntosExtra;
}

function detenerRisaPesadilla() {
    if (!audioRisaPesadilla) {
        return;
    }

    audioRisaPesadilla.pause();
    audioRisaPesadilla.currentTime = 0;
}

function reproducirRisaPesadilla() {
    if (
        !audioRisaPesadilla
        || !audioActivado
        || !audioRisaPesadilla.paused
        || reproduccionesRisaPesadilla >= 2
    ) {
        return;
    }

    reproduccionesRisaPesadilla += 1;
    audioRisaPesadilla.currentTime = 0;
    const reproduccion = audioRisaPesadilla.play();
    if (reproduccion) {
        reproduccion.catch(mostrarErrorAudio);
    }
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

    detenerRisaPesadilla();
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
    if (!contextoAudio || !audioActivado) {
        return;
    }

    const ahora = contextoAudio.currentTime;
    tocarTono(270, 0.24, 'sawtooth', 0.1, ahora, 65);
    tocarTono(145, 0.16, 'triangle', 0.06, ahora, 75);
}

function efectoArbolNavideno() {
    if (!contextoAudio || !audioActivado) {
        return;
    }

    const ahora = contextoAudio.currentTime;
    tocarTono(880, 0.08, 'square', 0.08, ahora);
    tocarTono(1174.66, 0.13, 'square', 0.08, ahora + 0.07);
}

function efectoTransicionPesadilla() {
    if (!contextoAudio || !audioActivado) {
        return;
    }

    const ahora = contextoAudio.currentTime;
    tocarTono(146.83, 2.6, 'sawtooth', 0.085, ahora, 49);
    tocarTono(155.56, 2.3, 'triangle', 0.06, ahora + 0.08, 58.27);
    tocarTono(55, 2.5, 'sine', 0.12, ahora + 0.18, 38.89);
    tocarTono(520, 1.8, 'sawtooth', 0.035, ahora + 0.22, 175);
    tocarTono(554, 1.6, 'triangle', 0.025, ahora + 0.3, 164);
    tocarTono(62, 0.16, 'sine', 0.12, ahora + 0.55, 44);
    tocarTono(62, 0.16, 'sine', 0.12, ahora + 0.76, 44);

    [920, 680, 1040, 760].forEach((frecuencia, indice) => {
        tocarTono(
            frecuencia,
            0.055,
            'square',
            0.035,
            ahora + 0.12 + indice * 0.18,
            frecuencia * 0.58
        );
    });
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
        const esPesadilla = escenario !== 'dia';

        if (esPesadilla) {
            tocarTono(48, 1.05, 'sawtooth', 0.07, ahora, 42);
            tocarTono(50, 1, 'triangle', 0.05, ahora + 0.04, 45);
        } else {
            const nota = notasMusica[pasoMusica];
            const bajo = notasBajo[pasoMusica];
            if (nota !== null) {
                tocarTono(nota, 0.14, 'square', 0.06, ahora);
            }
            if (bajo !== null) {
                tocarTono(bajo, 0.28, 'triangle', 0.045, ahora);
            }
        }

        pasoMusica = (pasoMusica + 1) % notasMusica.length;
        temporizadorMusica = window.setTimeout(
            reproducirPaso,
            esPesadilla
                ? (pasoMusica % 2 === 0 ? 1450 : 1250)
                : 190
        );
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

function actualizarEstadoEscenario() {
    if (estado !== 'corriendo') {
        return;
    }

    if (escenario === 'transicion-noche' || escenario === 'transicion-dia') {
        estadoPartida.textContent = 'CAMBIO DE ESCENARIO';
    } else if (escenario === 'noche') {
        const segundosRestantes = Math.ceil(duracionEtapaNoche - tiempoEscenario);
        estadoPartida.textContent = `NOCHE: ${segundosRestantes}s`;
    } else {
        estadoPartida.textContent = 'EN CARRERA';
    }
}

function iniciarTransicionNoche() {
    escenario = 'transicion-noche';
    tiempoEscenario = 0;
    reproduccionesRisaPesadilla = 0;
    faseSanta = 'oculto';
    papaNoelX = 120;
    papaNoelY = 176;
    escalaPapaNoel = 0.28;
    proximoUmbralEtapa += 500;
    obstaculos = [];
    tiempoHastaObstaculo = 0.25;
    anuncioJuego.textContent = '¡500 puntos extra por romper árboles navideños! Cae la noche.';
    efectoTransicionPesadilla();
    actualizarEstadoEscenario();
}

function iniciarTransicionDia() {
    detenerRisaPesadilla();
    escenario = 'transicion-dia';
    tiempoEscenario = 0;
    faseSanta = 'retirada';
    tiempoFaseSanta = 0;
    obstaculos = [];
    tiempoHastaObstaculo = 0.25;
    anuncioJuego.textContent = 'Papá Noel se despide y vuelve el día.';
    efectoTransicionPesadilla();
    actualizarEstadoEscenario();
}

function iniciarEntradaPapaNoel() {
    faseSanta = 'entrada';
    tiempoFaseSanta = 0;
    papaNoelX = 120;
    papaNoelY = 176;
    escalaPapaNoel = 0.28;
}

function actualizarPapaNoel(delta) {
    if (faseSanta === 'entrada') {
        tiempoFaseSanta += delta;
        const progreso = Math.min(tiempoFaseSanta / duracionEntradaPapaNoel, 1);
        const acercamiento = progreso * progreso * (3 - 2 * progreso);
        const posicionFinalX = ancho - 250;
        papaNoelX = 120 + (posicionFinalX - 120) * acercamiento;
        papaNoelY = 176 + (18 - 176) * acercamiento;
        escalaPapaNoel = 0.28 + 0.72 * acercamiento;

        if (progreso >= 1) {
            faseSanta = 'mirando';
            tiempoFaseSanta = 0;
            anuncioJuego.textContent = 'Papá Noel y sus renos llegan desde la montaña.';
        }
        return;
    }

    if (faseSanta === 'retirada') {
        papaNoelX += 300 * delta;
        if (papaNoelX > ancho + anchoPapaNoel) {
            faseSanta = 'oculto';
        }
        return;
    }

    tiempoFaseSanta += delta;

    if (faseSanta === 'mirando' && tiempoFaseSanta >= 0.8) {
        faseSanta = 'riendo';
        tiempoFaseSanta = 0;
        anuncioJuego.textContent = 'Papá Noel se ríe: ¡jo, jo, jo!';
    } else if (faseSanta === 'riendo' && tiempoFaseSanta >= 2.2) {
        faseSanta = 'lanzando';
        tiempoFaseSanta = 0;
        tiempoHastaObstaculo = 0.35;
        anuncioJuego.textContent = 'Papá Noel prepara sus regalos. ¡Salta para esquivarlos!';
    } else if (faseSanta === 'amagando' && tiempoFaseSanta >= duracionAmagoRegalo) {
        faseSanta = 'lanzando';
        tiempoFaseSanta = 0;
        tiempoHastaObstaculo = 0.35 + Math.random() * 0.45;
    }
}

function actualizarEscenario(delta) {
    if (escenario === 'dia') {
        return;
    }

    tiempoEscenario += delta;

    if (escenario === 'transicion-noche') {
        if (
            tiempoEscenario >= duracionTransicionEscenario / 2
            && faseSanta === 'oculto'
        ) {
            iniciarEntradaPapaNoel();
            reproducirRisaPesadilla();
        }
        if (faseSanta === 'entrada') {
            actualizarPapaNoel(delta);
        }
        if (tiempoEscenario >= duracionTransicionEscenario) {
            escenario = 'noche';
            tiempoEscenario = 0;
            anuncioJuego.textContent = 'Cae la noche. ¡Mira quién aparece!';
        }
    } else if (escenario === 'noche') {
        actualizarPapaNoel(delta);
        if (tiempoEscenario >= duracionEtapaNoche) {
            iniciarTransicionDia();
        }
    } else if (escenario === 'transicion-dia') {
        actualizarPapaNoel(delta);
        if (tiempoEscenario >= duracionTransicionEscenario) {
            escenario = 'dia';
            tiempoEscenario = 0;
            faseSanta = 'oculto';
            tiempoHastaObstaculo = 0.45;
            anuncioJuego.textContent = 'Volvió el día. Los árboles regresan al sendero.';
        }
    }

    actualizarEstadoEscenario();
}

function iniciarPartida() {
    detenerMusica();
    estado = 'corriendo';
    distancia = 0;
    velocidad = 300;
    tiempoTranscurrido = 0;
    tiempoHastaObstaculo = 0.45;
    desplazamiento = 0;
    obstaculos = [];
    particulas = [];
    puntosExtra = 0;
    escenario = 'dia';
    tiempoEscenario = 0;
    tiempoFaseSanta = 0;
    faseSanta = 'oculto';
    papaNoelX = -anchoPapaNoel;
    papaNoelY = 28;
    escalaPapaNoel = 1;
    proximoUmbralEtapa = 500;
    personaje.y = suelo - altoPersonaje;
    personaje.velocidadY = 0;
    personaje.enSuelo = true;
    marcadorDistancia.textContent = formatearPuntaje(puntajeActual());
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
        `Llevas ${formatearPuntaje(puntajeActual())} puntos. Continúa cuando quieras.`,
        'Continuar'
    );
    anuncioJuego.textContent = 'Juego en pausa.';
}

function continuarPartida() {
    estado = 'corriendo';
    actualizarEstadoEscenario();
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

    const puntajeFinal = Math.floor(puntajeActual());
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
    const dificultad = Math.min(distancia / 1400, 1);
    const probabilidadNavideno = 0.2 + dificultad * 0.15;
    const navideno = Math.random() < probabilidadNavideno;
    const anchoArbol = navideno
        ? 42 + Math.floor(Math.random() * 10)
        : 36 + Math.floor(Math.random() * 20);
    const altoArbol = navideno
        ? 88 + Math.floor(Math.random() * 13)
        : 64 + Math.floor(Math.random() * 34);

    obstaculos.push({
        x: ancho + 20,
        ancho: anchoArbol,
        alto: altoArbol,
        navideno
    });

    const intervaloBase = 1.45 - dificultad * 0.4;
    const variacionIntervalo = 0.4 - dificultad * 0.15;
    tiempoHastaObstaculo = intervaloBase + Math.random() * variacionIntervalo;
}

function crearRegalo(x, velocidadHorizontal) {
    const anchoRegalo = 36 + Math.floor(Math.random() * 9);
    const altoRegalo = 32 + Math.floor(Math.random() * 7);
    const regalo = {
        x,
        y: 28 + altoPapaNoel * 0.62,
        ancho: anchoRegalo,
        alto: altoRegalo,
        regalo: true,
        velocidadHorizontal,
        velocidadY: 35,
        enSuelo: false
    };

    obstaculos.push(regalo);
    return regalo;
}

function generarRegalo() {
    const progresoEtapa = Math.max(
        0,
        Math.min(tiempoEscenario / duracionEtapaNoche, 1)
    );
    const aumentoVelocidad = progresoEtapa * aumentoMaximoVelocidadRegaloEtapa;
    const posicionInicial = papaNoelX + 4;
    const velocidadPrimerRegalo = velocidad
        * (0.9 + Math.random() * 0.7 + aumentoVelocidad);
    const primerRegalo = crearRegalo(posicionInicial, velocidadPrimerRegalo);
    const probabilidadDobleActual = probabilidadDobleRegalo
        + progresoEtapa * aumentoMaximoDobleEtapa;
    const esDoble = Math.random() < probabilidadDobleActual;
    let intervaloEntreRegalos = 0;

    if (esDoble) {
        const velocidadSegundoRegalo = velocidad
            * (0.9 + Math.random() * 0.7 + aumentoVelocidad);
        const posicionImpacto = personaje.x + anchoPersonaje - 10;
        const tiempoHastaPrimerRegalo = Math.max(
            0,
            (primerRegalo.x - posicionImpacto) / primerRegalo.velocidadHorizontal
        );
        intervaloEntreRegalos = tiempoEntreRegalosDobles;
        // Compensa las velocidades para que el segundo llegue tras un margen corto.
        const posicionSegundoRegalo = posicionImpacto
            + velocidadSegundoRegalo * (tiempoHastaPrimerRegalo + intervaloEntreRegalos);

        crearRegalo(posicionSegundoRegalo, velocidadSegundoRegalo);
        anuncioJuego.textContent = '¡Doble regalo! Prepárate para saltar dos veces.';
    } else {
        anuncioJuego.textContent = '¡Papá Noel lanza un regalo! Salta para esquivarlo.';
    }

    const intervaloBase = Math.max(
        0.9,
        1.35
            - (velocidad - 300) / 1700
            - progresoEtapa * reduccionMaximaIntervaloEtapa
    );
    tiempoHastaObstaculo = intervaloBase
        + Math.random() * 0.35
        + (esDoble ? intervaloEntreRegalos + 0.35 : 0);
}

function destruirArbolNavideno(arbol) {
    const posicionX = arbol.x + arbol.ancho / 2;
    const posicionY = suelo - arbol.alto / 2;
    const colores = ['#e94f4f', '#f7d45b', '#68b86b', '#fff4d5'];

    obstaculos = obstaculos.filter((otroArbol) => otroArbol !== arbol);
    puntosExtra += 50;
    marcadorDistancia.textContent = formatearPuntaje(puntajeActual());
    anuncioJuego.textContent = '¡Árbol navideño destruido! +50 puntos.';
    efectoArbolNavideno();

    for (let indice = 0; indice < 14; indice += 1) {
        particulas.push({
            x: posicionX,
            y: posicionY,
            velocidadX: (Math.random() - 0.5) * 260,
            velocidadY: -70 - Math.random() * 210,
            vida: 0.45 + Math.random() * 0.25,
            color: colores[indice % colores.length]
        });
    }

    if (puntosExtra >= proximoUmbralEtapa) {
        iniciarTransicionNoche();
    }
}

function hayColision(obstaculo) {
    const personajeIzquierda = personaje.x + 7;
    const personajeDerecha = personaje.x + anchoPersonaje - 7;
    const personajeArriba = personaje.y + 7;
    const personajeAbajo = personaje.y + altoPersonaje - 5;
    const seSuperpone = (izquierda, derecha, arriba, abajo) => (
        personajeDerecha > izquierda
        && personajeIzquierda < derecha
        && personajeAbajo > arriba
        && personajeArriba < abajo
    );

    if (obstaculo.regalo) {
        return seSuperpone(
            obstaculo.x + 4,
            obstaculo.x + obstaculo.ancho - 4,
            obstaculo.y + 4,
            obstaculo.y + obstaculo.alto - 4
        );
    }

    const centro = obstaculo.x + obstaculo.ancho / 2;
    const copa = suelo - obstaculo.alto + 13;
    const colisionCopa = capasArbol.some((capa) => {
        const anchoCapa = obstaculo.ancho * capa.proporcion;
        return seSuperpone(
            centro - anchoCapa / 2,
            centro + anchoCapa / 2,
            copa + capa.y,
            copa + capa.y + capa.alto
        );
    });
    const colisionTronco = seSuperpone(
        centro - 5,
        centro + 5,
        copa + obstaculo.alto * 0.48,
        suelo
    );

    return colisionCopa || colisionTronco;
}

function actualizar(delta) {
    if (estado !== 'corriendo') {
        return;
    }

    tiempoTranscurrido += delta;
    velocidad = Math.min(300 + distancia * 0.42, 560);
    desplazamiento += velocidad * delta;
    distancia += velocidad * delta / 30;
    tiempoAnimacion += delta;
    actualizarEscenario(delta);
    tiempoHastaObstaculo -= delta;

    if (tiempoHastaObstaculo <= 0) {
        if (escenario === 'dia') {
            generarArbol();
        } else if (escenario === 'noche' && faseSanta === 'lanzando') {
            if (Math.random() < probabilidadAmagoRegalo) {
                faseSanta = 'amagando';
                tiempoFaseSanta = 0;
                tiempoHastaObstaculo = duracionAmagoRegalo;
                anuncioJuego.textContent = 'Papá Noel amaga con lanzar un regalo.';
            } else {
                generarRegalo();
            }
        } else {
            tiempoHastaObstaculo = 0.15;
        }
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

    obstaculos.forEach((obstaculo) => {
        const velocidadObstaculo = obstaculo.regalo
            ? obstaculo.velocidadHorizontal
            : velocidad;
        obstaculo.x -= velocidadObstaculo * delta;

        if (obstaculo.regalo && !obstaculo.enSuelo) {
            obstaculo.velocidadY += 900 * delta;
            obstaculo.y += obstaculo.velocidadY * delta;
            if (obstaculo.y + obstaculo.alto >= suelo) {
                obstaculo.y = suelo - obstaculo.alto;
                obstaculo.velocidadY = 0;
                obstaculo.enSuelo = true;
            }
        }
    });
    obstaculos = obstaculos.filter((obstaculo) => obstaculo.x + obstaculo.ancho > -10);

    particulas.forEach((particula) => {
        particula.x += particula.velocidadX * delta;
        particula.y += particula.velocidadY * delta;
        particula.velocidadY += 360 * delta;
        particula.vida -= delta;
    });
    particulas = particulas.filter((particula) => particula.vida > 0);

    marcadorDistancia.textContent = formatearPuntaje(puntajeActual());

    const obstaculoColisionado = obstaculos.find(hayColision);
    if (obstaculoColisionado) {
        if (obstaculoColisionado.navideno && !personaje.enSuelo) {
            destruirArbolNavideno(obstaculoColisionado);
        } else {
            terminarPartida();
        }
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

function dibujarFondoDia() {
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

function dibujarFondoNoche() {
    contexto.fillStyle = '#101a36';
    contexto.fillRect(0, 0, ancho, alto);

    estrellasNoche.forEach((estrella, indice) => {
        const brillo = Math.sin(tiempoAnimacion * 2 + indice) > 0.2
            ? '#fff3bd'
            : '#afc8dc';
        contexto.fillStyle = brillo;
        contexto.fillRect(estrella.x, estrella.y, estrella.tamano, estrella.tamano);
    });

    contexto.fillStyle = '#f6e6ae';
    contexto.fillRect(758, 42, 42, 42);
    contexto.fillStyle = '#101a36';
    contexto.fillRect(746, 32, 34, 36);
    contexto.fillRect(754, 32, 28, 8);

    contexto.fillStyle = '#243653';
    contexto.fillRect(0, 200, 190, 25);
    contexto.fillRect(120, 185, 210, 40);
    contexto.fillRect(330, 208, 190, 17);
    contexto.fillRect(500, 190, 230, 35);
    contexto.fillRect(700, 205, 260, 20);
    contexto.fillStyle = '#304966';
    contexto.fillRect(0, 225, ancho, suelo - 225);
    contexto.fillRect(42, 211, 170, 14);
    contexto.fillRect(350, 217, 180, 8);
    contexto.fillRect(660, 214, 240, 11);
}

function escenarioEsNoche() {
    if (escenario === 'noche') {
        return true;
    }

    if (escenario === 'transicion-noche') {
        return tiempoEscenario >= duracionTransicionEscenario / 2;
    }

    return escenario === 'transicion-dia'
        && tiempoEscenario < duracionTransicionEscenario / 2;
}

function dibujarFondo() {
    if (escenarioEsNoche()) {
        dibujarFondoNoche();
    } else {
        dibujarFondoDia();
    }
}

function dibujarTransicionPesadilla() {
    if (escenario !== 'transicion-noche' && escenario !== 'transicion-dia') {
        return;
    }

    const progreso = Math.min(tiempoEscenario / duracionTransicionEscenario, 1);
    const intensidad = Math.sin(progreso * Math.PI);
    const centroX = ancho / 2;
    const centroY = alto / 2;
    const viñeta = contexto.createRadialGradient(
        centroX,
        centroY,
        alto * 0.08,
        centroX,
        centroY,
        ancho * 0.72
    );
    viñeta.addColorStop(0, `rgba(5, 2, 12, ${intensidad * 0.74})`);
    viñeta.addColorStop(0.58, `rgba(22, 2, 16, ${intensidad * 0.91})`);
    viñeta.addColorStop(1, `rgba(0, 0, 0, ${intensidad * 0.99})`);
    contexto.fillStyle = viñeta;
    contexto.fillRect(0, 0, ancho, alto);

    const grietas = [
        [[0, 30], [49, 61], [27, 96], [88, 125], [61, 166], [112, 203]],
        [[0, 210], [46, 187], [31, 159], [78, 132]],
        [[ancho, 24], [ancho - 52, 59], [ancho - 28, 93], [ancho - 91, 126], [ancho - 63, 165], [ancho - 118, 204]],
        [[ancho, 218], [ancho - 44, 188], [ancho - 25, 157], [ancho - 73, 132]],
        [[centroX - 28, 0], [centroX - 8, 39], [centroX - 24, 70], [centroX + 2, 101]],
        [[centroX + 32, alto], [centroX + 8, alto - 38], [centroX + 29, alto - 75]]
    ];
    contexto.strokeStyle = `rgba(194, 27, 55, ${intensidad * 0.9})`;
    contexto.lineWidth = 2;
    grietas.forEach((grieta) => {
        contexto.beginPath();
        grieta.forEach(([x, y], indice) => {
            if (indice === 0) {
                contexto.moveTo(x, y);
            } else {
                contexto.lineTo(x, y);
            }
        });
        contexto.stroke();
    });

    const parpadeo = Math.max(0, Math.sin(tiempoAnimacion * 46)) * intensidad;
    contexto.fillStyle = `rgba(145, 5, 28, ${parpadeo * 0.24})`;
    contexto.fillRect(0, 0, ancho, alto);

    for (let indice = 0; indice < 7; indice += 1) {
        const y = (tiempoAnimacion * 150 + indice * 53) % alto;
        const desplazamientoGlitch = Math.sin(tiempoAnimacion * 38 + indice) * 32;
        contexto.fillStyle = `rgba(0, 0, 0, ${intensidad * 0.4})`;
        contexto.fillRect(0, y, ancho, 2 + indice % 3);
        contexto.fillStyle = `rgba(220, 22, 52, ${intensidad * 0.38})`;
        contexto.fillRect(
            desplazamientoGlitch + indice * 31,
            y,
            ancho * 0.16,
            2
        );
    }

    const ojo = Math.max(0, (intensidad - 0.68) / 0.32);
    if (ojo > 0) {
        const ojoY = centroY + Math.sin(tiempoAnimacion * 9) * 3;
        contexto.fillStyle = `rgba(5, 0, 8, ${ojo * 0.98})`;
        contexto.fillRect(centroX - 62, ojoY - 12, 124, 24);
        contexto.fillStyle = `rgba(188, 12, 42, ${ojo * 0.96})`;
        contexto.fillRect(centroX - 11, ojoY - 20, 22, 40);
        contexto.fillStyle = `rgba(255, 75, 88, ${ojo})`;
        contexto.fillRect(centroX - 4, ojoY - 8, 8, 18);
    }
}

function dibujarSuelo() {
    if (escenarioEsNoche()) {
        contexto.fillStyle = '#263950';
        contexto.fillRect(0, suelo, ancho, alto - suelo);
        contexto.fillStyle = '#d7e5eb';
        contexto.fillRect(0, suelo, ancho, 12);
        contexto.fillStyle = '#f6f1dc';
        contexto.fillRect(0, suelo, ancho, 4);

        const movimientoNieve = desplazamiento % 68;
        for (let indice = 0; indice < 17; indice += 1) {
            const x = indice * 68 - movimientoNieve;
            contexto.fillStyle = '#9db7c7';
            contexto.fillRect(x, suelo + 32 + (indice % 3) * 11, 24, 4);
        }
        return;
    }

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

    const capas = capasArbol.map((capa) => ({
        ancho: arbol.ancho * capa.proporcion,
        y: capa.y,
        alto: capa.alto
    }));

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

    if (arbol.navideno) {
        contexto.fillStyle = '#f6d454';
        contexto.fillRect(centro - 2, copa - 7, 4, 8);
        contexto.fillRect(centro - 5, copa - 4, 10, 3);

        contexto.fillStyle = '#ed5151';
        contexto.fillRect(centro - 10, copa + 20, 5, 5);
        contexto.fillRect(centro + 5, copa + 43, 5, 5);

        contexto.fillStyle = '#f4d35e';
        contexto.fillRect(centro + 5, copa + 24, 5, 5);
        contexto.fillRect(centro - 12, copa + 47, 5, 5);

        contexto.fillStyle = '#64b96b';
        contexto.fillRect(centro - 2, copa + 34, 5, 5);
    }
}

function dibujarRegalo(regalo) {
    const x = regalo.x;
    const y = regalo.y;

    contexto.fillStyle = '#71323b';
    contexto.fillRect(x + 2, y + 5, regalo.ancho - 4, regalo.alto - 3);
    contexto.fillStyle = '#d74343';
    contexto.fillRect(x + 4, y + 7, regalo.ancho - 8, regalo.alto - 8);
    contexto.fillStyle = '#f6d45b';
    contexto.fillRect(x + regalo.ancho * 0.43, y + 5, 6, regalo.alto - 3);
    contexto.fillRect(x + 2, y + regalo.alto * 0.42, regalo.ancho - 4, 5);
    contexto.fillRect(x + regalo.ancho * 0.31, y + 2, 8, 5);
    contexto.fillRect(x + regalo.ancho * 0.52, y + 2, 8, 5);

    if (!regalo.enSuelo) {
        contexto.fillStyle = '#fff2bd';
        contexto.fillRect(x + regalo.ancho + 5, y + 9, 8, 3);
        contexto.fillRect(x + regalo.ancho + 12, y + 4, 5, 3);
    }
}

function dibujarObstaculo(obstaculo) {
    if (obstaculo.regalo) {
        dibujarRegalo(obstaculo);
    } else {
        dibujarArbol(obstaculo);
    }
}

function dibujarTrineoYRenos() {
    contexto.save();
    contexto.translate(papaNoelX, papaNoelY);
    contexto.scale(escalaPapaNoel, escalaPapaNoel);

    contexto.fillStyle = 'rgba(190, 213, 230, 0.5)';
    contexto.fillRect(-99, 52, 12, 3);
    contexto.fillRect(-112, 62, 8, 3);
    contexto.fillRect(-91, 72, 10, 3);

    contexto.strokeStyle = '#d4ae63';
    contexto.lineWidth = 2;
    contexto.beginPath();
    contexto.moveTo(68, 61);
    contexto.lineTo(96, 50);
    contexto.lineTo(128, 57);
    contexto.lineTo(162, 50);
    contexto.stroke();
    contexto.beginPath();
    contexto.moveTo(68, 67);
    contexto.lineTo(96, 57);
    contexto.lineTo(128, 64);
    contexto.lineTo(162, 57);
    contexto.stroke();

    contexto.fillStyle = '#762b38';
    contexto.fillRect(-20, 58, 91, 17);
    contexto.fillRect(-23, 50, 16, 15);
    contexto.fillRect(58, 51, 13, 13);
    contexto.fillStyle = '#b83b45';
    contexto.fillRect(-12, 53, 65, 8);
    contexto.fillStyle = '#e5bd63';
    contexto.fillRect(-24, 74, 96, 4);
    contexto.fillRect(-24, 78, 8, 4);
    contexto.fillRect(64, 71, 8, 7);

    const renos = [
        { x: 91, y: 38 },
        { x: 125, y: 43 },
        { x: 159, y: 37 }
    ];
    renos.forEach((reno, indice) => {
        const x = reno.x;
        const y = reno.y;
        contexto.fillStyle = '#674632';
        contexto.fillRect(x + 3, y + 8, 17, 8);
        contexto.fillRect(x + 15, y + 2, 8, 8);
        contexto.fillRect(x + 21, y + 4, 6, 4);
        contexto.fillRect(x + 6, y + 14, 3, 8);
        contexto.fillRect(x + 16, y + 14, 3, 8);
        contexto.fillStyle = '#d0ae68';
        contexto.fillRect(x + 17, y - 5, 2, 8);
        contexto.fillRect(x + 14, y - 4, 3, 2);
        contexto.fillRect(x + 19, y - 7, 3, 2);
        contexto.fillRect(x + 22, y - 4, 2, 4);
        contexto.fillStyle = indice === renos.length - 1 ? '#e84a55' : '#9d704b';
        contexto.fillRect(x + 25, y + 5, 3, 3);
    });

    contexto.restore();
}

function dibujarPapaNoel() {
    if (
        (
            escenario !== 'noche'
            && escenario !== 'transicion-noche'
            && escenario !== 'transicion-dia'
        )
        || faseSanta === 'oculto'
    ) {
        return;
    }

    dibujarTrineoYRenos();
    const mirandoIzquierda = faseSanta !== 'entrada';
    const escala = escalaPapaNoel;

    contexto.save();
    if (mirandoIzquierda) {
        contexto.translate(papaNoelX + anchoPapaNoel * escala, papaNoelY);
        contexto.scale(-escala, escala);
    } else {
        contexto.translate(papaNoelX, papaNoelY);
        contexto.scale(escala, escala);
    }

    contexto.fillStyle = '#a52e3b';
    contexto.fillRect(15, 33, 47, 25);
    contexto.fillRect(20, 29, 37, 9);
    contexto.fillRect(9, 38, 14, 15);
    contexto.fillRect(56, 37, 14, 14);
    contexto.fillStyle = '#f7f0dc';
    contexto.fillRect(8, 49, 15, 5);
    contexto.fillRect(56, 48, 15, 5);
    contexto.fillRect(19, 54, 39, 5);
    contexto.fillStyle = '#c7464d';
    contexto.fillRect(18, 35, 40, 4);
    contexto.fillStyle = '#302d33';
    contexto.fillRect(18, 47, 42, 6);
    contexto.fillStyle = '#f2cc63';
    contexto.fillRect(35, 46, 8, 8);
    contexto.fillStyle = '#f7f0dc';
    contexto.fillRect(29, 40, 4, 4);
    contexto.fillRect(46, 40, 4, 4);

    contexto.fillStyle = '#efbd91';
    contexto.fillRect(23, 11, 32, 27);
    contexto.fillStyle = '#e4a77f';
    contexto.fillRect(19, 20, 5, 10);
    contexto.fillRect(54, 20, 5, 10);
    contexto.fillStyle = '#f7f0dc';
    contexto.fillRect(20, 18, 7, 18);
    contexto.fillRect(51, 18, 7, 18);
    contexto.fillRect(23, 27, 32, 14);
    contexto.fillRect(27, 37, 24, 7);
    contexto.fillRect(32, 42, 14, 4);

    contexto.fillStyle = '#b92d3a';
    contexto.fillRect(25, 5, 29, 10);
    contexto.fillRect(30, 0, 20, 8);
    contexto.fillRect(49, 4, 7, 12);
    contexto.fillStyle = '#f7f0dc';
    contexto.fillRect(21, 13, 39, 7);
    contexto.fillRect(49, 0, 7, 7);

    contexto.fillStyle = '#352832';
    if (faseSanta === 'riendo') {
        contexto.fillRect(29, 21, 8, 3);
        contexto.fillRect(44, 21, 8, 3);
        contexto.fillStyle = '#73313b';
        contexto.fillRect(36, 31, 12, 8);
        contexto.fillStyle = '#fff5dd';
        contexto.fillRect(38, 31, 8, 3);
    } else if (faseSanta === 'enojado') {
        contexto.fillRect(28, 19, 10, 3);
        contexto.fillRect(44, 19, 10, 3);
        contexto.fillStyle = '#73313b';
        contexto.fillRect(37, 34, 10, 4);
    } else {
        contexto.fillRect(30, 20, 5, 5);
        contexto.fillRect(45, 20, 5, 5);
        contexto.fillStyle = '#fff5dd';
        contexto.fillRect(31, 20, 2, 2);
        contexto.fillRect(46, 20, 2, 2);
        contexto.fillStyle = '#73313b';
        contexto.fillRect(37, 34, 10, 3);
    }
    contexto.fillStyle = '#e79578';
    contexto.fillRect(37, 26, 7, 5);

    contexto.fillStyle = '#762b38';
    contexto.fillRect(-12, 54, 79, 10);
    contexto.fillStyle = '#c7464d';
    contexto.fillRect(-8, 52, 70, 5);
    contexto.fillStyle = '#e5bd63';
    contexto.fillRect(-11, 63, 78, 4);

    contexto.fillStyle = '#b92d3a';
    contexto.fillRect(23, 53, 20, 7);
    contexto.fillRect(43, 50, 18, 7);
    contexto.fillRect(12, 58, 15, 6);
    contexto.fillRect(59, 54, 14, 6);
    contexto.fillStyle = '#302d33';
    contexto.fillRect(10, 58, 14, 7);
    contexto.fillRect(67, 53, 13, 7);
    contexto.fillStyle = '#e5bd63';
    contexto.fillRect(11, 63, 13, 2);
    contexto.fillRect(68, 58, 12, 2);

    if (faseSanta === 'amagando') {
        const brazoExtendido = Math.floor(tiempoFaseSanta * 8) % 2 === 0;
        const cajaX = brazoExtendido ? 72 : 66;
        contexto.fillStyle = '#b92d3a';
        contexto.fillRect(brazoExtendido ? 60 : 55, 35, 19, 7);
        contexto.fillStyle = '#e9b18b';
        contexto.fillRect(brazoExtendido ? 72 : 67, 34, 8, 7);
        contexto.fillStyle = '#d74343';
        contexto.fillRect(cajaX, 27, 12, 12);
        contexto.fillStyle = '#f6d45b';
        contexto.fillRect(cajaX + 4, 27, 4, 12);
        contexto.fillRect(cajaX, 31, 12, 3);
    } else if (
        faseSanta === 'lanzando'
        && Math.floor(tiempoFaseSanta * 8) % 2 === 0
    ) {
        contexto.fillStyle = '#b92d3a';
        contexto.fillRect(60, 35, 16, 7);
        contexto.fillStyle = '#e9b18b';
        contexto.fillRect(72, 34, 8, 7);
    }
    contexto.restore();

    if (faseSanta === 'riendo') {
        contexto.fillStyle = '#fff7df';
        contexto.fillRect(
            papaNoelX + 30 * escala,
            papaNoelY - 18 * escala,
            104 * escala,
            22 * escala
        );
        contexto.fillStyle = '#38513d';
        contexto.font = `bold ${12 * escala}px Consolas, monospace`;
        contexto.fillText(
            '¡JO, JO, JO!',
            papaNoelX + 36 * escala,
            papaNoelY - 3 * escala
        );
    }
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
        contexto.fillStyle = particula.color || '#f4e3b2';
        contexto.fillRect(particula.x, particula.y, 4, 4);
    });
}

function dibujar() {
    contexto.clearRect(0, 0, ancho, alto);
    dibujarFondo();
    dibujarSuelo();
    obstaculos.forEach(dibujarObstaculo);
    dibujarParticulas();
    dibujarPersonaje();
    dibujarTransicionPesadilla();
    dibujarPapaNoel();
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
    'Corre por el bosque y salta los árboles. Algunos son navideños y dan puntos extra al romperlos: cada 500 puntos extra comienza la etapa nocturna de Papá Noel. Después de un minuto, vuelve el día.',
    'Empezar carrera'
);
window.requestAnimationFrame(fotograma);
