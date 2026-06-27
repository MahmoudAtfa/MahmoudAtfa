const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");
const canvas = document.querySelector("#space");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let scrollProgress = 0;
let activeSectionIndex = 0;

const palettes = [
  { accent: "#35e0c2", accent2: "#7aa8ff", bgA: "rgba(53, 224, 194, 0.13)", bgB: "rgba(122, 168, 255, 0.15)" },
  { accent: "#62e6ff", accent2: "#35e0c2", bgA: "rgba(98, 230, 255, 0.13)", bgB: "rgba(53, 224, 194, 0.13)" },
  { accent: "#a78bfa", accent2: "#35e0c2", bgA: "rgba(167, 139, 250, 0.13)", bgB: "rgba(53, 224, 194, 0.12)" },
  { accent: "#f5bf62", accent2: "#7aa8ff", bgA: "rgba(245, 191, 98, 0.12)", bgB: "rgba(122, 168, 255, 0.13)" },
  { accent: "#35e0c2", accent2: "#f5bf62", bgA: "rgba(53, 224, 194, 0.12)", bgB: "rgba(245, 191, 98, 0.11)" }
];

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      navLinks.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    }
  });
}

function setPalette(index) {
  const palette = palettes[index] || palettes[0];
  document.documentElement.style.setProperty("--accent", palette.accent);
  document.documentElement.style.setProperty("--accent-2", palette.accent2);
  document.documentElement.style.setProperty("--bg-a", palette.bgA);
  document.documentElement.style.setProperty("--bg-b", palette.bgB);
}

function updateScrollState() {
  const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
  scrollProgress = Math.min(window.scrollY / maxScroll, 1);
  document.documentElement.style.setProperty("--scroll-shift", scrollProgress.toFixed(4));
}

window.addEventListener("scroll", updateScrollState, { passive: true });
window.addEventListener("resize", updateScrollState);
updateScrollState();
setPalette(0);

const revealSections = document.querySelectorAll(".reveal-section");
const revealSelectors = [
  ".hero-content",
  ".cloud-system",
  ".signal-strip > div",
  ".section-heading",
  ".work-grid article",
  ".skill-matrix article",
  ".timeline article",
  ".cert-copy",
  ".badge-card",
  ".contact > div",
  "address"
];
const revealItems = document.querySelectorAll(revealSelectors.join(","));

revealItems.forEach((item, index) => {
  item.classList.add("reveal-item");
  item.style.setProperty("--reveal-delay", `${Math.min(index % 4, 3) * 90}ms`);
});

if ("IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        const index = [...revealSections].indexOf(entry.target);
        activeSectionIndex = Math.max(0, Math.min(index, palettes.length - 1));
        setPalette(activeSectionIndex);
      }
    }
  }, { threshold: 0.32 });

  const itemObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
      } else {
        entry.target.classList.remove("is-visible");
      }
    }
  }, { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });

  revealSections.forEach((section) => sectionObserver.observe(section));
  revealItems.forEach((item) => itemObserver.observe(item));
} else {
  revealSections.forEach((section) => section.classList.add("is-visible"));
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

async function startScene() {
  if (!canvas || reducedMotion) {
    return;
  }

  try {
    const three = await import("https://unpkg.com/three@0.165.0/build/three.module.js");
    startThreeScene(three);
  } catch {
    startCanvasFallback();
  }
}

function makeDotTexture(THREE) {
  const size = 96;
  const dot = document.createElement("canvas");
  dot.width = size;
  dot.height = size;
  const ctx = dot.getContext("2d");
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.36, "rgba(255,255,255,0.68)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(dot);
  texture.needsUpdate = true;
  return texture;
}

function startThreeScene(THREE) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 1200);
  camera.position.z = 220;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const particles = 980;
  const positions = new Float32Array(particles * 3);
  const colors = new Float32Array(particles * 3);
  const seeds = [];

  for (let i = 0; i < particles; i += 1) {
    const layer = i % 5;
    const radius = 70 + layer * 38 + Math.random() * 230;
    const angle = Math.random() * Math.PI * 2;
    seeds.push({ radius, angle, layer, speed: 0.18 + Math.random() * 0.42, lift: Math.random() * Math.PI * 2 });
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: 5.4,
    map: makeDotTexture(THREE),
    transparent: true,
    opacity: 0.58,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const field = new THREE.Points(geometry, material);
  scene.add(field);

  const colorA = new THREE.Color();
  const colorB = new THREE.Color();
  const colorC = new THREE.Color("#ffffff");

  function updateGeometry(time) {
    const palette = palettes[activeSectionIndex] || palettes[0];
    colorA.set(palette.accent);
    colorB.set(palette.accent2);
    const formation = activeSectionIndex / Math.max(palettes.length - 1, 1);

    for (let i = 0; i < particles; i += 1) {
      const seed = seeds[i];
      const i3 = i * 3;
      const t = time * 0.00012 * seed.speed;
      const angle = seed.angle + t + scrollProgress * Math.PI * (0.8 + seed.layer * 0.08);
      const wave = Math.sin(time * 0.00045 + seed.lift + scrollProgress * 4);
      const flatten = 0.48 + formation * 0.28;
      const radius = seed.radius * (0.82 + Math.sin(seed.lift + scrollProgress * 3) * 0.05);

      positions[i3] = Math.cos(angle) * radius;
      positions[i3 + 1] = Math.sin(angle) * radius * flatten + wave * (14 + seed.layer * 4);
      positions[i3 + 2] = Math.sin(angle * 1.7 + seed.lift) * (120 + formation * 120);

      const mixed = colorA.clone().lerp(seed.layer === 3 ? colorC : colorB, (seed.layer / 5) * 0.72);
      colors[i3] = mixed.r;
      colors[i3 + 1] = mixed.g;
      colors[i3 + 2] = mixed.b;
    }

    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
  }

  const resize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };

  window.addEventListener("resize", resize);

  const animate = (time) => {
    updateGeometry(time);
    const stageTurn = scrollProgress * Math.PI * 0.9;
    field.rotation.y = stageTurn * 0.44 + Math.sin(time * 0.00014) * 0.12;
    field.rotation.x = Math.sin(time * 0.00018) * 0.14 + scrollProgress * 0.24;
    field.rotation.z = stageTurn * 0.2;
    camera.position.z = 225 - scrollProgress * 52;
    camera.position.x = Math.sin(stageTurn) * 18;
    material.size = 4.6 + scrollProgress * 1.4;
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  };

  animate(0);
}

function startCanvasFallback() {
  const context = canvas.getContext("2d");
  const points = [];
  const count = 110;
  let width = 0;
  let height = 0;

  function resize() {
    width = canvas.width = window.innerWidth * window.devicePixelRatio;
    height = canvas.height = window.innerHeight * window.devicePixelRatio;
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
  }

  resize();
  window.addEventListener("resize", resize);

  for (let i = 0; i < count; i += 1) {
    points.push({
      x: Math.random() * width,
      y: Math.random() * height,
      z: Math.random() * 1 + 0.4,
      vx: (Math.random() - 0.5) * 0.34,
      vy: (Math.random() - 0.5) * 0.34
    });
  }

  function animate() {
    const palette = palettes[activeSectionIndex] || palettes[0];
    context.clearRect(0, 0, width, height);
    context.fillStyle = palette.bgA.replace("0.13", "0.55").replace("0.12", "0.55");

    for (const point of points) {
      point.x += point.vx * point.z * (1 + scrollProgress);
      point.y += point.vy * point.z * (1 + scrollProgress * 0.5);
      if (point.x < 0 || point.x > width) point.vx *= -1;
      if (point.y < 0 || point.y > height) point.vy *= -1;
      context.beginPath();
      context.arc(point.x, point.y, (1.4 + scrollProgress) * point.z, 0, Math.PI * 2);
      context.fill();
    }

    context.strokeStyle = "rgba(122, 168, 255, 0.08)";
    for (let i = 0; i < points.length; i += 1) {
      for (let j = i + 1; j < points.length; j += 1) {
        const dx = points[i].x - points[j].x;
        const dy = points[i].y - points[j].y;
        const distance = Math.hypot(dx, dy);
        if (distance < 145) {
          context.globalAlpha = 1 - distance / 145;
          context.beginPath();
          context.moveTo(points[i].x, points[i].y);
          context.lineTo(points[j].x, points[j].y);
          context.stroke();
        }
      }
    }
    context.globalAlpha = 1;
    requestAnimationFrame(animate);
  }

  animate();
}

startScene();
