// ===== Menú móvil =====
const menuBoton = document.getElementById("menuBoton");
const nav = document.getElementById("nav");

menuBoton.addEventListener("click", () => {
  const abierto = nav.classList.toggle("abierto");
  menuBoton.setAttribute("aria-expanded", abierto);
});

// Cierra el menú al elegir una opción
nav.querySelectorAll("a").forEach((enlace) => {
  enlace.addEventListener("click", () => {
    nav.classList.remove("abierto");
    menuBoton.setAttribute("aria-expanded", "false");
  });
});

// ===== Formulario de contacto =====
// Nota: no envía datos a ningún servidor, solo valida y muestra un mensaje.
const formulario = document.getElementById("formulario");
const mensaje = document.getElementById("mensaje");

// Dirección del Worker. Cambiará al desplegar.
const URL_WORKER = "https://contacto-worker.andesfrenos.workers.dev";
const botonEnviar = formulario.querySelector('button[type="submit"]');

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  // Validación rápida en el navegador (solo comodidad; el servidor valida de nuevo)
  const campos = formulario.querySelectorAll("[required]");
  let hayErrores = false;
  campos.forEach((campo) => {
    const vacio = campo.value.trim() === "";
    campo.classList.toggle("invalido", vacio);
    if (vacio) hayErrores = true;
  });

  const telefono = formulario.elements["telefono"];
  const soloDigitos = telefono.value.replace(/[\s+\-]/g, "");
  if (telefono.value.trim() !== "" && !/^(56)?9\d{8}$/.test(soloDigitos)) {
    telefono.classList.add("invalido");
    hayErrores = true;
  }

  if (hayErrores) {
    mensaje.textContent = "Revisa los campos marcados en rojo.";
    mensaje.className = "mensaje error";
    return;
  }

  // Estado: enviando
  botonEnviar.disabled = true;
  botonEnviar.textContent = "Enviando...";
  mensaje.textContent = "";
  mensaje.className = "mensaje";

  // FormData lee todos los campos (incluido el honeypot) y los pasamos a objeto
  const datos = Object.fromEntries(new FormData(formulario));

  try {
    const respuesta = await fetch(URL_WORKER, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    const resultado = await respuesta.json();

    if (respuesta.ok && resultado.ok) {
      // Estado: enviado
      mensaje.textContent = `Gracias, ${datos.nombre.trim()}. Recibimos tu solicitud.`;
      mensaje.className = "mensaje ok";
      formulario.reset();
    } else if (respuesta.status === 422) {
      mensaje.textContent = "Revisa los datos: " + Object.values(resultado.errores).join(" ");
      mensaje.className = "mensaje error";
    } else if (respuesta.status === 403) {
      mensaje.textContent = "No pudimos verificar que eres una persona. Recarga la página e inténtalo de nuevo.";
      mensaje.className = "mensaje error";
    } else {
      throw new Error("Respuesta inesperada");
    }
  } catch (error) {
    // Estado: error (red caída, CORS bloqueado, Worker apagado...)
    mensaje.textContent = "No se pudo enviar. Intenta de nuevo o escríbenos por WhatsApp.";
    mensaje.className = "mensaje error";
  } finally {
    botonEnviar.disabled = false;
    botonEnviar.textContent = "Enviar solicitud";
    if (window.turnstile) turnstile.reset();
  }
});

// ===== Portada: carrusel de imágenes y video =====
const portada = document.getElementById("inicio");
const slides = portada.querySelectorAll(".slide");
const contenedorPuntos = document.getElementById("puntos");
const DURACION = 5000; // milisegundos que dura cada imagen
const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let actual = 0;
let temporizador;
const puntos = [];

// Pasa la duración al CSS para que la barra de progreso coincida con el cambio
portada.style.setProperty("--duracion", DURACION + "ms");

// Crea un punto por cada imagen
slides.forEach((_, i) => {
  const punto = document.createElement("button");
  punto.type = "button";
  punto.className = "punto";
  punto.setAttribute("aria-label", `Ir a la imagen ${i + 1}`);
  punto.addEventListener("click", () => {
    mostrar(i);
    reiniciar();
  });
  contenedorPuntos.appendChild(punto);
  puntos.push(punto);
});

function mostrar(i) {
  actual = i;
  slides.forEach((slide, n) => slide.classList.toggle("activa", n === i));
  puntos.forEach((p) => p.classList.remove("activo"));
  void contenedorPuntos.offsetWidth; // fuerza a reiniciar la animación de la barra
  puntos[i].classList.add("activo");
}

function siguiente() {
  mostrar((actual + 1) % slides.length);
}

function reiniciar() {
  clearInterval(temporizador);
  if (!sinMovimiento) temporizador = setInterval(siguiente, DURACION);
}

if (portada.classList.contains("hero--carrusel")) {
  mostrar(0);
  reiniciar();
}

// Modo video: solo se reproduce si la portada está en modo video
if (portada.classList.contains("hero--video") && !sinMovimiento) {
  const video = portada.querySelector(".hero__video");
  video.play().catch(() => {}); // si el navegador lo bloquea, se queda en pausa
}
