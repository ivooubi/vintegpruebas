# Vinteg pruebas

Aplicación web para proveedor de ropa vintage al kilo orientada a resellers.

## Estado
Proyecto inicial. La interfaz y las funciones se irán implementando por fases.

## Stack previsto
- React + TypeScript + Vite
- Supabase (proyecto existente `vinteg`) para Auth, Postgres y Realtime
- Diseño responsive basado en el archivo Figma "Vinteg — App móvil para resellers"

## Funcionalidades previstas
- Inicio y catálogo de lotes
- Ficha de lote y calculadora de kilos
- Carrito y resumen de pedido
- Contacto y chat conectado a Supabase

## Configuración
Las claves públicas de Supabase se configurarán mediante variables de entorno. Nunca incluir claves secretas o `service_role` en el frontend.

Las tarifas, lotes y contenidos de demostración deberán validarse antes de publicar la tienda.
