// =====================================
// MECETO - MÓDULO DE RESULTADOS
// =====================================

// =====================================
// 1. CONFIGURACIÓN INICIAL
// =====================================

const selectorPeriodo =
    document.getElementById("periodo-resultados");

const selectorFecha =
    document.getElementById("fecha-resultados");

const modoDemo =
    document.getElementById("modo-demo");

selectorFecha.value = obtenerFechaLocal(new Date());

selectorPeriodo.addEventListener(
    "change", cargarResultados
);

selectorFecha.addEventListener(
    "change", cargarResultados
);

modoDemo.addEventListener(
    "change", cargarResultados
);


// =====================================
// 2. CALCULAR EL PERIODO SELECCIONADO
// =====================================

function obtenerPeriodoResultados() {

    const [anio, mes, dia] = selectorFecha.value
        .split("-").map(Number);

    const fecha = new Date(anio, mes - 1, dia);

    let inicio;
    let fin;

    switch (selectorPeriodo.value) {

        case "semana":

            inicio = new Date(fecha);

            inicio.setDate(
                inicio.getDate() -
                (inicio.getDay() + 6) % 7
            );

            fin = new Date(inicio);
            fin.setDate(fin.getDate() + 7);

            break;

        case "anio":

            inicio = new Date(anio, 0, 1);
            fin = new Date(anio + 1, 0, 1);

            break;

        default:

            inicio = new Date(anio, mes - 1, 1);
            fin = new Date(anio, mes, 1);
    }

    return { inicio, fin };
}


// =====================================
// 3. CARGAR RESULTADOS
// =====================================

async function cargarResultados() {

    const aviso =
        document.getElementById("aviso-resultados");

    if (!selectorFecha.value) {

        aviso.textContent = "Selecciona una fecha.";
        return;
    }

    try {

        const periodo = obtenerPeriodoResultados();

        const inicio =
            obtenerFechaLocal(periodo.inicio);

        const fin =
            obtenerFechaLocal(periodo.fin);

        const registros = modoDemo.checked

            ? generarDatosDemostracion(periodo)

            : await MecetoDB.listarRegistros();

        const registrosFiltrados = registros.filter(
            r => r.fechaLocal >= inicio &&
                 r.fechaLocal < fin
        );

        const ultimoDia = new Date(periodo.fin);

        ultimoDia.setDate(
            ultimoDia.getDate() - 1
        );

        document.getElementById("titulo-periodo")
            .textContent =

            periodo.inicio.toLocaleDateString("es-PE") +
            " — " +
            ultimoDia.toLocaleDateString("es-PE");

        mostrarResumenResultados(
            registrosFiltrados,
            periodo
        );

        mostrarFrecuenciaEmociones(
            registrosFiltrados
        );

        mostrarGraficoEvolucion(
            registrosFiltrados,
            periodo
        );

        mostrarDiasDestacados(
            registrosFiltrados
        );

        const factoresAnalizados =
            mostrarFactoresAsociados(registrosFiltrados);

        const patronesDetectados =
            mostrarPatronesEmocionales(registrosFiltrados);

        mostrarPreguntasReflexion(
            registrosFiltrados,
            factoresAnalizados,
            patronesDetectados
        );

        aviso.textContent = modoDemo.checked

            ? "Datos ficticios. No se guardan en IndexedDB."

            : "Análisis descriptivo de tus registros. " +
              "No constituye una evaluación clínica.";

    } catch (error) {

        console.error(error);

        aviso.textContent =
            "No se pudieron generar los resultados.";
    }
}


// =====================================
// 4. AGRUPAR REGISTROS POR DÍA
// =====================================

function agruparPorDia(registros) {

    const grupos = new Map();

    registros.forEach(registro => {

        if (!grupos.has(registro.fechaLocal)) {

            grupos.set(registro.fechaLocal, []);
        }

        grupos.get(registro.fechaLocal)
            .push(registro);
    });

    return grupos;
}


// =====================================
// 5. CALCULAR PROMEDIOS
// =====================================

function promedioResultados(valores) {

    const validos = valores.filter(
        v => typeof v === "number" &&
             Number.isFinite(v)
    );

    if (validos.length === 0) {

        return null;
    }

    return validos.reduce(
        (a, b) => a + b, 0
    ) / validos.length;
}


function calcularPromedioDiario(registros, variable) {

    const grupos = agruparPorDia(registros);

    const promediosDiarios = [];

    grupos.forEach(registrosDia => {

        const valores = registrosDia.map(
            registro => variable === "horasSueno"

                ? registro.horasSueno

                : registro.escalas[variable]
        );

        const promedio = promedioResultados(valores);

        if (promedio !== null) {

            promediosDiarios.push(promedio);
        }
    });

    return {

        valor: promedioResultados(promediosDiarios),

        dias: promediosDiarios.length
    };
}


// =====================================
// 6. MOSTRAR RESUMEN EMOCIONAL
// =====================================

function mostrarResumenResultados(registros, periodo) {

    const contenedor =
        document.getElementById("resumen-resultados");

    contenedor.replaceChildren();

    const diasRegistrados =
        agruparPorDia(registros).size;

    const totalDias = Math.round(

        (
            Date.UTC(
                periodo.fin.getFullYear(),
                periodo.fin.getMonth(),
                periodo.fin.getDate()
            ) -

            Date.UTC(
                periodo.inicio.getFullYear(),
                periodo.inicio.getMonth(),
                periodo.inicio.getDate()
            )
        ) / 86400000
    );

    crearDatoResultado(
        contenedor,
        "Días registrados",
        `${diasRegistrados}/${totalDias}`,
        `${registros.length} entradas`
    );

    escalas.forEach(escala => {

        const resultado = calcularPromedioDiario(
            registros,
            escala.id
        );

        crearDatoResultado(

            contenedor,

            escala.nombre,

            resultado.valor === null

                ? "Sin datos"

                : `${resultado.valor.toFixed(1)}/10`,

            `${resultado.dias} días con respuesta`
        );
    });

    const sueno = calcularPromedioDiario(
        registros,
        "horasSueno"
    );

    crearDatoResultado(

        contenedor,

        "Horas de sueño",

        sueno.valor === null

            ? "Sin datos"

            : `${sueno.valor.toFixed(1)} h`,

        `${sueno.dias} días con respuesta`
    );
}


function crearDatoResultado(
    contenedor, titulo, valor, detalle
) {

    const tarjeta = document.createElement("div");
    tarjeta.className = "dato-resultado";

    const etiqueta = document.createElement("span");
    etiqueta.textContent = titulo;

    const numero = document.createElement("strong");
    numero.textContent = valor;

    const nota = document.createElement("small");
    nota.textContent = detalle;

    tarjeta.append(etiqueta, numero, nota);

    contenedor.appendChild(tarjeta);
}


// =====================================
// 7. FRECUENCIA DE EMOCIONES
// =====================================

function mostrarFrecuenciaEmociones(registros) {

    const contenedor =
        document.getElementById("frecuencia-emociones");

    contenedor.replaceChildren();

    const grupos = agruparPorDia(registros);

    const contador = new Map();

    let diasConEmociones = 0;

    grupos.forEach(registrosDia => {

        const emocionesDia = new Set();

        registrosDia.forEach(registro => {

            registro.emociones.forEach(emocion => {

                emocionesDia.add(emocion);
            });
        });

        if (emocionesDia.size > 0) {

            diasConEmociones++;
        }

        emocionesDia.forEach(emocion => {

            contador.set(
                emocion,
                (contador.get(emocion) || 0) + 1
            );
        });
    });

    if (contador.size === 0) {

        contenedor.textContent =
            "No hay emociones registradas en este periodo.";

        return;
    }

    const ordenadas = [...contador.entries()]
        .sort((a, b) => b[1] - a[1]);

    ordenadas.forEach(([nombre, cantidad]) => {

        const fila = document.createElement("div");
        fila.className = "frecuencia-fila";

        const emocion = emociones.find(
            e => e.nombre === nombre
        );

        if (emocion && emocion.imagen) {

            const imagen = document.createElement("img");

            imagen.src =
                `assets/emotions/${emocion.imagen}`;

            imagen.alt = "";

            fila.appendChild(imagen);
        }

        const contenido = document.createElement("div");
        contenido.className = "frecuencia-contenido";

        const encabezado = document.createElement("div");
        encabezado.className = "frecuencia-encabezado";

        const etiqueta = document.createElement("span");
        etiqueta.textContent = nombre;

        const numero = document.createElement("span");
        numero.textContent = `${cantidad} días`;

        encabezado.append(etiqueta, numero);

        const barra = document.createElement("div");
        barra.className = "frecuencia-barra";

        const relleno = document.createElement("div");
        relleno.className = "frecuencia-relleno";

        relleno.style.width =
            `${cantidad / diasConEmociones * 100}%`;

        barra.appendChild(relleno);

        contenido.append(encabezado, barra);

        fila.appendChild(contenido);

        contenedor.appendChild(fila);
    });

    const nota = document.createElement("p");

    nota.textContent =
        `Emociones registradas en ${diasConEmociones} días. ` +
        "Un mismo día puede contener varias emociones.";

    contenedor.appendChild(nota);
}


// =====================================
// 8. DATOS FICTICIOS DE DEMOSTRACIÓN
// =====================================

function generarDatosDemostracion(periodo) {

    const ejemplos = [

        {
            emocion: "Alegría",
            factor: "Trabajo",
            diario: "Hoy alcancé mis objetivos.",
            energia: 8,
            energiaFisica: 6,
            estres: 3,
            disfrute: 9
        },

        {
            emocion: "Preocupación",
            factor: "Trabajo",
            diario: "Hoy tuve más responsabilidades de lo habitual.",
            energia: 6,
            energiaFisica: 7,
            estres: 5,
            disfrute: 6
        },

        {
            emocion: "Estrés",
            factor: "Dinero",
            diario: "Tuve algunas preocupaciones económicas.",
            energia: 4,
            energiaFisica: 5,
            estres: 8,
            disfrute: 4
        },

        {
            emocion: "Tranquilidad",
            factor: "Tiempo libre",
            diario: "Pude descansar y escuchar música.",
            energia: 7,
            energiaFisica: 8,
            estres: 2,
            disfrute: 8
        },

        {
            emocion: "Agotamiento",
            factor: "Trabajo",
            diario: "La jornada fue bastante cansada.",
            energia: 3,
            energiaFisica: 2,
            estres: 7,
            disfrute: 3
        },

        {
            emocion: "Motivación",
            factor: "Logros personales",
            diario: "Disfruté aprender algo nuevo.",
            energia: 9,
            energiaFisica: 8,
            estres: 3,
            disfrute: 9
        }
    ];

    const registros = [];

    const fecha = new Date(periodo.inicio);

    let indice = 0;

    const paso = selectorPeriodo.value === "anio" ? 7 : 1;

    while (fecha < periodo.fin) {

        const ejemplo = ejemplos[indice % ejemplos.length];

        registros.push({

            fecha: fecha.toISOString(),

            fechaLocal: obtenerFechaLocal(fecha),

            emociones: [ejemplo.emocion],

            escalas: {

                intensidad: null,

                energia: ejemplo.energia,

                energiaFisica: ejemplo.energiaFisica,

                estres: ejemplo.estres,

                disfrute: ejemplo.disfrute,

                motivacion: ejemplo.energia,

                autoestima: null,

                descanso: null
            },

            horasSueno: null,

            factores: [ejemplo.factor],

            diario: ejemplo.diario
        });

        fecha.setDate(fecha.getDate() + paso);

        indice++;
    }

    return registros;
}


// =====================================
// 9. PREPARAR EVOLUCIÓN DIARIA
// =====================================

function prepararEvolucionDiaria(registros) {

    const grupos = agruparPorDia(registros);

    const evolucion = [];

    grupos.forEach((registrosDia, fecha) => {

        evolucion.push({

            fecha: fecha,

            energia: promedioResultados(
                registrosDia.map(
                    r => r.escalas.energia
                )
            ),

            energiaFisica: promedioResultados(
                registrosDia.map(
                    r => r.escalas.energiaFisica
                )
            ),

            estres: promedioResultados(
                registrosDia.map(
                    r => r.escalas.estres
                )
            ),

            disfrute: promedioResultados(
                registrosDia.map(
                    r => r.escalas.disfrute
                )
            )
        });
    });

    evolucion.sort(
        (a, b) => a.fecha.localeCompare(b.fecha)
    );

    return evolucion;
}


// =====================================
// 10. GENERAR GRÁFICO DE EVOLUCIÓN
// =====================================

function mostrarGraficoEvolucion(registros, periodo) {

    const canvas =
        document.getElementById("grafico-evolucion");

    const mensaje =
        document.getElementById("mensaje-grafico");

    const ctx = canvas.getContext("2d");

    const evolucion = prepararEvolucionDiaria(registros);

    const hayDatos = evolucion.some(
        r => r.energia !== null ||
             r.energiaFisica !== null ||
             r.estres !== null ||
             r.disfrute !== null
    );

    if (!hayDatos) {

        canvas.hidden = true;

        mensaje.textContent =
            "No hay suficientes respuestas para mostrar el gráfico.";

        return;
    }

    canvas.hidden = false;

    mensaje.textContent =
        "Cada punto representa el promedio de un día. " +
        "Los espacios sin datos no representan valores de cero. " +
        "La línea lila representa la energía física.";

    const mapa = new Map(
        evolucion.map(r => [r.fecha, r])
    );

    const dias = [];

    const fecha = new Date(periodo.inicio);

    while (fecha < periodo.fin) {

        const clave = obtenerFechaLocal(fecha);

        dias.push(

            mapa.get(clave) || {

                fecha: clave,

                energia: null,

                energiaFisica: null,

                estres: null,

                disfrute: null
            }
        );

        fecha.setDate(fecha.getDate() + 1);
    }

    canvas.width = Math.min(
        1800,
        Math.max(650, dias.length * 24)
    );

    canvas.height = 320;

    ctx.clearRect(
        0, 0, canvas.width, canvas.height
    );

    const margen = {

        izquierda: 42,

        derecha: 25,

        superior: 20,

        inferior: 45
    };

    const ancho =
        canvas.width -
        margen.izquierda -
        margen.derecha;

    const alto =
        canvas.height -
        margen.superior -
        margen.inferior;

    function posicionX(indice) {

        return margen.izquierda +

            indice * ancho /

            Math.max(1, dias.length - 1);
    }

    function posicionY(valor) {

        return margen.superior +
            alto - valor / 10 * alto;
    }

    // Líneas horizontales y escala vertical

    ctx.font = "12px Arial";

    ctx.fillStyle = "#657e8c";

    ctx.lineWidth = 1;

    ctx.textAlign = "right";

    for (let valor = 0; valor <= 10; valor += 2) {

        const y = posicionY(valor);

        ctx.strokeStyle = "#d5e8f2";

        ctx.beginPath();

        ctx.moveTo(margen.izquierda, y);

        ctx.lineTo(canvas.width - margen.derecha, y);

        ctx.stroke();

        ctx.fillText(valor, margen.izquierda - 10, y + 4);
    }

    // Fechas del eje horizontal

    ctx.textAlign = "center";

    const intervalo = Math.max(
        1, Math.ceil(dias.length / 12)
    );

    dias.forEach((dia, indice) => {

        if (indice % intervalo !== 0) return;

        const partes = dia.fecha.split("-");

        const etiqueta = `${partes[2]}/${partes[1]}`;

        ctx.fillText(
            etiqueta,
            posicionX(indice),
            canvas.height - 15
        );
    });

    // Variables y colores

    const series = [

        {
            variable: "energia",
            color: "#3989b2"
        },

        {
            variable: "energiaFisica",
            color: "#9C7AC8"
        },

        {
            variable: "estres",
            color: "#e49a73"
        },

        {
            variable: "disfrute",
            color: "#69b69e"
        }
    ];

    // Dibujar líneas y puntos

    series.forEach(serie => {

        ctx.strokeStyle = serie.color;

        ctx.fillStyle = serie.color;

        ctx.lineWidth = 2.5;

        ctx.lineJoin = "round";

        ctx.beginPath();

        let continuidad = false;

        dias.forEach((dia, indice) => {

            const valor = dia[serie.variable];

            if (valor === null) {

                continuidad = false;

                return;
            }

            const x = posicionX(indice);

            const y = posicionY(valor);

            if (!continuidad) {

                ctx.moveTo(x, y);

            } else {

                ctx.lineTo(x, y);
            }

            continuidad = true;
        });

        ctx.stroke();

        dias.forEach((dia, indice) => {

            const valor = dia[serie.variable];

            if (valor === null) return;

            ctx.beginPath();

            ctx.arc(

                posicionX(indice),

                posicionY(valor),

                3.5,

                0,

                Math.PI * 2
            );

            ctx.fill();
        });
    });
}


// =====================================
// 11. IDENTIFICAR DÍAS DESTACADOS
// =====================================

function mostrarDiasDestacados(registros) {

    const contenedor =
        document.getElementById("dias-destacados");

    contenedor.replaceChildren();

    const evolucion = prepararEvolucionDiaria(registros);

    const grupos = agruparPorDia(registros);

    if (evolucion.length === 0) {

        contenedor.textContent =
            "Todavía no hay registros para este análisis.";

        return;
    }

    const criterios = [

        {
            titulo: "Día de mayor estrés",
            variable: "estres",
            tipo: "max",
            clase: "destacado-estres"
        },

        {
            titulo: "Día de menor disfrute",
            variable: "disfrute",
            tipo: "min",
            clase: "destacado-dificultad"
        },

        {
            titulo: "Día de mayor disfrute",
            variable: "disfrute",
            tipo: "max",
            clase: "destacado-bienestar"
        }
    ];

    let cantidadTarjetas = 0;

    criterios.forEach(criterio => {

        const validos = evolucion.filter(

            dia => dia[criterio.variable] !== null
        );

        // Evitar conclusiones a partir de un único día

        if (validos.length < 2) return;

        const valores = validos.map(
            dia => dia[criterio.variable]
        );

        const extremo = criterio.tipo === "max"

            ? Math.max(...valores)

            : Math.min(...valores);

        const destacados = validos.filter(

            dia => dia[criterio.variable] === extremo
        );

        const primero = destacados[0];

        crearTarjetaDestacada(

            contenedor,

            criterio,

            primero,

            grupos.get(primero.fecha),

            destacados.length
        );

        cantidadTarjetas++;
    });

    if (cantidadTarjetas === 0) {

        contenedor.textContent =
            "Registra al menos dos días con respuestas " +
            "de estrés o disfrute para identificar los días destacados.";
    }
}


// =====================================
// 12. CREAR TARJETAS DESTACADAS
// =====================================

function crearTarjetaDestacada(

    contenedor,
    criterio,
    dia,
    registrosDia,
    cantidadEmpates

) {

    const tarjeta = document.createElement("article");

    tarjeta.className =
        `tarjeta-destacada ${criterio.clase}`;

    const titulo = document.createElement("h3");

    titulo.textContent = criterio.titulo;

    tarjeta.appendChild(titulo);

    // Fecha

    const [anio, mes, numeroDia] =
        dia.fecha.split("-").map(Number);

    const fecha = document.createElement("p");

    fecha.textContent = new Date(

        anio, mes - 1, numeroDia

    ).toLocaleDateString("es-PE", {

        day: "numeric",

        month: "long",

        year: "numeric"
    });

    tarjeta.appendChild(fecha);

    // Puntuación

    const valor = document.createElement("strong");

    valor.className = "puntuacion-destacada";

    valor.textContent =
        `${dia[criterio.variable].toFixed(1)}/10`;

    tarjeta.appendChild(valor);

    // Indicar si varios días tienen la misma puntuación

    if (cantidadEmpates > 1) {

        const empate = document.createElement("p");

        empate.textContent =
            `${cantidadEmpates} días tienen este mismo valor. ` +
            "Se muestra el primero del periodo.";

        tarjeta.appendChild(empate);
    }

    // Factores registrados ese día

    const factoresDia = new Set();

    registrosDia.forEach(registro => {

        registro.factores.forEach(factor => {

            factoresDia.add(factor);
        });
    });

    const factoresTexto = document.createElement("p");

    factoresTexto.textContent = factoresDia.size > 0

        ? "Factores registrados: " +
          [...factoresDia].join(", ")

        : "No se indicaron factores relacionados.";

    tarjeta.appendChild(factoresTexto);

    // Mostrar anotaciones originales

    const notas = registrosDia.filter(

        registro => registro.diario &&
                    registro.diario.trim() !== ""
    );

    const tituloDiario = document.createElement("h4");

    tituloDiario.textContent = "Lo que escribiste ese día";

    tarjeta.appendChild(tituloDiario);

    if (notas.length === 0) {

        const sinNota = document.createElement("p");

        sinNota.textContent =
            "No escribiste una anotación que permita conocer el motivo.";

        tarjeta.appendChild(sinNota);

    } else {

        notas.forEach(registro => {

            const nota = document.createElement("div");

            nota.className = "diario-historial";

            nota.textContent = registro.diario;

            tarjeta.appendChild(nota);
        });
    }

    contenedor.appendChild(tarjeta);
}


// =====================================
// 13. ANALIZAR FACTORES ASOCIADOS
// =====================================

function mostrarFactoresAsociados(registros) {

    const contenedor =
        document.getElementById("analisis-factores");

    contenedor.replaceChildren();

    const mapaFactores = new Map();

    const diasTotales = new Set();

    registros.forEach(registro => {

        registro.factores.forEach(factor => {

            if (factor === "No lo sé") return;

            diasTotales.add(registro.fechaLocal);

            if (!mapaFactores.has(factor)) {

                mapaFactores.set(factor, {

                    nombre: factor,

                    dias: new Set(),

                    emociones: new Map()
                });
            }

            const datos = mapaFactores.get(factor);

            datos.dias.add(registro.fechaLocal);

            registro.emociones.forEach(emocion => {

                if (!datos.emociones.has(emocion)) {

                    datos.emociones.set(
                        emocion, new Set()
                    );
                }

                datos.emociones.get(emocion)
                    .add(registro.fechaLocal);
            });
        });
    });

    const resultados = [...mapaFactores.values()]
        .sort((a, b) => b.dias.size - a.dias.size);

    if (resultados.length === 0) {

        contenedor.textContent =
            "Todavía no hay factores identificados.";

        return [];
    }

    resultados.forEach((factor, indice) => {

        const tarjeta = document.createElement("div");

        tarjeta.className = "tarjeta-factor";

        const encabezado = document.createElement("div");

        encabezado.className = "factor-encabezado";

        const nombre = document.createElement("strong");

        nombre.textContent = factor.nombre;

        const cantidad = document.createElement("span");

        cantidad.textContent = `${factor.dias.size} días`;

        encabezado.append(nombre, cantidad);

        tarjeta.appendChild(encabezado);

        // Barra de frecuencia

        const barra = document.createElement("div");

        barra.className = "factor-barra";

        const relleno = document.createElement("div");

        relleno.className = "factor-relleno";

        const colores = [
            "#83cde8",
            "#b9abdd",
            "#8bc8b0",
            "#e7c785",
            "#e3a8b9"
        ];

        relleno.style.background =
            colores[indice % colores.length];

        relleno.style.width =

            `${factor.dias.size / diasTotales.size * 100}%`;

        barra.appendChild(relleno);

        tarjeta.appendChild(barra);

        // Emociones coincidentes con el factor

        const emocionesOrdenadas =

            [...factor.emociones.entries()]

                .sort((a, b) => b[1].size - a[1].size);

        if (emocionesOrdenadas.length > 0) {

            const texto = document.createElement("p");

            texto.textContent = "Emociones coincidentes:";

            tarjeta.appendChild(texto);

            const grupo = document.createElement("div");

            grupo.className = "factor-emociones";

            emocionesOrdenadas.forEach(([nombre, dias]) => {

                const etiqueta =
                    document.createElement("div");

                etiqueta.className =
                    "factor-emocion-etiqueta";

                const emocion = emociones.find(
                    e => e.nombre === nombre
                );

                if (emocion && emocion.imagen) {

                    const imagen =
                        document.createElement("img");

                    imagen.src =
                        `assets/emotions/${emocion.imagen}`;

                    imagen.alt = "";

                    etiqueta.appendChild(imagen);
                }

                const texto = document.createElement("span");

                texto.textContent =
                    `${nombre} (${dias.size})`;

                etiqueta.appendChild(texto);

                grupo.appendChild(etiqueta);
            });

            tarjeta.appendChild(grupo);
        }

        contenedor.appendChild(tarjeta);
    });

    const nota = document.createElement("p");

    nota.className = "nota-analisis";

    nota.textContent =

        "Frecuencia calculada por días. Las emociones y " +
        "los factores coinciden en las mismas entradas, " +
        "pero esto no demuestra una relación de causa y efecto.";

    contenedor.appendChild(nota);

    return resultados;
}


// =====================================
// 14. VERIFICAR DÍAS CONSECUTIVOS
// =====================================

function sonDiasConsecutivos(fechaA, fechaB) {

    const a = Date.parse(fechaA + "T00:00:00Z");

    const b = Date.parse(fechaB + "T00:00:00Z");

    return b - a === 86400000;
}


// =====================================
// 15. DETECTAR CAMBIOS SOSTENIDOS
// =====================================

function detectarPatrones(registros) {

    const evolucion =
        prepararEvolucionDiaria(registros);

    const resultados = [];

    const variables = [

        {
            id: "energia",
            nombre: "Energía mental"
        },

        {
            id: "energiaFisica",
            nombre: "Energía física"
        },

        {
            id: "estres",
            nombre: "Estrés"
        },

        {
            id: "disfrute",
            nombre: "Capacidad de disfrutar"
        }
    ];

    variables.forEach(variable => {

        const encontrados = [];

        // Revisar grupos de tres días consecutivos

        for (let i = 0; i < evolucion.length - 2; i++) {

            const dias = evolucion.slice(i, i + 3);

            const consecutivos =

                sonDiasConsecutivos(
                    dias[0].fecha, dias[1].fecha
                ) &&

                sonDiasConsecutivos(
                    dias[1].fecha, dias[2].fecha
                );

            if (!consecutivos) continue;

            const valores = dias.map(
                dia => dia[variable.id]
            );

            if (valores.some(v => v === null)) {

                continue;
            }

            const creciente =

                valores[0] <= valores[1] &&

                valores[1] <= valores[2];

            const decreciente =

                valores[0] >= valores[1] &&

                valores[1] >= valores[2];

            const diferencia =
                valores[2] - valores[0];

            // Cambio mínimo de dos puntos en tres días

            if (

                Math.abs(diferencia) >= 2 &&

                (creciente || decreciente)

            ) {

                encontrados.push({

                    variable: variable.id,

                    nombre: variable.nombre,

                    direccion: diferencia > 0

                        ? "aumento"

                        : "disminución",

                    inicio: dias[0].fecha,

                    fin: dias[2].fecha,

                    valores: valores,

                    dias: dias
                });
            }
        }

        // Mostrar el patrón más reciente de cada variable

        if (encontrados.length > 0) {

            resultados.push(
                encontrados[encontrados.length - 1]
            );
        }
    });

    return resultados;
}


// =====================================
// 16. FORMATEAR FECHAS PARA EL INFORME
// =====================================

function formatearFechaInforme(fecha) {

    const [anio, mes, dia] =
        fecha.split("-").map(Number);

    return new Date(

        anio, mes - 1, dia

    ).toLocaleDateString("es-PE", {

        day: "numeric",

        month: "short",

        year: "numeric"
    });
}


// =====================================
// 17. MOSTRAR PATRONES DETECTADOS
// =====================================

function mostrarPatronesEmocionales(registros) {

    const contenedor =
        document.getElementById("patrones-emocionales");

    contenedor.replaceChildren();

    const patrones = detectarPatrones(registros);

    if (patrones.length === 0) {

        contenedor.textContent =

            "No se identificaron cambios consecutivos " +

            "con las reglas actuales. Esto no significa " +

            "que tu estado emocional no haya cambiado.";

        return [];
    }

    patrones.forEach(patron => {

        const tarjeta = document.createElement("article");

        tarjeta.className = "tarjeta-patron";

        // Título

        const titulo = document.createElement("h3");

        titulo.textContent =
            `${patron.nombre}: ${patron.direccion}`;

        tarjeta.appendChild(titulo);

        // Descripción del periodo

        const descripcion = document.createElement("p");

        const cambio = patron.direccion === "aumento"
            ? "un aumento"
            : "una disminución";

        descripcion.textContent =

            `Entre el ${formatearFechaInforme(patron.inicio)} ` +

            `y el ${formatearFechaInforme(patron.fin)} ` +

            `registraste ${cambio} ` +

            `de ${patron.nombre.toLowerCase()} ` +

            "durante tres días consecutivos.";

        tarjeta.appendChild(descripcion);

        // Valores de los tres días

        const grupo = document.createElement("div");

        grupo.className = "patron-valores";

        patron.dias.forEach((dia, indice) => {

            const bloque = document.createElement("div");

            bloque.className = "patron-valor";

            const fecha = document.createElement("span");

            fecha.textContent = dia.fecha.slice(8) + "/" +
                                 dia.fecha.slice(5, 7);

            const valor = document.createElement("strong");

            valor.textContent =
                `${patron.valores[indice].toFixed(1)}/10`;

            bloque.append(fecha, valor);

            grupo.appendChild(bloque);
        });

        tarjeta.appendChild(grupo);

        // Factores mencionados durante ese periodo

        const factoresPeriodo = new Set();

        registros.forEach(registro => {

            if (

                registro.fechaLocal >= patron.inicio &&

                registro.fechaLocal <= patron.fin

            ) {

                registro.factores.forEach(factor => {

                    if (factor !== "No lo sé") {

                        factoresPeriodo.add(factor);
                    }
                });
            }
        });

        const factores = document.createElement("p");

        factores.textContent =

            factoresPeriodo.size > 0

                ? "Factores mencionados: " +
                  [...factoresPeriodo].join(", ")

                : "No se indicaron factores durante este periodo.";

        tarjeta.appendChild(factores);

        contenedor.appendChild(tarjeta);
    });

    const nota = document.createElement("p");

    nota.className = "nota-analisis";

    nota.textContent =

        "Regla utilizada: tres días consecutivos con " +

        "un cambio de al menos dos puntos en la misma " +

        "dirección. Es un criterio descriptivo, no clínico.";

    contenedor.appendChild(nota);

    return patrones;
}


// =====================================
// 18. PREGUNTAS DE REFLEXIÓN PERSONALIZADAS
// =====================================

function mostrarPreguntasReflexion(
    registros,
    factores,
    patrones
) {

    const contenedor = document.getElementById(
        "preguntas-reflexion"
    );

    contenedor.replaceChildren();

    if (!registros.length) {

        contenedor.textContent =

            "Cuando tengas registros en este periodo, " +

            "aparecerán preguntas personalizadas.";

        return;
    }

    const grupos = new Map();

    const usadas = new Set();

    function agregar(grupo, preguntas) {

        if (!grupos.has(grupo)) {

            grupos.set(grupo, []);
        }

        grupos.get(grupo).push(...preguntas);
    }

    // ==============================
    // FRECUENCIA DE EMOCIONES
    // ==============================

    const frecuencia = new Map();

    agruparPorDia(registros).forEach(registrosDia => {

        const nombres = new Set(
            registrosDia.flatMap(
                r => r.emociones || []
            )
        );

        nombres.forEach(nombre => {

            frecuencia.set(
                nombre,
                (frecuencia.get(nombre) || 0) + 1
            );
        });
    });

    const ordenadas = [...frecuencia.entries()]
        .sort((a, b) => b[1] - a[1]);


    // ==============================
    // PREGUNTAS SOBRE EMOCIONES
    // ==============================

    ordenadas.slice(0, 2).forEach(([nombre, dias]) => {

        agregar("emocion", [

            `Registraste «${nombre}» en ${dias} día(s). ¿En qué situaciones la reconociste?`,

            `¿Qué necesitabas cuando sentiste «${nombre}»?`,

            `¿Hubo algo que te ayudó a expresar «${nombre}»?`,

            `¿Cómo describirías lo que significó «${nombre}» para ti en este periodo?`,

            `¿Hubo alguna ocasión en que «${nombre}» te sorprendió?`
        ]);
    });


    // ==============================
    // PREGUNTAS SOBRE FACTORES
    // ==============================

    factores.filter(f =>

        f.nombre !== "Otros" &&

        f.nombre !== "No lo sé"

    ).slice(0, 2).forEach(f => {

        agregar("factor", [

            `Registraste «${f.nombre}» en ${f.dias.size} día(s). ¿Qué momentos de ese ámbito recuerdas?`,

            `¿Qué disfrutaste o qué te resultó difícil en relación con «${f.nombre}»?`,

            `¿Qué te gustaría conservar o cambiar en relación con «${f.nombre}»?`,

            `¿Había algo que quisieras expresar sobre «${f.nombre}»?`
        ]);
    });


    // ==============================
    // MOMENTOS DE BIENESTAR
    // ==============================

    const positivas = [

        "Alegría",

        "Afecto",

        "Motivación",

        "Entusiasmo",

        "Tranquilidad"
    ];

    ordenadas.filter(

        ([nombre]) => positivas.includes(nombre)

    ).slice(0, 2).forEach(([nombre]) => {

        agregar("bienestar", [

            `¿Qué momento relacionado con «${nombre}» te gustaría recordar?`,

            `¿Qué actividad disfrutaste cuando registraste «${nombre}»?`,

            `¿Hay algo de esos momentos de «${nombre}» que te gustaría volver a experimentar?`
        ]);
    });


    // ==============================
    // ESCALAS EMOCIONALES Y FÍSICAS
    // ==============================

    const temas = {

        energia: "energía mental",

        energiaFisica: "energía física",

        estres: "estrés",

        disfrute: "capacidad de disfrutar",

        motivacion: "motivación",

        autoestima: "autoestima",

        descanso: "descanso",

        intensidad: "intensidad emocional"
    };

    Object.entries(temas).forEach(([id, nombre]) => {

        const dato = calcularPromedioDiario(
            registros,
            id
        );

        if (dato.dias < 2 || dato.valor === null) return;

        agregar("escala", [

            `Registraste tu ${nombre} en ${dato.dias} días. ¿Qué diferencias notaste entre esos momentos?`,

            `¿Qué situaciones coincidieron con los valores que anotaste sobre ${nombre}?`,

            `¿Te gustaría prestar más atención a algún aspecto de tu ${nombre}?`
        ]);
    });


    // ==============================
    // REFLEXIÓN SOBRE EL SUEÑO
    // ==============================

    const sueno = calcularPromedioDiario(

        registros,

        "horasSueno"
    );

    if (sueno.dias >= 2) {

        agregar("escala", [

            "¿Notaste diferencias en cómo te sentías después de distintas noches de descanso?",

            "¿Qué circunstancias coincidieron con las noches en que descansaste de manera diferente?"
        ]);
    }


    // ==============================
    // CAMBIOS EMOCIONALES Y FÍSICOS
    // ==============================

    patrones.forEach(p => {

        const cambio = p.direccion === "aumento"

            ? "un aumento"

            : "una disminución";

        agregar("patron", [

            `Tus registros mostraron ${cambio} en ${p.nombre.toLowerCase()} entre ${formatearFechaInforme(p.inicio)} y ${formatearFechaInforme(p.fin)}. ¿Qué recuerdas de esos días?`,

            `¿Qué diferencias notaste en tus actividades durante esos días de ${p.direccion} de ${p.nombre.toLowerCase()}?`
        ]);
    });


    // ==============================
    // ANOTACIONES DEL DIARIO
    // ==============================

    const hayDiario = registros.some(r =>

        typeof r.diario === "string" &&

        r.diario.trim()
    );

    if (hayDiario) {

        agregar("diario", [

            "Al releer tus anotaciones, ¿hay algún momento que te gustaría recordar?",

            "¿Hay algo que escribiste y que ahora entiendes de otra manera?",

            "¿Hay alguna situación de tus anotaciones sobre la que quieras reflexionar más?"
        ]);
    }


    // ==============================
    // REFLEXIONES GENERALES
    // ==============================

    agregar("general", [

        "¿Qué aprendiste sobre ti durante este periodo?",

        "¿Hay alguna necesidad personal a la que te gustaría prestar más atención?",

        "¿Qué momento te gustaría conservar de este periodo?",

        "¿Qué actividad te gustaría recuperar o probar?",

        "¿Hay algo que quieras expresar a una persona de confianza?"
    ]);


    // ==============================
    // GENERAR RONDAS SIN REPETICIONES
    // ==============================

    function mostrarOtraRonda() {

        contenedor.replaceChildren();

        const seleccion = [];

        function elegir(opciones) {

            const disponibles = opciones.filter(
                p => !usadas.has(p)
            );

            if (!disponibles.length) return;

            const pregunta = disponibles[
                Math.floor(
                    Math.random() * disponibles.length
                )
            ];

            usadas.add(pregunta);

            seleccion.push(pregunta);
        }

        const prioridad = [

            "emocion",

            "factor",

            "bienestar",

            "patron",

            "escala",

            "diario",

            "general"
        ];

        for (const grupo of prioridad) {

            if (seleccion.length >= 5) break;

            elegir(grupos.get(grupo) || []);
        }

        const todas = [

            ...new Set([...grupos.values()].flat())
        ];

        while (

            seleccion.length < 3 &&

            todas.some(p => !usadas.has(p))

        ) {

            elegir(todas);
        }

        seleccion.forEach(pregunta => {

            const tarjeta = document.createElement("div");

            tarjeta.className = "tarjeta-reflexion";

            tarjeta.textContent = pregunta;

            contenedor.appendChild(tarjeta);
        });

        // Botón para renovar las preguntas

        const boton = document.createElement("button");

        boton.type = "button";

        boton.className = "boton-reflexion";

        const hayMas = todas.some(
            p => !usadas.has(p)
        );

        boton.textContent = hayMas

            ? "Otras preguntas"

            : "Ya viste todas las preguntas disponibles";

        boton.disabled = !hayMas;

        boton.addEventListener(
            "click",
            mostrarOtraRonda
        );

        contenedor.appendChild(boton);

        const nota = document.createElement("p");

        nota.className = "nota-analisis";

        nota.textContent =

            "Preguntas voluntarias basadas en tus registros. " +

            "No existe una respuesta correcta o incorrecta.";

        contenedor.appendChild(nota);
    }

    mostrarOtraRonda();
}