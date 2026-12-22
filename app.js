
// MECETO 0.4.1

// =====================================
// 1. EMOCIONES
// =====================================

const emociones = [
    { nombre: "Alegría", imagen: "alegria.webp" },
    { nombre: "Tranquilidad", imagen: "tranquilidad.webp" },
    { nombre: "Motivación", imagen: "motivacion.webp" },
    { nombre: "Tristeza", imagen: "tristeza.webp" },
    { nombre: "Enojo", imagen: "enojo.webp" },
    { nombre: "Frustración", imagen: "frustracion.webp" },
    { nombre: "Estrés", imagen: "estres.webp" },
    { nombre: "Preocupación", imagen: "preocupacion.webp" },
    { nombre: "Agotamiento", imagen: "agotamiento.webp" },
    { nombre: "Desconexión", imagen: "desconexion.webp" },
    { nombre: "Afecto", imagen: "afecto.webp" },
    { nombre: "Confusión", imagen: "confusion.webp" },
    { nombre: "Indiferencia", imagen: "indiferencia.webp" },
    { nombre: "Decepción", imagen: "decepcion.webp" },
    { nombre: "Entusiasmo", imagen: "entusiasmo.webp" },
    { nombre: "Culpa", imagen: "culpa.webp" },
    { nombre: "Vacío", imagen: "vacio.webp" },
    { nombre: "Nostalgia", imagen: "nostalgia.webp" }
];

const emocionesSeleccionadas = new Set();

const contenedorEmociones =
    document.getElementById("emociones");

emociones.forEach(emocion => {

    const boton = document.createElement("button");

    boton.type = "button";
    boton.className = "emocion";
    boton.setAttribute("aria-pressed", "false");

    boton.innerHTML = `
        <img
            src="assets/emotions/${emocion.imagen}"
            class="bola-emocional"
            alt=""
            draggable="false"
        >
        <span class="nombre">${emocion.nombre}</span>
    `;

    boton.addEventListener("click", () => {

        if (emocionesSeleccionadas.has(emocion.nombre)) {

            emocionesSeleccionadas.delete(emocion.nombre);
            boton.classList.remove("activa");
            boton.setAttribute("aria-pressed", "false");

        } else {

            emocionesSeleccionadas.add(emocion.nombre);
            boton.classList.add("activa");
            boton.setAttribute("aria-pressed", "true");

        }

    });

    contenedorEmociones.appendChild(boton);

});


// =====================================
// 2. ESCALAS EMOCIONALES
// =====================================

const escalas = [
    { id: "intensidad", nombre: "Intensidad emocional" },
    { id: "energia", nombre: "Energía mental" },
    { id: "energiaFisica", nombre: "Energía física" },
    { id: "estres", nombre: "Nivel de estrés" },
    { id: "disfrute", nombre: "Capacidad de disfrutar" },
    { id: "motivacion", nombre: "Motivación" },
    { id: "autoestima", nombre: "Autoestima percibida" },
    { id: "descanso", nombre: "Calidad del descanso" }
];

const valoresEscalas = {};

const contenedorEscalas =
    document.getElementById("escalas");

escalas.forEach(escala => {

    valoresEscalas[escala.id] = null;

    const elemento = document.createElement("div");

    elemento.className = "escala";

    elemento.innerHTML = `
        <label for="${escala.id}">
            ${escala.nombre}
            <span class="valor" id="valor-${escala.id}">
                Sin registrar
            </span>
        </label>

        <input
            type="range"
            id="${escala.id}"
            min="0"
            max="10"
            step="1"
            value="5"
        >

        <button
            type="button"
            class="omitir"
            id="omitir-${escala.id}"
        >
            Omitir
        </button>
    `;

    contenedorEscalas.appendChild(elemento);

    const slider = document.getElementById(escala.id);

    const indicador =
        document.getElementById(`valor-${escala.id}`);

    const registrarValor = () => {

        valoresEscalas[escala.id] = Number(slider.value);

        indicador.textContent = `${slider.value}/10`;

    };

    slider.addEventListener("input", registrarValor);
    slider.addEventListener("change", registrarValor);

    document.getElementById(`omitir-${escala.id}`)
        .addEventListener("click", () => {

            valoresEscalas[escala.id] = null;
            slider.value = 5;
            indicador.textContent = "Sin registrar";

        });

});


// =====================================
// 3. HORAS DE SUEÑO
// =====================================

const campoSueno = document.createElement("div");

campoSueno.className = "escala";

campoSueno.innerHTML = `
    <label for="horas-sueno">
        ¿Cuántas horas dormiste?
    </label>

    <input
        type="number"
        id="horas-sueno"
        min="0"
        max="24"
        step="0.5"
        placeholder="Opcional"
    >
`;

contenedorEscalas.appendChild(campoSueno);


// =====================================
// 4. FACTORES EMOCIONALES
// =====================================

const factores = [
    "Trabajo",
    "Dinero",
    "Familia",
    "Pareja",
    "Amigos",
    "Salud",
    "Sueño",
    "Música",
    "Estudios",
    "Tiempo libre",
    "Logros personales",
    "Responsabilidades",
    "Otros",
    "No lo sé"
];

const factoresSeleccionados = new Set();

const contenedorFactores =
    document.getElementById("factores");

factores.forEach(factor => {

    const boton = document.createElement("button");

    boton.type = "button";
    boton.className = "factor";
    boton.textContent = factor;
    boton.setAttribute("aria-pressed", "false");

    boton.addEventListener("click", () => {

        if (factoresSeleccionados.has(factor)) {

            factoresSeleccionados.delete(factor);
            boton.classList.remove("activo");
            boton.setAttribute("aria-pressed", "false");

        } else {

            factoresSeleccionados.add(factor);
            boton.classList.add("activo");
            boton.setAttribute("aria-pressed", "true");

        }

    });

    contenedorFactores.appendChild(boton);

});


// =====================================
// 5. RECOPILACIÓN Y GUARDADO DEL REGISTRO
// =====================================

const botonGuardar = document.getElementById("guardar");

botonGuardar.addEventListener("click", async () => {

    if (botonGuardar.disabled) return;

    const ahora = new Date();

    const campoHoras =
        document.getElementById("horas-sueno");

    const mensaje =
        document.getElementById("mensaje");

    if (!campoHoras.checkValidity()) {

        mensaje.textContent =
            "Introduce una cantidad válida de horas.";

        return;

    }

    const registro = {

        fecha: ahora.toISOString(),

        fechaLocal: obtenerFechaLocal(ahora),

        emociones: [...emocionesSeleccionadas],

        escalas: { ...valoresEscalas },

        horasSueno: campoHoras.value === ""
            ? null
            : Number(campoHoras.value),

        factores: [...factoresSeleccionados],

        diario: document.getElementById("diario")
            .value.trim()

    };

    const tieneDatos =
        registro.emociones.length > 0 ||
        registro.factores.length > 0 ||
        registro.diario !== "" ||
        registro.horasSueno !== null ||
        Object.values(registro.escalas)
            .some(valor => valor !== null);

    if (!tieneDatos) {

        mensaje.textContent =
            "Registra al menos una respuesta.";

        return;

    }

    const deseaAprender = document.getElementById(
    "permitir-aprendizaje"
)?.checked === true;
    botonGuardar.disabled = true;

    mensaje.textContent = "Guardando registro...";

    try {

        await MecetoDB.guardarRegistro(registro);

let avisoAprendizaje = "";

if (deseaAprender) {

    const puedeAprender =
        registro.diario !== "" &&
        (
            registro.emociones.length > 0 ||
            registro.factores.length > 0
        );

    if (puedeAprender) {

        try {

            await MecetoAprendizaje.guardarEjemplo(
                registro.diario,
                registro.emociones,
                registro.factores
            );

            avisoAprendizaje =
                " Meceto aprendió de este registro.";

        } catch (errorIA) {

            console.error(
                "Error de aprendizaje:", errorIA
            );

            avisoAprendizaje =
                " El registro se guardó, pero no se pudo guardar el aprendizaje.";

        }

    } else {

        avisoAprendizaje =
            " Para enseñar a Meceto, escribe un texto y selecciona alguna emoción o factor.";

    }

}

limpiarFormulario();

mensaje.textContent =
    "¡Tu registro se guardó correctamente!" +
    avisoAprendizaje;

    } catch (error) {

        console.error("Error de almacenamiento:", error);

        mensaje.textContent =
            "No se pudo guardar. Inténtalo nuevamente.";

    } finally {

        botonGuardar.disabled = false;

    }

});


// =====================================
// 6. LIMPIAR FORMULARIO
// =====================================

function limpiarFormulario() {

    emocionesSeleccionadas.clear();

    factoresSeleccionados.clear();

    document.querySelectorAll(".emocion")
        .forEach(boton => {

            boton.classList.remove("activa");

            boton.setAttribute("aria-pressed", "false");

        });

    document.querySelectorAll(".factor")
        .forEach(boton => {

            boton.classList.remove("activo");

            boton.setAttribute("aria-pressed", "false");

        });

    escalas.forEach(escala => {

        valoresEscalas[escala.id] = null;

        document.getElementById(escala.id).value = 5;

        document.getElementById(
            `valor-${escala.id}`
        ).textContent = "Sin registrar";

    });

    document.getElementById("horas-sueno").value = "";

    document.getElementById("diario").value = "";
const permisoIA = document.getElementById(
    "permitir-aprendizaje"
);

if (permisoIA) {
    permisoIA.checked = false;
}
}


// =====================================
// 7. HISTORIAL Y CALENDARIO EMOCIONAL
// =====================================

let registrosHistorial = [];

const hoyCalendario = new Date();

let anioCalendario = hoyCalendario.getFullYear();

let mesCalendario = hoyCalendario.getMonth();

let fechaSeleccionada =
    obtenerFechaLocal(hoyCalendario);


function obtenerFechaLocal(fecha) {

    const anio = fecha.getFullYear();

    const mes = String(
        fecha.getMonth() + 1
    ).padStart(2, "0");

    const dia = String(
        fecha.getDate()
    ).padStart(2, "0");

    return `${anio}-${mes}-${dia}`;

}


// =====================================
// 8. NAVEGACIÓN ENTRE PANTALLAS
// =====================================


function cambiarPantalla(pantalla) {

    const pantallas = [

        "inicio",

        "historial",

        "resultados",

        "ajustes"

    ];

    pantallas.forEach(nombre => {

        const elemento = document.getElementById(
            `pantalla-${nombre}`
        );

        if (elemento) {

            elemento.hidden = nombre !== pantalla;

        }

    });

    document.querySelectorAll("nav button")
        .forEach(boton => {

            boton.classList.remove("nav-activo");

        });

    const botonActivo = document.getElementById(
        `nav-${pantalla}`
    );

    if (botonActivo) {

        botonActivo.classList.add("nav-activo");

    }

    window.scrollTo(0, 0);

}


// BOTÓN INICIO

document.getElementById("nav-inicio")
    .addEventListener("click", () => {

        cambiarPantalla("inicio");

    });


// BOTÓN HISTORIAL

document.getElementById("nav-historial")
    .addEventListener("click", async () => {

        cambiarPantalla("historial");

        await cargarHistorial();

    });


// BOTÓN RESULTADOS

document.getElementById("nav-resultados")
    .addEventListener("click", async () => {

        cambiarPantalla("resultados");

        await cargarResultados();

    });


// BOTÓN AJUSTES

document.getElementById("nav-ajustes")
    .addEventListener("click", async () => {

        cambiarPantalla("ajustes");

        await cargarAjustes();

    });


// =====================================
// 9. CARGAR REGISTROS DESDE INDEXEDDB
// =====================================

async function cargarHistorial() {

    try {

        registrosHistorial =
            await MecetoDB.listarRegistros();

        renderizarCalendario();

        mostrarRegistros(fechaSeleccionada);

    } catch (error) {

        console.error(error);

        document.getElementById("lista-registros")
            .textContent =
            "No se pudo cargar el historial.";

    }

}


// =====================================
// 10. GENERAR EL CALENDARIO
// =====================================

function renderizarCalendario() {

    const contenedor =
        document.getElementById("calendario");

    contenedor.replaceChildren();

    const primerDia = new Date(
        anioCalendario,
        mesCalendario,
        1
    );

    document.getElementById("mes-actual")
        .textContent = primerDia.toLocaleDateString(
            "es-PE",
            {
                month: "long",
                year: "numeric"
            }
        );

    const espacios = (primerDia.getDay() + 6) % 7;

    const totalDias = new Date(
        anioCalendario,
        mesCalendario + 1,
        0
    ).getDate();

    for (let i = 0; i < espacios; i++) {

        contenedor.appendChild(
            document.createElement("div")
        );

    }

    for (let dia = 1; dia <= totalDias; dia++) {

        const fecha = obtenerFechaLocal(
            new Date(
                anioCalendario,
                mesCalendario,
                dia
            )
        );

        const cantidad = registrosHistorial
            .filter(r => r.fechaLocal === fecha)
            .length;

        const boton = document.createElement("button");

        boton.type = "button";

        boton.className = "dia-calendario";

        boton.textContent = dia;

        boton.setAttribute(
            "aria-label",
            `${fecha}, ${cantidad} registros`
        );

        if (cantidad > 0) {

            boton.classList.add("con-registros");

            const indicador =
                document.createElement("span");

            indicador.className = "cantidad-registros";

            indicador.textContent = `${cantidad} •`;

            boton.appendChild(indicador);

        }

        if (fecha === fechaSeleccionada) {

            boton.classList.add("seleccionado");

        }

        boton.setAttribute(
            "aria-pressed",
            String(fecha === fechaSeleccionada)
        );

        boton.addEventListener("click", () => {

            fechaSeleccionada = fecha;

            renderizarCalendario();

            mostrarRegistros(fecha);

        });

        contenedor.appendChild(boton);

    }

}


// =====================================
// 11. CAMBIAR EL MES DEL CALENDARIO
// =====================================

function cambiarMes(cambio) {

    const nuevaFecha = new Date(
        anioCalendario,
        mesCalendario + cambio,
        1
    );

    anioCalendario = nuevaFecha.getFullYear();

    mesCalendario = nuevaFecha.getMonth();

    fechaSeleccionada =
        obtenerFechaLocal(nuevaFecha);

    renderizarCalendario();

    mostrarRegistros(fechaSeleccionada);

}


document.getElementById("mes-anterior")
    .addEventListener("click", () => {

        cambiarMes(-1);

    });


document.getElementById("mes-siguiente")
    .addEventListener("click", () => {

        cambiarMes(1);

    });


// =====================================
// 12. MOSTRAR REGISTROS DE UN DÍA
// =====================================

function mostrarRegistros(fecha) {

    const contenedor =
        document.getElementById("lista-registros");

    contenedor.replaceChildren();

    const [anio, mes, dia] =
        fecha.split("-").map(Number);

    const fechaVisible = new Date(
        anio, mes - 1, dia
    );

    document.getElementById("fecha-seleccionada")
        .textContent = fechaVisible.toLocaleDateString(
            "es-PE",
            {
                day: "numeric",
                month: "long",
                year: "numeric"
            }
        );

    const registros = registrosHistorial
        .filter(r => r.fechaLocal === fecha);

    if (registros.length === 0) {

        const aviso = document.createElement("div");

        aviso.className = "sin-registros";

        aviso.textContent =
            "No hay registros para este día.";

        contenedor.appendChild(aviso);

        return;

    }

    registros.forEach(registro => {

        contenedor.appendChild(
            crearTarjetaRegistro(registro)
        );

    });

}


// =====================================
// 13. CREAR TARJETA DE CADA REGISTRO
// =====================================

function crearTarjetaRegistro(registro) {

    const tarjeta = document.createElement("article");

    tarjeta.className = "tarjeta-registro";

    // Hora del registro

    const hora = document.createElement("div");

    hora.className = "hora-registro";

    hora.textContent =
        new Date(registro.fecha).toLocaleTimeString(
            "es-PE",
            {
                hour: "2-digit",
                minute: "2-digit"
            }
        );

    tarjeta.appendChild(hora);


    // Emociones registradas

    const grupoEmociones =
        document.createElement("div");

    grupoEmociones.className = "emociones-historial";

    registro.emociones.forEach(nombre => {

        const emocion = emociones.find(
            e => e.nombre === nombre
        );

        const elemento = document.createElement("div");

        elemento.className = "emocion-historial";

        if (emocion && emocion.imagen) {

            const imagen = document.createElement("img");

            imagen.src =
                `assets/emotions/${emocion.imagen}`;

            imagen.alt = "";

            elemento.appendChild(imagen);

        }

        const etiqueta = document.createElement("span");

        etiqueta.textContent = nombre;

        elemento.appendChild(etiqueta);

        grupoEmociones.appendChild(elemento);

    });

    tarjeta.appendChild(grupoEmociones);


    // Escalas emocionales

    const datos = document.createElement("div");

    datos.className = "datos-historial";

    escalas.forEach(escala => {

        const valor = registro.escalas[escala.id];

        if (valor === null || valor === undefined) {

            return;

        }

        const dato = document.createElement("div");

        dato.className = "dato-historial";

        dato.textContent = escala.nombre;

        const numero = document.createElement("strong");

        numero.textContent = `${valor}/10`;

        dato.appendChild(numero);

        datos.appendChild(dato);

    });


    // Horas de sueño

    if (registro.horasSueno !== null &&
        registro.horasSueno !== undefined) {

        const dato = document.createElement("div");

        dato.className = "dato-historial";

        dato.textContent = "Horas de sueño";

        const numero = document.createElement("strong");

        numero.textContent = `${registro.horasSueno} h`;

        dato.appendChild(numero);

        datos.appendChild(dato);

    }

    tarjeta.appendChild(datos);


    // Factores emocionales

    if (registro.factores.length > 0) {

        const titulo = document.createElement("h4");

        titulo.textContent = "Factores registrados";

        tarjeta.appendChild(titulo);

        const factores = document.createElement("p");

        factores.className = "factores-historial";

        factores.textContent =
            registro.factores.join(", ");

        tarjeta.appendChild(factores);

    }


    // Diario personal

    if (registro.diario) {

        const titulo = document.createElement("h4");

        titulo.textContent = "Diario personal";

        tarjeta.appendChild(titulo);

        const diario = document.createElement("div");

        diario.className = "diario-historial";

        diario.textContent = registro.diario;

        tarjeta.appendChild(diario);

    }

    return tarjeta;

}
