// =====================================
// MECETO - GESTIÓN DE DATOS Y PRIVACIDAD
// =====================================


// =====================================
// 1. CARGAR INFORMACIÓN DE AJUSTES
// =====================================

async function cargarAjustes() {

    const mensaje =
        document.getElementById("mensaje-ajustes");

    mensaje.textContent = "";

    try {

        const registros =
            await MecetoDB.listarRegistros();

        // Total de entradas

        document.getElementById("total-registros")
            .textContent = registros.length;

        // Total de días diferentes

        const dias = new Set(
            registros.map(registro => registro.fechaLocal)
        );

        document.getElementById("total-dias")
            .textContent = dias.size;

        // Tamaño aproximado de los registros

        const datos = JSON.stringify(registros);

        const bytes = new Blob([datos]).size;

        document.getElementById("peso-registros")
            .textContent = formatearPeso(bytes);

        // Fecha del primer y último registro

        if (registros.length > 0) {

            const ordenados = [...registros].sort(
                (a, b) => a.fecha.localeCompare(b.fecha)
            );

            const primero = ordenados[0];

            const ultimo = ordenados[
                ordenados.length - 1
            ];

            document.getElementById("primer-registro")
                .textContent =
                formatearFechaInforme(primero.fechaLocal);

            document.getElementById("ultimo-registro")
                .textContent =
                "Último registro: " +
                formatearFechaInforme(ultimo.fechaLocal);

        } else {

            document.getElementById("primer-registro")
                .textContent = "Sin datos";

            document.getElementById("ultimo-registro")
                .textContent = "Todavía no hay registros.";
        }

        await comprobarPersistencia();

        await actualizarContadorAprendizaje();

    } catch (error) {

        console.error(error);

        mensaje.textContent =
            "No se pudo consultar el almacenamiento.";
    }
}


// =====================================
// 2. CONVERTIR BYTES A KB O MB
// =====================================

function formatearPeso(bytes) {

    if (bytes < 1024) {

        return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {

        return `${(bytes / 1024).toFixed(2)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}


// =====================================
// 3. COMPROBAR ALMACENAMIENTO PERSISTENTE
// =====================================

async function comprobarPersistencia() {

    const estado = document.getElementById(
        "estado-almacenamiento"
    );

    const boton = document.getElementById(
        "solicitar-persistencia"
    );

    if (!navigator.storage?.persisted) {

        estado.textContent =

            "El navegador no permite comprobar " +

            "el almacenamiento persistente.";

        boton.hidden = true;

        return;
    }

    try {

        const persistente =
            await navigator.storage.persisted();

        if (persistente) {

            estado.textContent =
                "Almacenamiento persistente concedido.";

            boton.disabled = true;

            boton.textContent =
                "Almacenamiento persistente activo";

        } else {

            estado.textContent =

                "Almacenamiento local estándar. " +

                "Se recomienda realizar copias de seguridad.";

            boton.hidden = !navigator.storage.persist;

            boton.disabled = false;
        }

    } catch (error) {

        estado.textContent =
            "No se pudo verificar la persistencia.";

        console.error(error);
    }
}


// =====================================
// 4. SOLICITAR ALMACENAMIENTO PERSISTENTE
// =====================================

document.getElementById("solicitar-persistencia")

    .addEventListener("click", async () => {

        const mensaje = document.getElementById(
            "mensaje-ajustes"
        );

        const boton = document.getElementById(
            "solicitar-persistencia"
        );

        if (!navigator.storage?.persist) {

            mensaje.textContent =
                "Esta función no está disponible.";

            return;
        }

        boton.disabled = true;

        try {

            const concedido =
                await navigator.storage.persist();

            mensaje.textContent = concedido

                ? "El navegador concedió almacenamiento persistente."

                : "El navegador no concedió esta solicitud. " +
                  "Puedes continuar utilizando Meceto normalmente.";

            await comprobarPersistencia();

        } catch (error) {

            mensaje.textContent =
                "No se pudo solicitar la persistencia.";

            console.error(error);

            boton.disabled = false;
        }

    });


// =====================================
// COPIAS DE SEGURIDAD CIFRADAS
// =====================================

const LIMITE_RESPALDO = 25 * 1024 * 1024;

let urlRespaldo = null;

let respaldoOcupado = false;


// =====================================
// 5. CONVERSIONES BASE64
// =====================================

function convertirABase64(bytes) {

    const arreglo = new Uint8Array(bytes);

    let resultado = "";

    for (let i = 0; i < arreglo.length; i += 8192) {

        resultado += String.fromCharCode(

            ...arreglo.subarray(i, i + 8192)
        );
    }

    return btoa(resultado);
}


function convertirDesdeBase64(texto) {

    return Uint8Array.from(

        atob(texto),

        caracter => caracter.charCodeAt(0)
    );
}


// =====================================
// 6. DERIVAR CLAVE DE CIFRADO
// =====================================

async function derivarClaveRespaldo(contrasena, salt) {

    if (!globalThis.crypto?.subtle) {

        throw new Error(
            "El navegador no admite cifrado seguro."
        );
    }

    const material = await crypto.subtle.importKey(

        "raw",

        new TextEncoder().encode(contrasena),

        "PBKDF2",

        false,

        ["deriveKey"]
    );

    return crypto.subtle.deriveKey(

        {
            name: "PBKDF2",
            salt: salt,
            iterations: 600000,
            hash: "SHA-256"
        },

        material,

        {
            name: "AES-GCM",
            length: 256
        },

        false,

        ["encrypt", "decrypt"]
    );
}


// =====================================
// 7. CIFRAR EL RESPALDO
// =====================================

async function cifrarRespaldo(
    registros,
    contrasena,
    aprendizaje = []
) {

    const salt = crypto.getRandomValues(
        new Uint8Array(16)
    );

    const iv = crypto.getRandomValues(
        new Uint8Array(12)
    );

    const clave = await derivarClaveRespaldo(
        contrasena, salt
    );

    const contenido = {

        aplicacion: "Meceto",

        version: 2,

        fechaExportacion: new Date().toISOString(),

        registros: registros,

        aprendizaje: aprendizaje
    };

    const cifrado = await crypto.subtle.encrypt(

        {
            name: "AES-GCM",
            iv: iv
        },

        clave,

        new TextEncoder().encode(
            JSON.stringify(contenido)
        )
    );

    return {

        formato: "MECETO-RESPALDO",

        version: 1,

        salt: convertirABase64(salt),

        iv: convertirABase64(iv),

        contenido: convertirABase64(cifrado)
    };
}


// =====================================
// 8. DESCIFRAR EL RESPALDO
// =====================================

async function descifrarRespaldo(archivo, contrasena) {

    if (

        archivo.formato !== "MECETO-RESPALDO" ||

        archivo.version !== 1 ||

        typeof archivo.salt !== "string" ||

        typeof archivo.iv !== "string" ||

        typeof archivo.contenido !== "string"

    ) {

        throw new Error("Formato de respaldo no válido.");
    }

    const salt = convertirDesdeBase64(archivo.salt);

    const iv = convertirDesdeBase64(archivo.iv);

    if (salt.length !== 16 || iv.length !== 12) {

        throw new Error("Archivo de respaldo no válido.");
    }

    const clave = await derivarClaveRespaldo(
        contrasena, salt
    );

    const contenido = await crypto.subtle.decrypt(

        {
            name: "AES-GCM",
            iv: iv
        },

        clave,

        convertirDesdeBase64(archivo.contenido)
    );

    return JSON.parse(

        new TextDecoder("utf-8", { fatal: true })
            .decode(contenido)
    );
}


// =====================================
// 9. VALIDAR REGISTROS IMPORTADOS
// =====================================

function validarRegistrosRespaldo(contenido) {

    if (

        contenido.aplicacion !== "Meceto" ||

        ![1, 2].includes(contenido.version) ||

        !Array.isArray(contenido.registros) ||

        contenido.registros.length > 100000

    ) {

        throw new Error("El contenido no es válido.");
    }

    const nombresEmociones =
        emociones.map(e => e.nombre);

    return contenido.registros.map(registro => {

        if (!registro || typeof registro !== "object") {

            throw new Error("Registro no válido.");
        }

        if (

            typeof registro.fecha !== "string" ||

            !Number.isFinite(Date.parse(registro.fecha)) ||

            typeof registro.fechaLocal !== "string" ||

            !/^\d{4}-\d{2}-\d{2}$/.test(
                registro.fechaLocal
            )

        ) {

            throw new Error("Fecha no válida.");
        }

        const fechaLocal = new Date(
            registro.fechaLocal + "T00:00:00Z"
        );

        if (

            !Number.isFinite(fechaLocal.getTime()) ||

            fechaLocal.toISOString().slice(0, 10) !==
            registro.fechaLocal

        ) {

            throw new Error("Fecha local no válida.");
        }

        // Validar emociones disponibles

        if (

            !Array.isArray(registro.emociones) ||

            !registro.emociones.every(

                e => nombresEmociones.includes(e)
            )

        ) {

            throw new Error("Emociones no válidas.");
        }

        // Validar factores disponibles

        if (

            !Array.isArray(registro.factores) ||

            !registro.factores.every(

                f => factores.includes(f)
            )

        ) {

            throw new Error("Factores no válidos.");
        }

        // Validar escalas

        if (

            !registro.escalas ||

            typeof registro.escalas !== "object"

        ) {

            throw new Error("Escalas no válidas.");
        }

        const escalasValidadas = {};

        escalas.forEach(escala => {

            // COMPATIBILIDAD CON RESPALDOS ANTIGUOS
            // La energía física no existía anteriormente.
            // Si está ausente, se conserva esa ausencia.
            // Así no se altera la identificación de duplicados.

            if (

                escala.id === "energiaFisica" &&

                !Object.prototype.hasOwnProperty.call(
                    registro.escalas,
                    escala.id
                )

            ) {

                return;
            }

            const valor = registro.escalas[escala.id];

            if (

                valor !== null &&

                (!Number.isInteger(valor) ||

                 valor < 0 ||

                 valor > 10)

            ) {

                throw new Error("Puntuación no válida.");
            }

            escalasValidadas[escala.id] = valor;
        });

        // Validar horas de sueño

        const horas = registro.horasSueno;

        if (

            horas !== null &&

            (!Number.isFinite(horas) ||

             horas < 0 ||

             horas > 24)

        ) {

            throw new Error("Horas de sueño no válidas.");
        }

        // Validar texto del diario

        if (typeof registro.diario !== "string") {

            throw new Error("Anotación no válida.");
        }

        // Reconstruir solo los campos permitidos

        return {

            fecha: new Date(registro.fecha).toISOString(),

            fechaLocal: registro.fechaLocal,

            emociones: [...new Set(registro.emociones)],

            escalas: escalasValidadas,

            horasSueno: horas,

            factores: [...new Set(registro.factores)],

            diario: registro.diario
        };
    });
}


// =====================================
// 10. VALIDAR APRENDIZAJE PERSONALIZADO
// =====================================

function validarAprendizajeRespaldo(contenido) {

    // Las primeras versiones no guardaban aprendizaje

    if (contenido.version === 1) return [];

    if (

        contenido.version !== 2 ||

        !Array.isArray(contenido.aprendizaje) ||

        contenido.aprendizaje.length > 100000

    ) {

        throw new Error("Aprendizaje no válido.");
    }

    // Obtener dinámicamente las 18 emociones disponibles

    const permitidas = emociones.map(e => e.nombre);

    return contenido.aprendizaje.map(ejemplo => {

        if (

            !ejemplo ||

            typeof ejemplo.texto !== "string" ||

            !Array.isArray(ejemplo.emociones) ||

            !Array.isArray(ejemplo.factores) ||

            !ejemplo.emociones.every(
                e => permitidas.includes(e)
            ) ||

            !ejemplo.factores.every(
                f => factores.includes(f)
            ) ||

            typeof ejemplo.fecha !== "string" ||

            !Number.isFinite(Date.parse(ejemplo.fecha))

        ) {

            throw new Error(
                "Ejemplo de aprendizaje no válido."
            );
        }

        const texto = ejemplo.texto

            .toLowerCase()

            .normalize("NFKD")

            .replace(/\p{Mn}/gu, "")

            .replace(/[^a-z0-9\s]/g, " ")

            .replace(/\s+/g, " ")

            .trim();

        if (!texto) {

            throw new Error("Ejemplo vacío.");
        }

        return {

            texto,

            emociones: [...new Set(ejemplo.emociones)],

            factores: [...new Set(ejemplo.factores)],

            fecha: new Date(ejemplo.fecha).toISOString()
        };
    });
}


// =====================================
// 11. CONTROLAR OPERACIONES
// =====================================

function bloquearOperacionesRespaldo(estado) {

    respaldoOcupado = estado;

    [

        "exportar-respaldo",

        "restaurar-respaldo",

        "eliminar-registros"

    ].forEach(id => {

        document.getElementById(id).disabled = estado;
    });
}


function limpiarClavesRespaldo() {

    document.getElementById("clave-respaldo")
        .value = "";

    document.getElementById("confirmar-clave-respaldo")
        .value = "";
}


// =====================================
// 12. EXPORTAR COPIA DE SEGURIDAD
// =====================================

document.getElementById("exportar-respaldo")

    .addEventListener("click", async () => {

        if (respaldoOcupado) return;

        const mensaje = document.getElementById(
            "mensaje-respaldo"
        );

        const clave = document.getElementById(
            "clave-respaldo"
        ).value;

        const confirmacion = document.getElementById(
            "confirmar-clave-respaldo"
        ).value;

        if (clave.length < 12) {

            mensaje.textContent =
                "Utiliza una contraseña de al menos 12 caracteres.";

            return;
        }

        if (clave !== confirmacion) {

            mensaje.textContent =
                "Las contraseñas no coinciden.";

            return;
        }

        bloquearOperacionesRespaldo(true);

        mensaje.textContent = "Preparando copia cifrada...";

        try {

            const registros =
                await MecetoDB.listarRegistros();

            const aprendizaje =
                await MecetoAprendizaje.listarEjemplos();

            const respaldo = await cifrarRespaldo(

                registros,

                clave,

                aprendizaje
            );

            const blob = new Blob(

                [JSON.stringify(respaldo)],

                { type: "application/json" }
            );

            if (blob.size > LIMITE_RESPALDO) {

                throw new Error(
                    "El respaldo supera el límite de 25 MB."
                );
            }

            if (urlRespaldo) {

                URL.revokeObjectURL(urlRespaldo);
            }

            urlRespaldo = URL.createObjectURL(blob);

            const enlace = document.getElementById(
                "descargar-respaldo"
            );

            enlace.href = urlRespaldo;

            enlace.download =

                `Meceto-respaldo-${obtenerFechaLocal(new Date())}.json`;

            enlace.hidden = false;

            mensaje.textContent =

                `Copia preparada con ${registros.length} registros y ` +

                `${aprendizaje.length} ejemplos aprendidos. ` +

                "Presiona Descargar copia de seguridad.";

        } catch (error) {

            console.error(error);

            mensaje.textContent =
                "No se pudo crear el respaldo.";

        } finally {

            limpiarClavesRespaldo();

            bloquearOperacionesRespaldo(false);
        }

    });


// =====================================
// 13. RESTAURAR COPIA DE SEGURIDAD
// =====================================

document.getElementById("restaurar-respaldo")

    .addEventListener("click", async () => {

        if (respaldoOcupado) return;

        const mensaje = document.getElementById(
            "mensaje-respaldo"
        );

        const selector = document.getElementById(
            "archivo-respaldo"
        );

        const archivo = selector.files[0];

        const clave = document.getElementById(
            "clave-respaldo"
        ).value;

        if (!archivo) {

            mensaje.textContent =
                "Selecciona una copia de seguridad.";

            return;
        }

        if (!clave) {

            mensaje.textContent =
                "Introduce la contraseña del archivo.";

            return;
        }

        if (archivo.size > LIMITE_RESPALDO) {

            mensaje.textContent =
                "El archivo supera el límite de 25 MB.";

            return;
        }

        bloquearOperacionesRespaldo(true);

        mensaje.textContent = "Verificando archivo...";

        try {

            const cifrado = JSON.parse(
                await archivo.text()
            );

            const contenido = await descifrarRespaldo(
                cifrado, clave
            );

            const registros = validarRegistrosRespaldo(
                contenido
            );

            const aprendizaje = validarAprendizajeRespaldo(
                contenido
            );

            const aceptar = confirm(

                `La copia contiene ${registros.length} registros y ` +

                `${aprendizaje.length} ejemplos aprendidos. ` +

                "Se conservarán los datos locales existentes. " +

                "¿Deseas continuar?"
            );

            if (!aceptar) {

                mensaje.textContent =
                    "Restauración cancelada.";

                return;
            }

            const resultado =
                await MecetoDB.importarRegistros(registros);

            let avisoAprendizaje = "";

            if (aprendizaje.length > 0) {

                try {

                    const resultadoIA =
                        await MecetoAprendizaje.importarEjemplos(
                            aprendizaje
                        );

                    avisoAprendizaje =

                        ` ${resultadoIA.agregados} ejemplos aprendidos agregados y ` +

                        `${resultadoIA.duplicados} omitidos.`;

                } catch (errorIA) {

                    console.error(errorIA);

                    avisoAprendizaje =

                        " Los registros se restauraron, pero no se pudo " +

                        "restaurar el aprendizaje. Puedes reintentar con la misma copia.";
                }

            } else {

                avisoAprendizaje =

                    " La copia no contiene ejemplos aprendidos.";
            }

            await cargarAjustes();

            mensaje.textContent =

                `Restauración del diario: ${resultado.agregados} registros agregados y ` +

                `${resultado.duplicados} duplicados omitidos.` +

                avisoAprendizaje;

        } catch (error) {

            console.error(error.name);

            mensaje.textContent =

                "No se pudo restaurar el archivo. " +

                "Comprueba la contraseña y el archivo seleccionado.";

        } finally {

            limpiarClavesRespaldo();

            selector.value = "";

            bloquearOperacionesRespaldo(false);
        }

    });


// =====================================
// 14. ELIMINAR TODOS LOS REGISTROS
// =====================================

document.getElementById("eliminar-registros")

    .addEventListener("click", async () => {

        if (respaldoOcupado) return;

        const confirmacion = prompt(

            "Se eliminarán todos los registros de este dispositivo. " +

            "Asegúrate de tener una copia de seguridad. " +

            "Escribe ELIMINAR para continuar."
        );

        if (confirmacion !== "ELIMINAR") return;

        bloquearOperacionesRespaldo(true);

        try {

            await MecetoDB.eliminarTodosRegistros();

            await cargarAjustes();

            document.getElementById("mensaje-respaldo")

                .textContent =

                "Todos los registros fueron eliminados.";

        } catch (error) {

            document.getElementById("mensaje-respaldo")

                .textContent =

                "No se pudieron eliminar los registros.";

        } finally {

            bloquearOperacionesRespaldo(false);
        }

    });


// =====================================
// 15. INFORMACIÓN DEL APRENDIZAJE PERSONALIZADO
// =====================================

async function actualizarContadorAprendizaje() {

    const total = document.getElementById(
        "total-aprendizaje"
    );

    const peso = document.getElementById(
        "peso-aprendizaje"
    );

    if (!total || !peso) return;

    try {

        const ejemplos =
            await MecetoAprendizaje.listarEjemplos();

        total.textContent = ejemplos.length;

        const bytes = new Blob([

            JSON.stringify(ejemplos)

        ]).size;

        peso.textContent = formatearPeso(bytes);

    } catch (error) {

        console.error(error);

        total.textContent = "No disponible";

        peso.textContent = "—";
    }
}