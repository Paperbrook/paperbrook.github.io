// Los elementos que se pueden tocar de la portada. Sin este fichero se ve todo el contenido, sin los controles.
// Al cambiar este fichero, sube también el «?v=» con que lo enlazan las páginas: si no, el navegador puede unir el HTML nuevo con la copia antigua que guarda.
"use strict";
document.documentElement.classList.remove("sin-guion");
const quieto = matchMedia("(prefers-reduced-motion: reduce)");

// Traducción. Se muestra sola una vez, cuando el artículo está a la vista; después manda quien lee.
{
  const escena = document.querySelector(".faro");
  const carta = escena.querySelector(".carta");
  const haz = carta.querySelector(".haz");
  const opciones = [...escena.querySelectorAll(".idiomas input")];
  const [original, principal] = opciones;
  let tocada = false;
  let barridos = [];
  let actual = carta.querySelector(".original");
  // El navegador puede recordar otra opción al volver a la página.
  original.checked = true;
  actual.classList.add("encima");

  const poner = opcion => {
    const siguiente = carta.querySelector(`article[lang="${opcion.value}"]`);
    if (siguiente === actual) return;
    opcion.checked = true;
    barridos.forEach(barrido => barrido.cancel());
    carta.querySelectorAll("article").forEach(articulo => articulo.classList.remove("encima", "debajo"));
    actual.classList.add("debajo");
    siguiente.classList.add("encima");
    const anterior = actual;
    actual = siguiente;
    if (quieto.matches) return anterior.classList.remove("debajo");
    const ritmo = { duration: 1100, easing: "cubic-bezier(0.6, 0, 0.2, 1)" };
    const texto = siguiente.animate({ clipPath: ["inset(0 100% 0 0)", "inset(0)"] }, ritmo);
    barridos = [texto, haz.animate({ left: ["0", "calc(100% + 9rem)"] }, ritmo)];
    texto.onfinish = () => anterior.classList.remove("debajo");
  };
  opciones.forEach(opcion => opcion.addEventListener("change", () => { tocada = true; poner(opcion); }));
  // La T solo actúa dentro de la escena, para no estorbar a quien maneja el navegador con la voz.
  escena.tabIndex = -1;
  escena.style.outline = "none";
  escena.addEventListener("keydown", e => {
    if (e.key.toLowerCase() !== "t" || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    tocada = true;
    poner(original.checked ? principal : original);
  });
  if (!quieto.matches) {
    const vigia = new IntersectionObserver(([entrada]) => {
      if (!entrada.isIntersecting) return;
      vigia.disconnect();
      setTimeout(() => { if (!tocada && !escena.contains(document.activeElement)) poner(principal); }, 1600);
    }, { threshold: 0.6 });
    vigia.observe(carta.querySelector("h3"));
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
    control.setAttribute("aria-valuetext", `${p} ${control.dataset.valor}`);
  };
  control.addEventListener("input", mover);
  mover();
}

// Tamaño del texto: los cinco de la aplicación, ampliados para que se vea la diferencia.
{
  const control = document.querySelector(".tamano input");
  const nombres = control.dataset.nombres.split(",");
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

// Marea de puntos: cada columna es un día y cada fila, una hora. Sube deprisa al abrir la página y después sigue despacio,
// sin parar, mientras se ve. Se detiene con el botón, y no se mueve si el sistema pide menos movimiento.
{
  const lienzo = document.querySelector(".apertura canvas");
  const boton = document.querySelector(".pausa");
  const c = lienzo.getContext("2d");
  const PASO = 26;
  const VUELTA = 2 * Math.PI;
  let ancho = 0, alto = 0, pendiente = false, parada = false;
  let tiempo = 0; // Segundos de movimiento, sin contar las pausas.
  let anterior = null, pintada = 0, altura = -1;
  const seMueve = () => !parada && !quieto.matches;

  const dibujar = ahora => {
    pendiente = false;
    // Pasada la entrada bastan 30 fotogramas por segundo, salvo al desplazar la página.
    if (seMueve() && tiempo > 4.5 && scrollY === altura && ahora - pintada < 30) return pedir();
    pintada = ahora;
    altura = scrollY;
    // Tras una pausa o al volver a la pestaña, sigue donde estaba.
    if (seMueve() && anterior !== null) tiempo += Math.min(0.1, (ahora - anterior) / 1000);
    anterior = seMueve() ? ahora : null;
    const entrada = quieto.matches ? 1 : 1 - (1 - Math.min(1, tiempo / 4.5)) ** 3;
    const fase = entrada * 3 + tiempo * 0.45 + (quieto.matches ? 0 : scrollY / 420);
    c.clearRect(0, 0, ancho, alto);
    const bajas = new Path2D();
    const altas = new Path2D();
    // Solo las filas que se ven, y algunas más por si la página se desplaza antes de volver a dibujar.
    const primera = Math.max(0, Math.floor((scrollY - 300) / PASO));
    const ultima = Math.min(alto + PASO, scrollY + innerHeight + 300) / PASO;
    for (let x = 0; x * PASO < ancho + PASO; x++) {
      const viva = 0.62 + 0.38 * Math.cos(x / 5.4 - fase * 0.35);
      for (let y = primera; y < ultima; y++) {
        const h = Math.cos(y / 2.1 - x / 3.4 + fase) * viva;
        const r = 1 + 7 * Math.max(0, (h + 0.35) / 1.35) ** 1.4;
        const trama = h > 0.72 ? altas : bajas;
        trama.moveTo(x * PASO + r, y * PASO);
        trama.arc(x * PASO, y * PASO, r, 0, VUELTA);
      }
    }
    c.fillStyle = "#1c6257";
    c.fill(bajas);
    c.fillStyle = "#f7bd45";
    c.fill(altas);
    if (seMueve()) pedir();
  };
  const pedir = () => {
    if (pendiente) return;
    if (scrollY >= alto) { anterior = null; return; }
    pendiente = true;
    requestAnimationFrame(dibujar);
  };
  const medir = () => {
    const d = Math.min(devicePixelRatio, 2);
    ancho = lienzo.clientWidth;
    alto = lienzo.clientHeight;
    lienzo.width = ancho * d;
    lienzo.height = alto * d;
    c.setTransform(d, 0, 0, d, 0, 0);
    altura = -1;
    pedir();
  };
  const etiquetas = [boton.getAttribute("aria-label"), boton.dataset.seguir];
  boton.addEventListener("click", () => {
    parada = !parada;
    boton.classList.toggle("parada", parada);
    boton.setAttribute("aria-label", etiquetas[Number(parada)]);
    pedir();
  });
  addEventListener("resize", pedir);
  quieto.addEventListener("change", pedir);
  new ResizeObserver(medir).observe(lienzo);
  addEventListener("scroll", pedir, { passive: true });
}
