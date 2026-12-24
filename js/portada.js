// Los elementos que se pueden tocar de la portada. Sin este fichero se ve todo el contenido, sin los controles.
"use strict";
document.documentElement.classList.remove("sin-guion");
const quieto = matchMedia("(prefers-reduced-motion: reduce)");

// Traducción. Se muestra sola una vez, cuando el artículo está a la vista; después manda el lector.
{
  const escena = document.querySelector(".faro");
  const boton = escena.querySelector(".boton");
  const original = escena.querySelector(".en");
  let traducida = false;
  let tocada = false;
  const poner = valor => {
    traducida = valor;
    escena.classList.toggle("traducida", valor);
    original.setAttribute("aria-hidden", valor);
    boton.textContent = valor ? "Ver el original" : "Traducir";
  };
  const cambiar = () => { tocada = true; poner(!traducida); };
  boton.addEventListener("click", cambiar);
  // La T solo actúa dentro de la escena, para no estorbar a quien maneja el navegador con la voz.
  escena.tabIndex = -1;
  escena.style.outline = "none";
  escena.addEventListener("keydown", e => {
    if (e.key.toLowerCase() === "t" && !e.ctrlKey && !e.altKey && !e.metaKey && !e.repeat) cambiar();
  });
  if (!quieto.matches) {
    const vigia = new IntersectionObserver(([entrada]) => {
      if (!entrada.isIntersecting) return;
      vigia.disconnect();
      setTimeout(() => { if (!tocada && !escena.contains(document.activeElement)) poner(true); }, 1600);
    }, { threshold: 0.6 });
    vigia.observe(escena.querySelector(".carta h3"));
  }
}

// Día y noche.
{
  const escena = document.querySelector(".dia");
  const control = escena.querySelector("input");
  const mover = () => {
    const p = Number(control.value);
    escena.style.setProperty("--p", `${p}%`);
    escena.classList.toggle("anochece", p < 50);
    control.setAttribute("aria-valuetext", `${p} % con el tema claro`);
  };
  control.addEventListener("input", mover);
  mover();
}

// Tamaño del texto: los cinco de la aplicación, ampliados para que se vea la diferencia.
{
  const control = document.querySelector(".tamano input");
  const nombres = ["Pequeño", "Normal", "Grande", "Muy grande", "Enorme"];
  const cuerpos = [14, 16, 18, 20, 24];
  const muestra = document.querySelector(".tamano .muestra span");
  const mover = () => {
    muestra.textContent = nombres[control.value];
    muestra.style.setProperty("--cuerpo", `${cuerpos[control.value] * 0.125}rem`);
    control.setAttribute("aria-valuetext", nombres[control.value]);
  };
  control.addEventListener("input", mover);
  mover();
}

// Marea de puntos: cada columna es un día y cada fila, una hora. Se mueve al abrir la página y después solo al desplazarla.
{
  const lienzo = document.querySelector(".apertura canvas");
  const c = lienzo.getContext("2d");
  let ancho, alto, pendiente = false;
  const inicio = performance.now();
  const DURACION = 4500;
  const dibujar = ahora => {
    pendiente = false;
    const t = quieto.matches ? 1 : Math.min(1, (ahora - inicio) / DURACION);
    const fase = (1 - (1 - t) ** 3) * 3 + (quieto.matches ? 0 : scrollY / 420);
    c.clearRect(0, 0, ancho, alto);
    const paso = 26;
    for (let x = 0; x * paso < ancho + paso; x++) {
      const viva = 0.62 + 0.38 * Math.cos(x / 5.4 - fase * 0.35);
      for (let y = 0; y * paso < alto + paso; y++) {
        const h = Math.cos(y / 2.1 - x / 3.4 + fase) * viva;
        const r = 1 + 7 * Math.max(0, (h + 0.35) / 1.35) ** 1.4;
        c.fillStyle = h > 0.72 ? "#f7bd45" : "#1c6257";
        c.beginPath();
        c.arc(x * paso, y * paso, r, 0, 7);
        c.fill();
      }
    }
    if (t < 1) pedir();
  };
  const pedir = () => { if (!pendiente && scrollY < alto) { pendiente = true; requestAnimationFrame(dibujar); } };
  const medir = () => {
    const d = Math.min(devicePixelRatio, 2);
    ancho = lienzo.clientWidth;
    alto = lienzo.clientHeight;
    lienzo.width = ancho * d;
    lienzo.height = alto * d;
    c.setTransform(d, 0, 0, d, 0, 0);
    pedir();
  };
  new ResizeObserver(medir).observe(lienzo);
  addEventListener("scroll", pedir, { passive: true });
}
