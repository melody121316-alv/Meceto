
// MECETO 0.2
// Base de datos local IndexedDB

const MecetoDB = (() => {

    const NOMBRE_DB = "MecetoDB";
    const VERSION_DB = 1;
    const ALMACEN = "registros";

    // =====================================
    // 1. ABRIR Y CREAR LA BASE DE DATOS
    // =====================================

    function abrirDB() {

        return new Promise((resolve, reject) => {

            const solicitud = indexedDB.open(
                NOMBRE_DB,
                VERSION_DB
            );

            solicitud.onupgradeneeded = () => {

                const db = solicitud.result;

                if (!db.objectStoreNames.contains(ALMACEN)) {

                    const almacen = db.createObjectStore(
                        ALMACEN,
                        {
                            keyPath: "id",
                            autoIncrement: true
                        }
                    );

                    almacen.createIndex(
                        "fecha",
                        "fecha",
                        { unique: false }
                    );

                    almacen.createIndex(
                        "fechaLocal",
                        "fechaLocal",
                        { unique: false }
                    );

                }

            };

            solicitud.onsuccess = () => {

                const db = solicitud.result;

                db.onversionchange = () => db.close();

                resolve(db);

            };

            solicitud.onerror = () => {
                reject(solicitud.error);
            };

        });

    }


    // =====================================
    // 2. GUARDAR UN REGISTRO
    // =====================================

    async function guardarRegistro(registro) {

        const db = await abrirDB();

        return new Promise((resolve, reject) => {

            const transaccion = db.transaction(
                ALMACEN,
                "readwrite"
            );

            const almacen =
                transaccion.objectStore(ALMACEN);

            const solicitud = almacen.add(registro);

            transaccion.oncomplete = () => {

                const id = solicitud.result;

                db.close();

                resolve(id);

            };

            transaccion.onabort = () => {

                db.close();

                reject(
                    transaccion.error ||
                    new Error("No se pudo guardar el registro")
                );

            };

        });

    }


    // =====================================
    // 3. OBTENER TODOS LOS REGISTROS
    // =====================================

    async function listarRegistros() {

        const db = await abrirDB();

        return new Promise((resolve, reject) => {

            const transaccion = db.transaction(
                ALMACEN,
                "readonly"
            );

            const almacen =
                transaccion.objectStore(ALMACEN);

            const solicitud = almacen.getAll();

            transaccion.oncomplete = () => {

                const registros = solicitud.result;

                db.close();

                registros.sort((a, b) =>
                    b.fecha.localeCompare(a.fecha)
                );

                resolve(registros);

            };

            transaccion.onabort = () => {

                db.close();

                reject(transaccion.error);

            };

        });

    }

// =====================================
// 4. IDENTIFICAR REGISTROS DUPLICADOS
// =====================================

function firmaRegistro(registro) {

    return JSON.stringify({

        fecha: registro.fecha,

        fechaLocal: registro.fechaLocal,

        emociones: [...registro.emociones].sort(),

        escalas: Object.entries(registro.escalas)
            .sort(([a], [b]) => a.localeCompare(b)),

        horasSueno: registro.horasSueno,

        factores: [...registro.factores].sort(),

        diario: registro.diario

    });

}


// =====================================
// 5. RESTAURAR REGISTROS
// =====================================

async function importarRegistros(registros) {

    const db = await abrirDB();

    return new Promise((resolve, reject) => {

        const transaccion = db.transaction(
            ALMACEN, "readwrite"
        );

        const almacen =
            transaccion.objectStore(ALMACEN);

        const consulta = almacen.getAll();

        let agregados = 0;

        let duplicados = 0;

        consulta.onsuccess = () => {

            try {

                const existentes = new Set(

                    consulta.result.map(firmaRegistro)

                );

                registros.forEach(registro => {

                    const firma = firmaRegistro(registro);

                    if (existentes.has(firma)) {

                        duplicados++;

                        return;

                    }

                    const nuevo = { ...registro };

                    delete nuevo.id;

                    almacen.add(nuevo);

                    existentes.add(firma);

                    agregados++;

                });

            } catch (error) {

                transaccion.abort();

            }

        };

        transaccion.oncomplete = () => {

            db.close();

            resolve({
                agregados,
                duplicados
            });

        };

        transaccion.onabort = () => {

            db.close();

            reject(

                transaccion.error ||

                new Error("No se pudo restaurar la copia.")

            );

        };

    });

}


// =====================================
// 6. ELIMINAR TODOS LOS REGISTROS
// =====================================

async function eliminarTodosRegistros() {

    const db = await abrirDB();

    return new Promise((resolve, reject) => {

        const transaccion = db.transaction(

            ALMACEN, "readwrite"

        );

        const almacen =
            transaccion.objectStore(ALMACEN);

        almacen.clear();

        transaccion.oncomplete = () => {

            db.close();

            resolve();

        };

        transaccion.onabort = () => {

            db.close();

            reject(transaccion.error);

        };

    });

}

return {
    abrirDB,
    guardarRegistro,
    listarRegistros,
    importarRegistros,
    eliminarTodosRegistros
};

})();
