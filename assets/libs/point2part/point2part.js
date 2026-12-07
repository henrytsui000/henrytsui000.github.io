// Upgrades the Point2Part thumbnail to an interactive 3D room.
// The animated webp stays in place until the 3D version is ready, and for good if it cannot run.
(function () {
  const me = document.currentScript.dataset;
  function init() {
    const img = document.querySelector('.publications img[src*="point2part.webp"]');
    if (!img) return;
    const probe = document.createElement("canvas").getContext("webgl2");
    if (!probe) return;
    probe.getExtension("WEBGL_lose_context")?.loseContext();

    const thumb = img.closest("figure") || img.parentElement;
    thumb.classList.add("p2p-thumb");
    thumb.tabIndex = 0;
    thumb.setAttribute("role", "button");
    thumb.setAttribute("aria-label", "Open the interactive Point2Part 3D room");
    const badge = document.createElement("span");
    badge.className = "p2p-badge";
    badge.textContent = "3D";
    thumb.appendChild(badge);

    let viewer, loading, dialog, stage;
    let visible = false;
    const live = matchMedia("(hover: hover) and (pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches && !navigator.connection?.saveData;

    const load = () =>
      (loading ||= import(me.viewer)
        .then((m) => m.createViewer({ model: me.model, draco: me.draco }))
        .then((v) => {
          viewer = v;
          v.onOpen = open;
          return v;
        }));
    const sync = () => viewer && viewer.run(!document.hidden && (dialog?.open || (live && visible)));
    const toThumb = () => {
      if (live) {
        viewer.mount(thumb, false);
        thumb.classList.add("p2p-live");
      } else viewer.unmount();
      sync();
    };

    function build() {
      dialog = document.createElement("dialog");
      dialog.className = "p2p-dialog";
      dialog.setAttribute("aria-label", "Point2Part interactive 3D room");
      dialog.innerHTML =
        '<div class="p2p-stage"><p class="p2p-status">Loading…</p></div><button type="button" class="p2p-close" aria-label="Close">×</button><p class="p2p-hint"></p>';
      dialog.querySelector(".p2p-hint").textContent = matchMedia("(pointer: coarse)").matches
        ? "Drag to look · pinch to zoom · tap a part"
        : "Drag to look · scroll to zoom · WASD to move · click a part";
      stage = dialog.querySelector(".p2p-stage");
      dialog.querySelector(".p2p-close").addEventListener("click", () => dialog.close());
      dialog.addEventListener("click", (e) => e.target === dialog && dialog.close());
      dialog.addEventListener("close", () => {
        document.documentElement.style.overflow = "";
        if (viewer) toThumb();
      });
      document.body.appendChild(dialog);
    }
    async function open() {
      if (!dialog) build();
      if (dialog.open) return;
      dialog.showModal();
      document.documentElement.style.overflow = "hidden";
      try {
        await load();
        if (!dialog.open) return;
        stage.querySelector(".p2p-status")?.remove();
        viewer.mount(stage, true);
        sync();
      } catch (err) {
        console.warn("Point2Part 3D:", err);
        stage.querySelector(".p2p-status").textContent = "The 3D view could not be loaded.";
      }
    }

    // capture: otherwise the theme's image zoom opens as well
    thumb.addEventListener(
      "click",
      (e) => {
        if (viewer && e.target === viewer.canvas) return; // the viewer tells a click from a drag
        e.preventDefault();
        e.stopPropagation();
        open();
      },
      true,
    );
    thumb.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open();
      }
    });
    document.addEventListener("visibilitychange", sync);
    if (live)
      new IntersectionObserver((es) => {
        visible = es[es.length - 1].isIntersecting;
        if (visible && !viewer)
          load()
            .then(() => dialog?.open || toThumb())
            .catch((err) => console.warn("Point2Part 3D:", err));
        sync();
      }).observe(thumb);
  }
  if (document.readyState === "complete") init();
  else window.addEventListener("load", init);
})();
