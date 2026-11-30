/* Dossier Michelin : le moteur du jeu (CEJM, BTS GPME, thème 5).
 * Un ordinateur = une équipe de 4. Tout est enregistré dans le navigateur (localStorage, repli en mémoire).
 * Questions auto-corrigées, coffres (mots mystères), indices, clé, gages, Breaking news, verdict, PDF.
 */
(function () {
  "use strict";
  var D = window.MIC, B = D.bareme, SEC = window.MIC_S || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var MIS = {}; D.missions.forEach(function (m) { MIS[m.id] = m; });

  /* ---------- Secrets ---------- */
  function deBrouiller(b64) {
    try {
      var bin = atob(b64), k = "Michelin-CEJM-theme5-2026", u = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i) ^ k.charCodeAt(i % k.length);
      return new TextDecoder("utf-8").decode(u);
    } catch (e) { return ""; }
  }
  var X = {}; try { X = JSON.parse(deBrouiller(SEC.b)); } catch (e) { X = {}; }
  var Q = X.questions || {}, CO = X.coffres || {}, NA = X.notions_affichees || {}, GA = X.gages || {};

  /* ---------- Stockage ---------- */
  var CLE = D.prefixe + "etat", memoire = null, stockageOK = true;
  function neuf() { return { v: 1, equipe: "", membres: ["", "", "", ""], debut: null, vue: "accueil", missions: {}, champs: {}, bn: {}, journal: [], gages_vus: [], bonus: null, pdf: null }; }
  function charger() {
    var v = null;
    try { v = localStorage.getItem(CLE); } catch (e) { stockageOK = false; }
    if (v == null) v = memoire;
    try { v = v ? JSON.parse(v) : null; } catch (e) { v = null; }
    return v || neuf();
  }
  var S = charger(), tSauve = null;
  function sauver(vite) {
    clearTimeout(tSauve);
    var f = function () {
      var s = JSON.stringify(S); memoire = s;
      try { localStorage.setItem(CLE, s); stockageOK = true; } catch (e) { stockageOK = false; }
      var el = $("#etat-sauve");
      if (el) { el.textContent = stockageOK ? "Enregistré sur cet ordinateur" : "Attention : enregistrement impossible (navigation privée ?). Ne fermez pas cette page."; el.className = stockageOK ? "sauve" : "sauve ko"; }
    };
    if (vite) f(); else tSauve = setTimeout(f, 250);
  }
  window.addEventListener("storage", function (e) { if (e.key === CLE) alerte("Le jeu est ouvert dans un autre onglet. Gardez un seul onglet ouvert, sinon des réponses peuvent se perdre."); });

  /* ---------- Outils ---------- */
  function norm(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, ""); }
  function euros(n) { var s = Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " "); return (n < 0 ? "−" : "") + s + " €"; }
  function signe(n) { return (n > 0 ? "+" : n < 0 ? "−" : "") + euros(Math.abs(n)); }
  function hm(t) { var d = new Date(t); return d.getHours() + "h" + ("0" + d.getMinutes()).slice(-2); }
  function duree(ms) { var m = Math.max(0, Math.round(ms / 60000)); return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + ("0" + (m % 60)).slice(-2); }
  function hhmmss(ms) { var s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 3600) + ":" + ("0" + Math.floor(s / 60) % 60).slice(-2) + ":" + ("0" + (s % 60)).slice(-2); }
  function now() { return Date.now(); }
  function alea(n) { return Math.floor(Math.random() * n); }
  function melanger(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = alea(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function em(n) {
    var e = S.missions[n];
    if (!e) e = S.missions[n] = { ouv: null, rep: {}, coffre: { trouvees: [], indices: [], essais: 0, statut: null, t: null } };
    return e;
  }
  function noter(m, v) { S.journal.push({ t: now(), m: m, v: v }); }
  function sha256(str) {
    try {
      if (window.crypto && crypto.subtle) return crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)).then(function (b) {
        return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
      });
    } catch (e) {}
    return Promise.resolve("");
  }
  function alerte(t) { var a = $("#alerte"); a.textContent = t; a.hidden = false; clearTimeout(alerte.m); alerte.m = setTimeout(function () { a.hidden = true; }, 8000); }
  function logo(cls) {
    if (D.afficher_logo === false) return '<span class="marque-texte ' + (cls || "") + '">MICHELIN</span>';
    return '<span class="logo-mich ' + (cls || "") + '"><img src="' + D.logo + '" alt="Michelin" onerror="this.parentNode.outerHTML=\'<span class=&quot;marque-texte&quot;>MICHELIN</span>\'"></span>';
  }
  function photoHTML(p, cls) {
    return '<figure class="photo ' + (cls || "") + '"><img src="' + p.src + '" alt="' + esc(p.alt) + '" loading="lazy" onerror="this.parentNode.classList.add(\'sans\')">' +
      '<figcaption>Photo d\'illustration, sans lien avec Michelin : <a href="' + p.lien + '" target="_blank" rel="noopener">' + esc(p.nom) + "</a>, Unsplash</figcaption></figure>";
  }

  /* ---------- Trésorerie ---------- */
  function bnOk(n) { var v = S.champs["bn" + n]; return v != null && String(v).trim().length >= 15; }
  function bonusListe() {
    var l = [];
    [1, 2, 3].forEach(function (n) { if (bnOk(n)) l.push({ m: "Breaking news " + n + " : réponse rédigée", v: B.breaking }); });
    if (S.bonus) l.push({ m: "Verdict : bonus du formateur", v: S.bonus.v });
    return l;
  }
  function solde() { return B.depart + S.journal.reduce(function (s, j) { return s + j.v; }, 0) + bonusListe().reduce(function (s, j) { return s + j.v; }, 0); }

  /* ---------- Progression ---------- */
  function lance() { return !!S.debut; }
  /* Pauses : le chrono de l'équipe s'arrête pendant une pause */
  function tempsPause(a, b) {
    var l = (S.pauses || []).slice(); if (S.pause) l.push({ d: S.pause, f: now() });
    return l.reduce(function (s, p) { return s + Math.max(0, Math.min(b, p.f) - Math.max(a, p.d)); }, 0);
  }
  function jeu(a, b) { return Math.max(0, (b - a) - tempsPause(a, b)); }
  function ecoule() { return S.debut ? jeu(S.debut, now()) : 0; }
  function heureFin(minutes) { return now() + minutes * 60000 - ecoule(); }
  function coffreFait(n) { return !!em(n).coffre.statut; }
  function accessible(id) {
    if (id === "accueil") return true;
    if (!lance()) return false;
    if (id === "envoi") return true;
    if (id === "verdict") return coffreFait(6);
    var n = +id.slice(1);
    return n === 1 || coffreFait(n - 1);
  }
  function enCours() { for (var n = 1; n <= 6; n++) if (!coffreFait(n)) return n; return null; }
  function planActuel() {
    var ec = ecoule() / 60000, c = 0;
    for (var i = 0; i < D.plan.length; i++) { c += D.plan[i].duree; if (ec < c) return { e: D.plan[i], fin: heureFin(c) }; }
    return { e: { id: "fini" }, fin: heureFin(c) };
  }
  // fin prévue d'une étape, en temps de jeu (ms depuis le lancement, pauses non comptées)
  function finPrevue(id) { var c = 0; for (var i = 0; i < D.plan.length; i++) { c += D.plan[i].duree; if (D.plan[i].id === id) return c * 60000; } return null; }

  /* ---------- Barre de statut ---------- */
  function majStatut() {
    var b = $("#statut");
    if (!lance()) { b.hidden = true; return; }
    b.hidden = false;
    var s = solde();
    $("#st-eq").textContent = S.equipe || "Votre cabinet";
    var t = $("#st-treso"); t.textContent = euros(s); t.classList.toggle("neg", s < 0);
    var ec = ecoule(), reste = D.duree_totale * 60000 - ec;
    $("#st-chrono").textContent = hhmmss(ec);
    $("#st-reste").textContent = reste > 0 ? "reste " + duree(reste) : "temps écoulé";
    var p = planActuel(), msg = "", cls = "", n = enCours();
    if (p.e.id === "fini") { msg = "Les 3 heures sont écoulées : rédigez le verdict et envoyez le PDF."; cls = "rouge"; }
    else {
      msg = "Plan : " + (typeof p.e.id === "number" ? "mission " + p.e.id : p.e.nom) + " jusqu'à " + hm(p.fin) + ".";
      if (n) { var fe = finPrevue(n); if (fe && ec > fe + 60000) { msg += " Vous êtes sur la mission " + n + " : " + duree(ec - fe) + " de retard. Indice, clé ou gage pour avancer."; cls = "orange"; } }
      else if (!S.champs.verdict) msg += " Les 6 coffres sont ouverts : rédigez le verdict.";
    }
    var pl = $("#st-plan"); pl.textContent = msg; pl.className = "st-plan " + cls;
  }

  /* ---------- Navigation ---------- */
  function etatNav(id) {
    if (!accessible(id)) return "verrou";
    if (id[0] === "m") { var c = em(+id.slice(1)).coffre.statut; return c ? "fait" : "ouverte"; }
    if (id === "verdict") return S.champs.verdict ? "fait" : "ouverte";
    if (id === "envoi") return S.pdf ? "fait" : "ouverte";
    return "ouverte";
  }
  function rendreNav() {
    var l = [{ id: "accueil", n: "⌂", t: "Accueil" }];
    D.missions.forEach(function (m) { l.push({ id: "m" + m.id, n: String(m.id), t: m.titre }); });
    l.push({ id: "verdict", n: "V", t: "Verdict" }, { id: "envoi", n: "PDF", t: "Envoi" });
    $("#frise").innerHTML = l.map(function (x) {
      var e = etatNav(x.id), lab = x.id === "accueil" ? "" : e === "verrou" ? "🔒 fermée" : e === "fait" ? "✓ fait" : "ouverte";
      return '<li><button type="button" class="fr" data-vue="' + x.id + '" data-etat="' + e + '"' + (S.vue === x.id ? ' aria-current="true"' : "") + (e === "verrou" ? " disabled" : "") +
        '><span class="n">' + x.n + '</span><span class="t">' + esc(x.t) + "</span>" + (lab ? '<span class="e">' + lab + "</span>" : "") + "</button></li>";
    }).join("");
  }
  function aller(id) {
    if (!accessible(id)) return;
    S.vue = id;
    if (id[0] === "m") { var e = em(+id.slice(1)); if (!e.ouv) e.ouv = now(); }
    sauver(true); rendre(); window.scrollTo(0, 0);
    var h = $("#vue h1"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    if (id[0] === "m") { var n = +id.slice(1); if (D.breaking[n] && !S.bn[n]) montrerBreaking(n); }
  }

  /* ---------- Vues ---------- */
  function rendre() {
    rendreNav(); majStatut(); sauver(true);
    var v = $("#vue"), id = S.vue;
    if (!accessible(id)) id = S.vue = "accueil";
    v.innerHTML = id === "accueil" ? vueAccueil() : id === "verdict" ? vueVerdict() : id === "envoi" ? vueEnvoi() : vueMission(+id.slice(1));
    brancher(id);
  }

  function baremeHTML() {
    var r = [["Budget de départ du cabinet", euros(B.depart), ""], ["Bonne réponse à une question", signe(B.bonne), "g"], ["Mot mystère trouvé (le coffre s'ouvre)", signe(B.code), "g"],
      ["Mot mystère faux (à chaque essai)", signe(B.erreur), "p"], ["Indice : une notion révélée", signe(B.indice), "p"], ["Bloqué : acheter la clé", signe(B.cle), "p"],
      ["Bloqué : tenter un gage", "0 € si réussi, " + signe(B.gage_ko) + " si raté", "p"], ["Réponse rédigée à une Breaking news", signe(B.breaking), "g"], ["Verdict final", "jusqu'à " + signe(B.verdict_max) + ", selon le formateur", "g"]];
    return '<div class="tbl"><table class="cc"><thead><tr><th>Ce qui se passe</th><th>Trésorerie</th></tr></thead><tbody>' +
      r.map(function (x) { return "<tr><td>" + x[0] + '</td><td class="' + x[2] + '">' + x[1] + "</td></tr>"; }).join("") + "</tbody></table></div>";
  }
  function planHTML() {
    var c = 0;
    return '<div class="tbl"><table class="cc"><thead><tr><th>Étape</th><th>Durée</th>' + (S.debut ? "<th>À finir vers</th>" : "") + "</tr></thead><tbody>" +
      D.plan.map(function (e) { c += e.duree; var nom = typeof e.id === "number" ? "Mission " + e.id + " · " + MIS[e.id].titre : e.nom; return "<tr><td>" + esc(nom) + "</td><td>" + e.duree + " min</td>" + (S.debut ? "<td>" + hm(heureFin(c)) + "</td>" : "") + "</tr>"; }).join("") +
      "</tbody></table></div>";
  }
  function vueAccueil() {
    var u = D.une;
    var h = '<div class="p-tete"><div><div class="kick">CEJM · BTS GPME · Thème 5, les mutations du travail · chapitres 7 à 12</div>' +
      '<h1 class="p-titre">Dossier Michelin : 1 254 salariés</h1><p class="p-sous">Un jeu d\'enquête en 3 heures, par équipes de 4. Six missions, six coffres, un verdict.</p></div><div class="tete-logo">' + logo("grand") + "</div></div>";
    h += '<div class="grille2"><div class="une-mini"><div class="u-tete"><span class="u-nom">La Gazette du Commerce</span><span class="u-date">' + u.date + "</span></div>" +
      photoHTML(u.photo, "une-photo") + '<h2 class="u-titre">' + esc(u.titre) + "</h2><p>" + esc(u.texte) + '</p><p class="src">' + esc(u.source) + '</p><p class="u-rappel">' + esc(D.respect) + '</p><p class="u-fictif">Journal fictif créé pour l\'exercice. Les faits rapportés sont réels et sourcés.</p></div>' +
      '<div class="chemise"><span class="etiq">Lettre de mission</span><p>' + (S.equipe ? "Cabinet <b>" + esc(S.equipe) + "</b>,</p><p>" : "Cabinet,</p><p>") + esc(D.lettre) + "</p></div></div>";
    if (!lance()) {
      h += '<section class="bloc mt"><h2 class="h-sec">1. Votre cabinet</h2><p>Une équipe = 4 étudiants sur <b>un seul ordinateur</b>.</p><div class="form-cab">' +
        '<label class="ch"><span class="lab">Nom du cabinet</span><input type="text" id="f-eq" maxlength="40" placeholder="Par exemple : Cabinet Bibendum RH" value="' + esc(S.equipe) + '"></label>' +
        [0, 1, 2, 3].map(function (i) { return '<label class="ch"><span class="lab">Membre ' + (i + 1) + ' : prénom et nom</span><input type="text" class="f-mb" data-i="' + i + '" maxlength="60" value="' + esc(S.membres[i] || "") + '"></label>'; }).join("") +
        "</div></section>";
    } else {
      h += '<section class="bloc mt"><p><b>' + esc(S.equipe) + "</b> · " + esc(S.membres.filter(Boolean).join(", ")) + " · enquête lancée à " + hm(S.debut) +
        '</p><p><button type="button" class="btn pri" data-aller="' + (enCours() ? "m" + enCours() : "verdict") + '">Continuer l\'enquête →</button></p></section>';
    }
    h += '<section class="bloc mt"><h2 class="h-sec">' + (lance() ? "" : "2. ") + 'Les règles du jeu</h2><div class="grille2"><div><ul class="regles">' +
      "<li><b>6 missions</b>, une par chapitre (7 à 12), dans l'ordre. Chaque mission : un document Michelin, un rappel de cours, des questions corrigées tout de suite, une réponse rédigée.</li>" +
      "<li><b>Chaque mission se ferme par un coffre.</b> Retrouvez des notions vues depuis le début de l'année (thèmes 1 à 4) : leurs <b>initiales</b> forment le mot mystère qui ouvre la mission suivante. Chaque définition a un indice : le nombre de lettres et le chapitre du support.</li>" +
      "<li><b>Rien n'est bloquant.</b> Vous séchez ? Un indice révèle une notion. Toujours bloqués ? Achetez la clé, ou tentez un gage : un mini-jeu d'équipe d'une minute, joué à voix basse.</li>" +
      "<li><b>3 Breaking news</b> tombent pendant le jeu : répondez à leur question.</li>" +
      "<li><b>À la fin</b> : le verdict au DRH, puis le PDF de votre travail, envoyé par mail.</li>" +
      "<li>Les gages se jouent <b>en silence ou à voix basse</b>, sans déranger les autres équipes.</li>" +
      "<li><b>À la pause</b>, cliquez sur « Pause » en haut de l'écran : votre chrono s'arrête, votre travail est enregistré. Au retour, « Reprendre le jeu ».</li>" +
      "</ul></div><div><h3 class=\"h-mini\">La trésorerie</h3>" + baremeHTML() + "<h3 class=\"h-mini\">Le plan des 3 heures</h3>" + planHTML() + "</div></div></section>";
    if (!lance()) h += '<section class="bloc mt"><h2 class="h-sec">3. C\'est parti</h2><label class="coche"><input type="checkbox" id="f-lu"> Nous avons lu les règles.</label>' +
      '<p><button type="button" class="btn pri grand" id="b-lancer">Lancer l\'enquête</button></p><p class="msg" id="m-lancer" role="status"></p>' +
      '<p class="note">Changement d\'ordinateur en cours de jeu ? <label class="lien">Reprendre une sauvegarde<input type="file" accept=".json" id="f-reprise" class="sr"></label></p></section>';
    return h;
  }

  function vueMission(n) {
    var m = MIS[n], e = em(n);
    var h = '<div class="mis-tete">' + photoHTML(m.photo, "bandeau") + '<div class="mis-titre"><div class="kick">Mission ' + n + " sur 6 · " + esc(m.chap) + "</div><h1>" + esc(m.titre) + '</h1><p class="temps" id="temps-m" data-n="' + n + '"></p></div></div>';
    if (D.breaking[n]) h += breakingBloc(n);
    h += '<div class="grille2 mt"><section class="chemise"><span class="etiq">Le dossier ' + logo("petit") + '</span><div class="doc">' + m.doc + "</div></section>" +
      '<section class="cours' + (m.decouverte ? " decouverte" : "") + '"><span class="etiq">' + (m.decouverte ? "Fiche découverte" : "Le cours en 30 secondes") + '</span><div class="doc">' + m.cours + "</div></section></div>";
    m.blocs.forEach(function (b) {
      h += '<section class="bloc mt"><h2 class="h-sec">' + esc(b.titre) + '</h2><p class="consigne">' + esc(b.consigne) + '</p><div class="items">' + b.items.map(function (it) { return itemHTML(it); }).join("") + "</div></section>";
    });
    h += '<section class="bloc mt"><h2 class="h-sec">À vous de rédiger</h2><label class="ch"><span class="lab">' + esc(m.redaction.label) + '</span><textarea rows="4" data-k="' + m.redaction.k + '">' + esc(S.champs[m.redaction.k] || "") + "</textarea></label></section>";
    h += coffreHTML(n);
    return h;
  }
  function itemHTML(it) {
    var rep = null;
    for (var n in S.missions) if (S.missions[n].rep && S.missions[n].rep[it.id] != null) rep = S.missions[n].rep[it.id];
    var sol = Q[it.id] || {}, h = '<div class="item' + (rep != null ? (rep === sol.r ? " juste" : " faux") : "") + '" id="it-' + it.id + '"><p class="enonce">' + esc(it.enonce) + '</p><div class="opts">';
    it.options.forEach(function (o, i) {
      var cls = rep == null ? "" : i === sol.r ? " bonne" : i === rep ? " choisie" : "";
      h += '<button type="button" class="opt' + cls + '" data-q="' + it.id + '" data-i="' + i + '"' + (rep != null ? " disabled" : "") + ">" + esc(o) + "</button>";
    });
    h += "</div>";
    if (rep != null) h += '<p class="expl"><b>' + (rep === sol.r ? "✓ Bonne réponse " + signe(B.bonne) : "✗ Ce n'est pas ça") + "</b> · " + esc(sol.ex || "") + "</p>";
    return h + "</div>";
  }
  function coffreHTML(n) {
    var m = MIS[n], e = em(n), c = e.coffre, mot = (CO[n] || {}).mot || "", fini = !!c.statut;
    var h = '<section class="coffre mt" id="coffre"><div class="coffre-tete"><span class="cadenas" aria-hidden="true">' + (fini ? "🔓" : "🔒") + '</span><div><h2 class="h-sec">Le coffre de la mission ' + n + "</h2><p>Il ouvre " + esc(m.coffre.ouvre) + ". Trouvez chaque notion : son <b>initiale</b> donne une lettre du mot mystère.</p></div></div>";
    h += '<div class="slots" aria-label="Le mot mystère">' + mot.split("").map(function (l, i) {
      var vu = fini || c.trouvees[i] || c.indices.indexOf(i) >= 0;
      return '<span class="slot' + (vu ? " plein" : "") + '">' + (vu ? l : "?") + "</span>";
    }).join("") + "</div>";
    h += '<ol class="defs">' + m.coffre.defs.map(function (d, i) {
      var trouve = c.trouvees[i], revele = c.indices.indexOf(i) >= 0, montre = trouve || revele || fini;
      return '<li class="def' + (montre ? " ok" : "") + '"><p class="def-t">' + esc(d.def) + '</p><p class="def-i">' + esc(d.indice) + "</p>" +
        (montre ? '<p class="def-r">✓ ' + esc((NA[n] || [])[i] || "") + (revele && !trouve ? " <i>(révélée par l'indice)</i>" : "") + "</p>"
          : '<form class="def-f" data-def="' + i + '"><input type="text" autocomplete="off" spellcheck="false" placeholder="La notion" aria-label="Notion ' + (i + 1) + '"><button class="btn petit" type="submit">Vérifier</button><span class="def-m" role="status"></span></form>') + "</li>";
    }).join("") + "</ol>";
    if (!fini) {
      h += '<form class="mot-f" id="f-mot"><label for="mot-in"><b>Le mot mystère</b> (' + mot.length + ' lettres)</label><input id="mot-in" autocomplete="off" spellcheck="false" maxlength="20"><button class="btn pri" type="submit">Ouvrir le coffre</button></form>' +
        '<p class="msg" id="m-mot" role="status">' + (c.essais ? c.essais + " essai" + (c.essais > 1 ? "s" : "") + " faux." : "") + "</p>" +
        '<div class="secours"><p class="lib-sec">Vous séchez ?</p><div class="secours-btns">' +
        '<button type="button" class="btn beige" id="b-ind">Indice : révéler une notion (' + signe(B.indice) + ")</button>" +
        '<button type="button" class="btn" id="b-cle">Acheter la clé (' + signe(B.cle) + ")</button>" +
        '<button type="button" class="btn" id="b-gage">Tenter un gage (0 € si réussi, ' + signe(B.gage_ko) + " si raté)</button></div>" +
        '<p class="note">Le gage est un mini-jeu d\'équipe d\'une minute, tiré au sort, joué en silence ou à voix basse. Réussi ou raté, le coffre s\'ouvre.</p></div>';
    } else {
      var txt = { trouve: "Mot mystère trouvé : " + signe(B.code), cle: "Clé achetée : " + signe(B.cle), gage_ok: "Gage réussi : le coffre s'ouvre sans frais", gage_ko: "Gage raté : " + signe(B.gage_ko) + ", mais le coffre s'ouvre" }[c.statut];
      h += '<p class="resultat"><span class="tampon' + (c.statut === "trouve" || c.statut === "gage_ok" ? " vert" : "") + '" id="tampon">Coffre ouvert</span> Le mot était <b>' + mot + "</b>. " + txt + ".</p>" +
        '<p><button type="button" class="btn pri grand" data-aller="' + (n < 6 ? "m" + (n + 1) : "verdict") + '">' + (n < 6 ? "Mission " + (n + 1) + " →" : "Rédiger le verdict →") + "</button></p>";
    }
    return h + "</section>";
  }
  function breakingBloc(n) {
    var b = D.breaking[n];
    return '<section class="breaking-bloc mt"><div class="bk-bandeau">Breaking news n° ' + b.n + "</div>" + (b.logo ? '<div class="bk-logo">' + logo("moyen") + "</div>" : "") +
      "<h2>« " + esc(b.titre) + " »</h2><p>" + esc(b.texte) + '</p><p class="src">Source : ' + esc(b.source) + "</p>" +
      '<label class="ch"><span class="lab">La question : ' + esc(b.question) + '</span><textarea rows="3" data-k="bn' + b.n + '">' + esc(S.champs["bn" + b.n] || "") + "</textarea></label>" +
      '<p class="note">Une réponse d\'au moins une phrase rapporte ' + signe(B.breaking) + ".</p></section>";
  }
  function montrerBreaking(n) {
    var b = D.breaking[n]; S.bn[n] = true; sauver(true);
    var o = document.createElement("div");
    o.className = "bk-over"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Breaking news");
    o.innerHTML = '<div class="bk-boite"><div class="bk-bandeau grand">BREAKING NEWS</div><div class="bk-ligne"><span class="bk-heure">' + hm(now()) + "</span>" + (b.logo ? logo("moyen") : "") + "</div><h2>« " + esc(b.titre) + " »</h2><p>" + esc(b.texte) +
      '</p><p class="src">Source : ' + esc(b.source) + '</p><p class="bk-q"><b>La question :</b> ' + esc(b.question) + '</p><p><button type="button" class="btn pri grand" id="bk-ok">Compris : on y répond dans la mission</button></p></div>';
    document.body.appendChild(o);
    var ok = $("#bk-ok", o); ok.focus();
    function fermer() { o.remove(); var t = $('[data-k="bn' + b.n + '"]'); if (t) t.scrollIntoView({ block: "center" }); }
    ok.addEventListener("click", fermer);
    o.addEventListener("keydown", function (ev) { if (ev.key === "Escape") fermer(); });
  }

  function vueVerdict() {
    var opts = D.missions.map(function (m) { return "Mission " + m.id + " · " + m.titre; }).concat(["Breaking news 1", "Breaking news 2", "Breaking news 3"]);
    var sel = function (k) { var v = S.champs[k] || ""; return '<select data-k="' + k + '"><option value="">Choisir…</option>' + opts.map(function (o) { return '<option' + (v === o ? " selected" : "") + ">" + esc(o) + "</option>"; }).join("") + "</select>"; };
    var h = '<div class="titre-vue"><div class="kick">Fin de l\'enquête · 15 min</div><h1>' + esc(D.verdict.titre) + '</h1><p class="p-sous">' + esc(D.verdict.consigne) + "</p></div>";
    h += '<section class="bloc"><label class="ch"><span class="lab">Votre recommandation au DRH (5 lignes)</span><textarea rows="6" data-k="verdict">' + esc(S.champs.verdict || "") + "</textarea></label>" +
      '<div class="grille2"><div><span class="lab">Preuve 1</span>' + sel("p1m") + '<label class="ch"><span class="lab sr">Le fait</span><textarea rows="2" data-k="p1f" placeholder="Le fait, avec sa source">' + esc(S.champs.p1f || "") + "</textarea></label></div>" +
      '<div><span class="lab">Preuve 2</span>' + sel("p2m") + '<label class="ch"><span class="lab sr">Le fait</span><textarea rows="2" data-k="p2f" placeholder="Le fait, avec sa source">' + esc(S.champs.p2f || "") + "</textarea></label></div></div></section>";
    h += '<section class="bloc mt formateur"><h2 class="h-sec">Réservé au formateur</h2>' + (S.bonus ? "<p>Bonus du verdict attribué : <b>" + signe(S.bonus.v) + "</b>.</p>" : "") +
      '<form id="f-form" class="form-ligne"><label>Code formateur <input type="password" id="ff-code" autocomplete="off"></label><label>Bonus (0 à ' + B.verdict_max + ' €) <input type="number" id="ff-val" min="0" max="' + B.verdict_max + '" step="100"></label><button class="btn" type="submit">Attribuer</button></form><p class="msg" id="m-form" role="status"></p></section>';
    h += '<p class="mt"><button type="button" class="btn pri grand" data-aller="envoi">Télécharger et envoyer le PDF →</button></p>';
    return h;
  }

  function resume() {
    return D.missions.map(function (m) {
      var e = em(m.id), c = e.coffre, nb = 0, bons = 0;
      m.blocs.forEach(function (b) { b.items.forEach(function (it) { nb++; if (e.rep[it.id] != null && e.rep[it.id] === (Q[it.id] || {}).r) bons++; }); });
      var st = { trouve: "Mot trouvé", cle: "Clé achetée", gage_ok: "Gage réussi", gage_ko: "Gage raté" }[c.statut] || (e.ouv ? "Pas encore" : "Fermée");
      return ["Mission " + m.id + " · " + m.titre, bons + " / " + nb, st, String(c.indices.length), String(c.essais || 0)];
    });
  }
  function vueEnvoi() {
    var fini = coffreFait(6) && S.champs.verdict;
    var h = '<div class="titre-vue"><div class="kick">Le rendu</div><h1>Télécharger et envoyer votre PDF</h1><p class="p-sous">Le PDF contient tout votre travail : vos réponses, vos textes, les Breaking news, le verdict et la trésorerie.</p></div>';
    if (!fini) h += '<p class="bloc beige">⚠ Le jeu n\'est pas fini. Vous pouvez télécharger un PDF provisoire, mais envoyez le PDF définitif à la fin.</p>';
    h += '<section class="bloc mt"><h2 class="h-sec">Où vous en êtes</h2><div class="tbl"><table class="cc"><thead><tr><th>Mission</th><th>Bonnes réponses</th><th>Coffre</th><th>Indices</th><th>Mots faux</th></tr></thead><tbody>' +
      resume().map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div><p>Trésorerie : <b>" + euros(solde()) + "</b></p></section>";
    var sujet = "CEJM Dossier Michelin : cabinet " + (S.equipe || "");
    h += '<section class="bloc mt envoi"><h2 class="h-sec">1. Téléchargez le PDF</h2><p><button type="button" class="btn pri grand" id="b-pdf">Télécharger le PDF</button></p><p class="msg ok" id="m-pdf" role="status">' + (S.pdf ? "Dernier PDF téléchargé à " + hm(S.pdf) : "") + "</p>" +
      '<p class="note">Le fichier arrive dans le dossier Téléchargements : <b>' + esc(nomFichier()) + '</b>. Si rien ne se télécharge : <button type="button" class="lien" id="b-print">imprimer et choisir « Enregistrer au format PDF »</button>.</p></section>';
    h += '<section class="bloc mt envoi"><h2 class="h-sec">2. Envoyez-le</h2><p>En pièce jointe, à <b>' + D.email + '</b> <button type="button" class="btn petit" data-copie="' + D.email + '">Copier</button></p><p>Objet : <b>' + esc(sujet) + '</b> <button type="button" class="btn petit" data-copie="' + esc(sujet) + '">Copier</button></p>' +
      '<p><a class="btn" id="b-mail" href="' + esc(lienMail(sujet)) + '">Ouvrir ma messagerie</a></p><p class="note">Si la messagerie ne s\'ouvre pas, passez par votre messagerie habituelle et joignez le PDF.</p></section>';
    h += '<section class="bloc mt"><h2 class="h-sec">Changer d\'ordinateur</h2><p>Téléchargez la sauvegarde, puis sur l\'autre ordinateur : page d\'accueil, « Reprendre une sauvegarde ».</p><p><button type="button" class="btn" id="b-save">Télécharger la sauvegarde</button></p></section>';
    return h;
  }
  function nomFichier() { var d = new Date(S.debut || now()); return "CEJM_Michelin_" + (norm(S.equipe).slice(0, 24) || "CABINET") + "_" + d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2) + ".pdf"; }
  function lienMail(sujet) {
    var corps = "Bonjour,\n\nVeuillez trouver ci-joint le PDF du cabinet " + (S.equipe || "") + " pour le jeu Dossier Michelin.\n\nMembres : " + S.membres.filter(Boolean).join(", ") + "\nTrésorerie : " + euros(solde()).replace(/ | /g, " ") + "\n\nCordialement";
    return "mailto:" + D.email + "?subject=" + encodeURIComponent(sujet) + "&body=" + encodeURIComponent(corps);
  }

  /* ---------- Événements ---------- */
  function brancher(id) {
    var v = $("#vue");
    $$("[data-k]", v).forEach(function (el) {
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", function () { S.champs[el.getAttribute("data-k")] = el.value; sauver(); majStatut(); });
    });
    if (id === "accueil") brancherAccueil();
    if (id[0] === "m") brancherMission(+id.slice(1));
    if (id === "verdict") brancherVerdict();
    if (id === "envoi") brancherEnvoi();
  }
  function brancherAccueil() {
    var eq = $("#f-eq");
    if (eq) eq.addEventListener("input", function () { S.equipe = eq.value.trim(); sauver(); });
    $$(".f-mb").forEach(function (m) { m.addEventListener("input", function () { S.membres[+m.getAttribute("data-i")] = m.value.trim(); sauver(); }); });
    var b = $("#b-lancer");
    if (b) b.addEventListener("click", function () {
      var msg = $("#m-lancer");
      if (!S.equipe) { msg.textContent = "Donnez un nom à votre cabinet."; eq.focus(); return; }
      if (!S.membres.filter(Boolean).length) { msg.textContent = "Écrivez le nom d'au moins un membre."; return; }
      if (!$("#f-lu").checked) { msg.textContent = "Cochez « Nous avons lu les règles »."; return; }
      S.debut = now(); sauver(true); aller("m1");
    });
    var rep = $("#f-reprise");
    if (rep) rep.addEventListener("change", function () {
      var f = rep.files && rep.files[0]; if (!f) return;
      var l = new FileReader();
      l.onload = function () {
        try { var o = JSON.parse(l.result); if (!o || o.v !== 1 || !o.debut || !o.missions) throw 0; S = o; sauver(true); rendre(); alerte("Sauvegarde reprise : vous repartez où vous en étiez."); }
        catch (e) { alerte("Ce fichier n'est pas une sauvegarde du Dossier Michelin."); }
      };
      l.readAsText(f);
    });
  }
  function brancherMission(n) {
    var v = $("#vue"), e = em(n), c = e.coffre, mot = (CO[n] || {}).mot || "";
    majTemps();
    $$(".opt", v).forEach(function (b) {
      b.addEventListener("click", function () {
        var q = b.getAttribute("data-q"), i = +b.getAttribute("data-i");
        if (e.rep[q] != null) return;
        e.rep[q] = i;
        if (Q[q] && Q[q].r === i) noter("Mission " + n + " : bonne réponse", B.bonne);
        sauver(true);
        var it = $("#it-" + q), tmp = document.createElement("div");
        var def = null; MIS[n].blocs.forEach(function (bl) { bl.items.forEach(function (x) { if (x.id === q) def = x; }); });
        tmp.innerHTML = itemHTML(def); it.replaceWith(tmp.firstChild);
        majStatut();
      });
    });
    $$(".def-f", v).forEach(function (f) {
      f.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var i = +f.getAttribute("data-def"), val = norm($("input", f).value), ok = ((CO[n] || {}).notions || [])[i] || [];
        if (!val) return;
        if (ok.indexOf(val) >= 0) { c.trouvees[i] = true; sauver(true); rendreCoffre(n); }
        else { var m = $(".def-m", f); m.textContent = "Ce n'est pas ça. Relisez l'indice."; var inp = $("input", f); inp.classList.remove("tremble"); void inp.offsetWidth; inp.classList.add("tremble"); }
      });
    });
    var fm = $("#f-mot");
    if (fm) fm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var val = norm($("#mot-in").value); if (!val) return;
      if (val === mot) { ouvrir(n, "trouve"); }
      else {
        c.essais++; noter("Mission " + n + " : mot mystère faux (" + val + ")", B.erreur); sauver(true); majStatut();
        $("#m-mot").textContent = "Ce n'est pas le bon mot (" + signe(B.erreur) + "). Trouvez d'autres notions pour compléter les lettres.";
        var inp = $("#mot-in"); inp.classList.remove("tremble"); void inp.offsetWidth; inp.classList.add("tremble");
      }
    });
    var bi = $("#b-ind");
    if (bi) bi.addEventListener("click", function () {
      var defs = MIS[n].coffre.defs, cible = -1;
      for (var i = 0; i < defs.length; i++) if (!c.trouvees[i] && c.indices.indexOf(i) < 0) { cible = i; break; }
      if (cible < 0) { alerte("Toutes les notions sont déjà trouvées : lisez les initiales !"); return; }
      if (!confirm("Révéler une notion coûte " + euros(-B.indice) + ". On y va ?")) return;
      c.indices.push(cible); noter("Mission " + n + " : indice (une notion révélée)", B.indice); sauver(true); rendreCoffre(n);
    });
    var bc = $("#b-cle");
    if (bc) bc.addEventListener("click", function () { if (confirm("Acheter la clé coûte " + euros(-B.cle) + ". Le mot mystère sera donné. Confirmer ?")) ouvrir(n, "cle"); });
    var bg = $("#b-gage");
    if (bg) bg.addEventListener("click", function () {
      if (!confirm("Tenter un gage ? Réussi du premier coup : 0 €. Raté : " + euros(-B.gage_ko) + ". Dans les deux cas, le coffre s'ouvre.")) return;
      lancerGage(n);
    });
  }
  function rendreCoffre(n) { var z = $("#coffre"), t = document.createElement("div"); t.innerHTML = coffreHTML(n); z.replaceWith(t.firstChild); brancherMission(n); majStatut(); rendreNav(); }
  function ouvrir(n, statut) {
    var c = em(n).coffre;
    c.statut = statut; c.t = now();
    if (statut === "trouve") noter("Mission " + n + " : mot mystère trouvé", B.code);
    if (statut === "cle") noter("Mission " + n + " : clé achetée", B.cle);
    if (statut === "gage_ok") noter("Mission " + n + " : gage réussi", B.gage_ok);
    if (statut === "gage_ko") noter("Mission " + n + " : gage raté", B.gage_ko);
    sauver(true); rendreCoffre(n);
    var cf = $("#coffre"); if (cf) cf.scrollIntoView({ block: "start" });
    var t = $("#tampon");
    if (t && t.animate && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches))
      t.animate([{ transform: "rotate(-4deg) scale(2.2)", opacity: 0 }, { transform: "rotate(-4deg) scale(.92)", opacity: 1, offset: .7 }, { transform: "rotate(-4deg) scale(1)", opacity: 1 }], { duration: 650, easing: "ease-out" });
  }
  function majTemps() {
    var el = $("#temps-m"); if (!el) return;
    var n = +el.getAttribute("data-n"), e = em(n), cons = (D.plan.filter(function (x) { return x.id === n; })[0] || {}).duree;
    if (!e.ouv) return;
    var t = jeu(e.ouv, e.coffre.t || now());
    el.textContent = "Temps conseillé : " + cons + " min · temps passé : " + duree(t) + (e.coffre.t ? " (coffre ouvert)" : "");
    el.className = "temps" + (!e.coffre.t && t > cons * 60000 ? " retard" : "");
  }

  /* ---------- Les gages ---------- */
  function lancerGage(n) {
    var types = ["tabou", "dessin", "anagramme", "vrac", "intrus", "sprint"];
    var dispo = types.filter(function (t) { return S.gages_vus.indexOf(t) < 0; });
    if (!dispo.length) { S.gages_vus = []; dispo = types; }
    var type = dispo[alea(dispo.length)]; S.gages_vus.push(type); sauver(true);
    var T = D.gages_types[type], fin = false, reste = T.duree, minuteur = null;
    var o = document.createElement("div");
    o.className = "gage-over"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Gage");
    var corps = "", verifier = null;

    if (type === "tabou" || type === "dessin") {
      var it = GA[type][alea(GA[type].length)];
      corps = '<div class="g-secret"><p class="g-lecteur">Pour le ' + (type === "tabou" ? "lecteur" : "dessinateur") + ' seulement :</p><p class="g-mot" id="g-mot">' + esc(it.mot) + "</p>" +
        (it.interdits ? '<p class="g-interdits">Mots interdits : <b>' + it.interdits.map(esc).join("</b> · <b>") + "</b></p>" : "") +
        '<button type="button" class="btn petit" id="g-cacher">Cacher la notion</button></div>' +
        '<label class="ch"><span class="lab">L\'équipe tape la notion trouvée</span><input type="text" id="g-rep" autocomplete="off"></label>';
      verifier = function () { return it.ok.indexOf(norm($("#g-rep", o).value)) >= 0; };
    } else if (type === "anagramme") {
      var w = GA.anagramme[alea(GA.anagramme.length)], sc = w;
      while (sc === w) sc = melanger(w.split("")).join("");
      corps = '<p class="g-ana">' + sc.split("").join(" ") + '</p><label class="ch"><span class="lab">La notion</span><input type="text" id="g-rep" autocomplete="off"></label>';
      verifier = function () { return norm($("#g-rep", o).value) === w; };
    } else if (type === "vrac") {
      var phrase = GA.vrac[alea(GA.vrac.length)], mots = phrase.split(" "), choix = [];
      var ordre = melanger(mots.map(function (m, i) { return i; }));
      corps = '<p class="g-phrase" id="g-phrase" aria-live="polite">…</p><div class="g-mots">' + ordre.map(function (i) { return '<button type="button" class="btn petit g-m" data-i="' + i + '">' + esc(mots[i]) + "</button>"; }).join("") + '</div><p><button type="button" class="lien" id="g-eff">Tout effacer</button></p>';
      verifier = function () { return choix.map(function (i) { return mots[i]; }).join(" ") === phrase; };
      o.addEventListener("click", function (ev) {
        var b = ev.target.closest(".g-m");
        if (b && !b.disabled) { choix.push(+b.getAttribute("data-i")); b.disabled = true; $("#g-phrase", o).textContent = choix.map(function (i) { return mots[i]; }).join(" "); }
        if (ev.target.id === "g-eff") { choix = []; $$(".g-m", o).forEach(function (x) { x.disabled = false; }); $("#g-phrase", o).textContent = "…"; }
      });
    } else if (type === "intrus") {
      var series = melanger(GA.intrus).slice(0, 3), rep = [];
      corps = series.map(function (s, k) {
        var ord = melanger([0, 1, 2, 3]);
        return '<div class="g-serie"><p class="lab">Série ' + (k + 1) + "</p>" + ord.map(function (i) { return '<button type="button" class="opt g-int" data-s="' + k + '" data-i="' + i + '">' + esc(s.serie[i]) + "</button>"; }).join("") + "</div>";
      }).join("");
      verifier = function () { return series.every(function (s, k) { return rep[k] === s.r; }); };
      o.addEventListener("click", function (ev) {
        var b = ev.target.closest(".g-int"); if (!b) return;
        var k = +b.getAttribute("data-s"); rep[k] = +b.getAttribute("data-i");
        $$('.g-int[data-s="' + k + '"]', o).forEach(function (x) { x.classList.toggle("choisie", x === b); });
      });
    } else {
      var qs = melanger(GA.sprint).slice(0, 5), r2 = [];
      corps = qs.map(function (q, k) { return '<div class="g-vf"><p>' + (k + 1) + ". " + esc(q.q) + '</p><button type="button" class="opt g-v" data-k="' + k + '" data-r="1">Vrai</button> <button type="button" class="opt g-v" data-k="' + k + '" data-r="0">Faux</button></div>'; }).join("");
      verifier = function () { var bons = 0; qs.forEach(function (q, k) { if (r2[k] === q.r) bons++; }); return bons >= 4; };
      o.addEventListener("click", function (ev) {
        var b = ev.target.closest(".g-v"); if (!b) return;
        var k = +b.getAttribute("data-k"); r2[k] = b.getAttribute("data-r") === "1";
        $$('.g-v[data-k="' + k + '"]', o).forEach(function (x) { x.classList.toggle("choisie", x === b); });
      });
    }
    o.innerHTML = '<div class="gage-boite"><div class="g-tete"><span class="tag noir">Gage</span><h2>' + esc(T.nom) + '</h2><span class="g-chrono" id="g-chrono">' + T.duree + ' s</span></div><p class="g-regle">' + esc(T.regle) + "</p>" +
      '<div id="g-corps" class="g-corps" hidden>' + corps + '</div><p class="g-actions"><button type="button" class="btn pri grand" id="g-go">Prêts ? Lancer le chrono</button><button type="button" class="btn pri grand" id="g-val" hidden>Valider</button></p><p class="g-res" id="g-res" role="status"></p></div>';
    document.body.appendChild(o);
    $("#g-go", o).focus();
    function terminer(reussi) {
      if (fin) return; fin = true; clearInterval(minuteur);
      $("#g-val", o).hidden = true;
      $("#g-res", o).innerHTML = (reussi ? "<b>✓ Gage réussi !</b> Le coffre s'ouvre sans frais." : "<b>✗ Gage raté.</b> " + signe(B.gage_ko) + ", mais le coffre s'ouvre quand même.") +
        '<br><button type="button" class="btn pri" id="g-fin">Ouvrir le coffre</button>';
      $("#g-res", o).className = "g-res " + (reussi ? "ok" : "ko");
      $("#g-fin", o).focus();
      $("#g-fin", o).addEventListener("click", function () { o.remove(); ouvrir(n, reussi ? "gage_ok" : "gage_ko"); });
    }
    $("#g-go", o).addEventListener("click", function () {
      $("#g-go", o).hidden = true; $("#g-corps", o).hidden = false; $("#g-val", o).hidden = false;
      var f = $("#g-rep", o); if (f) f.focus();
      minuteur = setInterval(function () {
        reste--; var ch = $("#g-chrono", o); ch.textContent = Math.max(0, reste) + " s"; ch.classList.toggle("urgent", reste <= 10);
        if (reste <= 0) terminer(false);
      }, 1000);
    });
    var cacher = $("#g-cacher", o);
    if (cacher) cacher.addEventListener("click", function () { var mm = $("#g-mot", o); mm.hidden = !mm.hidden; cacher.textContent = mm.hidden ? "Revoir la notion" : "Cacher la notion"; });
    $("#g-val", o).addEventListener("click", function () { terminer(verifier()); });
    o.addEventListener("keydown", function (ev) { if (ev.key === "Enter" && ev.target.id === "g-rep") terminer(verifier()); });
  }

  /* ---------- Verdict et envoi ---------- */
  function brancherVerdict() {
    $("#f-form").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var code = norm($("#ff-code").value), val = Math.round(+$("#ff-val").value || 0);
      sha256(code).then(function (h) {
        var m = $("#m-form");
        if (h !== SEC.f) { m.textContent = "Code formateur incorrect."; return; }
        if (val < 0 || val > B.verdict_max) { m.textContent = "Le bonus va de 0 à " + B.verdict_max + " €."; return; }
        S.bonus = { v: val, t: now() }; sauver(true); rendre();
      });
    });
  }
  function brancherEnvoi() {
    $("#b-pdf").addEventListener("click", function () {
      var m = $("#m-pdf"); m.textContent = "Préparation du PDF…";
      setTimeout(function () {
        try {
          var url = URL.createObjectURL(construirePDF()), a = document.createElement("a");
          a.href = url; a.download = nomFichier(); document.body.appendChild(a); a.click();
          setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
          S.pdf = now(); sauver(true); rendreNav();
          m.innerHTML = "✓ PDF téléchargé à " + hm(S.pdf) + " : <b>" + esc(nomFichier()) + "</b>. Passez à l'étape 2.";
        } catch (err) { m.textContent = "Le PDF n'a pas pu être créé (" + err.message + "). Utilisez « imprimer » ci-dessous."; }
      }, 30);
    });
    $("#b-print").addEventListener("click", imprimer);
    $("#b-save").addEventListener("click", function () {
      var url = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: "application/json" })), a = document.createElement("a");
      a.href = url; a.download = nomFichier().replace(/\.pdf$/, "_sauvegarde.json"); document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
    });
    $$("[data-copie]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = b.getAttribute("data-copie"), fait = function () { b.textContent = "Copié ✓"; setTimeout(function () { b.textContent = "Copier"; }, 1800); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(fait, function () { prompt("Copiez :", t); }); else prompt("Copiez :", t);
      });
    });
  }

  /* ---------- Le rapport (PDF et impression) ---------- */
  function modele() {
    var m = [], fini = coffreFait(6) && S.champs.verdict, t = now();
    m.push({ t: "h1", v: "Dossier Michelin · le rapport du cabinet" });
    m.push({ t: "p", v: "CEJM · BTS GPME · Thème 5, les mutations du travail (chapitres 7 à 12)", c: "gris" });
    m.push({ t: "encadre", lignes: [
      { t: "Cabinet : " + (S.equipe || "(sans nom)"), f: "B", size: 13 },
      { t: "Membres : " + (S.membres.filter(Boolean).join(", ") || "(non renseignés)") },
      { t: "Date : " + new Date(S.debut || t).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) },
      { t: "Jeu lancé à " + (S.debut ? hm(S.debut) : "-") + " · PDF créé à " + hm(t) + " · temps de jeu : " + (S.debut ? duree(ecoule()) : "-") + (S.debut && tempsPause(S.debut, t) > 0 ? " · pauses : " + duree(tempsPause(S.debut, t)) : "") },
      { t: "Trésorerie finale : " + euros(solde()), f: "B", size: 12 },
      { t: fini ? "Jeu terminé." : "PDF PROVISOIRE : jeu non terminé.", f: "B", coul: fini ? [0.11, 0.48, 0.29] : [0.66, 0.15, 0.18] },
    ] });
    m.push({ t: "h2", v: "Tableau de bord" });
    m.push({ t: "table", cols: [{ label: "Mission", w: 2.4 }, { label: "Bonnes réponses", w: 1 }, { label: "Coffre", w: 1 }, { label: "Indices", w: 0.7 }, { label: "Mots faux", w: 0.7 }], rows: resume() });
    m.push({ t: "h3", v: "La trésorerie" });
    m.push({ t: "table", cols: [{ label: "Heure", w: 0.6 }, { label: "Motif", w: 3 }, { label: "Montant", w: 0.9 }],
      rows: [["Départ", "Budget de départ", euros(B.depart)]].concat(S.journal.map(function (j) { return [hm(j.t), j.m, signe(j.v)]; }), bonusListe().map(function (b) { return ["Bonus", b.m, signe(b.v)]; }), [["", "Trésorerie finale", euros(solde())]]) });
    m.push({ t: "h2", v: "Le verdict au DRH" });
    m.push({ t: "champ", label: "La recommandation", v: S.champs.verdict || "" });
    m.push({ t: "champ", label: "Preuve 1 : " + (S.champs.p1m || "(mission non choisie)"), v: S.champs.p1f || "" });
    m.push({ t: "champ", label: "Preuve 2 : " + (S.champs.p2m || "(mission non choisie)"), v: S.champs.p2f || "" });
    D.missions.forEach(function (mi) {
      var e = em(mi.id);
      m.push({ t: "h2", v: "Mission " + mi.id + " · " + mi.titre, sous: mi.chap });
      if (D.breaking[mi.id]) { var b = D.breaking[mi.id]; m.push({ t: "champ", label: "Breaking news " + b.n + " : " + b.question, v: S.champs["bn" + b.n] || "" }); }
      var rows = [];
      mi.blocs.forEach(function (bl) { bl.items.forEach(function (it) {
        var r = e.rep[it.id], sol = Q[it.id] || {};
        rows.push([it.enonce, r == null ? "(pas de réponse)" : it.options[r], r == null ? "-" : r === sol.r ? "Juste" : "Faux, réponse : " + it.options[sol.r]]);
      }); });
      m.push({ t: "table", titre: "Les questions", cols: [{ label: "Question", w: 3 }, { label: "Réponse du cabinet", w: 1.4 }, { label: "Correction", w: 1.4 }], rows: rows });
      m.push({ t: "champ", label: mi.redaction.label, v: S.champs[mi.redaction.k] || "" });
      var c = e.coffre;
      m.push({ t: "p", v: "Coffre : " + ({ trouve: "mot mystère trouvé", cle: "clé achetée", gage_ok: "gage réussi", gage_ko: "gage raté" }[c.statut] || "pas encore ouvert") + " · notions trouvées : " + c.trouvees.filter(Boolean).length + " / " + mi.coffre.defs.length + " · indices : " + c.indices.length + " · mots faux : " + (c.essais || 0) + "." });
    });
    m.push({ t: "p", v: "Document produit par le jeu Dossier Michelin. Faits réels et sourcés ; " + D.mention, c: "gris" });
    return m;
  }
  function construirePDF() {
    var doc = new window.MiniPDF({ titre: "Dossier Michelin · " + (S.equipe || "Cabinet"), pied: "Dossier Michelin · CEJM thème 5 · cabinet " + (S.equipe || "") + " · " + new Date().toLocaleDateString("fr-FR") });
    modele().forEach(function (b) {
      if (b.t === "h1") doc.h1(b.v);
      else if (b.t === "h2") doc.h2(b.v, b.sous);
      else if (b.t === "h3") doc.h3(b.v);
      else if (b.t === "p") doc.texte(b.v, { size: 9.5, coul: b.c === "gris" ? [0.35, 0.35, 0.33] : null, apres: 8 });
      else if (b.t === "encadre") doc.encadre(b.lignes);
      else if (b.t === "champ") doc.champ(b.label, b.v);
      else if (b.t === "table") { if (b.titre) doc.texte(b.titre, { size: 8.5, f: "B", coul: [0.35, 0.35, 0.33], apres: 3 }); doc.tableau(b.cols, b.rows, { premiereGras: false }); }
    });
    return doc.blob();
  }
  function imprimer() {
    $("#impression").innerHTML = modele().map(function (b) {
      if (b.t === "h1") return "<h1>" + esc(b.v) + "</h1>";
      if (b.t === "h2") return "<h2>" + esc(b.v) + "</h2>" + (b.sous ? '<p class="gris">' + esc(b.sous) + "</p>" : "");
      if (b.t === "h3") return "<h3>" + esc(b.v) + "</h3>";
      if (b.t === "p") return '<p class="' + (b.c || "") + '">' + esc(b.v) + "</p>";
      if (b.t === "encadre") return '<div class="enc">' + b.lignes.map(function (l) { return "<p" + (l.f === "B" ? ' style="font-weight:700"' : "") + ">" + esc(l.t) + "</p>"; }).join("") + "</div>";
      if (b.t === "champ") return '<p class="lab-i">' + esc(b.label) + '</p><p class="val-i">' + (String(b.v || "").trim() ? esc(b.v).replace(/\n/g, "<br>") : "<i>(non renseigné)</i>") + "</p>";
      if (b.t === "table") return (b.titre ? '<p class="lab-i">' + esc(b.titre) + "</p>" : "") + "<table><thead><tr>" + b.cols.map(function (c) { return "<th>" + esc(c.label) + "</th>"; }).join("") + "</tr></thead><tbody>" +
        b.rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
      return "";
    }).join("");
    document.body.classList.add("imprime");
    setTimeout(function () { window.print(); }, 60);
  }
  window.addEventListener("afterprint", function () { document.body.classList.remove("imprime"); });

  /* ---------- La pause ---------- */
  function montrerPause() {
    if ($(".pause-over")) return;
    var o = document.createElement("div");
    o.className = "pause-over"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Pause");
    o.innerHTML = '<div class="pause-boite"><p class="kick">Cabinet ' + esc(S.equipe) + '</p><h2>Pause</h2><p>Le chrono de votre équipe est arrêté depuis ' + hm(S.pause) + ". Votre travail est enregistré sur cet ordinateur.</p>" +
      '<p class="note">Vous pouvez laisser l\'ordinateur se mettre en veille : tout sera là au retour.</p><p><button type="button" class="btn pri grand" id="b-reprendre">Reprendre le jeu</button></p></div>';
    document.body.appendChild(o);
    $("#b-reprendre", o).focus();
    $("#b-reprendre", o).addEventListener("click", function () {
      S.pauses = S.pauses || []; S.pauses.push({ d: S.pause, f: now() }); S.pause = null; sauver(true);
      o.remove(); majStatut(); majTemps();
    });
  }
  $("#b-pause").addEventListener("click", function () {
    if (!lance() || S.pause) return;
    if ($(".gage-over")) { alerte("Terminez d'abord le gage en cours."); return; }
    S.pause = now(); sauver(true); majStatut(); montrerPause();
  });

  /* ---------- Démarrage ---------- */
  $("#frise").addEventListener("click", function (ev) { var b = ev.target.closest("[data-vue]"); if (b && !b.disabled) aller(b.getAttribute("data-vue")); });
  $("#vue").addEventListener("click", function (ev) { var b = ev.target.closest("[data-aller]"); if (b) aller(b.getAttribute("data-aller")); });
  $("#b-raz").addEventListener("click", function () {
    var t = prompt("Tout effacer sur cet ordinateur (réponses, trésorerie, chrono) ? C'est définitif.\nPour confirmer, tapez EFFACER :");
    if (t && norm(t) === "EFFACER") { S = neuf(); try { localStorage.removeItem(CLE); } catch (e) {} memoire = null; rendre(); }
  });
  window.addEventListener("beforeunload", function () { sauver(true); });
  setInterval(function () { if (lance()) { majStatut(); majTemps(); } }, 1000);
  if (!Q.m1a) alerte("Le fichier des réponses n'a pas été chargé. Rechargez la page (touche F5).");
  rendre();
  if (S.vue && S.vue[0] === "m") { var n0 = +S.vue.slice(1); if (D.breaking[n0] && !S.bn[n0]) montrerBreaking(n0); }
  if (S.pause) montrerPause();
})();
