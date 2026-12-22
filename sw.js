// =====================================
// MECETO 0.9.1
// SERVICE WORKER
// =====================================

const CACHE_NOMBRE = "meceto-shell-0.9.1-r4";

const ARCHIVOS = [

    // Archivos principales

    "./index.html",
    "./manifest.json",

    "./style.css?v=0.9.1",

    "./db.js?v=0.9.1",
    "./aprendizaje.js?v=0.9.1",
    "./ia.js?v=0.9.1",
    "./app.js?v=0.9.1",
    "./resultados.js?v=0.9.1",
    "./ajustes.js?v=0.9.1",

    // Modelo de inteligencia artificial

    "./modelo_meceto.json",

    // Logo principal

    "./assets/illustrations/logo.png",

    // Iconos de instalación

    "./assets/icons/icon-192.png",
    "./assets/icons/icon-512.png",
    "./assets/icons/icon-180.png",

    // Emociones

    "./assets/emotions/alegria.webp",
    "./assets/emotions/tranquilidad.webp",
    "./assets/emotions/motivacion.webp",
    "./assets/emotions/tristeza.webp",
    "./assets/emotions/enojo.webp",
    "./assets/emotions/frustracion.webp",
    "./assets/emotions/estres.webp",
    "./assets/emotions/preocupacion.webp",
    "./assets/emotions/agotamiento.webp",
    "./assets/emotions/desconexion.webp",
    "./assets/emotions/afecto.webp",
    "./assets/emotions/confusion.webp",
    "./assets/emotions/indiferencia.webp",
    "./assets/emotions/decepcion.webp",
    "./assets/emotions/entusiasmo.webp",

    // Nuevas emociones

    "./assets/emotions/culpa.webp",
    "./assets/emotions/vacio.webp",
    "./assets/emotions/nostalgia.webp"

];

const URLS = new Set(

    ARCHIVOS.map(archivo =>

        new URL(
            archivo,
            self.registration.scope
        ).href
    )
);


// =====================================
// 1. INSTALAR Y GUARDAR LOS ARCHIVOS
// =====================================

self.addEventListener("install", evento => {

    evento.waitUntil(

        caches.open(CACHE_NOMBRE).then(cache => {

            return cache.addAll(

                ARCHIVOS.map(archivo =>

                    new Request(

                        new URL(
                            archivo,
                            self.registration.scope
                        ),

                        { cache: "reload" }
                    )
                )
            );

        }).then(() => {

            console.log(
                "Meceto 0.9.1: archivos almacenados correctamente."
            );

        }).catch(error => {

            console.error(
                "Error instalando la caché de Meceto:",
                error
            );

            throw error;
        })

    );

});


// =====================================
// 2. ELIMINAR CACHÉS ANTIGUAS
// =====================================

self.addEventListener("activate", evento => {

    evento.waitUntil(

        caches.keys().then(nombres => {

            return Promise.all(

                nombres.filter(nombre =>

                    nombre.startsWith("meceto-shell-") &&

                    nombre !== CACHE_NOMBRE

                ).map(nombre => caches.delete(nombre))

            );

        }).then(() => {

            console.log(
                "Meceto 0.9.1 activado correctamente."
            );

        })

    );

});


// =====================================
// 3. RESPONDER CON ARCHIVOS LOCALES
// =====================================

self.addEventListener("fetch", evento => {

    const peticion = evento.request;

    if (peticion.method !== "GET") return;

    const url = new URL(peticion.url);

    if (url.origin !== self.location.origin) return;


    // Abrir Meceto sin internet

    if (peticion.mode === "navigate") {

        const inicio = new URL(

            "./index.html",

            self.registration.scope
        );

        const raiz = new URL(

            "./",

            self.registration.scope
        );

        if (

            url.pathname === inicio.pathname ||

            url.pathname === raiz.pathname

        ) {

            evento.respondWith(

                caches.open(CACHE_NOMBRE)

                    .then(cache =>
                        cache.match(inicio.href)
                    )

                    .then(respuesta =>
                        respuesta || fetch(peticion)
                    )

            );

        }

        return;

    }


    // Servir exclusivamente los recursos de Meceto

    if (URLS.has(url.href)) {

        evento.respondWith(

            caches.open(CACHE_NOMBRE)

                .then(cache => cache.match(peticion))

                .then(respuesta =>
                    respuesta || fetch(peticion)
                )

        );

    }

});