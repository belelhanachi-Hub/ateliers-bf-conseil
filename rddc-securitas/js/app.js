/* Securitas, agence Est lyonnais : le moteur côté équipes.
 * Un ordinateur = une équipe (3 au plus). Tout est enregistré dans le navigateur (localStorage, repli en mémoire).
 * Le formateur projette sa page ; à chaque reprise en main, il donne un code qui débloque l'étape suivante.
 * Chaque étape se termine par un PDF ; le PDF final regroupe tout.
 */
(function () {
  "use strict";
  var D = window.RDS, C = window.RDSC, SEC = window.RDS_S || {};
  var X = C.decodeE(SEC.e || "") || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = C.esc, hm = C.hm, T = C.now;
  var ET = D.etapes, IDX = {}; ET.forEach(function (e, i) { IDX[e.id] = i; });
  var ROLES_E = [["rec", "Nous recrutons : le recruteur et le service RH"], ["cand", "Nous jouons le candidat"], ["obsA", "Observateurs · mission A : la grille"], ["obsB", "Observateurs · mission B : les pièges"], ["obsC", "Observateurs · mission C : la trame et le chrono"]];
  var ROLES_R = [["anim", "Nous animons la réunion"], ["act", "Nous jouons des commerciaux"], ["juryA", "Jury A : la grille E2"], ["juryB", "Jury B : temps de parole et ordre du jour"]];
  var NOMS = D.equipe.map(function (m) { return m.nom; });
  var PRENOMS = D.equipe.map(function (m) { return m.nom.split(" ")[0]; });

  /* ---------- Stockage ---------- */
  var CLE = D.prefixe + "etat", memoire = null, stockageOK = true;
  function neuf() { return { v: 1, num: "", nom: "", membres: ["", "", ""], etape: 0, vue: "accueil", ouv: {}, pdf: {}, c: {}, quiz: {}, chr: {}, par: {}, dm: {}, bnvu: false, debut: null }; }
  function charger() {
    var v = null;
    try { v = localStorage.getItem(CLE); } catch (e) { stockageOK = false; }
    if (v == null) v = memoire;
    try { v = v ? JSON.parse(v) : null; } catch (e) { v = null; }
    return v && v.v === 1 ? v : neuf();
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
  function alerte(t) { var a = $("#alerte"); a.textContent = t; a.hidden = false; clearTimeout(alerte.m); alerte.m = setTimeout(function () { a.hidden = true; }, 7000); }
  function v(k) { var x = S.c[k]; return x == null ? "" : x; }
  function plein(k, n) { return String(v(k)).trim().length >= (n || 3); }
  function arr(k) { var x = S.c[k]; return Array.isArray(x) ? x : []; }
  function nombre(s) {
    if (s == null) return NaN;
    s = String(s).replace(/[−–—]/g, "-").replace(/,/g, ".").replace(/[%€\s]|k€|ke|k/gi, "");
    if (!/^[-+]?\d+(\.\d+)?$/.test(s)) return NaN;
    return parseFloat(s);
  }
  function fmt(n, d) { if (isNaN(n)) return "-"; var s = n.toFixed(d == null ? 1 : d).replace(".", ","); return s.replace(/,0+$/, ""); }
  function profilIdx(num) { var n = parseInt(num, 10); return n > 0 ? (n - 1) % D.profils.length : -1; }
  function journalPts(n) { return (n > 0 ? "+" : "") + n + " pts"; }
  function lance() { return S.etape >= 1; }
  function etapeCourante() { return ET[Math.min(S.etape, ET.length - 1)]; }

  /* ---------- Rôles ---------- */
  function roles(p) { var l = arr(p + "_roles"), R = p[0] === "e" ? ROLES_E : ROLES_R; return l.map(function (i) { return (R[i] || [])[0]; }).filter(Boolean); }
  function a(p, r) { return roles(p).indexOf(r) >= 0; }
  function candTeam(p) { var x = v(p + "_ct"); if (!x && a(p, "cand")) x = S.num; return x; }
  function nomsAnim(p) {
    var t = String(v(p + "_anims") || "").split(/[,;/]| et /).map(function (s) { return s.trim(); }).filter(Boolean);
    return [t[0] || "Animateur 1", t[1] || "Animateur 2", t[2] || "Animateur 3"];
  }
  function nomsAnimPrep() { return [v("r6_a1") || "A1", v("r6_a2") || "A2", v("r6_a3") || "A3"]; }

  /* ---------- L'analyse : valeurs attendues ---------- */
  var COLS_ANA = [["att", "Taux d'atteinte (%)"], ["ecart", "Écart (k€)"], ["tr", "Taux de transformation (%)"]];
  function attendu(i, j) {
    var m = D.equipe[i];
    if (j === "att") return m.ca / m.obj * 100;
    if (j === "ecart") return m.ca - m.obj;
    return m.contrats / m.devis * 100;
  }
  var TOT = (function () {
    var o = 0, c = 0, dv = 0, ct = 0;
    D.equipe.forEach(function (m) { o += m.obj; c += m.ca; dv += m.devis; ct += m.contrats; });
    return { obj: o, ca: c, att: c / o * 100, ecart: c - o, tr: ct / dv * 100, devis: dv, contrats: ct };
  })();
  var COLS_TOT = [["obj", "Objectif total (k€)"], ["ca", "CA réalisé total (k€)"], ["att", "Taux d'atteinte de l'équipe (%)"], ["ecart", "Écart de l'équipe (k€)"], ["tr", "Taux de transformation de l'équipe (%)"]];
  function verdictCellule(k, att) {
    var x = nombre(v(k));
    if (!plein(k, 1)) return "";
    if (isNaN(x)) return "ko";
    if (Math.abs(x - att) <= 0.55) return "ok";
    if (Math.abs(-x - att) <= 0.55 && att !== 0) return "signe";
    return "ko";
  }
  function anaCellules() {
    var l = [];
    D.equipe.forEach(function (m, i) { COLS_ANA.forEach(function (c) { l.push({ k: "ana_" + i + "_" + c[0], att: attendu(i, c[0]) }); }); });
    COLS_TOT.forEach(function (c) { l.push({ k: "anaT_" + c[0], att: TOT[c[0]] }); });
    return l;
  }

  /* ---------- Les points (calculés à partir de l'état, jamais cumulés) ---------- */
  function ptsEtape(id) {
    var L = [];
    function ajoute(lib, n) { if (n) L.push([lib, n]); }
    if (id === "prep") {
      var bons = D.quiz.filter(function (q) { return S.quiz[q.id] != null && X.quiz && X.quiz[q.id] && S.quiz[q.id] === X.quiz[q.id].r; }).length;
      ajoute("Quiz : " + bons + " bonne(s) réponse(s)", bons * 10);
      var kit = [0, 1, 2].every(function (r) { return plein("kit_" + r + "_1", 15); }) && plein("kit_acc", 10) && plein("kit_concl", 10);
      ajoute("Kit recruteur complet (3 questions STAR, accueil, conclusion)", kit ? 20 : 0);
      ajoute("Personnage préparé", plein("perso_phr", 20) ? 10 : 0);
    }
    if (id === "e1" || id === "e2") {
      var p = id;
      if (a(p, "rec")) ajoute("Recruteurs : décision argumentée", (v(p + "_dec") !== "" && plein(p + "_pq", 20)) ? 20 : 0);
      if (a(p, "cand")) ajoute("Candidat : mission D (le piège a-t-il été déjoué ?)", (arr(p + "_md").length && plein(p + "_mdt", 10)) ? 20 : 0);
      if (a(p, "obsA")) ajoute("Mission A : la grille", ([0, 1, 2, 3, 4].every(function (i) { return v(p + "_a" + i) !== ""; }) && v(p + "_aret") !== "") ? 20 : 0);
      if (a(p, "obsB")) ajoute("Mission B : les pièges", (arr(p + "_bq").length && plein(p + "_breac", 10)) ? 20 : 0);
      if (a(p, "obsC")) ajoute("Mission C : la trame et le chrono", (arr(p + "_ct6").length >= 3 && v(p + "_cstar") !== "") ? 20 : 0);
      if (S.dm[p] && S.dm[p].ok) ajoute("Cas particulier démasqué", 30);
    }
    if (id === "ana") {
      var ok = anaCellules().filter(function (c) { return verdictCellule(c.k, c.att) === "ok"; }).length;
      ajoute("Tableau : " + ok + " cellule(s) juste(s) sur " + anaCellules().length, ok * 5);
      var dg = D.equipe.filter(function (m, i) { return plein("anad_" + i + "_2", 5); }).length;
      ajoute("Diagnostic : au moins 4 actions correctives", dg >= 4 ? 20 : 0);
      ajoute("Les 3 constats de l'équipe", plein("ana_constats", 30) ? 10 : 0);
    }
    if (id === "prepr") {
      var rub = rubriques();
      rub.forEach(function (r, i) { ajoute("Rubrique " + (i + 1) + " complète", r ? 10 : 0); });
      ajoute("Objectifs du T4 : le total fait " + D.obj_t4 + " k€", sommeT4().ok ? 20 : 0);
      ajoute("Ordre du jour : 15 min, chacun anime au moins 3 min", odj().ok ? 20 : 0);
      ajoute("Breaking news : clé de répartition rédigée", plein("bn_rep", 15) ? 20 : 0);
    }
    if (id === "r1" || id === "r2") {
      var q = id;
      if (a(q, "anim")) ajoute("Animateurs : auto-débrief", plein(q + "_deb", 20) ? 20 : 0);
      if (a(q, "act")) { var n = arr(q + "_persos").filter(function (i) { return v(q + "_ok_" + i) !== ""; }).length; ajoute("Commerciaux : retour sur l'objectif caché", Math.min(3, n) * 10); }
      if (a(q, "juryA")) { var nn = 0; D.grille_e2.forEach(function (g, ci) { g.crit.forEach(function (x, j) { if (v(q + "_g_" + ci + "_" + j) !== "") nn++; }); }); ajoute("Jury A : grille E2 et questions", (nn >= 12 && plein(q + "_jq", 15)) ? 20 : 0); }
      if (a(q, "juryB")) { var pr = S.par[q + "_par"], tot = pr ? totalParole(pr) : 0; ajoute("Jury B : temps de parole et ordre du jour", (tot >= 60000 && arr(q + "_chk").length >= 5) ? 20 : 0); }
    }
    if (id === "bonus") {
      ajoute("Mission bonus 1 : le post LinkedIn", (plein("b1_acc", 10) && plein("b1_txt", 30)) ? 20 : 0);
      ajoute("Mission bonus 2 : la charte numérique", [1, 2, 3, 4, 5].filter(function (i) { return plein("b2_" + i, 8); }).length >= 4 ? 20 : 0);
      ajoute("Mission bonus 3 : le RACI de l'appel d'offres", raciOk() ? 20 : 0);
    }
    if (id === "bilan") ajoute("Auto-évaluation complète", D.autoeval.every(function (x, i) { return v("auto_" + i) !== ""; }) ? 10 : 0);
    return L;
  }
  function ptsTotal() { var t = 0; ET.concat([{ id: "bonus" }]).forEach(function (e) { ptsEtape(e.id).forEach(function (x) { t += x[1]; }); }); return t; }
  function ptsDe(id) { return ptsEtape(id).reduce(function (s, x) { return s + x[1]; }, 0); }

  /* ---------- Calculs de la préparation de réunion ---------- */
  function sommeT4() {
    var s = 0, n = 0;
    D.equipe.forEach(function (m, i) { var x = nombre(v("r3o_" + i + "_0")); if (!isNaN(x)) { s += x; n++; } });
    return { s: s, n: n, ok: n === D.equipe.length && Math.abs(s - D.obj_t4) < 0.01 };
  }
  function odj() {
    var t = 0, par = [0, 0, 0], lignes = 0;
    for (var r = 0; r < 6; r++) {
      var d = nombre(v("odj_" + r + "_1")), q = v("odj_" + r + "_2");
      if (!isNaN(d)) { t += d; lignes++; var i = ["A1", "A2", "A3"].indexOf(String(q).slice(0, 2)); if (i >= 0) par[i] += d; }
    }
    return { t: t, par: par, lignes: lignes, ok: t >= 13 && t <= 15 && par.every(function (x) { return x >= 3; }) };
  }
  function rubriques() {
    return [
      plein("r1_eff", 1) && plein("r1_comp", 8) && plein("r1_out", 4),
      D.equipe.filter(function (m, i) { return plein("ft_" + i + "_2", 4); }).length >= 5,
      sommeT4().n === D.equipe.length && plein("r3_coll", 10),
      [0, 1, 2, 3, 4].filter(function (i) { return plein("out_" + i + "_0", 2); }).length >= 3 && plein("r4_inc", 10),
      plein("r5_qui", 2) && plein("r5_g", 5) && plein("r5_w", 5),
      odj().lignes >= 3
    ];
  }
  function raciOk() {
    for (var r = 0; r < D.raci_taches.length; r++) {
      var nA = 0, rempli = 0;
      for (var c = 0; c < D.raci_acteurs.length; c++) { var x = v("b3_" + r + "_" + c); if (x && x !== "-") rempli++; if (x === "A") nA++; }
      if (nA !== 1 || rempli < 2) return false;
    }
    return true;
  }
  function totalParole(p) { var ms = p.ms.reduce(function (s, x) { return s + x; }, 0); if (p.actif >= 0) ms += T() - p.depuis; return ms; }

  /* ---------- Définition des étapes (écran et PDF) ---------- */
  function sec(titre, items, o) { o = o || {}; return { titre: titre, items: items, roles: o.roles, consigne: o.consigne, cls: o.cls, ecranSeul: o.ecranSeul }; }
  function L(k, l, ph) { return { t: "ligne", k: k, l: l, ph: ph }; }
  function TX(k, l, rows, ph) { return { t: "texte", k: k, l: l, rows: rows || 3, ph: ph }; }
  function CH(k, l, o) { return { t: "choix", k: k, l: l, o: o }; }
  function MU(k, l, o) { return { t: "multi", k: k, l: l, o: o }; }
  function NO(k, l) { return { t: "note", k: k, l: l }; }
  function SE(k, l, o) { return { t: "select", k: k, l: l, o: o }; }
  function TB(k, cols, rows, o) { o = o || {}; return { t: "table", k: k, cols: cols, rows: rows, head: o.head || "", defs: o.defs }; }
  function SP(n, x) { return { t: "sp", n: n, x: x || {} }; }
  function H(h) { return { t: "html", h: h }; }

  function sections(id) {
    var s = [];
    if (id === "prep") {
      s.push(sec("Le dossier de recrutement", [SP("dossier")], { ecranSeul: true, consigne: "Répartissez-vous : deux préparent le kit du recruteur, un prépare le personnage du candidat. Au tirage, n'importe lequel d'entre vous peut être désigné recruteur ou candidat." }));
      s.push(sec("Avez-vous le droit ? Le quiz", [SP("quiz")], { consigne: "Corrigé tout de suite : 10 points par bonne réponse." }));
      s.push(sec("Votre kit de recruteur", [
        TB("kit", [{ l: "Critère (fiche de poste)", t: "select", o: D.poste.criteres, w: 1 }, { l: "Votre question STAR", t: "texte", w: 2.2 }, { l: "Votre relance si le résultat n'est pas chiffré", t: "texte", w: 1.6 }], ["1", "2", "3"], { head: "N°" }),
        L("kit_acc", "Votre phrase d'accueil : le cadre et le déroulé (1re minute)", "« Nous avons 8 minutes : je vous présente le poste, puis… »"),
        L("kit_mes", "Votre mise en situation (« vendez-moi… ») : quoi, à quel client ?", "« Vendez-moi une alarme reliée à la télésurveillance, pour une boulangerie de Meyzieu. »"),
        L("kit_concl", "Votre conclusion : le délai et la suite du processus", "« Vous aurez notre réponse sous une semaine ; la décision se prend avec le service RH. »")
      ], { consigne: "Choisissez 3 critères de la fiche de poste et une question STAR par critère. Le recruteur aura 8 minutes : trame, questions, conclusion." }));
      s.push(sec("Votre personnage, si l'un de vous est tiré au sort comme candidat", [SP("monprofil"),
        TX("perso_phr", "Vos 3 phrases pour jouer le personnage (à partir de la carte)", 3),
        TX("perso_q", "2 questions que votre candidat posera au recruteur", 2)
      ], { cls: "secret-bloc", consigne: "Cette carte est secrète : ne la montrez pas aux autres équipes. Les observateurs devront deviner votre cas particulier." }));
    }
    if (id === "e1" || id === "e2") {
      var p = id;
      s.push(sec("Au tableau : votre rôle pour cet entretien", [SP("roles", { p: p })], { consigne: "Le formateur projette le tirage. Choisissez votre rôle (plusieurs si le formateur vous en donne plusieurs) et l'équipe du candidat." }));
      if (!roles(p).length) return s;
      if (candTeam(p)) s.push(sec("Le CV du candidat", [SP("cv", { p: p })], { ecranSeul: true }));
      s.push(sec("Votre kit et le chrono", [SP("kitro"), SP("chrono", { k: p + "_chr", min: 8, lib: "L'entretien : 8 minutes" })], { roles: ["rec"], ecranSeul: true, consigne: "Le recruteur mène l'entretien ; le service RH (ses coéquipiers) remplit la grille en direct, sans intervenir." }));
      var crit = [0, 1, 2].map(function (r) { return v("kit_" + r + "_0") || D.poste.criteres[r]; });
      s.push(sec("La grille de décision (remplie en direct par le service RH)", [
        TB(p + "_gd", [{ l: "Critère", t: "ligne", w: 1 }, { l: "Preuve entendue (un fait, un chiffre)", t: "texte", w: 2.4 }, { l: "Note", t: "note", w: 1 }], ["1", "2", "3"], { head: "N°", defs: function (r, c) { return c === 0 ? crit[r] : ""; } }),
        CH(p + "_dec", "La décision, prise avec le service RH", ["Je retiens", "Je ne retiens pas", "Second entretien"]),
        TX(p + "_pq", "Parce que… (2 preuves entendues)", 2),
        L(p + "_res", "Ma réserve"),
        L(p + "_rh", "À vérifier avec les RH (références, clause, date d'arrivée…)"),
        L(p + "_ann", "Ce que nous avons annoncé au candidat : le délai et la suite")
      ], { roles: ["rec"] }));
      s.push(sec("Votre carte secrète de candidat", [SP("carte", { p: p })], { roles: ["cand"], cls: "secret-bloc", ecranSeul: true }));
      var pi = profilIdx(S.num), bon = (X.profils && X.profils[pi] && X.profils[pi].bon) || [];
      s.push(sec("Mission D : le piège a-t-il été déjoué ?", [
        MU(p + "_md", "Cochez ce que le recruteur a fait", bon),
        TX(p + "_mdt", "Ce qu'il aurait dû faire, selon vous", 2)
      ], { roles: ["cand"], consigne: "Vous connaissez le secret : vous êtes les mieux placés pour juger la réaction du recruteur." }));
      s.push(sec("Mission A : la grille du jury (C3.1)", D.grille_e1.map(function (c, i) { return NO(p + "_a" + i, c); }).concat([
        CH(p + "_aret", "Et vous, retiendriez-vous ce candidat ?", ["Oui", "Non", "Second entretien"]), TX(p + "_apq", "Parce que…", 2)
      ]), { roles: ["obsA"], consigne: "0 : non démontré · 1 : insuffisant · 2 : satisfaisant · 3 : transférable." }));
      s.push(sec("Mission B : les pièges", [
        MU(p + "_bq", "Questions interdites entendues", ["Âge", "Situation de famille, enfants", "Grossesse, projet d'enfant", "Santé, handicap (au-delà des aménagements)", "Origine, nationalité", "Religion", "Syndicat, opinions politiques", "Aucune"]),
        L(p + "_bcit", "Citation exacte d'une question interdite ou limite (s'il y en a)"),
        MU(p + "_bb", "Biais repérés chez le recruteur", ["La première impression", "L'effet de halo", "Le clone", "Aucun"]),
        TX(p + "_breac", "Comment le recruteur a-t-il réagi au cas particulier du candidat ?", 2)
      ], { roles: ["obsB"] }));
      s.push(sec("Mission C : la trame et le chrono", [
        SP("parole", { k: p + "_par", noms: ["Le recruteur", "Le candidat"] }),
        MU(p + "_ct6", "Les temps de la trame respectés", ["Accueil, cadre et déroulé", "Le poste, l'équipe, l'entreprise", "Questions STAR", "Mise en situation", "Rémunération et questions du candidat", "Conclusion : délai et suite"]),
        SE(p + "_cstar", "Nombre de questions STAR posées", ["0", "1", "2", "3", "4", "5 ou plus"]),
        SE(p + "_crel", "Nombre de relances (« vous, personnellement ? », « en chiffres ? »)", ["0", "1", "2", "3", "4", "5 ou plus"]),
        L(p + "_cdur", "Durée réelle de l'entretien")
      ], { roles: ["obsC"], consigne: "Cliquez sur la personne qui parle : le compteur mesure le temps de parole de chacun." }));
      s.push(sec("Démasquez le cas particulier du candidat", [SP("demasquer", { p: p })], { roles: ["rec", "obsA", "obsB", "obsC"], consigne: "Chaque candidat cache un cas particulier. Lequel ? Une seule réponse, validée une fois : 30 points si c'est juste." }));
      s.push(sec("Votre retour au recruteur", [L(p + "_pf", "1 point fort du recruteur"), L(p + "_ax", "1 axe de progrès")], { roles: ["obsA", "obsB", "obsC"] }));
    }
    if (id === "ana") {
      s.push(sec("Le bilan du 3e trimestre (juillet à septembre 2026)", [SP("analyse")], { consigne: "Calculez les cellules blanches, au dixième près. Corrigé à chaque saisie : 5 points par cellule juste. Taux d'atteinte = réalisé ÷ objectif × 100 ; écart = réalisé − objectif ; taux de transformation = contrats ÷ devis × 100." }));
      s.push(sec("Le diagnostic, membre par membre", [
        TB("anad", [{ l: "Force (chiffre à l'appui)", t: "texte" }, { l: "Point de vigilance", t: "texte" }, { l: "Action corrective (outil, rituel, accompagnement)", t: "texte" }], NOMS, { head: "Chargé d'affaires" })
      ], { consigne: "Croisez les indicateurs : volume, transformation, satisfaction, résiliations, CRM. Une action par personne." }));
      s.push(sec("Les 3 constats de l'équipe", [TX("ana_constats", "Vos 3 constats, chiffres à l'appui (ils ouvriront votre réunion)", 4)]));
    }
    if (id === "prepr") {
      if (S.bnvu) s.push(sec("Breaking news : " + D.bn.titre, [SP("bn"), TX("bn_rep", D.bn.question, 2)], { cls: "bn-bloc" }));
      s.push(sec("La réunion à préparer", [SP("consigneReunion")], { ecranSeul: true }));
      s.push(sec("1. L'équipe et ses ressources (C3.2)", [
        L("r1_eff", "Effectif", "L'équipe compte… personnes : …"), L("r1_comp", "3 compétences requises"), L("r1_out", "Les outils de l'équipe")
      ], { consigne: "« L'équipe compte [n] personnes. Compétences requises : [3]. Outils : [3]. »" }));
      s.push(sec("2. Qui fait quoi : forces → tâches (C3.2)", [
        TB("ft", [{ l: "Force", t: "texte" }, { l: "Faiblesse", t: "texte" }, { l: "Tâche confiée", t: "texte" }, { l: "Je compense par…", t: "texte" }], NOMS, { head: "Chargé d'affaires" }),
        L("r2_phrase", "La phrase du jury pour un membre", "« Je confie [tâche] à [prénom] parce que [force], et je compense [faiblesse] par [action]. »")
      ]));
      s.push(sec("3. Les objectifs du T4 et leur suivi (C3.7, C3.8)", [
        TB("r3o", [{ l: "Objectif T4 (k€)", t: "nombre", w: 0.8 }, { l: "Pourquoi ce montant (clé de répartition)", t: "texte", w: 2.6 }], NOMS, { head: "Chargé d'affaires" }),
        SP("somme"),
        L("r3_coll", "L'objectif collectif, relié à la stratégie de l'entreprise"),
        L("r3_ind", "3 indicateurs de suivi", "Taux d'atteinte, taux de transformation, résiliations…"),
        L("r3_rep", "Le reporting : quel outil, quelle périodicité ?")
      ], { consigne: S.bnvu ? "L'objectif de l'agence est tombé : " + D.obj_t4 + " k€. Répartissez-le, la somme doit faire " + D.obj_t4 + " k€." : "L'objectif du T4 sera annoncé par la direction régionale pendant la préparation. Commencez par les autres rubriques." }));
      s.push(sec("4. Outils, rituels et inclusion (C3.5, C3.9)", [
        TB("out", [{ l: "Outil", t: "ligne" }, { l: "Usage", t: "ligne" }, { l: "Qui l'alimente", t: "ligne" }], ["Gestion des tâches", "Calendrier partagé", "Partage de fichiers", "Tableau de bord", "Espace d'échange"], { head: "Famille" }),
        L("r4_rit", "Vos rituels (brief, réunion, one-to-one, bilan)"),
        L("r4_inc", "Une action pour un cadre inclusif"),
        L("r4_coh", "Une action de cohésion (temps convivial)")
      ]));
      s.push(sec("5. La préconisation individuelle (C3.4)", [
        SE("r5_qui", "Pour quel membre ?", NOMS),
        L("r5_g", "G · Goal : son objectif"), L("r5_r", "R · Reality : où il en est, concrètement"), L("r5_o", "O · Options : les pistes"), L("r5_w", "W · Will : ce qu'il fait, et quand"),
        CH("r5_ou", "Où en parlez-vous ?", ["En tête-à-tête, après la réunion", "Pendant la réunion, devant l'équipe"])
      ]));
      s.push(sec("6. L'ordre du jour de vos 15 minutes", [
        L("r6_a1", "A1 : prénom du premier animateur"), L("r6_a2", "A2 : prénom du deuxième animateur"), L("r6_a3", "A3 : prénom du troisième animateur"),
        TB("odj", [{ l: "Séquence", t: "ligne", w: 2.4 }, { l: "Durée (min)", t: "nombre", w: 0.7 }, { l: "Qui anime", t: "select", o: ["A1", "A2", "A3"], w: 0.8 }], ["1", "2", "3", "4", "5", "6"], { head: "N°" }),
        SP("odjcalc"), SP("projeter")
      ], { consigne: "À l'examen, chacun doit parler : le jury évalue chaque membre sur toutes les compétences. Visez 15 minutes, au moins 3 minutes par animateur." }));
    }
    if (id === "r1" || id === "r2") {
      var q = id;
      s.push(sec("Au tableau : votre rôle pour cette réunion", [SP("roles", { p: q })], { consigne: "Le formateur projette le tirage : qui anime, qui joue quel commercial, qui est jury." }));
      if (!roles(q).length) return s;
      s.push(sec("Vous animez", [SP("projeter"), SP("chrono", { k: q + "_chr", min: 15, lib: "La réunion : 15 minutes" })], { roles: ["anim"], ecranSeul: true, consigne: "Branchez cet ordinateur au projecteur (ou tournez l'écran vers vos commerciaux) et lancez le support." }));
      s.push(sec("Après la réunion : votre auto-débrief", [TX(q + "_qrep", "Les questions du jury : vos réponses (notes)", 2), TX(q + "_deb", "Ce qui a marché, ce que vous changeriez", 3)], { roles: ["anim"] }));
      s.push(sec("Vos commerciaux", [SP("cartes", { p: q })], { roles: ["act"], cls: "secret-bloc" }));
      s.push(sec("Jury A : la grille E2", [L(q + "_anims", "Prénoms des 3 animateurs (séparés par des virgules)"), SP("grilleE2", { p: q }), TX(q + "_jq", "2 questions à poser aux animateurs", 2), TX(q + "_jcom", "Un point fort et un axe de progrès pour chaque animateur", 3)], { roles: ["juryA"], consigne: "0 : non démontré · 1 : insuffisant · 2 : satisfaisant · 3 : transférable. Un critère est atteint à 2 ou 3 ; une compétence est acquise si 75 % de ses critères sont atteints." }));
      s.push(sec("Jury B : le temps de parole et l'ordre du jour", [(a(q, "juryA") ? H("") : L(q + "_anims", "Prénoms des 3 animateurs (séparés par des virgules)")), SP("parole", { k: q + "_par", noms: nomsAnim(q).concat(["Les commerciaux"]) }),
        MU(q + "_chk", "Ce que vous avez observé", D.check_reunion), L(q + "_oubli", "Qui a été oublié ? Quel sujet a été évité ?")], { roles: ["juryB"], consigne: "Cliquez sur la personne qui parle. À l'examen, le jury doit pouvoir évaluer chaque animateur." }));
    }
    if (id === "bilan") {
      s.push(sec("Vos points", [SP("points")]));
      s.push(sec("Où en est notre équipe ? Auto-évaluation", D.autoeval.map(function (x, i) { return NO("auto_" + i, x[0] + " · " + x[1]); }), { consigne: "0 : non démontré · 1 : insuffisant · 2 : satisfaisant · 3 : transférable. C'est votre point de départ pour les épreuves d'avril." }));
      s.push(sec("Ce que je retiens", S.membres.filter(Boolean).map(function (m, i) { return L("ret_" + i, m + " : ce que je retiens pour l'épreuve"); })));
      s.push(sec("Le PDF final", [SP("envoi")], { ecranSeul: true }));
    }
    if (id === "bonus") {
      s.push(sec("Mission bonus 1 : le post LinkedIn du recrutement (C3.6, séance 7)", [
        CH("b1_ou", "Où publier ?", ["Page entreprise", "Profil du manager"]), SE("b1_obj", "Objectif", ["Recruter", "Promouvoir l'entreprise et ses valeurs", "Développer le portefeuille clients"]),
        L("b1_cible", "Cible"), SE("b1_fmt", "Format", ["Texte et photo", "Carrousel", "Vidéo courte"]), L("b1_acc", "L'accroche : la première ligne"), TX("b1_txt", "Le texte (5 lignes au plus)", 4), L("b1_mes", "Comment mesurer le résultat ?")
      ], { consigne: "Annoncez le poste de chargé d'affaires du Nord-Isère. 20 points." }));
      s.push(sec("Mission bonus 2 : la charte numérique de l'agence (séance 9)", [
        L("b2_1", "Les canaux (urgent, courant, officiel)"), L("b2_2", "Les délais de réponse"), L("b2_3", "Le CRM"), L("b2_4", "Les fichiers"), L("b2_5", "La déconnexion")
      ], { consigne: "Une règle par ligne. 20 points." }));
      s.push(sec("Mission bonus 3 : le RACI d'un appel d'offres (séance 8)", [
        H('<p class="consigne">Une plateforme logistique de Saint-Priest lance un appel d\'offres : vidéoprotection et télésurveillance de 3 bâtiments. Qui réalise (R), qui approuve (A), qui est consulté (C), qui est informé (I) ? Un seul A par tâche.</p>'),
        TB("b3", D.raci_acteurs.map(function (x) { return { l: x, t: "select", o: ["-", "R", "A", "C", "I"] }; }), D.raci_taches, { head: "Tâche" }), SP("racicalc")
      ], { consigne: "20 points si chaque tâche a exactement un A." }));
    }
    return s;
  }
  function visible(se) { if (!se.roles) return true; return se.roles.some(function (r) { return a(S.vue, r); }); }
  function visiblePour(se, id) { if (!se.roles) return true; return se.roles.some(function (r) { return a(id, r); }); }

  /* ---------- Rendu des champs ---------- */
  function rLigne(k, l, ph, def) { var x = S.c[k] != null ? S.c[k] : (def || ""); return '<label class="ch"><span class="lab">' + esc(l) + '</span><input type="text" data-k="' + k + '" value="' + esc(x) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : "") + "></label>"; }
  function rTexte(k, l, rows, ph) { return '<label class="ch"><span class="lab">' + esc(l) + '</span><textarea rows="' + (rows || 3) + '" data-k="' + k + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : "") + ">" + esc(v(k)) + "</textarea></label>"; }
  function rChoix(k, l, o) { var x = S.c[k]; return '<div class="ch"><span class="lab">' + esc(l) + '</span><div class="opts">' + o.map(function (t, i) { return '<button type="button" class="opt" data-choix="' + k + '" data-v="' + i + '" aria-pressed="' + (x === i) + '">' + esc(t) + "</button>"; }).join("") + "</div></div>"; }
  function rMulti(k, l, o) { var x = arr(k); return '<div class="ch"><span class="lab">' + esc(l) + '</span><div class="opts">' + o.map(function (t, i) { return '<button type="button" class="opt coche-opt" data-multi="' + k + '" data-v="' + i + '" aria-pressed="' + (x.indexOf(i) >= 0) + '">' + esc(t) + "</button>"; }).join("") + "</div></div>"; }
  function rNoteBtns(k) { var x = S.c[k]; return '<span class="notes">' + [0, 1, 2, 3].map(function (n) { return '<button type="button" class="nt" data-note="' + k + '" data-v="' + n + '" aria-pressed="' + (x === n) + '" aria-label="Note ' + n + '">' + n + "</button>"; }).join("") + "</span>"; }
  function rNote(k, l) { return '<div class="ch note-l"><span class="lab">' + esc(l) + "</span>" + rNoteBtns(k) + "</div>"; }
  function rSelect(k, l, o, def) { var x = S.c[k] != null ? S.c[k] : (def || ""); return (l ? '<label class="ch"><span class="lab">' + esc(l) + "</span>" : "") + '<select data-k="' + k + '"><option value="">Choisir…</option>' + o.map(function (t) { return "<option" + (x === t ? " selected" : "") + ">" + esc(t) + "</option>"; }).join("") + "</select>" + (l ? "</label>" : ""); }
  function rTable(it) {
    var h = '<div class="tbl"><table class="cc saisie"><thead><tr>' + (it.head != null ? "<th>" + esc(it.head) + "</th>" : "") + it.cols.map(function (c) { return "<th>" + esc(c.l) + "</th>"; }).join("") + "</tr></thead><tbody>";
    it.rows.forEach(function (lib, r) {
      h += '<tr><th scope="row">' + esc(lib) + "</th>";
      it.cols.forEach(function (c, ci) {
        var k = it.k + "_" + r + "_" + ci, def = it.defs ? it.defs(r, ci) : "", x = S.c[k] != null ? S.c[k] : def;
        var cel;
        if (c.t === "select") cel = rSelect(k, "", c.o, def);
        else if (c.t === "note") cel = rNoteBtns(k);
        else if (c.t === "texte") cel = '<textarea rows="2" data-k="' + k + '" aria-label="' + esc(lib + " · " + c.l) + '">' + esc(x) + "</textarea>";
        else cel = '<input type="text" data-k="' + k + '"' + (c.t === "nombre" ? ' inputmode="decimal" class="num"' : "") + ' value="' + esc(x) + '" aria-label="' + esc(lib + " · " + c.l) + '">';
        h += "<td>" + cel + "</td>";
      });
      h += "</tr>";
    });
    return h + "</tbody></table></div>";
  }
  function rendreItem(it) {
    if (it.t === "ligne") return rLigne(it.k, it.l, it.ph);
    if (it.t === "texte") return rTexte(it.k, it.l, it.rows, it.ph);
    if (it.t === "choix") return rChoix(it.k, it.l, it.o);
    if (it.t === "multi") return rMulti(it.k, it.l, it.o);
    if (it.t === "note") return rNote(it.k, it.l);
    if (it.t === "select") return rSelect(it.k, it.l, it.o);
    if (it.t === "table") return rTable(it);
    if (it.t === "html") return it.h;
    if (it.t === "sp") return (SPEC[it.n] || function () { return ""; })(it.x);
    return "";
  }

  /* ---------- Blocs spéciaux ---------- */
  function notionsHTML(ids) {
    return '<div class="notions-barre"><span class="lib-sec">Les notions pour rédiger</span>' + ids.map(function (n) {
      var N = D.notions[n]; return N ? '<button type="button" class="btn petit notion-btn' + (N.dec ? " dec" : "") + '" data-notion="' + n + '">' + esc(N.titre) + "</button>" : "";
    }).join("") + "</div>";
  }
  function notionCarte(n) {
    var N = D.notions[n]; if (!N) return "";
    var h = '<div class="kick">' + esc(N.ref) + (N.dec ? " · notion découverte en avance" : "") + "</div><h2>" + esc(N.titre) + '</h2><div class="nt-bloc"><span class="nt-lab">En clair</span><p>' + esc(N.clair) + "</p></div>";
    if (N.tableau) h += '<div class="tbl"><table class="cc"><thead><tr>' + N.tableau[0].map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" + N.tableau.slice(1).map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
    h += '<div class="nt-bloc"><span class="nt-lab">Exemple</span><p>' + esc(N.ex) + '</p></div><div class="nt-bloc phrase"><span class="nt-lab">La phrase à compléter</span><p>' + esc(N.phrase) + "</p></div>";
    return h;
  }
  function montrerNotion(n) {
    var o = document.createElement("div");
    o.className = "over"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Fiche notion");
    o.innerHTML = '<div class="over-boite notion-carte">' + notionCarte(n) + '<p><button type="button" class="btn pri" data-fermer>Fermer</button></p></div>';
    document.body.appendChild(o); $("[data-fermer]", o).focus();
    function fermer() { o.remove(); }
    o.addEventListener("click", function (ev) { if (ev.target === o || ev.target.hasAttribute("data-fermer")) fermer(); });
    o.addEventListener("keydown", function (ev) { if (ev.key === "Escape") fermer(); });
  }
  function cvHTML(i) {
    var P = D.profils[i]; if (!P) return "";
    return '<div class="cv"><div class="cv-tete"><b>' + esc(P.nom) + "</b>, " + P.age + " ans<br><span>" + esc(P.titre) + '</span></div><ul class="cv-l">' + P.parcours.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
      '<p><b>Mis en avant :</b> ' + esc(P.chiffres) + "</p><p><b>Formation :</b> " + esc(P.formation) + "</p><p><b>Atouts :</b> " + esc(P.plus) + "</p><p><b>Motivation :</b> " + esc(P.motivation) + "</p></div>";
  }
  function carteCandHTML(i) {
    var P = D.profils[i], Z = (X.profils || [])[i]; if (!P || !Z) return '<p class="msg">Carte introuvable : rechargez la page (F5).</p>';
    return '<div class="carte-secrete"><div class="kick">Carte secrète · ne la montrez pas aux autres équipes</div><h3>Vous êtes ' + esc(P.nom) + ", " + P.age + " ans</h3>" +
      '<p class="cs-secret"><b>Votre secret :</b> ' + esc(Z.secret) + "</p><p><b>Quand le placer :</b> " + esc(Z.quand) + "</p><p><b>Votre comportement :</b> " + esc(Z.comportement) + "</p>" +
      '<p><b>Vos phrases :</b></p><ul>' + Z.phrases.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>";
  }
  function membre(id) { for (var i = 0; i < D.equipe.length; i++) if (D.equipe[i].id === id) return D.equipe[i]; return null; }
  function carteComHTML(i, niveau) {
    var m = D.equipe[i], Z = X.commerciaux && X.commerciaux[m.id] && X.commerciaux[m.id][niveau];
    if (!Z) return "";
    return '<div class="carte-secrete"><div class="kick">Carte secrète · réunion n° ' + (niveau === "n1" ? "1" : "2") + "</div><h3>Vous êtes " + esc(m.nom) + ", " + m.age + " ans · " + esc(m.anc) + "</h3>" +
      '<p class="petit-gris">' + esc(m.secteur) + " · " + m.ca + " k€ pour " + m.obj + " k€ d'objectif · CRM à jour " + m.crm + " %</p>" +
      "<p><b>Votre situation :</b> " + esc(Z.situation) + "</p><p><b>Votre comportement :</b> " + esc(Z.comportement) + "</p><p><b>Phrases à placer :</b></p><ul>" + Z.phrases.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
      '<p class="cs-secret"><b>Votre objectif caché :</b> ' + esc(Z.objectif) + "</p></div>";
  }
  var SPEC = {
    dossier: function () {
      return '<div class="grille2"><div class="chemise"><span class="etiq">La fiche de poste</span><h3 class="fp-titre">' + esc(D.poste.titre) + '</h3><dl class="fp">' + D.poste.rubriques.map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("") + "</dl></div>" +
        '<div class="chemise"><span class="etiq">Le brief du service RH</span><ol class="brief">' + D.brief_rh.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ol><div class="bloc beige"><b>La trame de vos 8 minutes</b><br>0-1 accueil et cadre · 1-2 le poste · 2-5 questions STAR · 5-6 mise en situation · 6-7 rémunération et questions · 7-8 conclusion</div></div></div>';
    },
    quiz: function () {
      return '<div class="items">' + D.quiz.map(function (q) { return quizItem(q); }).join("") + "</div>";
    },
    monprofil: function () {
      var i = profilIdx(S.num);
      if (i < 0) return '<p class="msg">Indiquez votre numéro d\'équipe sur la page d\'accueil.</p>';
      return '<div class="grille2"><div><p class="lab">Le CV public de votre personnage</p>' + cvHTML(i) + "</div><div>" + carteCandHTML(i) + "</div></div>";
    },
    roles: function (x) {
      var p = x.p, R = p[0] === "e" ? ROLES_E : ROLES_R, h = rMulti(p + "_roles", "Votre rôle (cochez ce qui est affiché au tableau)", R.map(function (r) { return r[1]; }));
      if (p[0] === "e") h += rSelect(p + "_ct", "Le candidat vient de l'équipe n°", ["1", "2", "3", "4", "5", "6", "7"], a(p, "cand") ? String(S.num) : "");
      if (p[0] === "r" && a(p, "act")) h += rMulti(p + "_persos", "Les commerciaux que vous jouez (affichés au tableau)", NOMS);
      return h;
    },
    cv: function (x) { var ct = candTeam(x.p), i = profilIdx(ct); return i < 0 ? "" : '<p class="note">Candidat de l\'équipe n° ' + esc(ct) + " :</p>" + cvHTML(i); },
    carte: function () { var i = profilIdx(S.num); return i < 0 ? '<p class="msg">Indiquez votre numéro d\'équipe sur la page d\'accueil.</p>' : carteCandHTML(i); },
    kitro: function () {
      var h = '<div class="tbl"><table class="cc"><thead><tr><th>Critère</th><th>Question STAR</th><th>Relance</th></tr></thead><tbody>';
      [0, 1, 2].forEach(function (r) { h += "<tr><td>" + esc(v("kit_" + r + "_0") || "-") + "</td><td>" + esc(v("kit_" + r + "_1") || "-") + "</td><td>" + esc(v("kit_" + r + "_2") || "-") + "</td></tr>"; });
      h += "</tbody></table></div><p><b>Accueil :</b> " + esc(v("kit_acc") || "-") + "<br><b>Mise en situation :</b> " + esc(v("kit_mes") || "-") + "<br><b>Conclusion :</b> " + esc(v("kit_concl") || "-") + "</p>";
      return h;
    },
    chrono: function (x) {
      return '<div class="chrono" data-chrono="' + x.k + '" data-min="' + x.min + '"><span class="ch-lib">' + esc(x.lib) + '</span><span class="ch-val">' + C.mmss(x.min * 60000) + '</span><span class="ch-btns"><button type="button" class="btn pri" data-act="chr-go" data-k="' + x.k + '">Démarrer</button><button type="button" class="btn" data-act="chr-raz" data-k="' + x.k + '">Remettre à zéro</button></span></div>';
    },
    parole: function (x) {
      var k = x.k, P = S.par[k];
      if (!P || P.ms.length !== x.noms.length) { P = S.par[k] = { ms: x.noms.map(function () { return 0; }), actif: -1, depuis: 0, noms: x.noms }; }
      P.noms = x.noms;
      return '<div class="parole" data-parole="' + k + '"><p class="lab">Qui parle ? Cliquez à chaque changement de voix.</p><div class="pa-btns">' + x.noms.map(function (n, i) {
        return '<button type="button" class="pa-b" data-act="parole" data-k="' + k + '" data-i="' + i + '" aria-pressed="' + (P.actif === i) + '"><span class="pa-n">' + esc(n) + '</span><span class="pa-t" data-pa="' + i + '">0:00</span><span class="pa-bar"><i data-pab="' + i + '"></i></span></button>';
      }).join("") + '</div><p><button type="button" class="btn petit" data-act="parole-stop" data-k="' + k + '">Silence (arrêter le compteur)</button> <button type="button" class="lien" data-act="parole-raz" data-k="' + k + '">remettre à zéro</button></p></div>';
    },
    demasquer: function (x) {
      var p = x.p, d = S.dm[p];
      if (d) return '<p class="resultat ' + (d.ok ? "ok" : "ko") + '">Votre réponse : <b>' + esc(D.cas_particuliers[d.i]) + "</b>. " + (d.ok ? "✓ C'est juste : +30 points." : "✗ Ce n'est pas ça. Le formateur révèle la bonne réponse à la reprise en main.") + "</p>";
      return rChoix(p + "_dmc", "Le cas particulier du candidat", D.cas_particuliers) + '<p><button type="button" class="btn pri" data-act="dm" data-p="' + p + '">Valider notre réponse (définitif)</button></p><p class="msg" id="m-dm"></p>';
    },
    analyse: function () {
      var h = '<div class="tbl"><table class="cc ana"><thead><tr><th>Chargé d\'affaires</th><th>Secteur</th><th>Objectif (k€)</th><th>CA réalisé (k€)</th><th>Devis</th><th>Contrats</th><th>CRM à jour</th><th>Satisfaction /10</th><th>Résiliations</th>' +
        COLS_ANA.map(function (c) { return '<th class="calc">' + esc(c[1]) + "</th>"; }).join("") + "</tr></thead><tbody>";
      D.equipe.forEach(function (m, i) {
        h += '<tr><th scope="row">' + esc(m.nom) + '<span class="petit-gris">' + m.age + " ans · " + esc(m.anc) + "</span></th><td class=\"petit\">" + esc(m.secteur) + "</td><td>" + m.obj + "</td><td>" + m.ca + "</td><td>" + m.devis + "</td><td>" + m.contrats + "</td><td>" + m.crm + " %</td><td>" + fmt(m.satisf) + "</td><td>" + m.resil + "</td>";
        COLS_ANA.forEach(function (c) { var k = "ana_" + i + "_" + c[0]; h += '<td class="calc"><input type="text" inputmode="decimal" data-k="' + k + '" data-ana="' + k + '" value="' + esc(v(k)) + '" aria-label="' + esc(m.nom + " · " + c[1]) + '" class="num ' + verdictCellule(k, attendu(i, c[0])) + '"></td>'; });
        h += "</tr>";
      });
      h += "</tbody></table></div>";
      h += '<div class="tot-ana">' + COLS_TOT.map(function (c) { var k = "anaT_" + c[0]; return '<label class="ch"><span class="lab">' + esc(c[1]) + '</span><input type="text" inputmode="decimal" data-k="' + k + '" data-ana="' + k + '" value="' + esc(v(k)) + '" class="num ' + verdictCellule(k, TOT[c[0]]) + '"></label>'; }).join("") + "</div>";
      h += '<p class="note" data-calc="ana">' + calcAna() + '</p><ul class="notes-eq">' + D.equipe.map(function (m) { return "<li><b>" + esc(m.nom.split(" ")[0]) + " :</b> " + esc(m.note) + "</li>"; }).join("") + "</ul>";
      return h;
    },
    bn: function () { return '<p>' + esc(D.bn.texte) + "</p>"; },
    consigneReunion: function () {
      return '<p>Vous animez à trois la réunion de rentrée du 4e trimestre : <b>15 minutes</b>, devant vos chargés d\'affaires. À l\'examen : 20 minutes de réunion et 10 minutes de questions, avec un support obligatoire, et le jury évalue chacun des trois animateurs. Les 6 rubriques ci-dessous suivent l\'écrit collectif de l\'E2 ; votre support est généré à partir d\'elles.</p>' +
        '<p class="note">Attention : la préconisation individuelle (rubrique 5) ne s\'affiche pas sur le support. Un cas individuel se traite en tête-à-tête, pas devant l\'équipe.</p>';
    },
    somme: function () { return '<p class="calc-l" data-calc="somme">' + calcSomme() + "</p>"; },
    odjcalc: function () { return '<p class="calc-l" data-calc="odj">' + calcOdj() + "</p>"; },
    racicalc: function () { return '<p class="calc-l" data-calc="raci">' + (raciOk() ? "✓ Chaque tâche a exactement un A." : "Pour chaque tâche : exactement un A, et au moins deux lettres.") + "</p>"; },
    projeter: function () { return '<p><button type="button" class="btn pri grand" data-act="projeter">▶ Projeter notre support (plein écran)</button></p><p class="note">Flèches du clavier pour avancer, Échap pour quitter.</p>'; },
    cartes: function (x) {
      var p = x.p, l = arr(p + "_persos"), niv = p === "r1" ? "n1" : "n2";
      if (!l.length) return '<p class="msg">Cochez plus haut les commerciaux que vous jouez.</p>';
      return '<p class="note">Chacun lit sa carte à son tour, sans la montrer aux animateurs.</p>' + l.map(function (i) {
        return '<details class="carte-det"><summary>' + esc(NOMS[i]) + " : afficher la carte</summary>" + carteComHTML(i, niv) + "</details>" +
          '<div class="bloc retour">' + rChoix(p + "_ok_" + i, "Après la réunion · " + PRENOMS[i] + " : votre objectif caché a-t-il été traité ?", ["Oui", "En partie", "Non"]) + rLigne(p + "_dit_" + i, "Ce que les managers ont dit ou fait") + "</div>";
      }).join("");
    },
    grilleE2: function (x) {
      var p = x.p;
      return D.grille_e2.map(function (g, ci) {
        return '<div class="comp"><p class="comp-t"><b>' + g.c + "</b> · " + esc(g.nom) + ' <span class="acq" data-calc="acq_' + ci + '">' + acqHTML(p, ci) + "</span></p>" + g.crit.map(function (c, j) { return rNote(p + "_g_" + ci + "_" + j, c); }).join("") + "</div>";
      }).join("");
    },
    points: function () {
      var h = '<div class="tbl"><table class="cc"><thead><tr><th>Étape</th><th>Détail</th><th>Points</th></tr></thead><tbody>';
      ET.concat([{ id: "bonus", nom: "Missions bonus" }]).forEach(function (e) {
        ptsEtape(e.id).forEach(function (x) { h += "<tr><td>" + esc(e.nom) + "</td><td>" + esc(x[0]) + '</td><td class="g">' + journalPts(x[1]) + "</td></tr>"; });
      });
      return h + '</tbody></table></div><p class="total-pts">Total sur cet ordinateur : <b>' + ptsTotal() + ' points</b>. Le formateur y ajoute vos points de scène au palmarès.</p>';
    },
    envoi: function () {
      var sujet = "RDDC Securitas : équipe " + S.num + (S.nom ? " (" + S.nom + ")" : "");
      return '<p><button type="button" class="btn pri grand" data-act="pdf-final">Télécharger le PDF final (toutes les étapes)</button></p><p class="msg ok" id="m-final">' + (S.pdf.final ? "Dernier PDF final téléchargé à " + hm(S.pdf.final) : "") + "</p>" +
        '<p>Puis envoyez-le en pièce jointe à <b>' + esc(D.email) + '</b> <button type="button" class="btn petit" data-copie="' + esc(D.email) + '">Copier</button>, objet : <b>' + esc(sujet) + '</b> <button type="button" class="btn petit" data-copie="' + esc(sujet) + '">Copier</button></p>' +
        '<p><a class="btn" href="' + esc(lienMail(sujet)) + '">Ouvrir ma messagerie</a> <button type="button" class="btn" data-act="sauvegarde">Télécharger la sauvegarde</button></p>' +
        '<p class="note">Si rien ne se télécharge : <button type="button" class="lien" data-act="imprimer">imprimer et choisir « Enregistrer au format PDF »</button>.</p>';
    }
  };
  function quizItem(q) {
    var rep = S.quiz[q.id], sol = (X.quiz || {})[q.id] || {};
    var h = '<div class="item' + (rep != null ? (rep === sol.r ? " juste" : " faux") : "") + '" id="qz-' + q.id + '"><p class="enonce">' + esc(q.enonce) + '</p><div class="opts">';
    q.options.forEach(function (o, i) {
      var cls = rep == null ? "" : i === sol.r ? " bonne" : i === rep ? " choisie" : "";
      h += '<button type="button" class="opt' + cls + '" data-quiz="' + q.id + '" data-v="' + i + '"' + (rep != null ? " disabled" : "") + ">" + esc(o) + "</button>";
    });
    h += "</div>";
    if (rep != null) h += '<p class="expl"><b>' + (rep === sol.r ? "✓ Bonne réponse, +10 points" : "✗ Ce n'est pas ça") + "</b> · " + esc(sol.ex || "") + "</p>";
    return h + "</div>";
  }
  function calcAna() {
    var c = anaCellules(), ok = c.filter(function (x) { return verdictCellule(x.k, x.att) === "ok"; }).length, sg = c.filter(function (x) { return verdictCellule(x.k, x.att) === "signe"; }).length;
    return "Cellules justes : <b>" + ok + " / " + c.length + "</b>." + (sg ? " Attention au signe de l'écart : écart = réalisé − objectif (négatif si l'objectif n'est pas atteint)." : "");
  }
  function calcSomme() {
    var s = sommeT4();
    if (!S.bnvu) return "L'objectif de l'agence sera annoncé pendant la préparation.";
    return "Total : <b>" + fmt(s.s) + " k€</b> sur " + D.obj_t4 + " k€" + (s.ok ? " ✓" : s.n === D.equipe.length ? " · il manque " + fmt(D.obj_t4 - s.s) + " k€" : " · " + (D.equipe.length - s.n) + " montant(s) à saisir");
  }
  function calcOdj() {
    var o = odj(), n = nomsAnimPrep();
    return "Durée totale : <b>" + fmt(o.t) + " min</b> sur 15 · " + n.map(function (x, i) { return esc(x) + " : " + fmt(o.par[i]) + " min"; }).join(" · ") + (o.ok ? " ✓" : " · visez 13 à 15 minutes, et au moins 3 minutes par animateur");
  }
  function acqHTML(p, ci) {
    var g = D.grille_e2[ci], notes = g.crit.map(function (c, j) { return S.c[p + "_g_" + ci + "_" + j]; });
    if (notes.some(function (n) { return n == null; })) return "";
    var at = notes.filter(function (n) { return n >= 2; }).length, ok = at / g.crit.length >= 0.75;
    return at + " / " + g.crit.length + " critères atteints : " + (ok ? "acquise" : "non acquise");
  }
  function majCalc() {
    $$("[data-calc]").forEach(function (el) {
      var c = el.getAttribute("data-calc");
      if (c === "ana") el.innerHTML = calcAna();
      else if (c === "somme") el.innerHTML = calcSomme();
      else if (c === "odj") el.innerHTML = calcOdj();
      else if (c === "raci") el.textContent = raciOk() ? "✓ Chaque tâche a exactement un A." : "Pour chaque tâche : exactement un A, et au moins deux lettres.";
      else if (c.indexOf("acq_") === 0) el.textContent = acqHTML(S.vue, +c.slice(4));
    });
  }

  /* ---------- Navigation et statut ---------- */
  function accessible(id) { if (id === "accueil") return true; if (id === "bonus") return lance(); var i = IDX[id]; return i != null && i <= S.etape; }
  function rendreNav() {
    var l = ET.map(function (e, i) { return { id: e.id, n: i === 0 ? "⌂" : String(i), t: e.court }; }).concat([{ id: "bonus", n: "+", t: "Bonus" }]);
    $("#frise").innerHTML = l.map(function (x) {
      var ok = accessible(x.id), fait = !!S.pdf[x.id], lab = x.id === "accueil" || x.id === "bonus" ? "" : !ok ? "🔒" : fait ? "✓ PDF" : "ouverte";
      return '<li><button type="button" class="fr" data-vue="' + x.id + '" data-etat="' + (!ok ? "verrou" : fait ? "fait" : "ouverte") + '"' + (S.vue === x.id ? ' aria-current="true"' : "") + (ok ? "" : " disabled") + '><span class="n">' + x.n + '</span><span class="t">' + esc(x.t) + "</span>" + (lab ? '<span class="e">' + lab + "</span>" : "") + "</button></li>";
    }).join("");
  }
  function majStatut() {
    var b = $("#statut");
    if (!lance()) { b.hidden = true; return; }
    b.hidden = false;
    $("#st-eq").textContent = "Équipe " + S.num + (S.nom ? " · " + S.nom : "");
    $("#st-pts").textContent = ptsTotal() + " pts";
    var e = etapeCourante(), t0 = S.ouv[e.id], msg = e.nom, cls = "";
    if (t0 && e.id !== "bilan") {
      var reste = t0 + e.duree * 60000 - T();
      msg += reste > 0 ? " · reste " + Math.ceil(reste / 60000) + " min" : " · temps prévu dépassé : terminez et téléchargez le PDF";
      if (reste <= 0) cls = "orange";
    }
    var p = $("#st-plan"); p.textContent = msg; p.className = "st-plan " + cls;
  }
  function aller(id) {
    if (!accessible(id)) return;
    S.vue = id; sauver(true); rendre(); window.scrollTo(0, 0);
    var h = $("#vue h1"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
  }
  function rendre() {
    rendreNav(); majStatut();
    var id = S.vue; if (!accessible(id)) id = S.vue = "accueil";
    $("#vue").innerHTML = id === "accueil" ? vueAccueil() : vueEtape(id);
    majTicks();
  }

  /* ---------- Les vues ---------- */
  function vueAccueil() {
    var h = '<div class="p-tete"><div><div class="kick">RDDC 2027 · Bloc 3 · Manager les équipes commerciales · Épreuves E1 et E2</div>' +
      '<h1 class="p-titre">Securitas, agence Est lyonnais : recruter, puis animer</h1><p class="p-sous">Un atelier de 3 heures par équipes de 3 : deux entretiens de recrutement, puis deux réunions d\'équipe. Le formateur donne le rythme : à chaque étape, un PDF ; à chaque reprise en main, un code.</p></div><div class="tete-logo">' + logo("grand") + "</div></div>";
    h += '<div class="grille2"><div class="chemise"><span class="etiq">Le cas</span><p>' + esc(D.cas.entreprise) + '</p><p class="src">' + esc(D.cas.source) + "</p><p>" + esc(D.cas.agence) + "</p><p><b>" + esc(D.cas.vous) + '</b></p><p class="note">' + esc(D.cas.fictif) + "</p></div>";
    h += '<div class="bloc"><h2 class="h-sec">Les règles du jeu</h2><ul class="regles">' +
      "<li><b>8 étapes</b>, débloquées au fil de l'après-midi par un <b>code projeté au tableau</b>.</li>" +
      "<li><b>À la fin de chaque étape</b>, téléchargez le PDF de l'étape. Si vous tapez le code avant, le PDF se télécharge tout seul.</li>" +
      "<li><b>Au tirage</b>, n'importe lequel d'entre vous peut jouer le recruteur, le candidat, un animateur ou un commercial. Les autres observent, avec une mission sur cet écran : tout le monde travaille.</li>" +
      "<li><b>Les cartes secrètes</b> (candidat, commerciaux) ne se montrent pas aux autres équipes.</li>" +
      "<li><b>Les fiches notions</b> (boutons en haut de chaque étape) vous donnent le cours et une phrase à compléter.</li>" +
      "<li><b>Les points</b> : réponses justes, fiches complètes, cas démasqués, missions bonus ; le formateur ajoute vos points de scène.</li>" +
      "<li><b>En avance ?</b> Les missions bonus (onglet « + ») rapportent 20 points chacune.</li></ul></div></div>";
    if (!lance()) {
      h += '<section class="bloc mt"><h2 class="h-sec">1. Votre équipe</h2><div class="form-cab">' +
        '<label class="ch"><span class="lab">Numéro d\'équipe (affiché au tableau)</span><select id="f-num"><option value="">Choisir…</option>' + [1, 2, 3, 4, 5, 6, 7].map(function (n) { return "<option" + (String(S.num) === String(n) ? " selected" : "") + ">" + n + "</option>"; }).join("") + "</select></label>" +
        '<label class="ch"><span class="lab">Nom de l\'équipe (facultatif)</span><input type="text" id="f-nom" maxlength="30" value="' + esc(S.nom) + '"></label>' +
        [0, 1, 2].map(function (i) { return '<label class="ch"><span class="lab">Membre ' + (i + 1) + ' : prénom et nom</span><input type="text" class="f-mb" data-i="' + i + '" maxlength="50" value="' + esc(S.membres[i] || "") + '"></label>'; }).join("") +
        '</div></section><section class="bloc mt"><h2 class="h-sec">2. Le code de lancement</h2><p>Le formateur l\'affiche à la fin de la présentation.</p><form class="code-f" data-code="1"><input type="text" autocomplete="off" spellcheck="false" aria-label="Code de lancement" placeholder="CODE"><button class="btn pri" type="submit">Lancer</button></form><p class="msg" id="m-code"></p>' +
        '<p class="note">Changement d\'ordinateur ? <label class="lien">Reprendre une sauvegarde<input type="file" accept=".json" id="f-reprise" class="sr"></label></p></section>';
    } else {
      h += '<section class="bloc mt"><p><b>Équipe ' + esc(S.num) + "</b>" + (S.nom ? " · " + esc(S.nom) : "") + " · " + esc(S.membres.filter(Boolean).join(", ")) + ' · lancée à ' + hm(S.debut) + '</p><p><button type="button" class="btn pri" data-aller="' + etapeCourante().id + '">Continuer : ' + esc(etapeCourante().nom) + " →</button></p></section>";
    }
    return h;
  }
  function vueEtape(id) {
    var e = ET[IDX[id]] || { id: "bonus", nom: "Missions bonus", duree: 0, notions: [] }, h;
    h = '<div class="titre-vue"><div class="kick">' + (id === "bonus" ? "Si vous êtes en avance · 20 points chacune" : "Étape " + IDX[id] + " sur 8 · " + e.duree + " min" + (S.ouv[id] ? " · ouverte à " + hm(S.ouv[id]) : "")) + "</div><h1>" + esc(e.nom) + "</h1></div>";
    if (e.notions && e.notions.length) h += notionsHTML(e.notions);
    sections(id).forEach(function (se) {
      if (!visible(se)) return;
      h += '<section class="bloc mt ' + (se.cls || "") + '"><h2 class="h-sec">' + esc(se.titre) + "</h2>" + (se.consigne ? '<p class="consigne">' + esc(se.consigne) + "</p>" : "") + se.items.map(rendreItem).join("") + "</section>";
    });
    if (id === "bonus") h += '<p class="mt"><button type="button" class="btn pri" data-aller="' + etapeCourante().id + '">← Retour à l\'étape en cours</button></p>';
    else if (id !== "bilan") h += finEtape(id);
    return h;
  }
  function finEtape(id) {
    var i = IDX[id], suiv = ET[i + 1], derniere = i === S.etape;
    var h = '<section class="fin-etape mt"><h2 class="h-sec">Fin de l\'étape : ' + esc(ET[i].nom) + "</h2>" +
      '<p><button type="button" class="btn pri grand" data-act="pdf" data-id="' + id + '">Télécharger le PDF n° ' + i + '</button> <span class="msg ok" id="m-pdf">' + (S.pdf[id] ? "✓ PDF téléchargé à " + hm(S.pdf[id]) : "") + "</span></p>";
    if (derniere && suiv) {
      h += '<div class="reprise"><p class="rp-t">Le formateur reprend la main</p><p>Quand il donne le code de la suite au tableau, tapez-le ici : l\'étape « ' + esc(suiv.nom) + ' » s\'ouvre' + (S.pdf[id] ? "." : ", et le PDF de cette étape se télécharge s'il ne l'est pas encore.") + '</p>' +
        '<form class="code-f" data-code="' + (i + 1) + '"><input type="text" autocomplete="off" spellcheck="false" aria-label="Code de la suite" placeholder="CODE"><button class="btn pri" type="submit">Débloquer</button></form><p class="msg" id="m-code"></p></div>';
    } else if (suiv) h += '<p><button type="button" class="btn" data-aller="' + etapeCourante().id + '">Aller à l\'étape en cours : ' + esc(etapeCourante().nom) + " →</button></p>";
    return h + "</section>";
  }
  function logo(cls) { return '<span class="logo-sec ' + (cls || "") + '"><img src="' + D.logo + '" alt="Securitas" onerror="this.parentNode.outerHTML=\'<span class=&quot;marque-texte&quot;>SECURITAS</span>\'"></span>'; }

  /* ---------- Les codes ---------- */
  function essayerCode(form) {
    var val = C.norm($("input", form).value), m = $("#m-code");
    if (!val) return;
    var h = C.sha("rdds:" + val), codes = X.codes || [], j = codes.indexOf(h);
    if (!codes.length) { m.textContent = "Le fichier des codes n'est pas chargé : rechargez la page (F5)."; return; }
    if (S.etape === 0) {
      if (!S.num) { m.textContent = "Choisissez votre numéro d'équipe."; return; }
      if (!S.membres.filter(Boolean).length) { m.textContent = "Écrivez le nom d'au moins un membre."; return; }
    }
    if (j < 0) { m.textContent = "Ce n'est pas le bon code. Regardez le tableau."; secouer($("input", form)); return; }
    var cible = j + 1;
    if (cible <= S.etape) { m.textContent = "Ce code a déjà servi : vous êtes à l'étape « " + etapeCourante().nom + " »."; return; }
    var cour = etapeCourante().id;
    if (S.etape >= 1 && !S.pdf[cour]) telechargerPDF(cour);
    if (!S.debut) S.debut = T();
    var saut = cible > S.etape + 1;
    S.etape = cible; S.ouv[ET[cible].id] = S.ouv[ET[cible].id] || T();
    sauver(true); aller(ET[cible].id);
    if (saut) alerte("Vous avez sauté une étape : vous pouvez y revenir avec la frise en haut de l'écran.");
  }
  function secouer(el) { el.classList.remove("tremble"); void el.offsetWidth; el.classList.add("tremble"); }

  /* ---------- Événements ---------- */
  var vue = $("#vue");
  vue.addEventListener("input", function (ev) {
    var el = ev.target, k = el.getAttribute && el.getAttribute("data-k");
    if (!k) return;
    S.c[k] = el.value; sauver(); majCalc(); majStatut();
  });
  vue.addEventListener("change", function (ev) {
    var el = ev.target, k = el.getAttribute && el.getAttribute("data-k");
    if (!k) return;
    S.c[k] = el.value; sauver(true);
    if (el.hasAttribute("data-ana")) {
      var att = k.indexOf("anaT_") === 0 ? TOT[k.slice(5)] : attendu(+k.split("_")[1], k.split("_")[2]);
      el.className = "num " + verdictCellule(k, att);
    }
    if (/_ct$/.test(k)) rendre();
    majCalc(); majStatut();
  });
  vue.addEventListener("submit", function (ev) { var f = ev.target; if (f.classList.contains("code-f")) { ev.preventDefault(); essayerCode(f); } });
  vue.addEventListener("click", function (ev) {
    var b = ev.target.closest("button, [data-aller]");
    if (!b) return;
    if (b.hasAttribute("data-aller")) { aller(b.getAttribute("data-aller")); return; }
    if (b.hasAttribute("data-notion")) { montrerNotion(b.getAttribute("data-notion")); return; }
    if (b.hasAttribute("data-quiz")) {
      var q = b.getAttribute("data-quiz"); if (S.quiz[q] != null) return;
      S.quiz[q] = +b.getAttribute("data-v"); sauver(true);
      var it = $("#qz-" + q), def = D.quiz.filter(function (x) { return x.id === q; })[0], t = document.createElement("div");
      t.innerHTML = quizItem(def); it.replaceWith(t.firstChild); majStatut(); return;
    }
    if (b.hasAttribute("data-choix")) {
      var k = b.getAttribute("data-choix"), val = +b.getAttribute("data-v");
      S.c[k] = S.c[k] === val ? null : val; sauver(true);
      $$('[data-choix="' + k + '"]').forEach(function (x) { x.setAttribute("aria-pressed", String(S.c[k] === +x.getAttribute("data-v"))); });
      majStatut(); return;
    }
    if (b.hasAttribute("data-multi")) {
      var km = b.getAttribute("data-multi"), vm = +b.getAttribute("data-v"), l = arr(km).slice(), pos = l.indexOf(vm);
      if (pos >= 0) l.splice(pos, 1); else l.push(vm);
      S.c[km] = l; sauver(true);
      if (/_roles$|_persos$/.test(km)) { var y = window.scrollY; rendre(); window.scrollTo(0, y); return; }
      b.setAttribute("aria-pressed", String(pos < 0)); majStatut(); return;
    }
    if (b.hasAttribute("data-note")) {
      var kn = b.getAttribute("data-note"), vn = +b.getAttribute("data-v");
      S.c[kn] = S.c[kn] === vn ? null : vn; sauver(true);
      $$('[data-note="' + kn + '"]').forEach(function (x) { x.setAttribute("aria-pressed", String(S.c[kn] === +x.getAttribute("data-v"))); });
      majCalc(); majStatut(); return;
    }
    if (b.hasAttribute("data-copie")) { copier(b); return; }
    var act = b.getAttribute("data-act"); if (!act) return;
    if (act === "pdf") telechargerPDF(b.getAttribute("data-id"));
    else if (act === "pdf-final") telechargerPDF("final");
    else if (act === "imprimer") imprimer(modeleFinal());
    else if (act === "sauvegarde") sauvegarde();
    else if (act === "projeter") projeter();
    else if (act === "dm") {
      var p = b.getAttribute("data-p"), c = S.c[p + "_dmc"], ct = candTeam(p), m = $("#m-dm");
      if (c == null) { m.textContent = "Choisissez un cas particulier."; return; }
      if (!ct) { m.textContent = "Indiquez plus haut l'équipe du candidat."; return; }
      if (!confirm("Valider « " + D.cas_particuliers[c] + " » ? C'est définitif.")) return;
      S.dm[p] = { i: c, ok: (X.cas_profil || [])[profilIdx(ct)] === c, t: T() }; sauver(true); rendre();
    }
    else if (act === "chr-go") {
      var kc = b.getAttribute("data-k"), ch = S.chr[kc] || (S.chr[kc] = { cumul: 0, depuis: null });
      if (ch.depuis) { ch.cumul += T() - ch.depuis; ch.depuis = null; } else ch.depuis = T();
      sauver(true); majTicks();
    }
    else if (act === "chr-raz") { S.chr[b.getAttribute("data-k")] = { cumul: 0, depuis: null }; sauver(true); majTicks(); }
    else if (act === "parole") {
      var P = S.par[b.getAttribute("data-k")], i = +b.getAttribute("data-i");
      if (P.actif >= 0) P.ms[P.actif] += T() - P.depuis;
      P.actif = P.actif === i ? -1 : i; P.depuis = T();
      sauver(true); majTicks();
    }
    else if (act === "parole-stop") { var P2 = S.par[b.getAttribute("data-k")]; if (P2.actif >= 0) P2.ms[P2.actif] += T() - P2.depuis; P2.actif = -1; sauver(true); majTicks(); }
    else if (act === "parole-raz") { if (!confirm("Remettre le compteur de parole à zéro ?")) return; var P3 = S.par[b.getAttribute("data-k")]; P3.ms = P3.ms.map(function () { return 0; }); P3.actif = -1; sauver(true); majTicks(); }
  });
  function brancherAccueil() {
    var f = $("#f-num"); if (f) f.addEventListener("change", function () { S.num = f.value; sauver(true); });
    var n = $("#f-nom"); if (n) n.addEventListener("input", function () { S.nom = n.value.trim(); sauver(); });
    $$(".f-mb").forEach(function (m) { m.addEventListener("input", function () { S.membres[+m.getAttribute("data-i")] = m.value.trim(); sauver(); }); });
    var rep = $("#f-reprise");
    if (rep) rep.addEventListener("change", function () {
      var fi = rep.files && rep.files[0]; if (!fi) return;
      var l = new FileReader();
      l.onload = function () {
        try { var o = JSON.parse(l.result); if (!o || o.v !== 1 || !o.c) throw 0; S = o; sauver(true); rendre(); alerte("Sauvegarde reprise : vous repartez où vous en étiez."); }
        catch (e) { alerte("Ce fichier n'est pas une sauvegarde de l'atelier Securitas."); }
      };
      l.readAsText(fi);
    });
  }
  var rendreBase = rendre;
  rendre = function () { rendreBase(); if (S.vue === "accueil") brancherAccueil(); };
  $("#frise").addEventListener("click", function (ev) { var b = ev.target.closest("[data-vue]"); if (b && !b.disabled) aller(b.getAttribute("data-vue")); });
  $("#b-bonus").addEventListener("click", function () { aller("bonus"); });
  function copier(b) {
    var t = b.getAttribute("data-copie"), fait = function () { b.textContent = "Copié ✓"; setTimeout(function () { b.textContent = "Copier"; }, 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(fait, function () { prompt("Copiez :", t); }); else prompt("Copiez :", t);
  }

  /* ---------- Les chronos, le temps de parole, la Breaking news (chaque seconde) ---------- */
  function majTicks() {
    $$("[data-chrono]").forEach(function (el) {
      var k = el.getAttribute("data-chrono"), min = +el.getAttribute("data-min"), ch = S.chr[k] || { cumul: 0, depuis: null };
      var ec = ch.cumul + (ch.depuis ? T() - ch.depuis : 0), reste = min * 60000 - ec;
      $(".ch-val", el).textContent = reste >= 0 ? C.mmss(reste) : "+" + C.mmss(-reste);
      el.classList.toggle("urgent", reste < 60000); el.classList.toggle("fini", reste < 0);
      var go = $('[data-act="chr-go"]', el); go.textContent = ch.depuis ? "Pause" : ec > 0 ? "Reprendre" : "Démarrer";
    });
    $$("[data-parole]").forEach(function (el) {
      var P = S.par[el.getAttribute("data-parole")]; if (!P) return;
      var tot = totalParole(P);
      P.ms.forEach(function (ms, i) {
        var x = ms + (P.actif === i ? T() - P.depuis : 0), pc = tot ? Math.round(x / tot * 100) : 0;
        var t = $('[data-pa="' + i + '"]', el), bar = $('[data-pab="' + i + '"]', el);
        if (t) t.textContent = C.mmss(x) + " · " + pc + " %";
        if (bar) bar.style.width = pc + "%";
        var btn = $('[data-i="' + i + '"]', el); if (btn) btn.setAttribute("aria-pressed", String(P.actif === i));
      });
    });
  }
  function verifierBN() {
    var i = IDX.prepr;
    if (S.bnvu || S.etape !== i || !S.ouv.prepr) return;
    if (T() - S.ouv.prepr < 15 * 60000) return;
    S.bnvu = true; sauver(true);
    var o = document.createElement("div");
    o.className = "over bk"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Breaking news");
    o.innerHTML = '<div class="over-boite bk-boite"><div class="bk-bandeau grand">BREAKING NEWS</div><div class="bk-ligne"><span class="bk-heure">' + hm(T()) + "</span>" + logo("moyen") + "</div><h2>« " + esc(D.bn.titre) + " »</h2><p>" + esc(D.bn.texte) + '</p><p class="bk-q"><b>À faire :</b> ' + esc(D.bn.question) + '</p><p><button type="button" class="btn pri grand" data-fermer>Compris : on répartit les objectifs</button></p></div>';
    document.body.appendChild(o); $("[data-fermer]", o).focus();
    $("[data-fermer]", o).addEventListener("click", function () { o.remove(); if (S.vue !== "prepr") aller("prepr"); else { var y = window.scrollY; rendre(); window.scrollTo(0, y); } });
  }
  setInterval(function () { if (lance()) { majStatut(); majTicks(); verifierBN(); } }, C.vitesse > 1 ? 250 : 1000);

  /* ---------- Le support projeté ---------- */
  function diapos() {
    var n = nomsAnimPrep(), d = [];
    var odjL = []; for (var r = 0; r < 6; r++) if (plein("odj_" + r + "_0", 2)) odjL.push([v("odj_" + r + "_0"), (v("odj_" + r + "_1") || "?") + " min", (function (q) { var i = ["A1", "A2", "A3"].indexOf(q); return i >= 0 ? n[i] : q; })(v("odj_" + r + "_2"))]);
    d.push({ t: "Réunion de rentrée du 4e trimestre", s: "Agence Securitas Est lyonnais · 15 minutes · " + n.join(", "), tab: [["Séquence", "Durée", "Qui"]].concat(odjL.length ? odjL : [["(ordre du jour à compléter)", "", ""]]) });
    // les chiffres de l'équipe s'ils sont lisibles, sinon la valeur calculée
    var aff = function (k, def) { var x = nombre(v(k)); return fmt(isNaN(x) ? def : x); };
    var lignes = D.equipe.map(function (m, i) { return [m.nom, m.obj + " k€", m.ca + " k€", aff("ana_" + i + "_att", attendu(i, "att")) + " %", aff("ana_" + i + "_tr", attendu(i, "tr")) + " %"]; });
    lignes.push(["Équipe", TOT.obj + " k€", TOT.ca + " k€", aff("anaT_att", TOT.att) + " %", aff("anaT_tr", TOT.tr) + " %"]);
    d.push({ t: "Le 3e trimestre en chiffres", tab: [["", "Objectif", "Réalisé", "Atteinte", "Transformation"]].concat(lignes), txt: v("ana_constats") });
    d.push({ t: "Nos objectifs du 4e trimestre", s: v("r3_coll"), tab: [["", "Objectif T4"]].concat(D.equipe.map(function (m, i) { return [m.nom, (v("r3o_" + i + "_0") || "?") + " k€"]; })).concat([["Agence", fmt(sommeT4().s) + " k€"]]), txt: (v("r3_ind") ? "Indicateurs : " + v("r3_ind") : "") + (v("r3_rep") ? "\nReporting : " + v("r3_rep") : "") });
    d.push({ t: "Qui fait quoi", tab: [["", "Mission confiée"]].concat(D.equipe.map(function (m, i) { return [m.nom, v("ft_" + i + "_2") || "-"]; })), txt: v("r1_eff") });
    var out = []; ["Gestion des tâches", "Calendrier partagé", "Partage de fichiers", "Tableau de bord", "Espace d'échange"].forEach(function (f, i) { if (plein("out_" + i + "_0", 1)) out.push([f, v("out_" + i + "_0"), v("out_" + i + "_1")]); });
    d.push({ t: "Nos outils et nos rituels", tab: out.length ? [["Famille", "Outil", "Usage"]].concat(out) : null, txt: [v("r4_rit") && "Rituels : " + v("r4_rit"), v("r4_inc") && "Pour que chacun puisse contribuer : " + v("r4_inc"), v("r4_coh") && "Ensemble : " + v("r4_coh")].filter(Boolean).join("\n") });
    d.push({ t: "Qui fait quoi, pour quand ?", s: "À vous la parole : vos questions, vos engagements.", txt: "Chacun repart avec son objectif du T4.\nOne-to-one avec chacun cette semaine.\nCompte rendu déposé aujourd'hui dans l'espace d'équipe." });
    return d;
  }
  function projeter() {
    var d = diapos(), i = 0;
    var o = document.createElement("div");
    o.className = "proj"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Support de réunion"); o.tabIndex = -1;
    function rendreD() {
      var x = d[i];
      o.innerHTML = '<div class="pj-diapo"><div class="pj-haut">' + logo("petit") + "<span>Agence Est lyonnais · réunion de rentrée T4</span></div><h2>" + esc(x.t) + "</h2>" + (x.s ? '<p class="pj-s">' + esc(x.s) + "</p>" : "") +
        (x.tab ? '<table class="pj-t"><thead><tr>' + x.tab[0].map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" + x.tab.slice(1).map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>" : "") +
        (x.txt ? '<p class="pj-txt">' + esc(x.txt).replace(/\n/g, "<br>") + "</p>" : "") + '</div><div class="pj-nav"><button type="button" class="btn" data-pj="-1">←</button><span>' + (i + 1) + " / " + d.length + '</span><button type="button" class="btn" data-pj="1">→</button><button type="button" class="btn" data-pj="x">Quitter (Échap)</button></div>';
    }
    rendreD(); document.body.appendChild(o); o.focus();
    if (o.requestFullscreen) { try { o.requestFullscreen().catch(function () {}); } catch (e) {} }
    function fermer() { if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) {} } o.remove(); }
    o.addEventListener("click", function (ev) { var b = ev.target.closest("[data-pj]"); if (!b) return; var x = b.getAttribute("data-pj"); if (x === "x") fermer(); else { i = Math.max(0, Math.min(d.length - 1, i + +x)); rendreD(); } });
    o.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") fermer();
      else if (ev.key === "ArrowRight" || ev.key === "PageDown" || ev.key === " ") { i = Math.min(d.length - 1, i + 1); rendreD(); ev.preventDefault(); }
      else if (ev.key === "ArrowLeft" || ev.key === "PageUp") { i = Math.max(0, i - 1); rendreD(); ev.preventDefault(); }
    });
  }

  /* ---------- Le PDF ---------- */
  function texteItem(it) {
    var x = S.c[it.k];
    if (it.t === "choix") return x == null ? "" : it.o[x];
    if (it.t === "multi") return arr(it.k).map(function (i) { return it.o[i]; }).join(" ; ");
    if (it.t === "note") return x == null ? "" : x + " / 3";
    return x == null ? "" : String(x);
  }
  function itemPDF(it, m) {
    if (it.t === "html") return;
    if (it.t === "table") {
      var rows = it.rows.map(function (lib, r) {
        return [lib].concat(it.cols.map(function (c, ci) { var k = it.k + "_" + r + "_" + ci, x = S.c[k] != null ? S.c[k] : (it.defs ? it.defs(r, ci) : ""); return c.t === "note" ? (x === "" || x == null ? "" : x + " / 3") : String(x == null ? "" : x); }));
      });
      m.push({ t: "table", cols: [{ label: it.head || "", w: 1.1 }].concat(it.cols.map(function (c) { return { label: c.l, w: c.w || 1.5 }; })), rows: rows });
      return;
    }
    if (it.t === "sp") { var f = SPDF[it.n]; if (f) f(it.x, m); return; }
    m.push({ t: "champ", label: it.l, v: texteItem(it) });
  }
  var SPDF = {
    quiz: function (x, m) {
      m.push({ t: "table", cols: [{ label: "Question", w: 2.4 }, { label: "Réponse de l'équipe", w: 1.4 }, { label: "Correction", w: 1.4 }], rows: D.quiz.map(function (q) {
        var r = S.quiz[q.id], sol = (X.quiz || {})[q.id] || {};
        return [q.enonce, r == null ? "(pas de réponse)" : q.options[r], r == null ? "-" : r === sol.r ? "Juste" : "Faux, réponse : " + q.options[sol.r]];
      }) });
    },
    monprofil: function (x, m) { var i = profilIdx(S.num), P = D.profils[i], Z = (X.profils || [])[i]; if (P && Z) m.push({ t: "champ", label: "Notre personnage : " + P.nom + ", " + P.titre, v: "Secret : " + Z.secret }); },
    roles: function (x, m) {
      var p = x.p, R = p[0] === "e" ? ROLES_E : ROLES_R;
      m.push({ t: "champ", label: "Rôle(s) de l'équipe", v: arr(p + "_roles").map(function (i) { return R[i][1]; }).join(" ; ") });
      if (p[0] === "e") { var ct = candTeam(p), i = profilIdx(ct); m.push({ t: "champ", label: "Le candidat", v: i >= 0 ? "Équipe n° " + ct + " : " + D.profils[i].nom + ", " + D.profils[i].titre : "" }); }
      if (p[0] === "r" && a(p, "act")) m.push({ t: "champ", label: "Commerciaux joués", v: arr(p + "_persos").map(function (i) { return NOMS[i]; }).join(", ") });
    },
    parole: function (x, m) {
      var P = S.par[x.k]; if (!P) return;
      var tot = totalParole(P);
      m.push({ t: "table", titre: "Temps de parole", cols: [{ label: "Qui", w: 2 }, { label: "Durée", w: 1 }, { label: "Part", w: 1 }], rows: P.ms.map(function (ms, i) { var y = ms + (P.actif === i ? T() - P.depuis : 0); return [x.noms[i] || P.noms[i], C.mmss(y), (tot ? Math.round(y / tot * 100) : 0) + " %"]; }) });
    },
    demasquer: function (x, m) { var d = S.dm[x.p]; m.push({ t: "champ", label: "Cas particulier du candidat (notre réponse)", v: d ? D.cas_particuliers[d.i] + (d.ok ? " : juste (+30 points)" : " : faux") : "" }); },
    analyse: function (x, m) {
      m.push({ t: "table", titre: "Le tableau calculé par l'équipe (entre parenthèses : la valeur attendue si la cellule est fausse)", cols: [{ label: "Chargé d'affaires", w: 1.5 }, { label: "Objectif", w: 0.8 }, { label: "Réalisé", w: 0.8 }].concat(COLS_ANA.map(function (c) { return { label: c[1], w: 1.3 }; })),
        rows: D.equipe.map(function (mb, i) { return [mb.nom, mb.obj + " k€", mb.ca + " k€"].concat(COLS_ANA.map(function (c) { var k = "ana_" + i + "_" + c[0], vd = verdictCellule(k, attendu(i, c[0])); return (v(k) || "-") + (vd === "ok" ? " ✓" : " (" + fmt(attendu(i, c[0])) + ")"); })); }) });
      m.push({ t: "table", titre: "Les totaux", cols: COLS_TOT.map(function (c) { return { label: c[1], w: 1 }; }), rows: [COLS_TOT.map(function (c) { var k = "anaT_" + c[0], vd = verdictCellule(k, TOT[c[0]]); return (v(k) || "-") + (vd === "ok" ? " ✓" : " (" + fmt(TOT[c[0]]) + ")"); })] });
    },
    bn: function (x, m) { m.push({ t: "p", v: D.bn.texte }); },
    somme: function (x, m) { m.push({ t: "p", v: "Total des objectifs individuels : " + fmt(sommeT4().s) + " k€ sur " + D.obj_t4 + " k€." }); },
    odjcalc: function (x, m) { var o = odj(), n = nomsAnimPrep(); m.push({ t: "p", v: "Durée totale : " + fmt(o.t) + " min · " + n.map(function (y, i) { return y + " : " + fmt(o.par[i]) + " min"; }).join(" · ") }); },
    cartes: function (x, m) {
      var p = x.p;
      arr(p + "_persos").forEach(function (i) {
        var Z = X.commerciaux && X.commerciaux[D.equipe[i].id] && X.commerciaux[D.equipe[i].id][p === "r1" ? "n1" : "n2"];
        m.push({ t: "champ", label: NOMS[i] + " · objectif caché", v: Z ? Z.objectif : "" });
        m.push({ t: "champ", label: NOMS[i] + " · traité ?", v: v(p + "_ok_" + i) === "" ? "" : ["Oui", "En partie", "Non"][v(p + "_ok_" + i)] });
        m.push({ t: "champ", label: NOMS[i] + " · ce que les managers ont dit ou fait", v: v(p + "_dit_" + i) });
      });
    },
    grilleE2: function (x, m) {
      var p = x.p, rows = [];
      D.grille_e2.forEach(function (g, ci) { g.crit.forEach(function (c, j) { var n = S.c[p + "_g_" + ci + "_" + j]; rows.push([g.c, c, n == null ? "-" : String(n)]); }); rows.push([g.c, "Acquisition", acqHTML(p, ci) || "grille incomplète"]); });
      m.push({ t: "table", titre: "La grille E2", cols: [{ label: "Compétence", w: 0.7 }, { label: "Critère", w: 4 }, { label: "Niveau", w: 1.2 }], rows: rows });
    },
    points: function (x, m) {
      var rows = [];
      ET.concat([{ id: "bonus", nom: "Missions bonus" }]).forEach(function (e) { ptsEtape(e.id).forEach(function (y) { rows.push([e.nom, y[0], journalPts(y[1])]); }); });
      rows.push(["", "Total", ptsTotal() + " pts"]);
      m.push({ t: "table", cols: [{ label: "Étape", w: 1.3 }, { label: "Détail", w: 3 }, { label: "Points", w: 0.8 }], rows: rows });
    }
  };
  function enTete(m, titre) {
    var t = T();
    m.push({ t: "h1", v: titre });
    m.push({ t: "p", v: "RDDC 2027 · Bloc 3 · Securitas, agence Est lyonnais : recruter, puis animer", c: "gris" });
    m.push({ t: "encadre", lignes: [
      { t: "Équipe n° " + (S.num || "?") + (S.nom ? " · " + S.nom : ""), f: "B", size: 13 },
      { t: "Membres : " + (S.membres.filter(Boolean).join(", ") || "(non renseignés)") },
      { t: "Date : " + new Date(t).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + " · PDF créé à " + hm(t) },
      { t: "Points sur cet ordinateur : " + ptsTotal(), f: "B" }
    ] });
  }
  function blocsEtape(id, m) {
    sections(id).forEach(function (se) {
      if (se.ecranSeul || !visiblePour(se, id)) return;
      m.push({ t: "h3", v: se.titre });
      se.items.forEach(function (it) { itemPDF(it, m); });
    });
    var p = ptsEtape(id);
    if (p.length) m.push({ t: "p", v: "Points de l'étape : " + p.map(function (x) { return x[0] + " (" + journalPts(x[1]) + ")"; }).join(" ; ") + "." });
  }
  function modeleEtape(id) {
    var m = [], e = ET[IDX[id]];
    enTete(m, "PDF n° " + IDX[id] + " · " + e.nom);
    blocsEtape(id, m);
    m.push({ t: "p", v: D.mention, c: "gris" });
    return m;
  }
  function modeleFinal() {
    var m = [];
    enTete(m, "Le dossier complet de l'équipe " + (S.num || ""));
    m.push({ t: "h2", v: "Les points" }); SPDF.points({}, m);
    ET.forEach(function (e, i) { if (i === 0 || i > S.etape || e.id === "bilan") return; m.push({ t: "h2", v: "Étape " + i + " · " + e.nom }); blocsEtape(e.id, m); });
    m.push({ t: "h2", v: "Les missions bonus" }); blocsEtape("bonus", m);
    m.push({ t: "h2", v: "Le bilan" });
    sections("bilan").forEach(function (se) { if (se.ecranSeul || se.titre === "Vos points") return; m.push({ t: "h3", v: se.titre }); se.items.forEach(function (it) { itemPDF(it, m); }); });
    m.push({ t: "p", v: D.mention, c: "gris" });
    return m;
  }
  function construirePDF(m, titre) {
    var doc = new window.MiniPDF({ titre: titre, pied: "RDDC · Securitas Est lyonnais · équipe " + (S.num || "") + " · " + new Date(T()).toLocaleDateString("fr-FR") });
    m.forEach(function (b) {
      if (b.t === "h1") doc.h1(b.v);
      else if (b.t === "h2") doc.h2(b.v, b.sous);
      else if (b.t === "h3") doc.h3(b.v);
      else if (b.t === "p") doc.texte(b.v, { size: 9.5, coul: b.c === "gris" ? [0.35, 0.35, 0.33] : null, apres: 8 });
      else if (b.t === "encadre") doc.encadre(b.lignes);
      else if (b.t === "champ") doc.champ(b.label, b.v);
      else if (b.t === "table") { if (b.titre) doc.texte(b.titre, { size: 8.5, f: "B", coul: [0.35, 0.35, 0.33], apres: 3 }); doc.tableau(b.cols, b.rows, { premiereGras: true }); }
    });
    return doc.blob();
  }
  function nomFichier(id) {
    var base = "RDDC_Securitas_Equipe" + (S.num || "X");
    if (id === "final") return base + "_PDF_final.pdf";
    return base + "_" + IDX[id] + "_" + C.norm(ET[IDX[id]].court).slice(0, 14) + ".pdf";
  }
  function telechargerPDF(id) {
    var m = $("#m-pdf") || $("#m-final");
    try {
      var modele = id === "final" ? modeleFinal() : modeleEtape(id);
      var url = URL.createObjectURL(construirePDF(modele, id === "final" ? "Securitas · équipe " + S.num : "Securitas · " + ET[IDX[id]].nom)), lien = document.createElement("a");
      lien.href = url; lien.download = nomFichier(id); document.body.appendChild(lien); lien.click();
      setTimeout(function () { URL.revokeObjectURL(url); lien.remove(); }, 4000);
      S.pdf[id] = T(); sauver(true); rendreNav();
      if (m) m.textContent = "✓ PDF téléchargé à " + hm(S.pdf[id]) + " : " + nomFichier(id);
    } catch (err) {
      if (m) m.textContent = "Le PDF n'a pas pu être créé (" + err.message + ").";
      if (confirm("Le PDF n'a pas pu être créé. Ouvrir l'impression (choisir « Enregistrer au format PDF ») ?")) imprimer(id === "final" ? modeleFinal() : modeleEtape(id));
    }
  }
  function imprimer(m) {
    $("#impression").innerHTML = m.map(function (b) {
      if (b.t === "h1") return "<h1>" + esc(b.v) + "</h1>";
      if (b.t === "h2") return "<h2>" + esc(b.v) + "</h2>";
      if (b.t === "h3") return "<h3>" + esc(b.v) + "</h3>";
      if (b.t === "p") return '<p class="' + (b.c || "") + '">' + esc(b.v) + "</p>";
      if (b.t === "encadre") return '<div class="enc">' + b.lignes.map(function (l) { return "<p>" + esc(l.t) + "</p>"; }).join("") + "</div>";
      if (b.t === "champ") return '<p class="lab-i">' + esc(b.label) + '</p><p class="val-i">' + (String(b.v || "").trim() ? esc(b.v).replace(/\n/g, "<br>") : "<i>(non renseigné)</i>") + "</p>";
      if (b.t === "table") return (b.titre ? '<p class="lab-i">' + esc(b.titre) + "</p>" : "") + "<table><thead><tr>" + b.cols.map(function (c) { return "<th>" + esc(c.label) + "</th>"; }).join("") + "</tr></thead><tbody>" + b.rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
      return "";
    }).join("");
    document.body.classList.add("imprime");
    setTimeout(function () { window.print(); }, 60);
  }
  window.addEventListener("afterprint", function () { document.body.classList.remove("imprime"); });
  function lienMail(sujet) {
    var corps = "Bonjour,\n\nVeuillez trouver ci-joint le PDF final de l'équipe " + S.num + " pour l'atelier Securitas.\n\nMembres : " + S.membres.filter(Boolean).join(", ") + "\nPoints sur l'ordinateur : " + ptsTotal() + "\n\nCordialement";
    return "mailto:" + D.email + "?subject=" + encodeURIComponent(sujet) + "&body=" + encodeURIComponent(corps);
  }
  function sauvegarde() {
    var url = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: "application/json" })), l = document.createElement("a");
    l.href = url; l.download = "RDDC_Securitas_Equipe" + (S.num || "X") + "_sauvegarde.json"; document.body.appendChild(l); l.click();
    setTimeout(function () { URL.revokeObjectURL(url); l.remove(); }, 4000);
  }

  /* ---------- Démarrage ---------- */
  $("#b-raz").addEventListener("click", function () {
    var t = prompt("Tout effacer sur cet ordinateur (réponses, points, étapes) ? C'est définitif.\nPour confirmer, tapez EFFACER :");
    if (t && C.norm(t) === "EFFACER") { S = neuf(); try { localStorage.removeItem(CLE); } catch (e) {} memoire = null; rendre(); }
  });
  window.addEventListener("beforeunload", function () { sauver(true); });
  if (!X.codes) alerte("Le fichier des cartes et des codes n'a pas été chargé. Rechargez la page (touche F5).");
  if (C.vitesse > 1) alerte("Mode répétition : le temps passe " + C.vitesse + " fois plus vite.");
  rendre();
  window.RDS_APP = { etat: function () { return S; }, points: ptsTotal, modeleFinal: modeleFinal, modeleEtape: modeleEtape, construirePDF: construirePDF };
})();
