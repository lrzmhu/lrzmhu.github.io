/* ==========================================================================
   Portfolio de Lorenzo Mahieu — script commun à toutes les pages.
   JavaScript « vanilla » : aucune bibliothèque requise en dehors de Bootstrap
   (chargé via CDN pour le menu hamburger et le menu déroulant).

   Fonctions :
   1. Navigation : page active, ombre au défilement, fermeture du menu mobile
   2. Apparition des éléments au défilement
   3. Halo lumineux qui suit la souris sur les cartes
   4. Arrière-plan « réseau » animé de l'accueil (canvas)
   5. Bouton d'impression du CV
   6. Bouton « Copier » des extraits de code
   7. Filtre des projets + message lorsqu'aucun projet n'est renseigné
   8. Bouton retour en haut + année du pied de page
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1. Navigation ---------- */
  function initNavigation() {
    var nav = document.querySelector(".site-nav");
    if (!nav) return;

    // Indique la page courante si l'attribut aria-current est absent.
    var current = window.location.pathname.split("/").pop() || "index.html";
    var pageGroup = document.body.getAttribute("data-page-group");
    nav.querySelectorAll(".nav-link[href]").forEach(function (link) {
      var target = link.getAttribute("href").split("#")[0];
      if (target === current || (pageGroup && link.dataset.group === pageGroup)) {
        link.classList.add("active");
      }
    });

    // Ombre et fond plus opaque après défilement.
    var onScroll = function () {
      nav.classList.toggle("is-scrolled", window.scrollY > 10);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // Ferme le menu mobile après un clic sur un lien (hors menu déroulant).
    var collapseEl = nav.querySelector(".navbar-collapse");
    nav.querySelectorAll(".navbar-collapse a:not(.dropdown-toggle)").forEach(function (link) {
      link.addEventListener("click", function () {
        if (collapseEl.classList.contains("show") && window.bootstrap) {
          window.bootstrap.Collapse.getOrCreateInstance(collapseEl).hide();
        }
      });
    });
  }

  /* ---------- 2. Apparition au défilement ---------- */
  function initReveal() {
    var items = document.querySelectorAll(".reveal");
    if (!items.length) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    items.forEach(function (el) { observer.observe(el); });
  }

  /* ---------- 3. Halo lumineux sur les cartes ---------- */
  function initCardGlow() {
    if (!window.matchMedia("(hover: hover)").matches) return;
    document.querySelectorAll(".card-tech").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", (e.clientX - rect.left) + "px");
        card.style.setProperty("--my", (e.clientY - rect.top) + "px");
      });
    });
  }

  /* ---------- 4. Arrière-plan « réseau » (nœuds reliés entre eux) ---------- */
  function initNetworkCanvas() {
    var canvas = document.getElementById("net-canvas");
    if (!canvas || !canvas.getContext) return;

    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var nodes = [];
    var width = 0;
    var height = 0;
    var rafId = null;
    var running = true;
    var maxDist = 140;

    function resize() {
      var rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Nombre de nœuds proportionnel à la surface (limité pour rester léger).
      var count = Math.min(70, Math.round((width * height) / 18000));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          r: Math.random() * 1.6 + 0.8
        });
      }
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);

      for (var i = 0; i < nodes.length; i++) {
        var a = nodes[i];
        for (var j = i + 1; j < nodes.length; j++) {
          var b = nodes[j];
          var dx = a.x - b.x;
          var dy = a.y - b.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < maxDist) {
            ctx.strokeStyle = "rgba(47, 140, 255," + (0.22 * (1 - dist / maxDist)) + ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      nodes.forEach(function (n) {
        ctx.fillStyle = "rgba(120, 190, 255, 0.85)";
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function step() {
      nodes.forEach(function (n) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > width) n.vx *= -1;
        if (n.y < 0 || n.y > height) n.vy *= -1;
      });
      draw();
      if (running) rafId = window.requestAnimationFrame(step);
    }

    resize();
    if (reduceMotion) {
      draw(); // image fixe, sans animation
    } else {
      step();
      // Met l'animation en pause quand l'onglet ou l'en-tête n'est pas visible.
      document.addEventListener("visibilitychange", function () {
        running = !document.hidden;
        if (running) step(); else window.cancelAnimationFrame(rafId);
      });
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          var visible = entries[0].isIntersecting;
          if (visible && !running) { running = true; step(); }
          if (!visible) { running = false; window.cancelAnimationFrame(rafId); }
        }).observe(canvas);
      }
    }

    var resizeTimer;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        resize();
        if (reduceMotion) draw();
      }, 200);
    });
  }

  /* ---------- 5. Impression du CV ---------- */
  function initPrint() {
    document.querySelectorAll("[data-print]").forEach(function (btn) {
      btn.addEventListener("click", function () { window.print(); });
    });
  }

  /* ---------- 6. Copie des extraits de code ---------- */
  function initCopyButtons() {
    document.querySelectorAll(".code-block").forEach(function (block) {
      var btn = block.querySelector(".btn-copy");
      var pre = block.querySelector("pre");
      if (!btn || !pre) return;
      if (!navigator.clipboard) { btn.hidden = true; return; }

      btn.addEventListener("click", function () {
        navigator.clipboard.writeText(pre.innerText).then(function () {
          var label = btn.textContent;
          btn.textContent = "Copié !";
          window.setTimeout(function () { btn.textContent = label; }, 1500);
        });
      });
    });
  }

  /* ---------- 7. Filtre des projets ---------- */
  function initProjectFilter() {
    var grid = document.getElementById("projects-grid");
    var empty = document.getElementById("projects-empty");
    var buttons = document.querySelectorAll(".filter-btn");
    if (!grid || !empty) return;

    var emptyText = empty.querySelector("[data-empty-text]");
    var defaultText = emptyText ? emptyText.textContent : "";

    function apply(filter) {
      var cards = grid.querySelectorAll("[data-category]");
      var visibleCount = 0;
      cards.forEach(function (card) {
        // Une carte peut appartenir à plusieurs catégories, séparées par des espaces.
        var match = filter === "all" || card.dataset.category.split(" ").indexOf(filter) !== -1;
        card.hidden = !match;
        if (match) visibleCount++;
      });

      grid.hidden = visibleCount === 0;
      empty.hidden = visibleCount > 0;

      // Message adapté lorsqu'une catégorie est vide alors que d'autres projets existent.
      if (emptyText) {
        emptyText.textContent = (filter !== "all" && cards.length > 0)
          ? "Aucun projet n'est encore publié dans cette catégorie. Revenez bientôt !"
          : defaultText;
      }
    }

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        buttons.forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
        btn.setAttribute("aria-pressed", "true");
        apply(btn.dataset.filter);
      });
    });

    apply("all");
  }

  /* ---------- 8. Retour en haut + année ---------- */
  function initBackToTop() {
    var btn = document.querySelector(".back-to-top");
    if (!btn) return;
    var onScroll = function () {
      btn.classList.toggle("is-visible", window.scrollY > 600);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  function initYear() {
    document.querySelectorAll("[data-year]").forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });
  }

  /* ---------- Lancement ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    initNavigation();
    initReveal();
    initCardGlow();
    initNetworkCanvas();
    initPrint();
    initCopyButtons();
    initProjectFilter();
    initBackToTop();
    initYear();
  });

  // Active les styles dépendant de JavaScript (apparitions, etc.).
  root.classList.add("js");
})();
