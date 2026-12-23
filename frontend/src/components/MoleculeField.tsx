import React, { useEffect, useRef } from 'react';

/** Drifting nodes that bond when close, and reach for the pointer. Decorative.
 *  It stops drawing while off screen, and holds still under reduced motion. */
const MoleculeField: React.FC<{ rgb?: string; className?: string }> = ({ rgb = '59,110,168', className = '' }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !host || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let nodes: { x: number; y: number; vx: number; vy: number; r: number }[] = [];
    let frame = 0;
    let visible = true;
    const pointer = { x: -999, y: -999 };

    const bond = (ax: number, ay: number, bx: number, by: number, reach: number, strength: number) => {
      const gap = Math.hypot(ax - bx, ay - by);
      if (gap >= reach) return;
      ctx.strokeStyle = `rgba(${rgb},${(1 - gap / reach) * strength})`;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      nodes.forEach((node, index) => {
        if (!still) {
          node.x += node.vx;
          node.y += node.vy;
          if (node.x < 0 || node.x > width) node.vx *= -1;
          if (node.y < 0 || node.y > height) node.vy *= -1;
        }
        for (let other = index + 1; other < nodes.length; other += 1) bond(node.x, node.y, nodes[other].x, nodes[other].y, 115, 0.35);
        bond(node.x, node.y, pointer.x, pointer.y, 180, 0.7);
        ctx.fillStyle = `rgba(${rgb},0.65)`;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
        ctx.fill();
      });
    };
    const loop = () => {
      draw();
      frame = visible && !still ? requestAnimationFrame(loop) : 0;
    };

    const resize = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(70, Math.round((width * height) / 11000));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: 1.2 + Math.random() * 1.8,
      }));
      draw();
    };

    const move = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
    };
    const leave = () => { pointer.x = -999; pointer.y = -999; };

    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) loop();
    });
    seen.observe(canvas);
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      seen.disconnect();
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerleave', leave);
    };
  }, [rgb]);

  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
};

export default MoleculeField;
