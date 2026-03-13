(() => {
  document.addEventListener("selectstart", (e) => {
    e.preventDefault();
  }, true);

  document.addEventListener("copy", (e) => {
    e.preventDefault();
  }, true);

  document.addEventListener("cut", (e) => {
    e.preventDefault();
  }, true);

  document.addEventListener("dragstart", (e) => {
    e.preventDefault();
  }, true);

  document.querySelectorAll(".badge").forEach((badge) => {
    const dot = badge.querySelector(".badge-dot");
    if (!dot) return;

    let active = false;
    let currentX = 0;
    let currentY = 0;
    let targetX = 0;
    let targetY = 0;

    const scale = 1.15;
    const radius = 20;
    const padding = 2;
    const smooth = 0.18;

    dot.addEventListener("mouseenter", () => {
      active = true;
    });

    badge.addEventListener("mouseleave", () => {
      active = false;
      targetX = 0;
      targetY = 0;
    });

    badge.addEventListener("mousemove", (e) => {
      if (!active) return;

      const rect = badge.getBoundingClientRect();
      const halfBadge = rect.width / 2;
      const halfDot = (dot.offsetWidth * scale) / 2;
      const max = halfBadge - halfDot - padding;

      const mx = e.clientX - (rect.left + halfBadge);
      const my = e.clientY - (rect.top + halfBadge);

      let vx = currentX - mx;
      let vy = currentY - my;
      const dist = Math.hypot(vx, vy) || 0.001;

      if (dist > radius) {
        targetX = 0;
        targetY = 0;
        return;
      }

      vx /= dist;
      vy /= dist;

      const force = (1 - dist / radius) * max;
      targetX = vx * force;
      targetY = vy * force;
    });

    const animate = () => {
      currentX += (targetX - currentX) * smooth;
      currentY += (targetY - currentY) * smooth;

      dot.style.transform =
        `translate(calc(-50% + ${currentX}px), calc(-50% + ${currentY}px)) scale(${active ? scale : 1})`;

      requestAnimationFrame(animate);
    };

    animate();
  });
})();