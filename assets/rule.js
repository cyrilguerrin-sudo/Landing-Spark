// Créer sa règle en la décrivant, comme dans l'app (2026-12-27).
// SparkRule.read(texte) : même lecture par mots-clés que Spark/Models/RuleRequest.swift, en plus court.
// SparkRule.demo(racine) : des exemples s'écrivent tout seuls ; dès qu'on touche au champ ou à un bloc, ils se taisent,
// et reprennent après 4 secondes sans rien faire.
// Ce qu'on tape reste dans la page : rien n'est envoyé.
window.SparkRule = (function () {
  var L = function (fr, en) { return { fr: fr, en: en }; };
  var NIGHT = [1320, 420], WORK = [540, 1080];

  // ---- Les mots de la règle
  function hour(m, en) {
    var h = Math.floor(m / 60) % 24, min = m % 60, two = (min < 10 ? "0" : "") + min;
    if (!en) return h + "\u00a0h" + (min ? "\u00a0" + two : "");
    return (h % 12 || 12) + (min ? ":" + two : "") + "\u00a0" + (h < 12 ? "am" : "pm");
  }
  function span(range, days) {
    var fr = "de " + hour(range[0]) + " à " + hour(range[1]), en = "from " + hour(range[0], true) + " to " + hour(range[1], true);
    if (days === "week") return L("en semaine " + fr, "on weekdays " + en);
    if (days === "weekend") return L("le week-end " + fr, "on weekends " + en);
    return L(fr, en);
  }
  function limit(minutes) {
    var h = Math.floor(minutes / 60), m = minutes % 60;
    var fr = h ? h + "\u00a0h" + (m ? "\u00a0" + (m < 10 ? "0" : "") + m : "") : m + " minutes";
    var en = h ? h + (h > 1 ? " hours" : " hour") + (m ? " " + m : "") : m + " minutes";
    return L("sauf " + fr + " par jour", "except " + en + " a day");
  }
  var ALWAYS = L("tout le temps", "all the time");
  var BLOCKED = L("sans aucun déblocage", "with no way in");
  var BREATHE = L("sauf si je respire 10 secondes avant", "unless I breathe for 10 seconds first");
  var DISTRACTING = L("mes apps distrayantes", "my distracting apps"), SOCIAL = L("mes réseaux", "my social apps"), GAMES = L("mes jeux", "my games");
  var choices = {
    what: [SOCIAL, L("Instagram et TikTok", "Instagram and TikTok"), GAMES, DISTRACTING],
    when: [span(NIGHT), ALWAYS, span(WORK, "week")],
    how: [BLOCKED, BREATHE, limit(30)]
  };

  // ---- Lire la demande
  var APPS = [
    ["Instagram", "instagram|insta"], ["TikTok", "tiktok|tik tok"], ["YouTube", "youtube|you tube|shorts"], ["Snapchat", "snapchat|snap"],
    ["Facebook", "facebook|fb"], ["X", "twitter|x"], ["Netflix", "netflix"], ["Twitch", "twitch"], ["Reddit", "reddit"], ["Discord", "discord"],
    ["WhatsApp", "whatsapp"], ["Pinterest", "pinterest"], ["LinkedIn", "linkedin"], ["Threads", "threads"], ["Tinder", "tinder"], ["Clash Royale", "clash royale"]
  ];
  function has(text, words) { return new RegExp("(?:^|[^a-z])(?:" + words + ")(?![a-z])").test(text); }
  function minuteOf(match, i) {
    if (!match[i] || +match[i] > 24) return null;
    var h = +match[i], m = Math.min(+(match[i + 1] || 0), 59), half = match[i + 2];
    if (half === "pm" && h < 12) h += 12;
    if (half === "am" && h === 12) h = 0;
    return (h % 24) * 60 + m;
  }
  function hoursIn(text) {
    var time = "(\\d{1,2})\\s*(?:heures?|h|:)?\\s*(\\d{2})?\\s*(am|pm)?(?![a-z0-9])", m, a, b;
    if ((m = text.match(new RegExp("(?:^|[^a-z])(?:de|entre|from|between)\\s+" + time + "\\s*(?:a|et|-|to|and|until)\\s*" + time)))) {
      a = minuteOf(m, 1); b = minuteOf(m, 4);
      return a === null || b === null ? null : [a, b];
    }
    if ((m = text.match(new RegExp("(?:^|[^a-z])(?:apres|des|a partir de|after|from)\\s+" + time)))) {
      a = minuteOf(m, 1);
      return a === null ? null : [a, a >= 1080 ? 420 : Math.min(a + 180, 1439)];
    }
    if ((m = text.match(new RegExp("(?:^|[^a-z])(?:avant|jusqu'a|before|until)\\s+" + time)))) {
      b = minuteOf(m, 1);
      return b === null ? null : [Math.min(360, Math.max(b - 180, 0)), b];
    }
    return null;
  }

  function read(request) {
    var text = " " + request.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/’/g, "'") + " ";
    var rule = {}, m;

    // Une limite d'abord, puis on la retire : « 1 h » ne doit pas devenir une heure.
    if (has(text, "par jour|max|maximum|pas plus|au plus|per day|a day|each day|limite|limiter|limit|no more than|at most") &&
        (m = text.match(/(\d{1,3})\s*(minutes?|min|mn|heures?|hours?|hrs?|h)(?![a-z])\s*(\d{2})?/))) {
      var amount = m[2][0] === "h" ? +m[1] * 60 + +(m[3] || 0) : +m[1];
      if (amount >= 5 && amount <= 600) { rule.how = limit(amount); text = text.replace(m[0], " "); }
    }
    if (!rule.how && has(text, "limite|limiter|moins de|moins d'|pas trop|limit|less")) rule.how = limit(30);
    if (!rule.how) rule.how = has(text, "respirer|respire|reflechir|si besoin|besoin|de temps en temps|quelques minutes|breathe|think|if needed|if i need|when i need|a few minutes") ? BREATHE : BLOCKED;

    var range = null, days = null;
    if (has(text, "nuit|dormir|dors|dodo|coucher|couche|sommeil|lit|night|sleep|bed|bedtime")) range = NIGHT;
    else if (has(text, "etudes?|etudier|reviser|revisions?|cours|fac|ecole|lycee|college|partiels?|exams?|examens?|devoirs|bac|study|studies|studying|school|class|classes|homework|boulot|travail|travailler|bosser|taf|bureau|concentrer|concentration|work|working|office|focus")) { range = WORK; days = "week"; }
    else if (has(text, "matin|matinee|reveil|leve|morning|wake up")) range = [360, 600];
    else if (has(text, "soirs?|soiree|evenings?|tonight")) range = [1140, 1380];
    range = hoursIn(text) || range;
    if (has(text, "en semaine|la semaine|weekdays?|during the week")) days = "week";
    if (has(text, "week-?\\s?ends?")) days = "weekend";
    if (range) rule.when = span(range, days);
    else if (days === "weekend") rule.when = L("le week-end", "on weekends");
    else if (days === "week") rule.when = L("en semaine", "on weekdays");
    else rule.when = ALWAYS;

    var named = APPS.filter(function (app) { return has(text, app[1]); }).map(function (app) { return app[0]; }).slice(0, 3);
    if (named.length) {
      var list = function (and) { return named.length === 1 ? named[0] : named.slice(0, -1).join(", ") + and + named[named.length - 1]; };
      rule.what = L(list(" et "), list(" and "));
    } else if (has(text, "jeux?|jouer|games?|gaming|play")) rule.what = GAMES;
    else if (has(text, "reseaux?|social|scroller|scrolle|scroll|scrolling|reels")) rule.what = SOCIAL;
    else rule.what = DISTRACTING;
    return rule;
  }

  // ---- L'animation
  var examples = {
    fr: ["Je veux mieux dormir, sans mon téléphone", "Plus de TikTok après 23 h", "Pas plus de 30 min d'Instagram par jour"],
    en: ["I want to sleep better, without my phone", "No more TikTok after 11 pm", "No more than 30 min of Instagram a day"]
  };

  function demo(root) {
    var form = root.querySelector("form"), input = root.querySelector("input"), ghost = root.querySelector(".ghost"), ghostText = ghost.firstElementChild;
    var result = root.querySelector(".result"), blocks = {}, rule = null, auto = true, visible = false, run = 0, turn = 0, idle = 0, sent = "";
    root.querySelectorAll("[data-word]").forEach(function (b) { blocks[b.getAttribute("data-word")] = b; });
    var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var lang = function () { return document.documentElement.lang === "en" ? "en" : "fr"; };
    // Une étape ne se joue que si rien ne l'a remplacée entre-temps.
    var wait = function (ms, id) { return new Promise(function (ok) { setTimeout(function () { if (id === run) ok(); }, ms); }); };

    function write() { if (rule) for (var key in blocks) blocks[key].textContent = rule[key][lang()]; }
    function setGhost(text) { ghostText.textContent = text; ghost.scrollLeft = ghost.scrollWidth; root.classList.toggle("typing", !!text); }
    function stopAuto() { if (auto) { auto = false; run++; setGhost(""); form.classList.remove("sending"); if (rule) result.className = "result built"; } }

    async function build(text, id) {
      if (rule && !calm) { result.className = "result leaving"; await wait(260, id); }
      if (!calm) {
        result.className = "result thinking"; form.classList.add("sending");
        await wait(1000, id);
        form.classList.remove("sending");
      }
      rule = read(text); write();
      result.className = "result built";
    }

    async function play() {
      var id = ++run, list = examples[lang()];
      while (true) {
        while (!visible) await wait(400, id);
        var n = turn++ % list.length;
        for (var i = 1; i <= list[n].length; i++) { setGhost(list[n].slice(0, i)); await wait(list[n][i - 1] === "," ? 200 : 38, id); }
        await wait(420, id);
        await build(list[n], id);
        await wait(4200, id);
        // Après le dernier exemple, le champ se vide et pose sa question.
        if (n === list.length - 1) { setGhost(""); await wait(REST, id); }
      }
    }

    // La personne a la main ; après 4 secondes sans rien faire, les exemples reprennent.
    var REST = 4000;
    function rest() { clearTimeout(idle); if (!calm) idle = setTimeout(resume, REST); }
    function resume() {
      var text = input.value.trim();
      // Une phrase écrite mais pas envoyée : on en fait sa règle plutôt que de l'effacer.
      if (text && text !== sent) { send(text); return; }
      input.value = ""; sent = ""; input.blur();
      result.removeAttribute("aria-live");
      auto = true; play();
    }
    function send(text) {
      clearTimeout(idle);
      sent = text;
      result.setAttribute("aria-live", "polite");
      input.blur();
      build(text, ++run).then(rest);
    }

    input.addEventListener("focus", function () { stopAuto(); rest(); });
    input.addEventListener("input", rest);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var text = input.value.trim() || ghostText.textContent;
      stopAuto();
      if (text) send(text); else input.focus();
    });
    Object.keys(blocks).forEach(function (key) {
      var b = blocks[key];
      b.addEventListener("click", function () {
        stopAuto(); rest();
        var list = choices[key], now = list.findIndex(function (c) { return c.fr === rule[key].fr; });
        rule[key] = list[(now + 1) % list.length]; write();
        if (!calm && b.animate) b.animate([{ transform: "scale(0.94)" }, { transform: "scale(1.03)" }, { transform: "scale(1)" }], { duration: 260, easing: "ease-out" });
      });
    });
    new MutationObserver(function () { write(); if (auto && !calm) { rule = null; turn = 0; play(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

    if (calm) { auto = false; build(examples[lang()][0], run); return; }
    // Les exemples ne jouent que sous les yeux de la personne.
    new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; }, { threshold: 0.6 }).observe(form);
    play();
  }

  return { read: read, demo: demo };
})();
