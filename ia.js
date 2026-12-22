// =====================================
// MECETO - INTELIGENCIA ARTIFICIAL
// MODELO GENERAL Y APRENDIZAJE PERSONAL
// =====================================

const MecetoIA = (() => {

    let modelo = null;
    let carga = null;

    // =====================================
    // 1. CARGAR MODELO GENERAL
    // =====================================

    async function cargarModelo() {

        if (modelo) return modelo;

        if (!carga) {

            carga = (async () => {

                const respuesta = await fetch(
                    "./modelo_meceto.json"
                );

                if (!respuesta.ok) {

                    throw new Error(
                        "No se pudo cargar el modelo de IA."
                    );
                }

                modelo = await respuesta.json();

                return modelo;

            })().catch(error => {

                carga = null;

                throw error;
            });
        }

        return carga;
    }


    // =====================================
    // 2. NORMALIZAR TEXTO
    // =====================================

    function normalizar(texto) {

        return String(texto)

            .toLowerCase()

            .normalize("NFKD")

            .replace(/\p{Mn}/gu, "");
    }


    // =====================================
    // 3. TOKENIZAR
    // =====================================

    function tokenizar(texto, m) {

        const palabras = normalizar(texto)

            .match(/[a-z0-9]+/g) || [];

        const tokens = [...palabras];

        for (let i = 0; i < palabras.length - 1; i++) {

            const bigrama = m.plantilla_bigrama

                .replace("{a}", palabras[i])

                .replace("{b}", palabras[i + 1]);

            tokens.push(bigrama);
        }

        return tokens;
    }


    // =====================================
    // 4. VECTORIZAR TEXTO
    // =====================================

    function vectorizar(texto, m) {

        const tokens = tokenizar(texto, m);

        const frecuencias = new Map();

        for (const token of tokens) {

            if (Object.prototype.hasOwnProperty.call(
                m.vocabulario, token
            )) {

                const indice = m.vocabulario[token];

                frecuencias.set(

                    indice,

                    (frecuencias.get(indice) || 0) + 1
                );
            }
        }

        const vector = new Map();

        let sumaCuadrados = 0;

        for (const [indice, frecuencia] of frecuencias) {

            const tf = 1 + Math.log(frecuencia);

            const valor = tf * m.idf[indice];

            vector.set(indice, valor);

            sumaCuadrados += valor * valor;
        }

        const norma = Math.sqrt(sumaCuadrados);

        if (norma > 0) {

            for (const [indice, valor] of vector) {

                vector.set(indice, valor / norma);
            }
        }

        return vector;
    }


    // =====================================
    // 5. FUNCIÓN SIGMOIDE
    // =====================================

    function sigmoide(valor) {

        return 1 / (1 + Math.exp(-valor));
    }


    // =====================================
    // 6. DETECTAR FACTORES
    // =====================================

    function detectarFactores(texto, m) {

        const limpio = normalizar(texto);

        const encontrados = [];

        for (const [factor, patrones] of
            Object.entries(m.patrones_factores)) {

            const encontrado = patrones.some(patron => {

                const expresion = new RegExp(

                    "\\b" + patron + "\\b", "u"
                );

                return expresion.test(limpio);
            });

            if (encontrado) encontrados.push(factor);
        }

        return encontrados;
    }


    // =====================================
    // 7. ANALIZAR TEXTO
    // =====================================

    async function analizar(texto) {

        const m = await cargarModelo();

        const vector = vectorizar(texto, m);

        const puntuaciones = m.emociones.map(

            (emocion, clase) => {

                let suma = m.interceptos[clase];

                for (const [indice, valor] of vector) {

                    suma +=

                        m.coeficientes[clase][indice] * valor;
                }

                return {

                    emocion,

                    puntuacion: sigmoide(suma)
                };
            }
        );

        const emociones = vector.size === 0

            ? []

            : [...puntuaciones]

                .sort((a, b) =>
                    b.puntuacion - a.puntuacion
                )

                .filter(item =>
                    item.puntuacion >= m.umbral
                )

                .slice(0, m.maximo_emociones)

                .map(item => item.emocion);

        const factores = detectarFactores(texto, m);

        return {

            emociones,

            factores,

            puntuaciones
        };
    }


    // =====================================
    // 8. PRUEBAS DE COMPATIBILIDAD
    // =====================================

    async function probarModelo() {

        const m = await cargarModelo();

        const resultados = [];

        for (const prueba of m.pruebas) {

            const actual = await analizar(prueba.texto);

            const diferencia = Math.max(

                ...actual.puntuaciones.map((item, i) =>

                    Math.abs(

                        item.puntuacion -

                        prueba.puntuaciones[i]
                    )
                )
            );

            const tokensCorrectos =

                JSON.stringify(tokenizar(prueba.texto, m)) ===

                JSON.stringify(prueba.tokens);

            const iguales = (a, b) =>

                JSON.stringify([...a].sort()) ===

                JSON.stringify([...b].sort());

            const aprobado =

                tokensCorrectos &&

                diferencia < 0.00000001 &&

                iguales(
                    actual.emociones,
                    prueba.emociones
                ) &&

                iguales(
                    actual.factores,
                    prueba.factores
                );

            resultados.push({

                texto: prueba.texto,

                diferencia: diferencia,

                resultado: aprobado

                    ? "CORRECTO"

                    : "REVISAR"
            });
        }

        console.table(resultados);

        return resultados;
    }


    return {

        cargarModelo,

        analizar,

        probarModelo
    };

})();

window.MecetoIA = MecetoIA;


// =====================================
// INTERFAZ DE INTELIGENCIA ARTIFICIAL
// =====================================

(() => {

    const boton =
        document.getElementById("analizar-diario");

    const diario =
        document.getElementById("diario");

    const resultado =
        document.getElementById("resultado-ia");

    const emociones =
        document.getElementById("emociones-ia");

    const factores =
        document.getElementById("factores-ia");

    if (

        !boton ||

        !diario ||

        !resultado ||

        !emociones ||

        !factores

    ) return;

    let solicitud = 0;


    // =====================================
    // 9. MOSTRAR ETIQUETAS E ILUSTRACIONES
    // =====================================

    function mostrarEtiquetas(
        contenedor,
        elementos,
        mensaje
    ) {

        contenedor.replaceChildren();

        if (!elementos.length) {

            const aviso = document.createElement("span");

            aviso.className = "ia-vacio";

            aviso.textContent = mensaje;

            contenedor.appendChild(aviso);

            return;
        }

        elementos.forEach(elemento => {

            const etiqueta =
                document.createElement("span");

            const botonOriginal = Array.from(

                document.querySelectorAll(
                    "#emociones .emocion"
                )

            ).find(boton => {

                const nombre =
                    boton.querySelector(".nombre");

                return nombre &&

                    nombre.textContent.trim() === elemento;
            });

            const imagenOriginal =
                botonOriginal?.querySelector("img");

            if (imagenOriginal) {

                etiqueta.className =
                    "emocion-ia-visual";

                const imagen =
                    document.createElement("img");

                imagen.src = imagenOriginal.src;

                imagen.alt = "";

                const nombre =
                    document.createElement("span");

                nombre.textContent = elemento;

                etiqueta.appendChild(imagen);

                etiqueta.appendChild(nombre);

            } else {

                etiqueta.className = "etiqueta-ia";

                etiqueta.textContent = elemento;
            }

            contenedor.appendChild(etiqueta);
        });
    }


    // =====================================
    // 10. LEER CONTEXTO EMOCIONAL
    // =====================================

    function actualizarContexto() {

        const contenedor = document.getElementById(
            "contexto-ia"
        );

        if (!contenedor) return;

        const partes = [];

        // Emociones seleccionadas

        if (emocionesSeleccionadas.size > 0) {

            partes.push(

                "Emociones seleccionadas: " +

                [...emocionesSeleccionadas].join(", ") +

                "."
            );
        }

        // Factores seleccionados

        if (factoresSeleccionados.size > 0) {

            partes.push(

                "Factores seleccionados: " +

                [...factoresSeleccionados].join(", ") +

                "."
            );
        }

        // Escalas, incluyendo energía física

        escalas.forEach(escala => {

            const valor = valoresEscalas[escala.id];

            if (Number.isFinite(valor)) {

                partes.push(

                    escala.nombre +

                    ": " +

                    valor +

                    "/10."
                );
            }
        });

        // Horas de sueño

        const horas =
            document.getElementById("horas-sueno");

        if (

            horas &&

            horas.value !== "" &&

            horas.checkValidity()

        ) {

            partes.push(

                "Horas de sueño: " +

                horas.value +

                "."
            );
        }

        contenedor.textContent = partes.length

            ? partes.join(" ")

            : "Todavía no has seleccionado emociones, factores o escalas.";
    }


    // =====================================
    // 11. LIMPIAR ANÁLISIS ANTERIOR
    // =====================================

    function limpiarAnalisis() {

        solicitud++;

        resultado.hidden = true;

        emociones.replaceChildren();

        factores.replaceChildren();

        boton.disabled = false;

        boton.textContent = "✨ Analizar mi texto";
    }


    // =====================================
    // 12. ANALIZAR EL DIARIO
    // =====================================

    boton.addEventListener("click", async () => {

        const texto = diario.value.trim();

        if (!texto) {

            alert("Primero escribe algo en tu diario.");

            return;
        }

        const idSolicitud = ++solicitud;

        boton.disabled = true;

        boton.textContent = "Analizando...";

        resultado.hidden = true;

        try {

            // Consultar modelo general de Colab

            const analisis = await MecetoIA.analizar(texto);

            // Consultar aprendizaje personalizado

            let aprendido = null;

            try {

                aprendido = await MecetoAprendizaje.consultar(
                    texto
                );

            } catch (error) {

                console.error(

                    "No se pudo consultar el aprendizaje:",

                    error
                );
            }

            // Evitar resultados de solicitudes antiguas

            if (idSolicitud !== solicitud) return;


            // =====================================
            // PRIORIZAR CORRECCIONES PERSONALES
            // =====================================

            const tieneCorreccionExacta =

                aprendido !== null &&

                aprendido.coincidenciaExacta === true;

            const priorizarEmociones =

                tieneCorreccionExacta &&

                aprendido.emociones.length > 0;

            const priorizarFactores =

                tieneCorreccionExacta &&

                aprendido.factores.length > 0;


            // Mostrar emociones del modelo general

            mostrarEtiquetas(

                emociones,

                priorizarEmociones
                    ? []
                    : analisis.emociones,

                priorizarEmociones

                    ? "Se prioriza tu aprendizaje personalizado."

                    : "No hay sugerencias suficientemente claras."
            );


            // Mostrar factores del modelo general

            mostrarEtiquetas(

                factores,

                priorizarFactores
                    ? []
                    : analisis.factores,

                priorizarFactores

                    ? "Se priorizan tus factores personalizados."

                    : "No se identificaron factores."
            );


            // =====================================
            // MOSTRAR EL RECUADRO DE RESULTADOS
            // =====================================

            resultado.hidden = false;

            actualizarContexto();


            // =====================================
            // MOSTRAR APRENDIZAJE PERSONALIZADO
            // =====================================

            const espacioAprendizaje =

                document.getElementById(
                    "aprendizaje-ia"
                );

            if (espacioAprendizaje) {

                const etiquetas = aprendido

                    ? [

                        ...aprendido.emociones,

                        ...aprendido.factores

                    ]

                    : [];

                mostrarEtiquetas(

                    espacioAprendizaje,

                    [...new Set(etiquetas)],

                    "Todavía no hay ejemplos aprendidos que coincidan."
                );
            }

        } catch (error) {

            if (idSolicitud !== solicitud) return;

            console.error(
                "Error de Meceto IA:",
                error
            );

            alert("No se pudo analizar el texto.");

        } finally {

            if (idSolicitud === solicitud) {

                boton.disabled = false;

                boton.textContent = "✨ Analizar mi texto";
            }
        }

    });


    // =====================================
    // 13. EVITAR RESULTADOS DE TEXTOS ANTIGUOS
    // =====================================

    diario.addEventListener(
        "input",
        limpiarAnalisis
    );

    document.getElementById("guardar")

        ?.addEventListener(
            "click",
            limpiarAnalisis
        );


    // =====================================
    // 14. ACTUALIZAR CONTEXTO EMOCIONAL
    // =====================================

    [

        "emociones",

        "factores",

        "escalas"

    ].forEach(id => {

        const elemento =
            document.getElementById(id);

        if (!elemento) return;

        ["click", "input", "change"].forEach(evento => {

            elemento.addEventListener(evento, () => {

                if (!resultado.hidden) {

                    actualizarContexto();
                }

            });
        });
    });


    // =====================================
    // 15. ELIMINAR APRENDIZAJE PERSONALIZADO
    // =====================================

    document.getElementById("borrar-aprendizaje")

        ?.addEventListener("click", async () => {

            const confirmar = confirm(

                "¿Deseas eliminar todos los ejemplos aprendidos? " +

                "Tus registros del diario no se eliminarán."
            );

            if (!confirmar) return;

            try {

                await MecetoAprendizaje.borrarAprendizaje();

                if (
                    typeof actualizarContadorAprendizaje === "function"
                ) {

                    await actualizarContadorAprendizaje();
                }

                limpiarAnalisis();

                alert("Aprendizaje personalizado eliminado.");

            } catch (error) {

                console.error(error);

                alert("No se pudo eliminar el aprendizaje.");
            }

        });

})();