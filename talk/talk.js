// Interview talk: reveal.js setup, per-lab "fit" slide, live Point2Part 3D demo.

// ── Per-lab fit slide: open the deck with ?lab=<key> ─────────────────────────
// Add one entry per interview. `people` rows are [name, one line on the connection].
const FIT = {
  cmu: {
    place: "RI",
    intro: "Two years in Smith Hall shaped both my interests and how I do research.",
    people: [
      ["Kris Kitani", "Continue our collaboration on structured, physically grounded 3D (Point2Part, SNAP3D)"],
      ["Deva Ramanan", "Shaped my research taste: finding fundamental yet overlooked questions (Auditing VideoQA)"],
      ["Jun-Yan Zhu", "Controllable visual generation"],
      ["László Jeni", "Human-centered visual modeling"],
      ["Fernando De la Torre", "Generative models and data-centric vision"],
    ],
  },
};

function renderFit() {
  const key = new URLSearchParams(location.search).get("lab") || "cmu";
  const fit = FIT[key] || FIT.cmu;
  document.querySelector('[data-fit="place"]').textContent = fit.place;
  const body = document.querySelector("[data-fit-body]");
  body.innerHTML = `<p>${fit.intro}</p><div class="people">${fit.people
    .map(([n, t]) => `<div class="person"><strong>${n}</strong><span>${t}</span></div>`)
    .join("")}</div>`;
}
renderFit();

// ── Live Point2Part room on the demo slide ───────────────────────────────────
let viewer, loading;
const stage = document.getElementById("p2p-stage");
const webgl = !!document.createElement("canvas").getContext("webgl2");

function loadViewer() {
  if (!webgl) return Promise.reject(new Error("no WebGL2"));
  return (loading ||= import("/assets/libs/point2part/point2part_viewer.min.js")
    .then((m) => m.createViewer({ model: "/assets/models/point2part_room.glb", draco: "/assets/libs/draco/" }))
    .then((v) => {
      viewer = v;
      v.mount(stage, true);
      stage.classList.add("live");
      return v;
    }));
}

function onSlide(slide) {
  const demo = slide.dataset.demo === "p2p";
  if (demo) loadViewer().then((v) => v.run(true)).catch((e) => console.warn("3D demo:", e));
  else viewer?.run(false);
}

// ── reveal.js ────────────────────────────────────────────────────────────────
Reveal.initialize({
  width: 1280,
  height: 720,
  margin: 0.02,
  center: false,
  hash: true,
  slideNumber: "c/t",
  transition: "fade",
  transitionSpeed: "fast",
  controls: false,
  progress: true,
  plugins: [RevealNotes],
  // On the 3D slide, W/A/S/D walk the camera instead of driving the deck (S would open the notes).
  keyboardCondition: (e) => !(Reveal.getCurrentSlide()?.dataset.demo && /^[wasd]$/i.test(e.key)),
  keyboard: {
    84: () => document.body.classList.toggle("show-clock"), // T: elapsed time
  },
}).then(() => {
  onSlide(Reveal.getCurrentSlide());
  // Warm up the 3D model while the first slides are on screen.
  setTimeout(() => loadViewer().catch(() => {}), 1500);
});
Reveal.on("slidechanged", (e) => onSlide(e.currentSlide));

// elapsed time since the first key press
let t0 = null;
addEventListener("keydown", () => (t0 ??= Date.now()), { once: true });
setInterval(() => {
  if (!t0) return;
  const s = Math.floor((Date.now() - t0) / 1000);
  document.querySelector(".clock").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}, 1000);
