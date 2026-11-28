(function () {
  const ElMerka = window.ElMerka;

  ElMerka.money = function (n) {
    const cents = Math.round(Number(n) * 100) / 100;
    return "$" + cents.toFixed(2);
  };

  ElMerka.escape = function (value) {
    return String(value == null ? "" : value).replace(/[&<>"]/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch];
    });
  };

  ElMerka.categoryName = function (id) {
    const found = ElMerka.categories.find(function (item) {
      return item.id === id;
    });
    return found ? found.name : "Artículo";
  };

  ElMerka.categoryShort = function (id) {
    const found = ElMerka.categories.find(function (item) {
      return item.id === id;
    });
    return found ? found.short : "Artículo";
  };

  ElMerka.conditionLabel = function (value) {
    return value === "nuevo" ? "Nuevo" : "Usado";
  };

  ElMerka.modalityLabel = function (value) {
    return value === "subasta" ? "Subasta" : "Compra ya";
  };

  ElMerka.priceLabel = function (item) {
    if (item.modality === "subasta") return "Puja " + ElMerka.money(item.bid || 0);
    return ElMerka.money(item.price || 0);
  };

  ElMerka.stars = function (rating) {
    const full = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
    return "★".repeat(full) + "☆".repeat(5 - full);
  };

  ElMerka.initials = function (name) {
    const parts = String(name || "")
      .split(/\s+/)
      .filter(function (part) {
        return /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(part.charAt(0));
      });
    const first = parts[0] ? parts[0].charAt(0) : "E";
    const second = parts[1] ? parts[1].charAt(0) : "";
    return (first + second).toUpperCase();
  };

  ElMerka.media = function (item, alt) {
    if (item.image) {
      return '<img src="' + item.image + '" alt="' + ElMerka.escape(alt || "") + '">';
    }
    return (
      '<div class="visual" data-cat="' +
      ElMerka.escape(item.category || "") +
      '"><span>' +
      ElMerka.escape(ElMerka.categoryShort(item.category)) +
      "</span></div>"
    );
  };

  ElMerka.card = function (item, opts) {
    const link = !opts || opts.link !== false;
    const seller = item.seller || { name: "Vendedor", rating: 0, sales: 0, verified: false };
    const badges = [];
    if (item.userCreated) badges.push('<span class="badge">Tu anuncio</span>');
    if (seller.verified) badges.push('<span class="badge badge-ok">Verificado</span>');
    const badgeRow = badges.length ? '<p class="card-badges">' + badges.join("") + "</p>" : "";
    const inner =
      '<div class="card-media">' +
      (item.featured ? '<span class="flag">Destacado</span>' : "") +
      ElMerka.media(item) +
      "</div>" +
      '<div class="card-body">' +
      '<p class="kicker">' +
      ElMerka.escape(ElMerka.modalityLabel(item.modality)) +
      " · " +
      ElMerka.escape(ElMerka.conditionLabel(item.condition)) +
      "</p>" +
      "<h3>" +
      ElMerka.escape(item.title) +
      "</h3>" +
      '<p class="meta">' +
      ElMerka.escape(item.department) +
      " · " +
      ElMerka.escape(seller.name) +
      "</p>" +
      '<p class="meta stars-inline" aria-label="' +
      Number(seller.rating).toFixed(1) +
      ' de 5">' +
      ElMerka.stars(seller.rating) +
      " <span>" +
      Number(seller.rating).toFixed(1) +
      "</span></p>" +
      badgeRow +
      '<p class="price">' +
      ElMerka.priceLabel(item) +
      "</p>" +
      "</div>";
    if (!link) return '<article class="card">' + inner + "</article>";
    return (
      '<a class="card" href="producto.html?id=' +
      encodeURIComponent(item.id) +
      '">' +
      inner +
      "</a>"
    );
  };

  ElMerka.fillSelect = function (select, items, placeholder) {
    const current = select.value;
    const options = ['<option value="">' + ElMerka.escape(placeholder) + "</option>"];
    items.forEach(function (item) {
      if (typeof item === "string") {
        options.push(
          '<option value="' + ElMerka.escape(item) + '">' + ElMerka.escape(item) + "</option>"
        );
      } else {
        options.push(
          '<option value="' + ElMerka.escape(item.id) + '">' + ElMerka.escape(item.name) + "</option>"
        );
      }
    });
    select.innerHTML = options.join("");
    if (current) select.value = current;
  };

  ElMerka.resizeImage = function (file) {
    return new Promise(function (resolve, reject) {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = function () {
        const max = 900;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("image"));
      };
      img.src = url;
    });
  };

  ElMerka.logo = function (opts) {
    const light = opts && opts.light;
    const bag = light ? "#FFFFFF" : "#6E1B2A";
    const letter = light ? "#6E1B2A" : "#FFFFFF";
    const lock = light ? "#6E1B2A" : "#FFFFFF";
    return (
      '<svg class="logo" viewBox="0 0 64 64" aria-hidden="true">' +
      '<path fill="' + bag + '" d="M13 27h30l-2.2 27H15.2L13 27z"/>' +
      '<path fill="none" stroke="#E36A1E" stroke-width="3" stroke-linecap="round" d="M22 27v-4a6 6 0 0 1 12 0v4"/>' +
      '<path fill="none" stroke="' + letter + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M18 41l4 9 4-6 4 6 4-9"/>' +
      '<path fill="#E36A1E" d="M44 9l11 3.2v8c0 5.2-3.7 8.8-11 10.6-7.3-1.8-11-5.4-11-10.6v-8L44 9z"/>' +
      '<rect x="41.2" y="17.4" width="5.6" height="4.2" rx="0.7" fill="' + lock + '"/>' +
      '<path fill="none" stroke="' + lock + '" stroke-width="1.6" stroke-linecap="round" d="M42.4 17.5v-1.8a1.6 1.6 0 0 1 3.2 0v1.8"/>' +
      "</svg>"
    );
  };

  function brand(light) {
    return (
      '<a class="brand" href="index.html">' +
      ElMerka.logo({ light: light }) +
      '<span class="brand-text"><span class="brand-name">ElMerka</span><span class="brand-place">El Salvador</span></span>' +
      "</a>"
    );
  }

  ElMerka.setActive = function (name) {
    document.querySelectorAll("[data-nav]").forEach(function (link) {
      if (name && link.getAttribute("data-nav") === name) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  ElMerka.mount = function (active) {
    if (!document.querySelector(".topbar")) {
      const bar = document.createElement("div");
      bar.className = "topbar";
      bar.innerHTML = "<p>Prototipo de demostración · No se procesan pagos reales</p>";
      document.body.insertBefore(bar, document.body.firstChild);
    }

    const params = new URLSearchParams(location.search);
    const header = document.getElementById("site-header");
    header.className = "site-header";
    header.innerHTML =
      '<div class="wrap header-inner">' +
      brand(false) +
      '<form class="search" action="catalogo.html" method="get" role="search">' +
      '<label class="sr-only" for="buscar-global">Buscar anuncios</label>' +
      '<input id="buscar-global" type="search" name="q" placeholder="Buscar en ElMerka" value="' +
      ElMerka.escape(params.get("q") || "") +
      '">' +
      '<button class="btn btn-vino" type="submit">Buscar</button>' +
      "</form>" +
      '<nav class="nav" aria-label="Principal">' +
      '<a data-nav="explorar" href="catalogo.html">Explorar</a>' +
      '<a data-nav="subastas" href="catalogo.html?modalidad=subasta">Subastas</a>' +
      '<a data-nav="publicar" class="btn btn-primary" href="publicar.html">Publicar</a>' +
      "</nav>" +
      "</div>";

    const footer = document.getElementById("site-footer");
    footer.className = "site-footer";
    footer.innerHTML =
      '<div class="wrap footer-grid">' +
      "<div>" +
      brand(true) +
      "<p>Compra segura, fácil y transparente.</p>" +
      "</div>" +
      "<div>" +
      "<h2>Contacto</h2>" +
      "<p>San Salvador Centro, El Salvador</p>" +
      '<p><a href="https://wa.me/50363083456" target="_blank" rel="noopener noreferrer">WhatsApp 6308-3456</a></p>' +
      '<p><a href="mailto:elmerka.sv@gmail.com">elmerka.sv@gmail.com</a></p>' +
      "<p>Facebook e Instagram: El Merka SV</p>" +
      "</div>" +
      "<div>" +
      "<h2>Cobertura</h2>" +
      "<p>Recolección y entrega en los 14 departamentos.</p>" +
      '<button type="button" class="btn btn-ghost" id="reset-demo">Restablecer demostración</button>' +
      "</div>" +
      "</div>" +
      '<p class="wrap legal">Prototipo académico. ElMerka no procesa pagos ni envíos reales.</p>';

    ElMerka.setActive(active);

    document.getElementById("reset-demo").addEventListener("click", function () {
      const ok = window.confirm(
        "¿Borrar anuncios, pujas y pedidos de demostración guardados en este navegador?"
      );
      if (!ok) return;
      ElMerka.resetDemo();
      location.href = "index.html";
    });

    if (!document.querySelector('link[rel="icon"]')) {
      const icon = document.createElement("link");
      icon.rel = "icon";
      icon.href =
        "data:image/svg+xml," +
        encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#6E1B2A"/><path fill="#E36A1E" d="M18 24h28l-2 26H20L18 24z"/><path fill="none" stroke="#fff" stroke-width="3" d="M26 24v-3a6 6 0 0 1 12 0v3"/></svg>'
        );
      document.head.appendChild(icon);
    }
  };
})();
