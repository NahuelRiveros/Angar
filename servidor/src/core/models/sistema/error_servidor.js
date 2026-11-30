import { DataTypes } from "sequelize";
import { defineModel } from "../common/define_model.js";

/**
 * Errores inesperados del servidor (ERR, docs/specs/core/errores.md). Uno por "huella" (método + ruta + mensaje):
 * si se repite, suma `veces` en vez de agregar filas. Sin datos de lo que se envió (podría tener claves).
 */
export const ErrorServidor = defineModel("ErrorServidor", {
  huella:  { type: DataTypes.STRING(40), allowNull: false },
  metodo:  { type: DataTypes.STRING(10), allowNull: false },
  ruta:    { type: DataTypes.STRING(300), allowNull: false },
  mensaje: { type: DataTypes.STRING(500), allowNull: false },
  pila:    { type: DataTypes.TEXT, allowNull: true },
  // Sin FK: el error queda aunque la cuenta se borre.
  usuario_id: { type: DataTypes.INTEGER, allowNull: true },
  veces:       { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
  primera_vez: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  ultima_vez:  { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  resuelto:    { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
}, {
  tableName: "error_servidor",
  indexes: [{ unique: true, fields: ["huella"], name: "error_servidor_huella_unique" }],
});
