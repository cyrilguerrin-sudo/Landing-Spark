// Langue du site : ?lang=en / ?lang=fr, sinon le dernier choix, sinon la langue du navigateur.
(function () {
  var root = document.documentElement;
  var titles = {
    fr: root.getAttribute("data-title-fr") || document.title,
    en: root.getAttribute("data-title-en") || document.title
  };
  var saved = null;
  try { saved = localStorage.getItem("spark-lang"); } catch (e) {}
  var guess = (navigator.language || "fr").toLowerCase().indexOf("fr") === 0 ? "fr" : "en";

  function apply(value) {
    root.setAttribute("lang", value);
    document.title = titles[value];
    document.querySelectorAll("[data-set-lang]").forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.getAttribute("data-set-lang") === value));
    });
  }
  document.querySelectorAll("[data-set-lang]").forEach(function (button) {
    button.addEventListener("click", function () {
      var value = button.getAttribute("data-set-lang");
      try { localStorage.setItem("spark-lang", value); } catch (e) {}
      apply(value);
    });
  });
  var param = new URLSearchParams(location.search).get("lang");
  apply(param === "en" || param === "fr" ? param : (saved || guess));
})();
