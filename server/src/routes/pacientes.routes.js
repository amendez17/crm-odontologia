const { fechaLocal } = require('../utils/fecha');
const express = require('express');
const router = express.Router();

const { sequelize, Paciente, Cita, Presupuesto, Pago, Odontograma, HistoriaClinica, Usuario, Receta } = require('../models');
const { auth, esDoctor, esAdmin } = require('../middleware/auth');
const { registrarActividad } = require('../middleware/logger');
const { Op } = require('sequelize');

const Contador = require('../models/Contador');


function toCSV(headers, rows) {
  const escape = (val) => {
    if (val == null) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [headers.join(',')];

  rows.forEach(row => {
    lines.push(row.map(escape).join(','));
  });

  return '\ufeff' + lines.join('\r\n');
}

//ultimo-dni
router.get('/ultimo-dni', auth, async (req, res) => {
  try {
    const ultimo = await Paciente.max('id') || 0;

    const anio = Number(fechaLocal().slice(0, 4));
    const siguiente = ultimo + 1;

    const dni = `PAC-${anio}-${String(siguiente).padStart(6, '0')}`;

    res.json({
      nextDni: dni
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/pacientes
router.get('/', auth, async (req, res) => {
  try {
    const { buscar, page = 1, limit = 20 } = req.query;
    const where = { activo: true };

    if (buscar) {
      where[Op.or] = [
        { nombre: { [Op.like]: `%${buscar}%` } },
        { apellido: { [Op.like]: `%${buscar}%` } },
        { dni: { [Op.like]: `%${buscar}%` } }
      ];
    }

    const offset = (page - 1) * limit;
    const opcionesConsulta = {
      where,
      order: [['apellido', 'ASC'], ['nombre', 'ASC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    };
    if (req.usuario.rol === 'recepcionista') {
      opcionesConsulta.attributes = ['id', 'nombre', 'apellido', 'dni', 'fecha_nacimiento', 'telefono', 'email', 'obra_social', 'numero_afiliado', 'activo'];
    }
    const { count, rows } = await Paciente.findAndCountAll(opcionesConsulta);

    res.json({
      pacientes: rows,
      total: count,
      pagina: parseInt(page),
      totalPaginas: Math.ceil(count / limit)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/pacientes/exportar
router.get('/exportar', auth, esAdmin, registrarActividad('exportar', 'paciente'), async (req, res) => {
  try {
    const pacientes = await Paciente.findAll({
      where: { activo: true },
      order: [['apellido', 'ASC'], ['nombre', 'ASC']]
    });

    const headers = [
      'Apellido', 'Nombre', 'DNI', 'Teléfono', 'Email',
      'Dirección', 'Obra Social', 'N° Afiliado',
      'Fecha Nacimiento', 'Género'
    ];

    const rows = pacientes.map(p => [
      p.apellido,
      p.nombre,
      p.dni,
      p.telefono,
      p.email,
      p.direccion,
      p.obra_social,
      p.numero_afiliado,
      p.fecha_nacimiento,
      p.genero
    ]);

    const csv = toCSV(headers, rows);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=pacientes.csv');
    res.send(csv);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/pacientes/:id
router.get('/:id', auth, registrarActividad('consultar', 'paciente'), async (req, res) => {
  try {
    const paciente = await Paciente.findByPk(req.params.id, {
      include: [
        { model: Cita, as: 'citas', include: [{ model: Usuario, as: 'doctor', attributes: ['id', 'nombre', 'apellido'] }], limit: 10, order: [['fecha', 'DESC']] },
        { model: Presupuesto, as: 'presupuestos', include: [{ model: Usuario, as: 'doctor', attributes: ['id', 'nombre', 'apellido'] }] },
        { model: Pago, as: 'pagos', order: [['fecha', 'DESC']] }
      ]
    });
    if (!paciente) return res.status(404).json({ error: 'Paciente no encontrado.' });
    if (req.usuario.rol === 'recepcionista') {
      const data = paciente.toJSON();
      delete data.antecedentes_medicos;
      delete data.alergias;
      delete data.medicamentos;
      delete data.notas;
      return res.json(data);
    }
    res.json(paciente);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/pacientes
router.post('/', auth, registrarActividad('crear', 'paciente'), async (req, res) => {
  const t = await sequelize.transaction();

  try {
    let contador = await Contador.findByPk(1, {
      transaction: t,
      lock: t.LOCK.UPDATE
    });

    const anioActual = Number(fechaLocal().slice(0, 4));

    // 🔴 si no existe lo crea
    if (!contador) {
      contador = await Contador.create({
        id: 1,
        anio: anioActual,
        pacientes: 0
      }, { transaction: t });
    }

    // reset anual
    if (contador.anio !== anioActual) {
      contador.anio = anioActual;
      contador.pacientes = 0;
    }

    contador.pacientes += 1;

    const numero = contador.pacientes;

    const dni = `PAC-${anioActual}-${String(numero).padStart(6, '0')}`;

    await contador.save({ transaction: t });

    const paciente = await Paciente.create({
      ...req.body,
      dni
    }, { transaction: t });

    await t.commit();

    return res.status(201).json(paciente);

  } catch (error) {
    await t.rollback();
    return res.status(400).json({ error: error.message });
  }
});
// PUT /api/pacientes/:id
router.put('/:id', auth, registrarActividad('actualizar', 'paciente'), async (req, res) => {
  try {
    const paciente = await Paciente.findByPk(req.params.id);
    if (!paciente) return res.status(404).json({ error: 'Paciente no encontrado.' });
    const camposRecepcion = ['nombre', 'apellido', 'fecha_nacimiento', 'genero', 'telefono', 'email', 'direccion', 'obra_social', 'numero_afiliado'];
    const cambios = req.usuario.rol === 'recepcionista'
      ? Object.fromEntries(Object.entries(req.body).filter(([campo]) => camposRecepcion.includes(campo)))
      : req.body;
    await paciente.update(cambios);
    res.json(paciente);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});
//Update /api/pacientes/id:/receta
router.put( '/recetas/:id', auth, esDoctor, async (req, res) => {
    try {
      const receta = await Receta.findByPk(req.params.id);

      if (!receta) {
        return res.status(404).json({ error: 'Receta no encontrada' });
      }

      if (
        receta.usuarioId !== req.usuario.id &&
        req.usuario.rol !== 'administrador'
      ) {
        return res.status(403).json({ error: 'Sin permisos' });
      }

      await receta.update(req.body);

      res.json(receta);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);
//DELETE /api/paciente/:id receta
router.delete( '/recetas/:id',  auth,  esDoctor, async (req, res) => {
    try {
      const receta = await Receta.findByPk(req.params.id);

      if (!receta) {
        return res.status(404).json({ error: 'Receta no encontrada' });
      }

      if (
        receta.usuarioId !== req.usuario.id &&
        req.usuario.rol !== 'administrador'
      ) {
        return res.status(403).json({ error: 'Sin permisos' });
      }

      await receta.destroy();

      res.json({ message: 'Receta eliminada' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);
// POST /api/pacientes/:id/recetas
router.post( '/:id/recetas', auth,  esDoctor, 
  async (req, res) => {
    try {
      const receta = await Receta.create({
        ...req.body,
        pacienteId: req.params.id,
        usuarioId: req.usuario.id
      });

      res.status(201).json(receta);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);
// GET /api/pacientes/:id/recetas
router.get('/:id/recetas', auth, esDoctor, registrarActividad('consultar', 'receta', {
  entidadId: req => req.params.id,
  contexto: req => ({ paciente_id: Number(req.params.id) })
}), async (req, res) => {

  try {

    const recetas = await Receta.findAll({

      where: {
        pacienteId: req.params.id
      },

      include: [{
        model: Usuario,
        as: 'doctor',
        attributes: ['nombre', 'apellido', 'especialidad', 'cedula']
      }],

      order: [['id', 'DESC']]
    });

    res.json(recetas);

  } catch (error) {

    console.error('ERROR OBTENER RECETAS:', error);

    res.status(500).json({
      error: error.message
    });
  }
});


// DELETE /api/pacientes/:id (soft delete)
router.delete('/:id', auth, registrarActividad('eliminar', 'paciente'), async (req, res) => {
  try {
    const paciente = await Paciente.findByPk(req.params.id);
    if (!paciente) return res.status(404).json({ error: 'Paciente no encontrado.' });
    await paciente.update({ activo: false });
    res.json({ message: 'Paciente desactivado.' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
module.exports = router;
