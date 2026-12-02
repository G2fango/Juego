<div align="center">
  <img src="src/assets/images/epic_game_cover_1795798099055.jpg" alt="G2fango: La Batalla" width="100%" />

  # ⚔️ G2fango: La Batalla

  **Un juego de acción y plataformas en 3D con estética estilizada donde la disciplina, la estrategia, la lealtad y el humor son tus armas principales contra la ansiedad, la distracción y El Vacío.**

  [![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
  [![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
  [![Gemini API](https://img.shields.io/badge/Gemini_TTS-Narration-8E75B2?style=for-the-badge&logo=google-gemini&logoColor=white)](https://ai.google.dev/)
</div>

---

## 📖 Sobre el Juego

**G2fango: La Batalla** es una aventura de plataformas y combate lateral renderizada en **Three.js** con iluminación dinámica, efectos climáticos por bioma, cinemáticas narradas por voz y un profundo sistema de progresión.

Acompañado por **Ada**, su hada guía y compañera de combate, **G2fango** atraviesa **15 escenarios** (14 capítulos temáticos + el enfrentamiento culminante contra el Jefe Final) enfrentando manifestaciones físicas de los enemigos cotidianos de la mente: desde el secuestro de atención de *El Celular* hasta la sombra definitiva de *El Vacío*.

---

## ✨ Características Principales

* **Motor 3D en Tiempo Real (`Three.js`):** Modelos procedurales detallados, físicas de plataformas con *coyote time*, *jump buffering*, plataformas móviles y quebradizas, efectos climáticos dinámicos (lluvia neón, tormentas eléctricas, ventiscas, brasas volcánicas, esporas y grietas del vacío) y cámara cinemática.
* **Combate Dinámico y Habilidades:**
  * **Espada de Luz:** Combos de 3 golpes con remate potenciado, desvíos y cortes solares o glaciales.
  * **Arco Luminoso:** Disparos de precisión con recarga automática, ráfagas múltiples y flechas incendiarias Fénix.
  * **Onda de Humor & Golpe Meteoro:** Habilidades especiales para romper defensas, aturdir enemigos y limpiar proyectiles.
  * **Paso Relámpago (Dash):** Esquiva rápida con ventana de *parry* y transformación de Fase 2.
* **Tienda de Mejoras con 24 Habilidades (`4 Categorías`):**
  * 🗡️ **Armas (6):** *Filo de la Espada, Espada Solar, Filo Glacial, Carcaj de Luz, Arco de Ráfaga, Arco Fénix.*
  * 🛡️ **Héroe (7):** *Corazón de Calma, Escudo de Disciplina, Onda de Humor, Golpe Meteoro, Paso Relámpago, Alas del Viento, Voluntad de Acero.*
  * ✨ **Hada Ada (6):** *Rayo en Cadena, Aura Curativa, Destello Protector, Pulso Temporal, Orbes Astrales, Bendición Luminosa.*
  * 🔮 **Reliquias (5):** *Imán de Esencia, Sifón de Calma, Furia de Combo, Armadura de Espinas, Brújula del Alma.*
* **Narrativa Actuada con Voz IA (`Gemini TTS`):** Diálogos dinámicos al inicio de cada capítulo interpretados por un elenco de voces expresivas en español (*G2fango*, *Ada*, *El Vacío* y *Narrador*) mediante el endpoint `/api/tts` con caché en memoria y respaldo de audio sintetizado procedural (`Web Audio API`).
* **Multiplataforma y Guardado:** Soporte completo para teclado, controles táctiles con **Joystick Virtual** integrado para dispositivos móviles y sistema de **ranuras de guardado** persistentes.

---

## 🗺️ Campaña: Los 15 Capítulos

Cada nivel cuenta con **dos biomas distintos**, clima propio y enemigos temáticos:

| # | Nivel | Biomas | Desafío Principal |
| :-: | :--- | :--- | :--- |
| **01** | **El Celular** | Hogar · Ciudad Neón | Recuperar tu atención frente a las notificaciones |
| **02** | **La Comparación** | Espejos Rotos · Red de Sombras | Dejar de medirte con la regla de los demás |
| **03** | **La Ira** | Bosque Rojo · Volcán | Transformar el impulso reactivo en templanza |
| **04** | **El Agotamiento** | Desierto Gris · Tormenta Eléctrica | Avanzar cuando el cansancio nubla el cielo |
| **05**
