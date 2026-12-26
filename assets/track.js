// D'où vient la personne, et quel store elle ouvre (2026-12-26).
// Partagé par l'accueil, les liens courts (/go/…) et les invitations (/get).
//
// Un lien suivi s'écrit « canal » ou « canal-détail » : /go/tiktok, /go/tiktok-lea,
// ou /?utm_source=tiktok-lea pour passer par l'accueil. Canaux : /sources.json.
//
// Envoyé à PostHog (Union européenne), le même projet que les apps :
//   site_visit  { source, link, page, device, language }
//   store_click { source, link, page, device, language, store }
// Rien de personnel : ni cookie, ni identifiant gardé (il change à chaque page).
window.SparkTrack = (function () {
  var TOKEN = "phc_xJ2NyQeJSiRYJgU7SLUsbPEEwgcTd3MJsJv7mDSgNh3B";
  var ENDPOINT = "https://eu.i.posthog.com/i/v0/e/";
  var APP_ID = "6762640608", PACKAGE = "com.cyrilguerrin.spark";
  var isTest = navigator.webdriver || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var visit = "site-" + Math.random().toString(36).slice(2) + Date.now().toString(36);

  var ua = navigator.userAgent;
  var device = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "iphone"
             : /Android/.test(ua) ? "android" : "computer";

  // La liste des canaux ; sans elle (réseau lent), le lien suffit.
  var config = new Promise(function (resolve) {
    var empty = { channels: [], appleProviderToken: "" };
    setTimeout(function () { resolve(empty); }, 1500);
    fetch("/sources.json").then(function (r) { return r.json(); }).then(resolve, function () { resolve(empty); });
  });

  function clean(value) {
    return String(value || "").trim().toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  }
  function channelNamed(name, channels) {
    for (var i = 0; i < channels.length; i++) {
      if (channels[i].id === name || (channels[i].aliases || []).indexOf(name) !== -1) return channels[i].id;
    }
    return null;
  }
  // « tiktok-lea » → tiktok ; un canal inconnu compte sous son propre nom.
  function fromLink(link, channels) {
    var name = link.split("-")[0];
    return { source: channelNamed(link, channels) || channelNamed(name, channels) || name, link: link };
  }
  // Le site d'avant : « l.instagram.com » → instagram, un site inconnu → web.
  function fromHost(host, channels) {
    var parts = host.split(".");
    for (var i = 0; i < parts.length; i++) {
      var found = channelNamed(parts.slice(i).join("."), channels);
      if (found) return { source: found, link: found };
    }
    if (parts.indexOf("google") !== -1) return { source: "web", link: "google" };
    return { source: "web", link: clean(host) };
  }

  function origin(channels, forced) {
    if (forced) return fromLink(clean(forced), channels);
    var params = new URLSearchParams(location.search);
    var link = clean(params.get("utm_source")), campaign = clean(params.get("utm_campaign"));
    if (link) return fromLink(campaign && campaign !== link ? link + "-" + campaign : link, channels);
    var host = "";
    try { host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : ""; } catch (e) {}
    if (host && host !== location.hostname) return fromHost(host, channels);
    return { source: "direct", link: "direct" };
  }

  function send(event, from, extra) {
    var properties = {
      $process_person_profile: false, $geoip_disable: true,
      source: from.source, link: from.link, device: device,
      language: /^fr/i.test(document.documentElement.lang || navigator.language) ? "fr" : "en"
    };
    for (var key in extra) properties[key] = extra[key];
    var body = JSON.stringify({ api_key: TOKEN, event: event, distinct_id: visit, properties: properties });
    if (isTest) { (window.sparkSent = window.sparkSent || []).push(JSON.parse(body)); return; }
    if (navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, body)) return;
    fetch(ENDPOINT, { method: "POST", keepalive: true, body: body }).catch(function () {});
  }

  // Le canal suit la personne jusqu'au store : Google Play le rend à l'app,
  // Apple le compte dans App Store Connect (il lui faut le numéro « pt »).
  function storeURL(store, from, token) {
    if (store === "google_play") {
      var referrer = "utm_source=" + encodeURIComponent(from.source) + "&utm_medium=link&utm_campaign=" + encodeURIComponent(from.link);
      return "https://play.google.com/store/apps/details?id=" + PACKAGE + "&referrer=" + encodeURIComponent(referrer);
    }
    if (!token) return "https://apps.apple.com/app/id" + APP_ID;
    return "https://apps.apple.com/app/apple-store/id" + APP_ID + "?pt=" + encodeURIComponent(token) + "&ct=" + encodeURIComponent(from.link.slice(0, 40)) + "&mt=8";
  }

  return {
    device: device,
    // Compte la visite et prépare les boutons des stores (liens data-store).
    page: function (name, forced) {
      return config.then(function (c) {
        var from = origin(c.channels || [], forced), token = c.appleProviderToken;
        var internal = false;
        try { internal = !forced && !location.search && new URL(document.referrer).hostname === location.hostname; } catch (e) {}
        if (!internal) send("site_visit", from, { page: name });
        document.querySelectorAll("[data-store]").forEach(function (a) {
          var store = a.getAttribute("data-store");
          a.href = storeURL(store, from, token);
          a.addEventListener("click", function () { send("store_click", from, { page: name, store: store }); });
        });
        return {
          openStore: function () {
            var store = device === "iphone" ? "app_store" : "google_play";
            send("store_click", from, { page: name, store: store });
            location.replace(storeURL(store, from, token));
          }
        };
      });
    }
  };
})();
