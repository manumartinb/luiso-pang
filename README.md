# Luiso PANG

Clasico arcade PANG en el navegador. Luiso (militar de elite, gracioso, le gusta
la cervecita) tiene que reventar las pelotas que rebotan antes de que le toquen.
Juega ya en https://manumartinb.github.io/luiso-pang/

## Controles

**PC**
- Flechas izquierda/derecha (o A/D): mover
- Espacio: disparar harpun
- Espacio en menus: continuar / reiniciar

**Movil**
- Botones tactiles abajo: izquierda / derecha / disparar
- Tap en pantalla en menus: continuar / reiniciar

## Reglas (PANG clasico)

- Las pelotas rebotan con gravedad. Cuanto mas grandes, mas alto.
- Solo puedes tener UN harpun en pantalla a la vez. Apunta y dispara.
- Una pelota grande golpeada -> se divide en 2 medianas.
- Mediana -> se divide en 2 pequenas.
- Pequena -> destruida (mas puntos).
- Si una pelota te toca, pierdes una vida (3 al inicio).
- Limpia todas las pelotas para pasar de nivel.

## Mecanica scoring

| Tamano | Puntos |
|---|---|
| Grande | 10 |
| Mediana | 25 |
| Pequena | 50 |

El best score se guarda en localStorage del navegador.

## Tech

- HTML5 Canvas + JavaScript vanilla. Sin frameworks, sin build.
- Servido directamente por GitHub Pages.
- Funciona en Chrome / Firefox / Safari (PC y movil).

## Creditos

- Concepto + sprite Luiso: el propio Luiso (foto recortada original).
- Bocadillos vamos1-6.png: assets originales del repo viejo `luiso-salvation` (2023).
- Codigo del juego: rehecho desde cero en 2026.

## Licencia

MIT.
