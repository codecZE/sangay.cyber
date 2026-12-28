interface NetworkNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
}

export function animateNetwork(canvas: HTMLCanvasElement): () => void {
  const context = canvas.getContext('2d');
  const stage = canvas.parentElement;
  if (!context || !stage) return () => {};

  const listeners = new AbortController();
  const options = { passive: true, signal: listeners.signal };
  const pointer = { x: 0, y: 0, active: false };
  const glowRadius = 155;
  let cursorGlow: { x: number; y: number; gradient: CanvasGradient } | undefined;
  let nodes: NetworkNode[] = [];
  let width = 0;
  let height = 0;
  let left = 0;
  let top = 0;
  let frame = 0;
  let lastDraw = 0;
  let elapsedTime = 0;

  const draw = (seconds: number) => {
    if (!width || !height) return;
    elapsedTime += seconds;
    context.clearRect(0, 0, width, height);
    const linkRange = width < 600 ? 95 : 140;
    const linkRangeSquared = linkRange * linkRange;
    const cursorX = pointer.x - left;
    const cursorY = pointer.y - top;
    context.lineWidth = 0.65;

    if (pointer.active) {
      if (!cursorGlow || cursorGlow.x !== cursorX || cursorGlow.y !== cursorY) {
        const gradient = context.createRadialGradient(cursorX, cursorY, 0, cursorX, cursorY, glowRadius);
        gradient.addColorStop(0, 'rgba(34, 211, 238, 0.13)');
        gradient.addColorStop(1, 'rgba(34, 211, 238, 0)');
        cursorGlow = { x: cursorX, y: cursorY, gradient };
      }
      context.fillStyle = cursorGlow.gradient;
      context.fillRect(cursorX - glowRadius, cursorY - glowRadius, glowRadius * 2, glowRadius * 2);
    }

    for (const node of nodes) {
      node.x = (node.x + node.vx * seconds + width) % width;
      node.y = (node.y + node.vy * seconds + height) % height;
    }

    for (let index = 0; index < nodes.length; index++) {
      const node = nodes[index];
      for (let otherIndex = index + 1; otherIndex < nodes.length; otherIndex++) {
        const other = nodes[otherIndex];
        const dx = node.x - other.x;
        const dy = node.y - other.y;
        const distanceSquared = dx * dx + dy * dy;
        if (distanceSquared >= linkRangeSquared) continue;

        const strength = 1 - Math.sqrt(distanceSquared) / linkRange;
        context.strokeStyle = `rgba(56, 189, 248, ${0.38 * strength})`;
        context.beginPath();
        context.moveTo(node.x, node.y);
        context.lineTo(other.x, other.y);
        context.stroke();

        // Light travels along a stable subset of nearby links.
        if ((index * 13 + otherIndex * 7) % 5 === 0) {
          const progress = (elapsedTime * 0.48 + node.phase + other.phase) % 1;
          const x = node.x + (other.x - node.x) * progress;
          const y = node.y + (other.y - node.y) * progress;
          const brightness = (0.22 + 0.78 * strength) * Math.sin(progress * Math.PI);
          context.fillStyle = `rgba(94, 234, 212, ${brightness})`;
          context.beginPath();
          context.arc(x, y, 1.25, 0, 2 * Math.PI);
          context.fill();
        }
      }

      const distanceToPointer = pointer.active ? Math.hypot(node.x - cursorX, node.y - cursorY) : Infinity;
      const proximity = Math.max(0, 1 - distanceToPointer / 140);
      if (proximity > 0) {
        context.strokeStyle = `rgba(52, 211, 153, ${proximity * 0.5})`;
        context.beginPath();
        context.moveTo(node.x, node.y);
        context.lineTo(cursorX, cursorY);
        context.stroke();
      }

      const pulse = 0.52 + Math.sin(elapsedTime * 1.7 + node.phase * 2 * Math.PI) * 0.14;
      context.fillStyle = `rgba(103, 232, 249, ${Math.min(1, pulse + proximity * 0.45)})`;
      context.beginPath();
      context.arc(node.x, node.y, node.radius + proximity * 0.55, 0, 2 * Math.PI);
      context.fill();
    }
  };

  const resize = () => {
    // The fixed stage is sized by CSS, independently of the canvas bitmap.
    // Angular can start before its asynchronously loaded stylesheet applies.
    if (getComputedStyle(stage).position !== 'fixed') return;
    const bounds = stage.getBoundingClientRect();
    if (bounds.width < 1 || bounds.height < 1) return;

    left = bounds.left;
    top = bounds.top;
    const ratio = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);
    const pixelWidth = Math.round(bounds.width * ratio);
    const pixelHeight = Math.round(bounds.height * ratio);
    if (width === bounds.width && height === bounds.height && canvas.width === pixelWidth && canvas.height === pixelHeight) return;

    width = bounds.width;
    height = bounds.height;
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
    context.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    cursorGlow = undefined;

    const count = Math.min(64, Math.max(22, Math.round(width * height / 17_000)));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 46,
      vy: (Math.random() - 0.5) * 46,
      radius: 0.7 + Math.random() * 0.95,
      phase: Math.random(),
    }));
    draw(0);
  };

  const tick = (time: number) => {
    const elapsed = time - lastDraw;
    // Cap drawing at 30 fps and avoid a large jump after a stalled frame.
    if (elapsed >= 1000 / 30) {
      draw(lastDraw ? Math.min(elapsed / 1000, 0.08) : 0);
      lastDraw = time;
    }
    frame = requestAnimationFrame(tick);
  };

  const syncVisibility = () => {
    cancelAnimationFrame(frame);
    lastDraw = 0;
    pointer.active = false;
    if (!document.hidden) frame = requestAnimationFrame(tick);
  };

  const stageObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : undefined;
  stageObserver?.observe(stage);
  window.addEventListener('resize', resize, options);
  window.addEventListener('load', resize, { once: true, signal: listeners.signal });
  window.addEventListener('pointermove', (event) => {
    pointer.active = event.pointerType === 'mouse' || event.pointerType === 'pen';
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  }, options);
  document.documentElement.addEventListener('pointerleave', () => { pointer.active = false; }, options);
  document.addEventListener('visibilitychange', syncVisibility, options);
  resize();
  syncVisibility();

  return () => {
    stageObserver?.disconnect();
    listeners.abort();
    cancelAnimationFrame(frame);
    context.clearRect(0, 0, width, height);
  };
}
