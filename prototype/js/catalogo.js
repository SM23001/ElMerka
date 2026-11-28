(function () {
  const form = document.getElementById("filtros");
  const title = document.getElementById("catalogo-titulo");
  const count = document.getElementById("catalogo-conteo");
  const results = document.getElementById("resultados");

  ElMerka.mount("explorar");
  ElMerka.fillSelect(form.categoria, ElMerka.categories, "Todas");
  ElMerka.fillSelect(form.departamento, ElMerka.departments, "Todos");

  const params = new URLSearchParams(location.search);
  ["q", "categoria", "departamento", "modalidad"].forEach(function (key) {
    const value = params.get(key);
    if (value && form.elements[key]) form.elements[key].value = value;
  });

  function filters() {
    return {
      q: form.q.value.trim(),
      categoria: form.categoria.value,
      departamento: form.departamento.value,
      modalidad: form.modalidad.value,
    };
  }

  function render() {
    const current = filters();
    const items = ElMerka.filterListings(ElMerka.getListings(), current);
    ElMerka.setActive(current.modalidad === "subasta" ? "subastas" : "explorar");

    if (current.q) {
      title.textContent = "Resultados para “" + current.q + "”";
    } else if (current.modalidad === "subasta") {
      title.textContent = "Subastas";
    } else {
      title.textContent = "Explorar";
    }

    const noun = items.length === 1 ? "anuncio" : "anuncios";
    count.textContent = items.length + " " + noun;

    if (!items.length) {
      results.innerHTML =
        '<p class="empty">No hay anuncios con esos filtros. <a href="catalogo.html">Ver todos</a></p>';
      return;
    }

    results.innerHTML = items
      .map(function (item) {
        return ElMerka.card(item);
      })
      .join("");
  }

  function syncUrl() {
    const current = filters();
    const next = new URLSearchParams();
    ["q", "categoria", "departamento", "modalidad"].forEach(function (key) {
      if (current[key]) next.set(key, current[key]);
    });
    const qs = next.toString();
    const base = location.href.split("?")[0];
    history.replaceState(null, "", qs ? base + "?" + qs : base);
    render();
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    syncUrl();
  });
  form.addEventListener("input", syncUrl);
  form.addEventListener("change", syncUrl);
  render();
})();
