#!/usr/bin/env node
/**
 * Modo prueba KELO Instagram: genera respuestas de ejemplo SIN enviar
 * nada real, para que el fundador revise si suena hablado simple
 * (incluye 4 respuestas públicas seguidas del mismo post).
 * Uso: node scripts/simular-instagram.mjs
 */
import { simular } from '../src/instagram/mensajes.mjs';

console.log('KELO · Modo prueba de mensajes (no se envía nada)');
console.log(simular());
