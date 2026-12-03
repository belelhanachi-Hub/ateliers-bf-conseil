/* Securitas, agence Est lyonnais : la page du formateur, projetée au tableau.
 * L'horloge réelle guide l'atelier : plan minute par minute, pause fixe 15h00-15h20, fin à 16h30.
 * Tirages au sort, notions à afficher, reprises en main (questions, réponses révélées au clic), codes de la suite,
 * points de scène, palmarès, débrief. Rien n'est envoyé à un serveur : tout reste sur cet ordinateur.
 * Répétition : ?sim=13:00&x=30 (l'horloge démarre à 13h00 et va 30 fois plus vite).
 */
(function () {
  "use strict";
  var D = window.RDS, C = window.RDSC, SEC = window.RDS_S || {};
  var X = C.decodeE(SEC.e || "") || {}, Fs = null;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = C.esc;

  /* ---------- Horloge ---------- */
  var T0 = Date.now(), SIM = null, VIT = C.vitesse;
  if (C.params.sim && /^\d{1,2}:\d{2}$/.test(C.params.sim)) { var p = C.params.sim.split(":"), d0 = new Date(); d0.setHours(+p[0], +p[1], 0, 0); SIM = d0.getTime(); }
  function now() { return SIM != null ? SIM + (Date.now() - T0) * VIT : C.now(); }
  function aHeure(hhmm) { var p = String(hhmm).split(":"), d = new Date(now()); d.setHours(+p[0], +p[1], 0, 0); return d.getTime(); }
  function hm(t) { return C.hm(t); }
  function hms(t) { var d = new Date(t); return d.getHours() + ":" + ("0" + d.getMinutes()).slice(-2) + ":" + ("0" + d.getSeconds()).slice(-2); }

  /* ---------- Stockage ---------- */
  var CLE = D.prefixe + "formateur";
  function neuf() { return { v: 1, noms: [], pres: {}, equipes: [], tirages: {}, passages: {}, scene: {}, pc: {}, ov: {}, debut: D.plan.debut, bnvu: false, revele: {}, codes: {} }; }
  var F = (function () { try { var o = JSON.parse(localStorage.getItem(CLE)); return o && o.v === 1 ? o : neuf(); } catch (e) { return neuf(); } })();
  function sauver() { try { localStorage.setItem(CLE, JSON.stringify(F)); } catch (e) {} }

  /* ---------- Le plan calculé ---------- */
  function calculBloc(phases, debut, fin, t) {
    var l = phases.map(function (ph) { return { ph: ph, d: F.ov[ph.id] != null ? F.ov[ph.id] : ph.duree, fixe: F.ov[ph.id] != null }; });
    function poser() { var c = debut; l.forEach(function (x) { x.debut = c; x.fin = c + x.d * 60000; c = x.fin; }); return c; }
    var bout = poser(), deficit = (bout - fin) / 60000;
    if (deficit > 0.01) {
      var futures = l.filter(function (x) { return !x.fixe && x.debut >= t; }).sort(function (a, b) { return a.ph.prio - b.ph.prio; });
      futures.forEach(function (x) { if (deficit <= 0.01) return; var marge = Math.max(0, x.d - x.ph.min), pris = Math.min(marge, deficit); x.d -= pris; deficit -= pris; });
      bout = poser();
    }
    return { l: l, depasse: Math.max(0, Math.round((bout - fin) / 60000)), marge: Math.max(0, Math.round((fin - bout) / 60000)) };
  }
  function plan() {
    var t = now(), A = calculBloc(D.plan.blocA, aHeure(F.debut), aHeure(D.plan.pause_debut), t), B = calculBloc(D.plan.blocB, aHeure(D.plan.pause_fin), aHeure(D.plan.fin), t);
    var pause = { ph: { id: "pause", nom: "Pause obligatoire", type: "pause" }, debut: aHeure(D.plan.pause_debut), fin: aHeure(D.plan.pause_fin), d: 20 };
    var tout = A.l.concat([pause], B.l);
    return { tout: tout, A: A, B: B };
  }
  function courante(P) {
    var t = now();
    if (t < P.tout[0].debut) return { ph: { id: "avant", nom: "Avant le début", type: "avant" }, debut: t, fin: P.tout[0].debut };
    // la pause est obligatoire : elle passe avant tout retard
    var pz = P.tout[P.A.l.length];
    if (t >= pz.debut && t < pz.fin) return pz;
    for (var i = 0; i < P.tout.length; i++) if (t >= P.tout[i].debut && t < P.tout[i].fin) return P.tout[i];
    var dA = P.A.l[P.A.l.length - 1];
    if (t >= dA.fin && t < aHeure(D.plan.pause_debut)) return { ph: { id: "margeA", nom: "Marge avant la pause : missions bonus", type: "marge" }, debut: dA.fin, fin: aHeure(D.plan.pause_debut) };
    var dB = P.B.l[P.B.l.length - 1];
    if (t >= dB.fin && t < aHeure(D.plan.fin)) return { ph: { id: "margeB", nom: "Marge", type: "marge" }, debut: dB.fin, fin: aHeure(D.plan.fin) };
    return { ph: { id: "fin", nom: "Fin de l'atelier", type: "fin" }, debut: t, fin: t };
  }
  var apercu = null; // id de phase affichée hors du temps réel
  function notionsDe(ph) {
    var e = ph.etape || (ph.ev === "e1" || ph.ev === "e2" ? "e1" : ph.ev === "r1" ? "r1" : ph.ev === "r2" ? "r2" : ph.ev === "ana" ? "ana" : ph.id === "palm" || ph.id === "debr" ? "bilan" : null);
    var et = D.etapes.filter(function (x) { return x.id === e; })[0];
    return et && et.notions ? et.notions : [];
  }

  /* ---------- Équipes et tirages ---------- */
  function present(n) { return F.pres[n] !== false; }
  function membresPresents(i) { return (F.equipes[i] || []).filter(present); }
  function alea(n) { return Math.floor(Math.random() * n); }
  function melanger(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = alea(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function former() {
    var noms = melanger(F.noms.filter(present)), P = noms.length;
    if (P < 2) return false;
    var n = Math.ceil(P / 3), base = Math.floor(P / n), reste = P % n, eq = [], k = 0;
    for (var i = 0; i < n; i++) { var taille = base + (i < reste ? 1 : 0); eq.push(noms.slice(k, k + taille)); k += taille; }
    F.equipes = eq; F.tirages = {}; F.passages = {}; F.scene = {}; F.pc = {}; sauver(); return true;
  }
  function choisirPersonne(i) {
    var l = melanger(membresPresents(i));
    l.sort(function (a, b) { return (F.passages[a] || 0) - (F.passages[b] || 0); });
    return l[0];
  }
  function annulerPassages(t) { (t && t.surScene || []).forEach(function (n) { F.passages[n] = Math.max(0, (F.passages[n] || 0) - 1); }); }
  function equipesActives() { return F.equipes.map(function (e, i) { return i; }).filter(function (i) { return membresPresents(i).length > 0; }); }
  function tirerEntretien(ev) {
    annulerPassages(F.tirages[ev]);
    var autre = F.tirages[ev === "e1" ? "e2" : "e1"], dejaR = autre ? [autre.rec.eq, autre.cand.eq] : [];
    var act = equipesActives();
    if (act.length < 2) return alerte("Il faut au moins 2 équipes avec des présents.");
    var tri = function (l) { return melanger(l).sort(function (a, b) { return (dejaR.indexOf(a) >= 0) - (dejaR.indexOf(b) >= 0); }); };
    var r = tri(act)[0], c = tri(act.filter(function (i) { return i !== r; }))[0];
    var rec = choisirPersonne(r), cand = choisirPersonne(c);
    var obs = act.filter(function (i) { return i !== r && i !== c; }), missions = [];
    if (obs.length >= 3) obs.forEach(function (i, k) { missions.push({ eq: i, m: [["A", "B", "C"][k % 3]] }); });
    else if (obs.length === 2) missions = [{ eq: obs[0], m: ["A", "B"] }, { eq: obs[1], m: ["C"] }];
    else if (obs.length === 1) missions = [{ eq: obs[0], m: ["A", "B", "C"] }];
    F.tirages[ev] = { rec: { eq: r, nom: rec }, cand: { eq: c, nom: cand, profil: c % D.profils.length }, obs: missions, candC: obs.length === 0, surScene: [rec, cand], t: now() };
    [rec, cand].forEach(function (n) { F.passages[n] = (F.passages[n] || 0) + 1; });
    sauver(); rendre();
  }
  function tirerReunion(ev) {
    annulerPassages(F.tirages[ev]);
    var autre = F.tirages[ev === "r1" ? "r2" : "r1"], dejaA = autre ? autre.anim.eq : -1;
    var act = equipesActives(), P = 0; act.forEach(function (i) { P += membresPresents(i).length; });
    if (act.length < 2) return alerte("Il faut au moins 2 équipes avec des présents.");
    var cands = melanger(act).sort(function (a, b) { return ((a === dejaA) - (b === dejaA)) || (membresPresents(b).length >= 3) - (membresPresents(a).length >= 3); });
    var an = cands[0], animNoms = membresPresents(an), reste = act.filter(function (i) { return i !== an; });
    var R = 0; reste.forEach(function (i) { R += membresPresents(i).length; });
    var nAct = P >= 12 ? 5 : P >= 10 ? 4 : 3;
    nAct = Math.max(1, Math.min(nAct, R - 2, D.roles_reunion.length));
    if (R <= 2) nAct = Math.max(1, R - 1);
    // des équipes entières jouent les commerciaux quand c'est possible ; les autres sont jury
    // d'abord les équipes qui n'ont pas encore joué de commerciaux : équipes entières si possible, puis des personnes seules
    var dejaAct = (autre && autre.acteursEq) || [];
    var groupes = [melanger(reste.filter(function (i) { return dejaAct.indexOf(i) < 0; })), melanger(reste.filter(function (i) { return dejaAct.indexOf(i) >= 0; }))];
    var acteurs = [], besoin = nAct;
    function pris(n) { return acteurs.some(function (a) { return a.nom === n; }); }
    groupes.forEach(function (g) {
      g.forEach(function (i) {
        var m = membresPresents(i).filter(function (n) { return !pris(n); });
        if (besoin > 0 && m.length && m.length <= besoin) { m.forEach(function (n) { acteurs.push({ nom: n, eq: i }); }); besoin -= m.length; }
      });
      g.forEach(function (i) {
        var m = membresPresents(i).filter(function (n) { return !pris(n); });
        m.sort(function (a, b) { return (F.passages[a] || 0) - (F.passages[b] || 0); });
        m.forEach(function (n) { if (besoin > 0) { acteurs.push({ nom: n, eq: i }); besoin--; } });
      });
    });
    var ordreRoles = ev === "r2" ? D.roles_reunion_2 : D.roles_reunion;
    var persos = ordreRoles.slice(0, acteurs.length), mel = melanger(persos);
    acteurs.forEach(function (a, k) { a.perso = mel[k]; });
    var juryEq = reste.filter(function (i) { return membresPresents(i).some(function (n) { return !acteurs.some(function (a) { return a.nom === n; }); }); });
    var jury = juryEq.map(function (i, k) { return { eq: i, r: juryEq.length === 1 ? ["A", "B"] : [k % 2 === 0 ? "A" : "B"] }; });
    var sur = animNoms.concat(acteurs.map(function (a) { return a.nom; }));
    sur.forEach(function (n) { F.passages[n] = (F.passages[n] || 0) + 1; });
    F.tirages[ev] = { anim: { eq: an, noms: animNoms }, acteurs: acteurs, acteursEq: acteurs.map(function (a) { return a.eq; }), absents: ordreRoles.slice(acteurs.length), jury: jury, surScene: sur, t: now() };
    sauver(); rendre();
  }
  function nomPerso(id) { var m = D.equipe.filter(function (x) { return x.id === id; })[0]; return m ? m.nom : id; }
  function eqLib(i) { return "équipe " + (i + 1); }
  var MIS = { A: "mission A · la grille", B: "mission B · les pièges", C: "mission C · la trame et le chrono" };

  /* =====================================================================
   * Le mode diaporama : chaque phase = une ou plusieurs diapositives 16:9 (1600 × 900),
   * dans le style du support de cours (titres en capitales espacées, cartes beiges,
   * carte noire pour l'essentiel, bandeaux « Question » et « Réponse », pied BF Conseil).
   * Flèches du clavier (ou télécommande) : diapositive suivante ou précédente dans la phase.
   * ===================================================================== */
  var ONGLETS = ["1. Recruter", "2. Analyser", "3. Préparer", "4. Animer"];
  var GROUPES = [["lanc", "Accueil"], ["prep", "Préparer l'entretien"], ["e1", "Entretien n° 1"], ["e2", "Entretien n° 2"], ["ana", "Tableau d'analyse"], ["prepr", "Préparer la réunion"], ["pause", "Pause"], ["r1", "Réunion n° 1"], ["r2", "Réunion n° 2"], ["fin", "Palmarès et débrief"]];
  function groupeDe(id) {
    if (id === "point") return "r1";
    if (id === "palm" || id === "debr") return "fin";
    if (id === "anar") return "ana";
    var m = /^(e1|e2|r1|r2)/.exec(id); return m ? m[1] : id;
  }
  function nomGroupe(id) { var g = GROUPES.filter(function (x) { return x[0] === groupeDe(id); })[0]; return g ? g[1] : ""; }
  function ongletDe(id) { var g = groupeDe(id); return { prep: 0, e1: 0, e2: 0, ana: 1, prepr: 2, r1: 3, r2: 3 }[g]; }
  function tagDe(id) {
    var g = groupeDe(id);
    if (g === "prep" || g === "e1" || g === "e2") return "E1 - C3.1";
    if (g === "ana") return "E2 - C3.8";
    if (g === "prepr") return "E2 - Écrit";
    if (g === "r1" || g === "r2") return "E2 - Oral";
    if (g === "pause") return "Pause";
    if (id === "margeA" || id === "margeB") return "Bonus";
    return "E1 et E2";
  }
  function numEv(ev) { return ev[1]; }

  /* ---------- Briques de mise en page ---------- */
  function carte(o) {
    return '<div class="c' + (o.noir ? " noir" : "") + (o.cls ? " " + o.cls : "") + '">' + (o.k ? '<p class="c-k">' + o.k + "</p>" : "") + (o.t ? '<p class="c-t">' + o.t + "</p>" : "") + (o.p ? '<div class="c-p">' + o.p + "</div>" : "") + (o.html || "") + "</div>";
  }
  function grille(cartes, cols, cls) { return '<div class="g g' + cols + (cls ? " " + cls : "") + '">' + cartes.join("") + "</div>"; }
  function compte(x, cls) { return carte({ noir: true, cls: "compte " + (cls || ""), k: "Temps restant", html: '<p class="cpt" data-fin="' + x.fin + '"></p><p class="cpt-f">fin à ' + hm(x.fin) + "</p>" }); }
  function avecCompte(x, droite) { return '<div class="gc">' + compte(x) + '<div class="gc-d">' + droite + "</div></div>"; }
  function barre(html) { return '<div class="d-rep">' + html + "</div>"; }
  function question(html) { return '<div class="d-q">' + html + "</div>"; }
  function btnCode(n, lib) { return n ? '<button type="button" class="d-bcode" data-code="' + n + '">🔑 ' + (lib || "Afficher le code de la suite") + " (n° " + n + ")</button>" : ""; }
  function pills(ph) {
    var l = notionsDe(ph).slice(0, 7); if (!l.length) return "";
    return '<div class="d-pills"><span>Notions :</span>' + l.map(function (n) { return '<button type="button" data-notion="' + n + '">' + esc(D.notions[n].titre) + "</button>"; }).join("") + "</div>";
  }
  function lien() { return location.href.replace(/formateur\.html.*$/, "").replace(/[?#].*$/, ""); }
  function finPhase(P, id) { var x = phaseParId(P, id); return x ? hm(x.debut) : ""; }

  /* ---------- Les diapositives de chaque phase ---------- */
  function couverture(info) {
    var mots = ["Recruter", "Analyser", "Préparer", "Animer"];
    return '<div class="couv"><div class="couv-g">' + mots.map(function (m, i) { return '<p class="cv-mot"><span>' + (i + 1) + "</span>" + m + "</p>"; }).join("") + "</div>" +
      '<div class="couv-d"><p class="cv-k">Bloc 3 · RDDC 2027</p><h1 class="cv-t">Securitas, agence Est lyonnais</h1><p class="cv-s">Recruter, puis animer</p>' + (info ? '<p class="cv-i">' + info + "</p>" : "") + "</div></div>";
  }
  function diaposAccueil(ph, x, P, avant) {
    var d = [];
    d.push({ couv: couverture(avant ? "L'atelier commence à " + hm(aHeure(F.debut)) : "Atelier de 3 heures · " + hm(aHeure(F.debut)) + " - " + hm(aHeure(D.plan.fin))), tag: "Bloc 3" });
    if (!avant) {
      d.push({ titre: "Votre mission", sous: "Vous êtes le <b>directeur commercial</b> de l'agence Securitas Est lyonnais, arrivé le mois dernier.",
        corps: grille([
          carte({ noir: true, k: "L'agence (fictive)", t: "Saint-Priest", p: "6 <b>chargés d'affaires</b> et 1 assistante ADV. Des <b>commerces</b>, des <b>PME</b>, des <b>sites logistiques</b>. On vend l'<b>installation</b> et l'<b>abonnement</b> de télésurveillance." }),
          carte({ k: "Mission 1", t: "Recruter", p: "Un <b>7e chargé d'affaires</b> pour le Nord-Isère.<br><b>2 entretiens</b> tirés au sort, <b>8 minutes</b> chacun." }),
          carte({ k: "Mission 2", t: "Animer", p: "La <b>réunion de rentrée du T4</b> : analyser les résultats, préparer, puis <b>2 réunions</b> de 15 minutes." })
        ], 3),
        bas: question("<b>Question :</b> Et à l'examen, en avril ?") + barre("<b>Réponse :</b> E1, un entretien de 20 min ; E2, une réunion de 20 min à trois. Aujourd'hui, on s'entraîne aux deux.") });
      d.push({ titre: "Les règles du jeu", sous: "Une équipe = <b>un ordinateur</b>, 3 personnes au plus.",
        corps: grille([
          carte({ k: "Le code", t: "Une étape, un code", p: "Un <b>code projeté ici</b> ouvre chaque étape." }),
          carte({ k: "Le PDF", t: "Une étape, un PDF", p: "Un <b>PDF à la fin de chaque étape</b>, puis le PDF final à envoyer." }),
          carte({ noir: true, k: "Le tirage", t: "Chacun peut passer", p: "<b>Recruteur</b>, <b>candidat</b>, <b>animateur</b> ou <b>commercial</b> : les autres observent, avec une mission." }),
          carte({ k: "Les cartes secrètes", t: "On ne les montre pas", p: "Les autres doivent <b>deviner</b> le cas particulier." })
        ], 4),
        bas: barre("Les <b>fiches notions</b>, en haut de chaque étape, donnent le cours et une phrase à compléter.") });
    }
    d.push({ titre: "Les équipes", sous: "Choisissez <b>votre numéro</b> sur votre écran, écrivez vos noms.",
      corps: F.equipes.length ? grille(F.equipes.map(function (e, i) { return carte({ cls: "eq", k: "Équipe " + (i + 1), html: '<p class="eq-n">' + e.map(function (n) { return '<span class="' + (present(n) ? "" : "absent") + '">' + esc(n) + "</span>"; }).join("") + "</p>" }); }), Math.min(5, Math.max(3, F.equipes.length)), "eqs") : carte({ k: "À faire", t: "Formez les équipes", p: "Onglet « Équipes » de la barre du haut." }),
      bas: question("<b>Le lien :</b> " + esc(lien())) + (avant ? "" : barre(btnCode(ph.code, "Afficher le code de lancement"))) });
    return d;
  }
  var CARTES = {
    prep: { titre: "Préparer l'entretien", sous: "15 minutes pour préparer <b>les deux rôles</b> : le recruteur et le candidat.", cols: 2, cartes: [
      ["1 · Le dossier", "Lisez la <b>fiche de poste</b> et le <b>brief RH</b>."], ["2 · Le quiz", "<b>Avez-vous le droit ?</b> 9 questions, corrigées tout de suite."],
      ["3 · Le kit recruteur", "<b>3 critères</b>, <b>3 questions STAR</b>, l'accueil, la conclusion."], ["4 · Le personnage", "Votre <b>carte secrète</b> de candidat : ne la montrez pas."]],
      bas: "À la fin : <b>PDF n° 1</b>. Au tirage, n'importe lequel d'entre vous peut passer.", notions: ["trame", "star", "interdit"] },
    ana: { titre: "Le tableau d'analyse", sous: "Des chiffres aux constats : <b>qui est où</b>, et <b>pourquoi</b> ?", cols: 3, cartes: [
      ["1 · Calculer", "<b>Taux d'atteinte</b>, <b>écart</b>, <b>taux de transformation</b> : corrigés à chaque saisie."], ["2 · Diagnostiquer", "Pour chacun : une <b>force</b>, un <b>point de vigilance</b>, une <b>action</b>."],
      ["3 · Conclure", "<b>3 constats chiffrés</b> : ils ouvriront votre réunion."]],
      large: ["Les formules", "Atteinte = <b>réalisé ÷ objectif × 100</b> · Écart = <b>réalisé − objectif</b> · Transformation = <b>contrats ÷ devis × 100</b>"],
      bas: "À la fin : <b>PDF n° 4</b>. Attention au signe de l'écart : <b>négatif</b> sous l'objectif.", notions: ["kpi"] },
    prepr: { titre: "Préparer la réunion", sous: "Les <b>6 rubriques</b> de l'écrit E2 : votre support se génère tout seul.", cols: 3, cartes: [
      ["1 · Ressources", "Effectif, <b>compétences</b>, <b>outils</b>."], ["2 · Qui fait quoi", "<b>Forces → tâches</b>, une ligne par membre."], ["3 · Objectifs T4", "Répartir l'<b>objectif du T4</b>, annoncé en cours de route."],
      ["4 · Outils et inclusion", "Outils, <b>rituels</b>, un <b>cadre inclusif</b>."], ["5 · Préconisation", "Un membre, <b>GROW</b>, en <b>tête-à-tête</b>."], ["6 · Ordre du jour", "<b>15 min</b>, chacun anime <b>au moins 3 min</b>."]],
      notions: ["smart", "reunion", "delicat"] },
    marge: { titre: "En avance ? Les missions bonus", sous: "<b>20 points</b> chacune : onglet « + » de vos écrans.", cols: 3, cartes: [
      ["Bonus 1 · LinkedIn", "Le <b>post</b> qui annonce le recrutement (C3.6)."], ["Bonus 2 · La charte", "La <b>charte numérique</b> de l'agence (C3.5)."], ["Bonus 3 · Le RACI", "L'<b>appel d'offres</b> d'une plateforme logistique (C3.2)."]] }
  };
  function diaposTravail(ph, x, P) {
    var k = CARTES[ph.type === "marge" ? "marge" : ph.id], d = [];
    var cartes = k.cartes.map(function (c) { return carte({ k: c[0], p: c[1] }); });
    var droite = grille(cartes, k.cols) + (k.large ? carte({ noir: false, cls: "large", k: k.large[0], p: k.large[1] }) : "");
    var bas = k.bas || "";
    if (ph.id === "prepr") bas = "À " + hm(x.debut + (ph.bn || 15) * 60000) + " : <b>Breaking news</b>. À " + hm(x.fin) + " : <b>PDF n° 5</b>, puis pause. " + '<button type="button" class="d-bmini" data-bn>📰 Breaking news</button>';
    d.push({ titre: k.titre, sous: k.sous, corps: ph.type === "marge" ? grille(cartes, k.cols) : avecCompte(x, droite), pills: pills(ph), bas: bas ? barre(bas) : "" });
    (k.notions || []).forEach(function (n) { d.push(diapoNotion(n)); });
    return d;
  }
  function cartesTirage(ev, compact) {
    var t = F.tirages[ev], e = ev[0] === "e";
    if (!F.equipes.length) return carte({ k: "À faire", t: "Formez les équipes", p: "Onglet « Équipes » de la barre du haut." });
    if (!t) return '<div class="d-tirer"><button type="button" class="d-bgeant" data-tirer="' + ev + '">🎲 Tirer au sort ' + (e ? "l'entretien" : "la réunion") + " n° " + numEv(ev) + "</button></div>";
    var haut, bas;
    if (e) {
      var P = D.profils[t.cand.profil];
      haut = [carte({ noir: true, k: "Recruteur · " + eqLib(t.rec.eq), t: esc(t.rec.nom), p: "Service RH : <b>" + esc(membresPresents(t.rec.eq).filter(function (n) { return n !== t.rec.nom; }).join(", ") || "-") + "</b>" }),
        carte({ noir: true, k: "Candidat · " + eqLib(t.cand.eq), t: esc(t.cand.nom), p: "joue <b>" + esc(P.nom) + "</b>. Ses coéquipiers : <b>mission D</b>" + (t.candC ? " et <b>mission C</b>" : "") + "." })];
      bas = t.obs.map(function (o) { return carte({ k: "Observateurs · " + eqLib(o.eq), p: o.m.map(function (m) { return "<b>" + MIS[m] + "</b>"; }).join("<br>") }); });
    } else {
      haut = [carte({ noir: true, k: "Animent · " + eqLib(t.anim.eq), t: esc(t.anim.noms.join(", ")) }),
        carte({ noir: true, cls: "acteurs", k: "Les commerciaux", html: '<div class="c-p act">' + t.acteurs.map(function (a) { return "<span><b>" + esc(nomPerso(a.perso)) + "</b> → " + esc(a.nom) + " <i>(" + eqLib(a.eq) + ")</i></span>"; }).join("") + "</div>" })];
      bas = t.jury.map(function (j) { return carte({ k: "Jury · " + eqLib(j.eq), p: j.r.map(function (r) { return r === "A" ? "<b>Jury A</b> · la grille E2" : "<b>Jury B</b> · temps de parole et ordre du jour"; }).join("<br>") }); });
      if (t.absents.length) bas.push(carte({ k: "En rendez-vous client", p: "<b>" + esc(t.absents.map(nomPerso).join(", ")) + "</b> : non joué(s), à traiter quand même." }));
    }
    if (compact) return '<div class="tg-col">' + haut.concat(bas).join("") + "</div>";
    return '<div class="tg">' + grille(haut, 2, e ? "" : "reu") + grille(bas, Math.max(2, Math.min(4, bas.length)), "petit") + "</div>" + '<p class="d-refaire"><button type="button" data-tirer="' + ev + '">Refaire le tirage</button></p>';
  }
  function diapoTirage(ph, x) {
    var e = ph.ev[0] === "e", n = numEv(ph.ev);
    return { titre: (e ? "Entretien" : "Réunion") + " n° " + n + " · le tirage", sous: e ? "Le recruteur et le candidat ne sont <b>jamais de la même équipe</b>." : "Une équipe <b>anime</b>, des commerciaux <b>jouent leur carte</b>, les autres sont <b>jury</b>.",
      corps: cartesTirage(ph.ev), bas: barre((e ? "Tapez le code, choisissez <b>votre rôle</b>, lisez le <b>CV du candidat</b>." : "Choisissez <b>votre rôle</b> ; les commerciaux lisent leur <b>carte secrète</b>, sans la montrer.") + " " + btnCode(ph.code)) };
  }
  function diaposScene(ph, x) {
    var e = ph.ev[0] === "e", n = numEv(ph.ev);
    return [{ titre: (e ? "Entretien" : "Réunion") + " n° " + n + " · " + (e ? "8" : "15") + " minutes", sous: e ? "Le <b>recruteur</b> mène l'entretien ; le <b>candidat</b> joue sa carte secrète." : "L'équipe <b>anime</b> avec son support ; les <b>commerciaux</b> jouent leur carte.",
      corps: '<div class="sc2">' + carte({ noir: true, cls: "chrono", k: "Le chrono", html: '<p class="cpt geant" data-fin="' + x.fin + '"></p><p class="cpt-f">fin à ' + hm(x.fin) + "</p>" }) + cartesTirage(ph.ev, true) + "</div>",
      bas: barre(e ? "Le <b>service RH</b> remplit la grille en direct ; les <b>observateurs</b> cherchent le cas particulier." : "Le <b>jury A</b> remplit la grille E2 ; le <b>jury B</b> mesure le <b>temps de parole</b>.") }];
  }
  function diaposVerdict(ph, x) {
    var e = ph.ev[0] === "e", n = numEv(ph.ev);
    var c = e ? [["Recruteurs", "La <b>décision</b>, prise avec le service RH, et <b>2 preuves</b>."], ["Observateurs", "Votre mission, le <b>cas particulier</b> (validé une fois), un point fort, un axe."], ["Candidat", "<b>Mission D</b> : le piège a-t-il été déjoué ?"]]
      : [["Animateurs", "L'<b>auto-débrief</b> : ce qui a marché, ce que vous changeriez."], ["Commerciaux", "Votre <b>objectif caché</b> a-t-il été traité ?"], ["Jurys", "Complétez la <b>grille E2</b> et le <b>temps de parole</b>."]];
    return [{ titre: (e ? "Entretien" : "Réunion") + " n° " + n + " · le verdict", sous: "Remplissez vos fiches avant la <b>reprise en main</b>.",
      corps: avecCompte(x, grille(c.map(function (y) { return carte({ k: y[0], p: y[1] }); }), 1, "lignes")), pills: pills(ph), bas: barre("Téléchargez le <b>PDF de l'étape</b>.") }];
  }
  function diaposQuestions(ph, x) {
    return [{ titre: "Réunion n° " + numEv(ph.ev) + " · les questions du jury", sous: "Le <b>jury A</b> pose ses 2 questions ; les <b>3 animateurs</b> répondent, chacun à son tour.",
      corps: avecCompte(x, grille([carte({ noir: true, k: "À l'examen", t: "10 minutes", p: "de questions. Le jury évalue <b>chacun des trois</b> : partagez les réponses." }), carte({ k: "Le bon réflexe", t: "Répondre en 3 temps", p: "<b>Reformuler</b> la question, répondre <b>chiffres à l'appui</b>, relier à une <b>compétence</b>." })], 1, "lignes")),
      pills: pills(ph) }];
  }
  function titreReprise(id) { return { e1: "Reprise en main · entretien n° 1", e2: "Reprise en main · entretien n° 2", ana: "Reprise en main · l'analyse", point: "Point formateur · la préparation", r1: "Reprise en main · réunion n° 1", r2: "Reprise en main · réunion n° 2" }[id] || "Reprise en main"; }
  function reponseCorps(id, q) {
    if (q.r === "PROFIL") {
      var t = F.tirages[id];
      if (!t) return carte({ k: "Réponse", p: "Pas de tirage enregistré pour cet entretien." });
      var i = t.cand.profil, Z = Fs.profils[i];
      return grille([carte({ noir: true, k: "Le cas particulier", t: esc(D.cas_particuliers[Fs.cas_profil[i]]), p: esc(D.profils[i].nom) + ", joué(e) par <b>" + esc(t.cand.nom) + "</b>" }), carte({ k: "Le secret", p: esc(Z.secret) }), carte({ k: "Le bon réflexe", p: esc(Z.reflexe) })], 3, "rep");
    }
    if (q.r === "COMMERCIAUX") {
      var tr = F.tirages[id], niv = id === "r1" ? "n1" : "n2";
      if (!tr) return carte({ k: "Réponse", p: "Pas de tirage enregistré pour cette réunion." });
      var cs = tr.acteurs.map(function (a) { return carte({ k: esc(nomPerso(a.perso)) + " · " + esc(a.nom), p: esc((Fs.commerciaux[a.perso] || {})[niv]) }); });
      if (tr.absents.length) cs.push(carte({ noir: true, k: "Non joué(s)", p: "<b>" + esc(tr.absents.map(nomPerso).join(", ")) + "</b> : les animateurs en ont-ils parlé ?" }));
      return grille(cs, cs.length > 4 ? 3 : 2, "rep petit");
    }
    return carte({ cls: "grande", k: "La réponse attendue", p: esc(q.r) });
  }
  function diaposReprise(id, codeN) {
    var R = (Fs.reprises || {})[id] || [], d = [];
    R.forEach(function (q, i) {
      var cle = id + "_" + i, vu = F.revele[cle];
      d.push({ titre: titreReprise(id), sous: "Question " + (i + 1) + " sur " + R.length,
        corps: vu ? reponseCorps(id, q) : '<div class="d-tirer"><button type="button" class="d-bgeant clair" data-rev="' + cle + '">Révéler la réponse attendue</button></div>',
        bas: question("<b>Question :</b> " + esc(q.q)) });
    });
    if (codeN) d.push({ titre: titreReprise(id), sous: "Les points de scène, puis <b>le code de la suite</b>.",
      corps: grille([carte({ cls: "scene-pts", k: "Points de scène", html: sceneHTML() }), carte({ noir: true, k: "Le code de la suite", t: "Code n° " + codeN, html: '<p class="c-p">Tapez-le dans le cadre noir « <b>Le formateur reprend la main</b> », en bas de votre écran.</p>' + btnCode(codeN, "Afficher le code") })], 2),
      bas: barre("Rappel : un <b>PDF par étape</b>. Le code le télécharge s'il ne l'est pas encore.") });
    return d;
  }
  function diaposPause(ph, x) {
    return [{ cls: "noire", couv: '<div class="pause"><p class="cv-k">Pause obligatoire</p><p class="pz-t">Reprise à ' + hm(x.fin) + '</p><p class="cpt pz-c" data-fin="' + x.fin + '"></p><p class="pz-n">Vos écrans gardent votre travail. Au retour : le tirage de la réunion n° 1.</p></div>' }];
  }
  function diaposPalmares(ph, x) {
    var corps;
    if (!F.equipes.length) corps = carte({ k: "À faire", t: "Formez les équipes", p: "Onglet « Équipes »." });
    else if (!F.palmVu) corps = '<div class="palm-in">' + grille(F.equipes.map(function (e, i) { return carte({ k: "Équipe " + (i + 1), html: '<label class="pin">Points de l\'ordinateur <input type="number" min="0" data-pc="' + (i + 1) + '" value="' + esc(F.pc[i + 1] || "") + '"></label><p class="c-p">+ ' + (F.scene[i + 1] || 0) + " points de scène</p>" }); }), Math.min(5, F.equipes.length), "petit") + '<div class="d-tirer"><button type="button" class="d-bgeant" data-palm>🏆 Révéler le classement</button></div></div>';
    else corps = '<div id="palm" class="palm"></div><p class="d-refaire"><button type="button" data-palm-raz>Revenir à la saisie</button></p>';
    return [{ titre: "Le palmarès", sous: "Les points de l'ordinateur <b>+</b> les points de scène.", corps: corps, bas: barre("Ouvrez l'étape <b>Bilan</b>, téléchargez le <b>PDF final</b> et envoyez-le à " + esc(D.email) + ".") }];
  }
  function classement() { return F.equipes.map(function (e, i) { var pc = +F.pc[i + 1] || 0, sc = F.scene[i + 1] || 0; return { i: i, pc: pc, sc: sc, t: pc + sc }; }).sort(function (a, b) { return b.t - a.t; }); }
  function revelerPalmares(anime) {
    var z = $("#palm"); if (!z) return;
    var l = classement(), k = l.length - 1;
    z.innerHTML = "";
    function ligne(x, r) {
      var li = document.createElement("div");
      li.className = "pm" + (r === 0 ? " premier" : "");
      li.innerHTML = '<span class="pm-r">' + (r + 1) + '</span><span class="pm-e"><b>Équipe ' + (x.i + 1) + '</b><span>' + esc(F.equipes[x.i].join(", ")) + '</span></span><span class="pm-t">' + x.t + ' pts<span>' + x.pc + " + " + x.sc + " de scène</span></span>";
      return li;
    }
    if (!anime) { l.forEach(function (x, r) { z.appendChild(ligne(x, r)); }); return; }
    (function suivant() {
      if (k < 0 || !document.body.contains(z)) return;
      z.insertBefore(ligne(l[k], k), z.firstChild); k--;
      setTimeout(suivant, 900);
    })();
  }
  function diaposDebrief() {
    var L = D.debrief.lecons;
    return [
      { titre: "Ce qu'il faut retenir", sous: "Trois idées pour les <b>épreuves d'avril</b>.",
        corps: grille(L.map(function (l, i) { return carte({ noir: i === 1, cls: "lecon", k: "À retenir", html: '<p class="gros">' + (i + 1) + '</p><p class="c-t">' + esc(l[0]) + '</p><p class="c-p">' + esc(l[1]) + "</p>" }); }), 3),
        bas: question("<b>Question :</b> Laquelle de ces 3 idées avez-vous le mieux appliquée aujourd'hui ?") + barre("<b>Réponse :</b> notez-la dans votre PDF final : c'est une preuve pour votre dossier professionnel.") },
      { titre: "La semaine des épreuves", sous: "Du <b>5 au 9 avril 2027</b> : deux épreuves, quatre rendez-vous, un seul cas.",
        corps: '<table class="d-tab"><thead><tr><th>Jour</th><th>Épreuve</th><th>Ce qui se passe</th></tr></thead><tbody>' + D.debrief.avril.map(function (r) { return "<tr><td><b>" + esc(r[0]) + "</b></td><td>" + esc(r[1]) + "</td><td>" + esc(r[2]) + "</td></tr>"; }).join("") + "</tbody></table>",
        bas: question("<b>Question :</b> Le CV de votre candidat, vous le découvrez quand ?") + barre("<b>Réponse :</b> le jour J, tiré au sort juste avant vos 30 minutes de préparation.") }
    ];
  }
  function diapoNotion(n) {
    var N = D.notions[n], droite = [carte({ k: "Exemple", p: esc(N.ex) })];
    if (N.tableau) droite = [carte({ cls: "tab", k: "En tableau", html: '<table class="d-tab petit"><thead><tr>' + N.tableau[0].map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" + N.tableau.slice(1).map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>" })];
    return { notion: true, sec: N.ref, titre: N.titre, tag: N.ref.split(" · ")[0],
      corps: '<div class="nt2">' + carte({ noir: true, cls: "notion", k: "Notion" + (N.dec ? " · découverte en avance" : ""), p: esc(N.clair) }) + '<div class="nt2-d">' + droite.join("") + "</div></div>",
      bas: barre("<b>La phrase :</b> " + esc(N.phrase)) };
  }
  function diapos(ph, x, P) {
    var t = ph.type;
    if (t === "avant") return diaposAccueil(ph, x, P, true);
    if (t === "lancement") return diaposAccueil(ph, x, P, false);
    if (t === "travail" || t === "marge") return diaposTravail(ph, x, P);
    if (t === "tirage") return (ph.rep ? diaposReprise(ph.rep, 0) : []).concat([diapoTirage(ph, x)]);
    if (t === "scene") return diaposScene(ph, x);
    if (t === "verdict") return diaposVerdict(ph, x);
    if (t === "questions") return diaposQuestions(ph, x);
    if (t === "reprise") return diaposReprise(ph.ev, ph.code);
    if (t === "pause") return diaposPause(ph, x);
    if (t === "palmares") return diaposPalmares(ph, x);
    if (t === "debrief") return diaposDebrief();
    return [{ couv: couverture("Merci à tous. Envoyez votre PDF final à " + esc(D.email) + ".") }];
  }

  /* ---------- Assemblage d'une diapositive ---------- */
  var LIGNES = '<svg class="d-lignes" viewBox="0 0 340 140" aria-hidden="true"><line x1="0" y1="100" x2="340" y2="0"/><line x1="93" y1="0" x2="0" y2="136"/></svg>';
  function diapoHTML(d, i, n, ph, x) {
    var pied = '<footer class="d-pied"><img class="d-logo" src="../cold-case-gifi/img/bf-conseil.png" alt="BF Conseil"><span class="d-nom">Belel HANACHI</span>' +
      '<span class="d-tag">' + esc(d.tag || tagDe(ph.id)) + '</span><span class="d-hor">' + (x && x.fin > x.debut && !d.notion ? hm(x.debut) + " → " + hm(x.fin) + " · " : "") + '<span data-horloge></span>' + (x && x.fin > x.debut && !d.notion ? ' · reste <b data-fin="' + x.fin + '"></b>' : "") + '</span><span class="d-num">' + (n > 1 ? i + 1 + " / " + n : "") + "</span></footer>";
    if (d.couv) return '<div class="diapo couverture ' + (d.cls || "") + '">' + d.couv + pied + "</div>";
    var o = d.notion ? -1 : ongletDe(ph.id);
    var sec = d.sec || nomGroupe(ph.id);
    return '<div class="diapo ' + (d.cls || "") + '">' + LIGNES +
      '<div class="d-haut"><span class="d-sec">' + esc(sec) + '</span><span class="d-ong">' + ONGLETS.map(function (t, k) { return '<span class="' + (k === o ? "on" : "") + '">' + t + "</span>"; }).join("") + "</span></div>" +
      '<h1 class="d-titre">' + esc(d.titre) + "</h1>" + (d.sous ? '<p class="d-sous">' + d.sous + "</p>" : '<p class="d-sous vide"></p>') +
      '<div class="d-corps">' + d.corps + "</div>" + (d.pills || "") + (d.bas ? '<div class="d-bas">' + d.bas + "</div>" : "") + pied + "</div>";
  }
  function echelle(cadre) {
    if (!cadre) return;
    var w = cadre.parentNode.clientWidth, h = cadre.parentNode.clientHeight, s = Math.min(w / 1600, h / 900);
    cadre.style.width = 1600 * s + "px"; cadre.style.height = 900 * s + "px";
    var dp = $(".diapo", cadre); if (dp) dp.style.transform = "scale(" + s + ")";
  }
  window.addEventListener("resize", function () { $$(".cadre").forEach(echelle); });

  /* ---------- Rendu ---------- */
  var sous = 0, derVue = null;
  function phaseParId(P, id) { for (var i = 0; i < P.tout.length; i++) if (P.tout[i].ph.id === id) return P.tout[i]; return null; }
  function rendre() {
    if (!Fs) return;
    var P = plan(), cur = courante(P), vue = apercu ? phaseParId(P, apercu) || cur : cur, ph = vue.ph;
    if (derVue !== ph.id) { sous = 0; derVue = ph.id; }
    var l = diapos(ph, vue, P);
    sous = Math.max(0, Math.min(sous, l.length - 1));
    var sc = $("#scene-d");
    sc.innerHTML = '<div class="cadre">' + diapoHTML(l[sous], sous, l.length, ph, vue) + "</div>";
    echelle($(".cadre", sc));
    if (F.palmVu && $("#palm")) revelerPalmares(false);
    $("#b-nav").textContent = l.length > 1 ? sous + 1 + " / " + l.length : "1 / 1";
    $("#b-prec").disabled = sous === 0; $("#b-suiv").disabled = sous >= l.length - 1;
    $("#b-phase").innerHTML = (apercu ? '<b>Aperçu</b> · ' + esc(ph.nom) + ' · <button type="button" class="lien" data-apercu="">revenir à la phase en cours</button>' : esc(cur.ph.nom));
    $("#f-plan").innerHTML = planHTML(P, cur);
    $("#f-scene").innerHTML = sceneHTML();
    $("#tiroir").hidden = !F.tiroir;
    $("#c-plan").setAttribute("aria-pressed", String(!!F.tiroir));
    majHaut();
  }
  function changerDiapo(n) {
    var P = plan(), cur = courante(P), vue = apercu ? phaseParId(P, apercu) || cur : cur;
    var l = diapos(vue.ph, vue, P), nv = Math.max(0, Math.min(l.length - 1, sous + n));
    if (nv !== sous) { sous = nv; rendre(); }
  }
  function planHTML(P, cur) {
    var h = '<ol class="tl">';
    P.tout.forEach(function (x) {
      var etat = x === cur ? "cours" : x.fin <= now() ? "passe" : "";
      h += '<li class="' + etat + (apercu === x.ph.id ? " vu" : "") + '"><button type="button" data-apercu="' + x.ph.id + '"><span class="tl-h">' + hm(x.debut) + '</span><span class="tl-n">' + esc(x.ph.nom) + (x.ph.code ? ' <i class="tl-c">code ' + x.ph.code + "</i>" : "") + "</span></button></li>";
    });
    h += "</ol>";
    if (P.A.depasse) h += '<p class="warn">Retard de ' + P.A.depasse + " min avant la pause : écourtez une étape, la pause reste à 15h00.</p>";
    if (P.B.depasse) h += '<p class="warn">Retard de ' + P.B.depasse + " min après la pause : écourtez, le débrief reste à " + hm(P.B.l[P.B.l.length - 1].debut) + ".</p>";
    return h;
  }
  function sceneHTML() {
    if (!F.equipes.length) return '<div class="sc-zone"><p class="note">Les équipes ne sont pas encore formées.</p></div>';
    return '<div class="sc-zone"><table class="sc"><tbody>' + F.equipes.map(function (e, i) {
      return "<tr><th>Équipe " + (i + 1) + '</th><td class="sc-v">' + (F.scene[i + 1] || 0) + '</td><td><button type="button" class="sc-b" data-sc="' + (i + 1) + '" data-n="10">+10</button><button type="button" class="sc-b" data-sc="' + (i + 1) + '" data-n="20">+20</button><button type="button" class="sc-b" data-sc="' + (i + 1) + '" data-n="-10">−10</button></td></tr>';
    }).join("") + "</tbody></table></div>";
  }
  function majHaut() {
    var P = plan(), cur = courante(P), t = now(), suiv = null;
    for (var i = 0; i < P.tout.length; i++) if (P.tout[i].debut > t) { suiv = P.tout[i]; break; }
    $$("[data-horloge]").forEach(function (el) { el.textContent = hms(t); });
    $$("[data-fin]").forEach(function (el) { var f = +el.getAttribute("data-fin"), rr = f - t; el.textContent = rr > 0 ? C.mmss(rr) : "Temps écoulé"; el.classList.toggle("urgent", rr < 60000); });
    var r = cur.fin - t;
    $("#b-reste").textContent = r > 0 ? C.mmss(r) : "";
    $("#b-suiv").textContent = suiv ? "Ensuite, à " + hm(suiv.debut) + " : " + suiv.ph.nom : "";
    if (majHaut.der !== cur.ph.id) { majHaut.der = cur.ph.id; if (!apercu) rendre(); }
    if (cur.ph.id === "prepr" && cur.ph.bn && !F.bnvu && t - cur.debut >= cur.ph.bn * 60000) { F.bnvu = true; sauver(); montrerBN(); }
  }

  /* ---------- Superpositions en diapositive : notion, code, Breaking news ---------- */
  function overDiapo(d, ph) {
    var o = document.createElement("div");
    o.className = "over-d"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true");
    o.innerHTML = '<button type="button" class="over-x" data-fermer aria-label="Fermer">✕ Fermer (Échap)</button><div class="cadre">' + diapoHTML(d, 0, 1, ph || { id: "lanc" }, null) + "</div>";
    document.body.appendChild(o); echelle($(".cadre", o)); $("[data-fermer]", o).focus();
    majHaut();
    function fermer() { o.remove(); }
    o.addEventListener("click", function (ev) { if (ev.target.closest("[data-fermer]")) fermer(); });
    o.addEventListener("keydown", function (ev) { if (ev.key === "Escape") fermer(); });
  }
  function montrerNotion(n) { overDiapo(diapoNotion(n)); }
  function montrerCode(n) {
    F.codes[n] = now(); sauver();
    overDiapo({ titre: "Le code de la suite", sous: "Code n° " + n + " sur 8", tag: "Code n° " + n,
      corps: '<div class="code-c">' + carte({ noir: true, cls: "code", k: "Tapez ce code", html: '<p class="code-g">' + esc(Fs.codes[n - 1]) + "</p>" }) + "</div>",
      bas: barre("Dans le cadre noir « <b>Le formateur reprend la main</b> », en bas de votre écran. Le PDF de l'étape se télécharge s'il ne l'est pas encore.") }, { id: "code" });
  }
  function montrerBN() {
    overDiapo({ sec: "Breaking news · " + hm(now()), titre: "L'objectif du 4e trimestre", tag: "Breaking news",
      corps: '<div class="nt2">' + carte({ noir: true, cls: "bn", k: "Breaking news", t: "780 k€", p: "objectif de l'agence pour le <b>4e trimestre</b>, contre 730 k€ au 3e (<b>+7 %</b>)." }) + '<div class="nt2-d">' + carte({ k: "Ce que dit la direction régionale", p: esc(D.bn.texte) }) + "</div></div>",
      bas: barre("<b>Sur vos écrans :</b> " + esc(D.bn.question)) }, { id: "prepr" });
  }

  /* ---------- Événements ---------- */
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("button"); if (!b || !Fs) return;
    if (b.hasAttribute("data-apercu")) { var id = b.getAttribute("data-apercu"); apercu = id && id !== courante(plan()).ph.id ? id : null; rendre(); return; }
    if (b.hasAttribute("data-notion")) { montrerNotion(b.getAttribute("data-notion")); return; }
    if (b.hasAttribute("data-code")) { montrerCode(+b.getAttribute("data-code")); return; }
    if (b.hasAttribute("data-rev")) { F.revele[b.getAttribute("data-rev")] = true; sauver(); rendre(); return; }
    if (b.hasAttribute("data-tirer")) { var e = b.getAttribute("data-tirer"); if (F.tirages[e] && !confirm("Refaire le tirage ? Le précédent sera remplacé.")) return; if (e[0] === "e") tirerEntretien(e); else tirerReunion(e); return; }
    if (b.hasAttribute("data-sc")) { var k = b.getAttribute("data-sc"); F.scene[k] = (F.scene[k] || 0) + +b.getAttribute("data-n"); sauver(); $$(".sc-zone").forEach(function (z) { z.outerHTML = sceneHTML(); }); return; }
    if (b.hasAttribute("data-palm")) { F.palmVu = true; sauver(); rendre(); $("#palm").innerHTML = ""; revelerPalmares(true); return; }
    if (b.hasAttribute("data-palm-raz")) { F.palmVu = false; sauver(); rendre(); return; }
    if (b.hasAttribute("data-bn")) { montrerBN(); return; }
    if (b.id === "c-plan") { F.tiroir = !F.tiroir; sauver(); rendre(); return; }
    if (b.id === "b-prec") { changerDiapo(-1); return; }
    if (b.id === "b-suiv") { changerDiapo(1); return; }
    if (b.id === "c-plus") { ajuster(2); return; }
    if (b.id === "c-moins") { ajuster(-2); return; }
    if (b.id === "c-fin") { terminer(); return; }
    if (b.id === "c-plein") { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {}); return; }
    if (b.hasAttribute("data-onglet")) { onglet(b.getAttribute("data-onglet")); return; }
  });
  document.addEventListener("input", function (ev) {
    var el = ev.target;
    if (el.hasAttribute("data-pc")) { F.pc[el.getAttribute("data-pc")] = el.value; sauver(); }
  });
  // Flèches, Page suivante / précédente (télécommande), Espace : changer de diapositive
  document.addEventListener("keydown", function (ev) {
    if (!Fs || $("#o-atelier").hidden || $(".over-d")) return;
    var tg = ev.target.tagName; if (tg === "INPUT" || tg === "TEXTAREA" || tg === "SELECT") return;
    if (ev.key === "ArrowRight" || ev.key === "PageDown" || ev.key === " ") { changerDiapo(1); ev.preventDefault(); }
    else if (ev.key === "ArrowLeft" || ev.key === "PageUp") { changerDiapo(-1); ev.preventDefault(); }
  });
  // La barre de commande s'efface après 3 secondes sans bouger la souris (comme en diaporama)
  var tBarre = null;
  function montrerBarre() {
    var b = $("#barre"); if (!b) return;
    b.classList.remove("cache"); clearTimeout(tBarre);
    tBarre = setTimeout(function () { if (!$("#o-atelier").hidden && !F.tiroir && !b.matches(":hover")) b.classList.add("cache"); }, 3000);
  }
  document.addEventListener("mousemove", montrerBarre);
  document.addEventListener("keydown", montrerBarre);

  /* ---------- Onglets : atelier, équipes, notions, réglages ---------- */
  function onglet(id) {
    $$("[data-onglet]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-onglet") === id)); });
    $$(".onglet").forEach(function (o) { o.hidden = o.id !== "o-" + id; });
    document.body.classList.toggle("en-page", id !== "atelier");
    if (id === "equipes") rendreEquipes();
    if (id === "notions") $("#o-notions").innerHTML = '<h1 class="f-titre">Les notions du cours</h1><p class="note">Cliquez : la notion s\'affiche en diapositive.</p><div class="f-notions grandes">' + Object.keys(D.notions).map(function (n) { var N = D.notions[n]; return '<button type="button" class="btn' + (N.dec ? " dec" : "") + '" data-notion="' + n + '">' + esc(N.titre) + '<small>' + esc(N.ref) + "</small></button>"; }).join("") + "</div>";
    if (id === "reglages") rendreReglages();
    if (id === "atelier") rendre();
    montrerBarre();
  }
  // Le temps gagné va à la prochaine phase de travail du même bloc (analyse, préparation de réunion, palmarès)
  function donner(P, cur, min) {
    var bloc = P.A.l.indexOf(cur) >= 0 ? P.A.l : P.B.l, i = bloc.indexOf(cur);
    for (var j = i + 1; j < bloc.length; j++) if (bloc[j].ph.absorbe) { F.ov[bloc[j].ph.id] = bloc[j].d + min; return bloc[j].ph.nom; }
    return null;
  }
  function ajuster(n) {
    var P = plan(), cur = courante(P);
    if (!cur.ph.duree) return alerte("Pas d'ajustement possible maintenant.");
    var nouv = Math.max(1, cur.d + n), gagne = cur.d - nouv;
    F.ov[cur.ph.id] = nouv;
    var a = gagne > 0 ? donner(P, cur, gagne) : null;
    sauver(); rendre();
    if (a) alerte("Les " + Math.round(gagne) + " minutes gagnées vont à « " + a + " ».");
  }
  function terminer() {
    var P = plan(), cur = courante(P);
    if (!cur.ph.duree) return;
    if (!confirm("Terminer « " + cur.ph.nom + " » maintenant et passer à la suite ?")) return;
    var nouv = Math.max(0.001, (now() - cur.debut - 50) / 60000), gagne = cur.d - nouv;
    F.ov[cur.ph.id] = nouv;
    var a = gagne > 0.5 ? donner(P, cur, gagne) : null;
    sauver(); apercu = null; rendre();
    if (a) alerte(Math.round(gagne) + " minute(s) gagnée(s), ajoutée(s) à « " + a + " ».");
  }
  function alerte(t) { var a = $("#alerte"); a.textContent = t; a.hidden = false; clearTimeout(alerte.m); alerte.m = setTimeout(function () { a.hidden = true; }, 6000); }
  function rendreEquipes() {
    var h = '<h1 class="f-titre">Les équipes</h1><div class="f-deux"><div><h2 class="h-sec">1. La liste de la classe</h2><p class="note">Un prénom (et l\'initiale du nom) par ligne.</p><textarea id="e-noms" rows="16">' + esc(F.noms.join("\n")) + '</textarea><p><button type="button" class="btn" id="e-enr">Enregistrer la liste</button></p></div>' +
      '<div><h2 class="h-sec">2. Les présents</h2><p class="note">Décochez les absents. Un absent n\'est jamais tiré au sort ; les équipes ne changent pas en cours de route.</p><div class="pres">' + F.noms.map(function (n) { return '<label class="coche"><input type="checkbox" data-pres="' + esc(n) + '"' + (present(n) ? " checked" : "") + "> " + esc(n) + "</label>"; }).join("") + "</div>" +
      '<p><b>' + F.noms.filter(present).length + " présents</b></p><h2 class=\"h-sec\">3. Les équipes (3 au plus, jamais seul)</h2><p><button type=\"button\" class=\"btn pri\" id=\"e-former\">Former les équipes au hasard</button></p>" +
      (F.equipes.length ? '<p class="note">Pour échanger deux personnes : cliquez sur l\'une, puis sur l\'autre.</p><div class="f-eqs">' + F.equipes.map(function (e, i) { return '<div class="f-eq"><span class="f-eq-n">' + (i + 1) + "</span>" + e.map(function (n) { return '<button type="button" class="ech' + (rendreEquipes.sel === n ? " sel" : "") + (present(n) ? "" : " absent") + '" data-ech="' + esc(n) + '">' + esc(n) + "</button>"; }).join("") + "</div>"; }).join("") + "</div>" : "") +
      "</div></div>";
    $("#o-equipes").innerHTML = h;
    $("#e-enr").addEventListener("click", function () {
      var l = $("#e-noms").value.split(/\n/).map(function (s) { return s.trim(); }).filter(Boolean), vus = {};
      F.noms = l.filter(function (n) { if (vus[n]) return false; vus[n] = 1; return true; }); sauver(); rendreEquipes();
    });
    $("#e-former").addEventListener("click", function () {
      if (F.equipes.length && !confirm("Reformer les équipes ? Les tirages et les points de scène seront remis à zéro.")) return;
      if (!former()) alerte("Il faut au moins 2 présents dans la liste."); rendreEquipes();
    });
    $$("[data-pres]").forEach(function (c) { c.addEventListener("change", function () { F.pres[c.getAttribute("data-pres")] = c.checked; sauver(); rendreEquipes(); }); });
    $$("[data-ech]").forEach(function (b) {
      b.addEventListener("click", function () {
        var n = b.getAttribute("data-ech");
        if (!rendreEquipes.sel) { rendreEquipes.sel = n; rendreEquipes(); return; }
        var a = rendreEquipes.sel; rendreEquipes.sel = null;
        if (a !== n) F.equipes = F.equipes.map(function (e) { return e.map(function (x) { return x === a ? n : x === n ? a : x; }); });
        sauver(); rendreEquipes();
      });
    });
  }
  function rendreReglages() {
    $("#o-reglages").innerHTML = '<h1 class="f-titre">Réglages</h1><div class="bloc"><label class="ch"><span class="lab">Heure de début de l\'atelier (la pause reste à 15h00, la fin à 16h30)</span><input type="time" id="r-debut" value="' + esc(F.debut) + '"></label>' +
      '<p><button type="button" class="btn" id="r-ov">Annuler tous les ajustements de durée</button></p><p class="note">Ajustements en cours : ' + (Object.keys(F.ov).map(function (k) { return k + " = " + Math.round(F.ov[k] * 10) / 10 + " min"; }).join(", ") || "aucun") + "</p></div>" +
      '<div class="bloc mt"><h2 class="h-sec">Répétition</h2><p>Ajoutez <code>?sim=13:00&amp;x=30</code> à l\'adresse de cette page : l\'horloge démarre à 13h00 et va 30 fois plus vite. Côté équipes, <code>?x=30</code>.</p></div>' +
      '<div class="bloc mt"><h2 class="h-sec">Remise à zéro</h2><p><button type="button" class="btn rouge" id="r-raz">Tout effacer sur cet ordinateur (liste, équipes, tirages, points)</button></p></div>';
    $("#r-debut").addEventListener("change", function () { F.debut = $("#r-debut").value || D.plan.debut; sauver(); });
    $("#r-ov").addEventListener("click", function () { F.ov = {}; sauver(); rendreReglages(); });
    $("#r-raz").addEventListener("click", function () { var t = prompt("Pour tout effacer, tapez EFFACER :"); if (t && C.norm(t) === "EFFACER") { F = neuf(); sauver(); rendreReglages(); } });
  }

  /* ---------- Le code formateur ---------- */
  function ouvrir(code) {
    var c = C.norm(code);
    if (C.sha("rdds-f:" + c) !== SEC.fh) return false;
    Fs = C.decodeF(SEC.f, c);
    if (!Fs) return false;
    try { sessionStorage.setItem(D.prefixe + "fc", c); } catch (e) {}
    $("#porte").remove(); $("#appli").hidden = false; onglet("atelier"); return true;
  }
  $("#porte-f").addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (!ouvrir($("#porte-code").value)) { $("#porte-m").textContent = "Code incorrect."; $("#porte-code").value = ""; }
  });
  try { var mem = sessionStorage.getItem(D.prefixe + "fc"); if (mem) ouvrir(mem); } catch (e) {}
  if (!SEC.f) $("#porte-m").textContent = "Le fichier secret n'est pas chargé : rechargez la page (F5).";
  setInterval(function () { if (Fs && !$("#appli").hidden) majHaut(); }, VIT > 1 ? 250 : 1000);
  window.RDS_F = { etat: function () { return F; }, plan: plan, courante: function () { return courante(plan()); }, diapo: changerDiapo };
})();
