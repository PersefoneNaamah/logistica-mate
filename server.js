// server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- CONEXIÓN A MONGO DB ---
// La URL se guarda en un archivo .env por seguridad
const mongoURI = process.env.MONGODB_URI; 

mongoose.connect(mongoURI)
    .then(() => console.log('✅ Conexión exitosa a la base de datos de Logística Mate'))
    .catch(err => console.error('❌ Error al conectar a la base de datos:', err));

// --- MODELO DE DATOS ---
const PaqueteSchema = new mongoose.Schema({
    codigo: { type: String, required: true, unique: true, uppercase: true },
    estado: { type: String, required: true, enum: ['En depósito', 'En viaje', 'Entregado', 'No entregado'] },
    detalle: String,
    fechaActualizacion: { type: Date, default: Date.now }
});

const Paquete = mongoose.model('Paquete', PaqueteSchema);

// --- ENDPOINTS ---

// 1. Rastreo para Clientes
app.get('/api/rastreo/:codigo', async (req, res) => {
    try {
        const codigo = req.params.codigo.toUpperCase();
        const paquete = await Paquete.findOne({ codigo });

        if (paquete) {
            res.json({ 
                success: true, 
                data: {
                    estado: paquete.estado,
                    detalle: paquete.detalle,
                    fecha: paquete.fechaActualizacion.toLocaleString('es-AR')
                }
            });
        } else {
            res.status(404).json({ success: false, message: "Código no encontrado en el sistema." });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: "Error en el servidor." });
    }
});

// 2. Carga y Actualización para la Empresa (Admin)
app.post('/api/admin/rastreo', async (req, res) => {
    const { codigo, estado, detalle } = req.body;

    try {
        // "upsert: true" crea el paquete si no existe o lo actualiza si ya existe
        const paqueteActualizado = await Paquete.findOneAndUpdate(
            { codigo: codigo.toUpperCase() },
            { 
                estado, 
                detalle, 
                fechaActualizacion: new Date() 
            },
            { upsert: true, new: true }
        );

        res.json({ 
            success: true, 
            message: `Paquete ${paqueteActualizado.codigo} actualizado a: ${estado}` 
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error al guardar en la base de datos." });
    }
});

app.listen(PORT, () => {
    console.log(`Servidor activo en puerto ${PORT}`);
});