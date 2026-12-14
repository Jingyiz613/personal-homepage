// Canvas adaptation of the supplied Pixel Card reveal for the static homepage.
document.querySelectorAll('.portfolio-card').forEach(card => {
  const canvas = document.createElement('canvas');
  canvas.className = 'portfolio-pixels';
  canvas.setAttribute('aria-hidden', 'true');
  card.prepend(canvas);
  const context = canvas.getContext('2d');
  if (!context) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const palette = ['#ffda9c', '#c8b6ed', '#9eb8a3'];
  let pixels = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let lastTime = 0;
  let presence = 0;
  let hovering = false;
  let touching = false;
  let visible = true;
  let originX = 0;
  let originY = 0;

  function active() {
    return hovering || touching || card.contains(document.activeElement);
  }

  function draw(time) {
    frame = 0;
    const elapsed = Math.min((time - (lastTime || time)) / 1000, .05);
    lastTime = time;
    const target = active() ? 1 : 0;
    presence = reduceMotion.matches ? target
      : Math.max(0, Math.min(1, presence + (target ? elapsed * 2.8 : -elapsed * 2)));
    context.clearRect(0, 0, width, height);
    for (const pixel of pixels) {
      const distance = Math.hypot(pixel.x - originX, pixel.y - originY);
      const reveal = reduceMotion.matches ? presence
        : Math.max(0, Math.min(1, presence * 1.5 - distance / Math.hypot(width, height)));
      const shimmer = reduceMotion.matches ? .7 : .65 + Math.sin(time * .0018 + pixel.phase) * .35;
      const size = (1.5 + shimmer * 2) * reveal;
      // Keep the pixels strongest near the card edges so copy stays easy to read.
      const edgeDistance = Math.min(pixel.x, width - pixel.x, pixel.y, height - pixel.y);
      const edgeStrength = .12 + .88 * Math.pow(Math.max(0, 1 - edgeDistance / 64), 2);
      context.globalAlpha = reveal * (.22 + shimmer * .26) * edgeStrength;
      context.fillStyle = pixel.color;
      context.fillRect(pixel.x - size / 2, pixel.y - size / 2, size, size);
    }
    context.globalAlpha = 1;
    if (visible && !document.hidden && !reduceMotion.matches && (target || presence > 0)) {
      frame = requestAnimationFrame(draw);
    }
  }

  function wake() {
    if (frame || !visible || document.hidden) return;
    lastTime = 0;
    frame = requestAnimationFrame(draw);
  }

  function resize() {
    const rect = card.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    originX = width / 2;
    originY = height / 2;
    pixels = [];
    for (let x = 6; x < width; x += 12) {
      for (let y = 6; y < height; y += 12) {
        pixels.push({ x, y, phase: Math.random() * Math.PI * 2,
          color: palette[Math.floor(Math.random() * palette.length)] });
      }
    }
    wake();
  }

  card.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    hovering = true;
    const rect = card.getBoundingClientRect();
    originX = event.clientX - rect.left;
    originY = event.clientY - rect.top;
    wake();
  });
  card.addEventListener('pointerleave', () => { hovering = false; wake(); });
  card.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') return;
    touching = true;
    wake();
  });
  function releaseTouch() {
    touching = false;
    wake();
  }
  window.addEventListener('pointerup', releaseTouch);
  window.addEventListener('pointercancel', releaseTouch);
  card.addEventListener('focusin', wake);
  card.addEventListener('focusout', () => requestAnimationFrame(wake));
  document.addEventListener('visibilitychange', wake);
  reduceMotion.addEventListener('change', wake);
  new ResizeObserver(resize).observe(card);
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible) wake();
  }).observe(card);
});
