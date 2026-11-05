const Materia = require("../models/Materia")

const ESTADOS = ["activa", "inactiva"]

function normalizarCodigo(codigo) {
    return String(codigo ?? "").trim().toUpperCase()
}

function esTextoVacio(valor) {
    return typeof valor !== "string" || valor.trim() === ""
}

function validarMateria(datos, parcial = false) {
    const errores = []
    const { codigo, nombre, descripcion, cargaHoraria, estado } = datos

    if (!parcial || codigo !== undefined) {
        if (esTextoVacio(codigo)) errores.push("El código es obligatorio")
        else if (!/^[A-Za-z0-9]{2,10}$/.test(codigo.trim())) errores.push("El código debe tener entre 2 y 10 letras o números, sin espacios")
    }
    if (!parcial || nombre !== undefined) {
        if (esTextoVacio(nombre)) errores.push("El nombre es obligatorio")
        else if (nombre.trim().length < 3 || nombre.trim().length > 80) errores.push("El nombre debe tener entre 3 y 80 caracteres")
    }
    if (descripcion !== undefined && descripcion !== null && descripcion !== "") {
        if (esTextoVacio(descripcion)) errores.push("La descripción no puede contener solo espacios")
    }
    if (!parcial || cargaHoraria !== undefined) {
        if (typeof cargaHoraria !== "number" || !Number.isInteger(cargaHoraria) || cargaHoraria <= 0) {
            errores.push("La carga horaria debe ser un número entero mayor que cero")
        }
    }
    if (!parcial || estado !== undefined) {
        if (!ESTADOS.includes(estado)) errores.push("El estado solo puede ser activa o inactiva")
    }
    return errores
}

function manejarError(res, error) {
    if (error.code === 11000) {
        return res.status(409).json({ mensaje: "Ya existe una materia con ese código" })
    }
    if (error.name === "ValidationError") {
        const errores = Object.values(error.errors).map(e => e.message)
        return res.status(400).json({ mensaje: errores.join(". "), errores })
    }
    console.error("Error en materias:", error)
    return res.status(500).json({ mensaje: "Error interno del servidor. Intente nuevamente más tarde" })
}

async function obtenerMaterias(req, res) {
    try {
        const materias = await Materia.find().sort({ codigo: 1 })
        res.json(materias)
    } catch (error) {
        manejarError(res, error)
    }
}

async function obtenerMateria(req, res) {
    try {
        const materia = await Materia.findOne({ codigo: normalizarCodigo(req.params.codigo) })
        if (!materia) {
            return res.status(404).json({ mensaje: "Materia no encontrada" })
        }
        res.json(materia)
    } catch (error) {
        manejarError(res, error)
    }
}

async function crearMateria(req, res) {
    try {
        const errores = validarMateria(req.body)
        if (errores.length > 0) {
            return res.status(400).json({ mensaje: errores.join(". "), errores })
        }
        const { codigo, nombre, descripcion, cargaHoraria, estado } = req.body
        const codigoNormalizado = normalizarCodigo(codigo)

        const existe = await Materia.findOne({ codigo: codigoNormalizado })
        if (existe) {
            return res.status(409).json({ mensaje: "Ya existe una materia con ese código" })
        }

        const nuevaMateria = await Materia.create({
            codigo: codigoNormalizado,
            nombre: nombre.trim(),
            descripcion: descripcion ? descripcion.trim() : "",
            cargaHoraria,
            estado
        })
        res.status(201).json(nuevaMateria)
    } catch (error) {
        manejarError(res, error)
    }
}

async function actualizarMateria(req, res) {
    try {
        const codigoActual = normalizarCodigo(req.params.codigo)
        const errores = validarMateria(req.body, true)
        if (errores.length > 0) {
            return res.status(400).json({ mensaje: errores.join(". "), errores })
        }

        const materia = await Materia.findOne({ codigo: codigoActual })
        if (!materia) {
            return res.status(404).json({ mensaje: "Materia no encontrada" })
        }

        const { codigo, nombre, descripcion, cargaHoraria, estado } = req.body

        if (codigo !== undefined) {
            const codigoNuevo = normalizarCodigo(codigo)
            if (codigoNuevo !== codigoActual) {
                const duplicada = await Materia.findOne({ codigo: codigoNuevo })
                if (duplicada) {
                    return res.status(409).json({ mensaje: "Ya existe otra materia con ese código" })
                }
            }
            materia.codigo = codigoNuevo
        }
        if (nombre !== undefined) materia.nombre = nombre.trim()
        if (descripcion !== undefined) materia.descripcion = descripcion ? descripcion.trim() : ""
        if (cargaHoraria !== undefined) materia.cargaHoraria = cargaHoraria
        if (estado !== undefined) materia.estado = estado

        const materiaActualizada = await materia.save()
        res.json(materiaActualizada)
    } catch (error) {
        manejarError(res, error)
    }
}

async function eliminarMateria(req, res) {
    try {
        const materia = await Materia.findOneAndDelete({ codigo: normalizarCodigo(req.params.codigo) })
        if (!materia) {
            return res.status(404).json({ mensaje: "Materia no encontrada" })
        }
        res.json({ mensaje: "Materia eliminada correctamente" })
    } catch (error) {
        manejarError(res, error)
    }
}

module.exports = {
    obtenerMaterias,
    obtenerMateria,
    crearMateria,
    actualizarMateria,
    eliminarMateria
}
