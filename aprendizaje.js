const MecetoAprendizaje = (() => {

    const DB_NOMBRE = "MecetoAprendizajeDB";
    const ALMACEN = "ejemplos";

    function abrirDB() {

        return new Promise((resolve, reject) => {

            const solicitud = indexedDB.open(DB_NOMBRE, 1);

            solicitud.onupgradeneeded = () => {

                const db = solicitud.result;

                if (!db.objectStoreNames.contains(ALMACEN)) {

                    db.createObjectStore(ALMACEN, {
                        keyPath: "texto"
                    });

                }
            };

            solicitud.onsuccess = () =>
                resolve(solicitud.result);

            solicitud.onerror = () =>
                reject(solicitud.error);
        });
    }


    function normalizar(texto) {

        return String(texto)
            .toLowerCase()
            .normalize("NFKD")
            .replace(/\p{Mn}/gu, "")
            .replace(/[^a-z0-9\s]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }


    async function operar(modo, accion) {

        const db = await abrirDB();

        return new Promise((resolve, reject) => {

            const tx = db.transaction(ALMACEN, modo);
            const almacen = tx.objectStore(ALMACEN);
            const solicitud = accion(almacen);

            tx.oncomplete = () => {
                db.close();
                resolve(solicitud.result);
            };

            tx.onerror = () => {
                db.close();
                reject(tx.error);
            };

            tx.onabort = () => {
                db.close();
                reject(tx.error);
            };
        });
    }


    async function guardarEjemplo(texto, emociones, factores) {

        const limpio = normalizar(texto);

        if (!limpio) {
            throw new Error("El ejemplo está vacío.");
        }

        const ejemplo = {
            texto: limpio,
            emociones: [...new Set(emociones)],
            factores: [...new Set(factores)],
            fecha: new Date().toISOString()
        };

        await operar("readwrite", almacen =>
            almacen.put(ejemplo)
        );

        return ejemplo;
    }


    async function listarEjemplos() {

        return operar("readonly", almacen =>
            almacen.getAll()
        );
    }


    function fragmentos(texto) {

        const limpio = " " + normalizar(texto) + " ";
        const conjunto = new Set();

        for (let i = 0; i <= limpio.length - 3; i++) {
            conjunto.add(limpio.slice(i, i + 3));
        }

        return conjunto;
    }


    function similitud(textoA, textoB) {

        const a = fragmentos(textoA);
        const b = fragmentos(textoB);

        let coincidencias = 0;

        for (const elemento of a) {

            if (b.has(elemento)) {
                coincidencias++;
            }
        }

        const denominador = Math.sqrt(a.size * b.size);

        return denominador
            ? coincidencias / denominador
            : 0;
    }


    function etiquetasCoincidentes(ejemplos, campo) {

        const conteo = new Map();

        for (const ejemplo of ejemplos) {

            for (const etiqueta of ejemplo[campo]) {

                conteo.set(
                    etiqueta,
                    (conteo.get(etiqueta) || 0) + 1
                );
            }
        }

        return [...conteo.entries()]
            .filter(([etiqueta, cantidad]) => cantidad >= 2)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([etiqueta]) => etiqueta);
    }


    async function consultar(texto) {

        const limpio = normalizar(texto);

        if (!limpio) return null;

        const ejemplos = await listarEjemplos();

        const exacto = ejemplos.find(
            e => e.texto === limpio
        );

        if (exacto) {

    return {
        emociones: exacto.emociones,
        factores: exacto.factores,
        origen: "Aprendizaje personalizado",
        similitud: 1,
        coincidenciaExacta: true
    };
}

        const similares = ejemplos
            .map(ejemplo => ({
                ...ejemplo,
                similitud: similitud(limpio, ejemplo.texto)
            }))
            .filter(e => e.similitud >= 0.65)
            .sort((a, b) => b.similitud - a.similitud)
            .slice(0, 5);

        if (similares.length < 2) {
            return null;
        }

        const emociones = etiquetasCoincidentes(
            similares, "emociones"
        );

        const factores = etiquetasCoincidentes(
            similares, "factores"
        );

        if (!emociones.length && !factores.length) {
            return null;
        }

       return {
    emociones,
    factores,
    origen: "Ejemplos similares",
    similitud: similares[0].similitud,
    coincidenciaExacta: false
};
    }


    async function eliminarEjemplo(texto) {

        return operar("readwrite", almacen =>
            almacen.delete(normalizar(texto))
        );
    }


    async function borrarAprendizaje() {

        return operar("readwrite", almacen =>
            almacen.clear()
        );
    }


// Importar aprendizaje desde una copia de seguridad

async function importarEjemplos(ejemplos) {

    let agregados = 0;
    let duplicados = 0;

    await operar("readwrite", almacen => {

        const consulta = almacen.getAll();

        consulta.onsuccess = () => {

            try {

                const existentes = new Set(
                    consulta.result.map(e => e.texto)
                );

                ejemplos.forEach(ejemplo => {

                    if (existentes.has(ejemplo.texto)) {

                        duplicados++;
                        return;
                    }

                    almacen.add(ejemplo);

                    existentes.add(ejemplo.texto);

                    agregados++;

                });

            } catch (error) {

                console.error(error);

                almacen.transaction.abort();

            }

        };

        return consulta;

    });

    return {
        agregados,
        duplicados
    };
}


return {
    guardarEjemplo,
    listarEjemplos,
    consultar,
    eliminarEjemplo,
    borrarAprendizaje,
    similitud,
    importarEjemplos
};
})();

window.MecetoAprendizaje = MecetoAprendizaje;