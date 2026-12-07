const botonesFacebook = document.querySelectorAll('.facebook-alert');

botonesFacebook.forEach((boton) => {
    boton.addEventListener('click', () => {
        alert('dinosaurio');
    });
});

const botonDatosCreador = document.querySelector('#boton-datos-creador');

if (botonDatosCreador) {
    botonDatosCreador.addEventListener('click', () => {
        alert('Creador: Benjamin Cogley\nSitio: Kunga Cake (Paty de Mosquito)');
    });
}

const enlaceMinijuego = document.querySelector('.sprite-acceso-juego');

if (enlaceMinijuego) {
    enlaceMinijuego.addEventListener('click', (evento) => {
        if (
            evento.button !== 0 ||
            evento.ctrlKey ||
            evento.metaKey ||
            evento.shiftKey ||
            evento.altKey
        ) {
            return;
        }

        evento.preventDefault();

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            window.location.href = enlaceMinijuego.href;
            return;
        }

        enlaceMinijuego.querySelector('img').src = 'imagenes/personaje-salto.png';

        window.setTimeout(() => {
            document.body.classList.add('iris-cerrando');

            window.setTimeout(() => {
                window.location.href = enlaceMinijuego.href;
            }, 700);
        }, 480);

        document.body.classList.add('salto-iniciado');
    });
}
