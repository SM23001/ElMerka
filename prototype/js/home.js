(function () {
  ElMerka.mount("");

  document.getElementById("categorias").innerHTML = ElMerka.categories
    .map(function (category) {
      return (
        '<a class="cat" data-cat="' +
        category.id +
        '" href="catalogo.html?categoria=' +
        encodeURIComponent(category.id) +
        '"><span class="cat-mark" aria-hidden="true">' +
        ElMerka.escape(category.short.charAt(0)) +
        "</span><span>" +
        ElMerka.escape(category.name) +
        "</span></a>"
      );
    })
    .join("");

  const all = ElMerka.getListings();
  const featured = all.filter(function (item) {
    return item.featured;
  });
  const shown = featured.length ? featured : all.slice(0, 4);
  document.getElementById("destacados").innerHTML = shown
    .map(function (item) {
      return ElMerka.card(item);
    })
    .join("");
})();
