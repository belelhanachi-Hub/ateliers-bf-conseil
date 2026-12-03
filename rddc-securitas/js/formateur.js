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

  /* ---------- Les consignes de chaque phase (ce que font les étudiants) ---------- */
  var CONS = {
    lanc: ["Une équipe = un ordinateur, 3 personnes au plus. Ouvrez le lien ci-dessous.", "Choisissez votre numéro d'équipe (affiché ici), écrivez vos noms.", "Tapez le code de lancement quand je l'affiche."],
    prep: ["Lisez la fiche de poste et le brief RH.", "Quiz « Avez-vous le droit ? » : corrigé tout de suite.", "Le kit du recruteur : 3 critères, 3 questions STAR, accueil, conclusion.", "Votre personnage de candidat : carte secrète, ne la montrez pas.", "À la fin : PDF n° 1."],
    e1t: ["Tirage au sort : le recruteur et le candidat.", "Tapez le code ; choisissez votre rôle sur votre écran.", "Tout le monde lit le CV du candidat."],
    e2t: ["Tirage au sort : le recruteur et le candidat.", "Choisissez votre rôle sur votre écran.", "Tout le monde lit le CV du candidat."],
    scene_e: ["Le recruteur mène l'entretien : 8 minutes.", "Le service RH remplit la grille de décision en direct.", "Les observateurs remplissent leur mission (A, B ou C) et cherchent le cas particulier du candidat."],
    verdict_e: ["Recruteurs : la décision, prise avec le service RH, et 2 preuves.", "Observateurs : votre mission, le cas particulier (validé une fois), le point fort et l'axe de progrès.", "Candidat : mission D.", "Téléchargez le PDF de l'étape."],
    ana: ["Calculez le tableau : taux d'atteinte, écart, taux de transformation, totaux.", "Le diagnostic : une force, un point de vigilance, une action par personne.", "Vos 3 constats chiffrés.", "À la fin : PDF n° 4."],
    prepr: ["Les 6 rubriques de l'écrit E2 : ressources, forces → tâches, objectifs, outils et inclusion, préconisation, ordre du jour.", "À 15 minutes : Breaking news sur vos écrans.", "Votre support se génère tout seul : testez « Projeter ».", "À 15h00 : PDF n° 5, puis pause."],
    scene_r: ["L'équipe qui anime : 15 minutes, avec son support.", "Les commerciaux jouent leur carte secrète.", "Jury A : la grille E2. Jury B : le temps de parole et l'ordre du jour."],
    questions_r: ["Le jury A pose ses 2 questions ; les 3 animateurs répondent, chacun à son tour."],
    verdict_r: ["Animateurs : l'auto-débrief.", "Commerciaux : votre objectif caché a-t-il été traité ?", "Jurys : complétez vos grilles.", "Téléchargez le PDF de l'étape."],
    point: ["Deux questions sur votre préparation.", "Tirage au sort : l'équipe qui anime, les commerciaux, les jurys.", "Tapez le code, choisissez votre rôle ; les commerciaux lisent leur carte secrète (sans la montrer)."],
    r2t: ["Tirage au sort : l'équipe qui anime, les commerciaux, les jurys.", "Les commerciaux lisent leur carte secrète (réunion n° 2 : plus difficile)."],
    palm: ["Ouvrez l'étape « Bilan » : auto-évaluation, ce que vous retenez.", "Téléchargez le PDF final et envoyez-le.", "Donnez-moi votre total de points."]
  };
  function consignes(ph) {
    if (ph.type === "scene") return ph.ev[0] === "e" ? CONS.scene_e : CONS.scene_r;
    if (ph.type === "verdict") return ph.ev[0] === "e" ? CONS.verdict_e : CONS.verdict_r;
    if (ph.type === "questions") return CONS.questions_r;
    return CONS[ph.id] || [];
  }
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

  function tirageHTML(ev) {
    var t = F.tirages[ev], e = ev[0] === "e";
    if (!F.equipes.length) return '<p class="msg">Formez d\'abord les équipes (onglet « Équipes »).</p>';
    if (!t) return '<p><button type="button" class="btn pri geant" data-tirer="' + ev + '">🎲 Tirer au sort ' + (e ? "l'entretien" : "la réunion") + " n° " + ev[1] + "</button></p>";
    // 1re ligne : ceux qui passent (grandes cartes) ; 2e ligne : ceux qui observent ou jugent
    var h = '<div class="tirage">';
    if (e) {
      var P = D.profils[t.cand.profil];
      h += '<div class="tg-duo"><div class="tg-l fort"><span class="tg-r">Recruteur</span><b>' + esc(t.rec.nom) + "</b> · " + eqLib(t.rec.eq) + '<span class="tg-s">Service RH : ' + esc(membresPresents(t.rec.eq).filter(function (n) { return n !== t.rec.nom; }).join(", ") || "-") + "</span></div>";
      h += '<div class="tg-l fort"><span class="tg-r">Candidat</span><b>' + esc(t.cand.nom) + "</b> · " + eqLib(t.cand.eq) + '<span class="tg-s">joue ' + esc(P.nom) + " (carte de l'équipe " + (t.cand.eq + 1) + ") · ses coéquipiers : mission D" + (t.candC ? " et mission C" : "") + "</span></div></div>";
      h += '<div class="tg-obs">' + t.obs.map(function (o) { return '<div class="tg-l"><span class="tg-r">Observateurs</span><b>' + eqLib(o.eq) + '</b><span class="tg-s">' + o.m.map(function (m) { return MIS[m]; }).join(" + ") + "</span></div>"; }).join("") + "</div>";
    } else {
      h += '<div class="tg-duo reu"><div class="tg-l fort"><span class="tg-r">Animent</span><b>' + eqLib(t.anim.eq) + '</b><span class="tg-s">' + esc(t.anim.noms.join(", ")) + "</span></div>";
      h += '<div class="tg-l fort"><span class="tg-r">Commerciaux</span><span class="tg-act">' + t.acteurs.map(function (a) { return "<span><b>" + esc(nomPerso(a.perso)) + "</b> → " + esc(a.nom) + " (" + eqLib(a.eq) + ")</span>"; }).join("") + "</span></div></div>";
      h += '<div class="tg-obs">' + t.jury.map(function (j) { return '<div class="tg-l"><span class="tg-r">Jury</span><b>' + eqLib(j.eq) + '</b><span class="tg-s">' + j.r.map(function (r) { return r === "A" ? "jury A · la grille E2" : "jury B · temps de parole et ordre du jour"; }).join(" + ") + "</span></div>"; }).join("") +
        (t.absents.length ? '<div class="tg-l"><span class="tg-r">En rendez-vous client</span><b>' + esc(t.absents.map(nomPerso).join(", ")) + '</b><span class="tg-s">non joué(s), à traiter quand même par les animateurs</span></div>' : "") + "</div>";
    }
    return h + '</div><p class="no-proj"><button type="button" class="btn petit" data-tirer="' + ev + '">Refaire le tirage</button></p>';
  }

  /* ---------- Rendu ---------- */
  function phaseParId(P, id) { for (var i = 0; i < P.tout.length; i++) if (P.tout[i].ph.id === id) return P.tout[i]; return null; }
  function rendre() {
    if (!Fs) return;
    var P = plan(), cur = courante(P), vue = apercu ? phaseParId(P, apercu) || cur : cur, ph = vue.ph;
    $("#f-vue").innerHTML = (apercu ? '<p class="apercu">Aperçu de « ' + esc(ph.nom) + ' » · <button type="button" class="lien" data-apercu="">revenir à la phase en cours</button></p>' : "") + ecran(ph, vue, P);
    majCadre(P, cur);
    majHaut();
  }
  // Frise d'avancement, plan détaillé (tiroir) et points de scène
  function majCadre(P, cur) {
    $("#f-frise").innerHTML = friseHTML(P, cur);
    $("#f-plan").innerHTML = planHTML(P, cur);
    $("#f-scene").innerHTML = sceneHTML();
    $(".f-main").classList.toggle("avec-plan", !!F.tiroir);
    $("#tiroir").hidden = !F.tiroir;
    $("#c-plan").setAttribute("aria-pressed", String(!!F.tiroir));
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
  function codeBouton(n) {
    if (!n) return "";
    return '<div class="code-zone"><button type="button" class="btn pri geant" data-code="' + n + '">🔑 Afficher le code de la suite (n° ' + n + ")</button></div>";
  }
  function notionsBoutons(ph) {
    var l = notionsDe(ph); if (!l.length) return "";
    return '<div class="f-panneau"><p class="lib-sec">Afficher une notion au tableau</p><div class="f-notions">' + l.map(function (n) { var N = D.notions[n]; return '<button type="button" class="btn' + (N.dec ? " dec" : "") + '" data-notion="' + n + '">' + esc(N.titre) + "</button>"; }).join("") + "</div></div>";
  }
  function listeCons(ph, titre) { var c = consignes(ph); return c.length ? (titre ? '<p class="lib-sec">' + titre + "</p>" : "") + '<ul class="f-cons">' + c.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : ""; }
  function compteHTML(x) { return '<div class="f-compte"><span class="lib-sec">Temps restant</span><span class="fc-v" data-fin="' + x.fin + '"></span><span class="fc-f">fin à ' + hm(x.fin) + "</span></div>"; }
  function enTete(ph, x) { return '<header class="f-tete"><div class="kick">' + (x.debut ? hm(x.debut) + " - " + hm(x.fin) : "") + '</div><h1 class="f-titre">' + esc(ph.nom) + "</h1></header>"; }
  // Le programme de l'après-midi, en grandes étapes (heures recalculées si le plan bouge)
  var GROUPES = [["lanc", "Accueil"], ["prep", "Préparer l'entretien"], ["e1", "Entretien n° 1"], ["e2", "Entretien n° 2"], ["ana", "Tableau d'analyse"], ["prepr", "Préparer la réunion"], ["pause", "Pause"], ["r1", "Réunion n° 1"], ["r2", "Réunion n° 2"], ["fin", "Palmarès et débrief"]];
  function groupeDe(id) {
    if (id === "point") return "r1";
    if (id === "palm" || id === "debr") return "fin";
    if (id === "anar") return "ana";
    var m = /^(e1|e2|r1|r2)/.exec(id); return m ? m[1] : id;
  }
  function groupes(P) {
    var l = GROUPES.map(function (g) { return { id: g[0], nom: g[1], debut: null, fin: null }; });
    P.tout.forEach(function (x) { var g = l.filter(function (y) { return y.id === groupeDe(x.ph.id); })[0]; if (!g) return; if (g.debut == null || x.debut < g.debut) g.debut = x.debut; if (g.fin == null || x.fin > g.fin) g.fin = x.fin; });
    return l;
  }
  function friseHTML(P, cur) {
    var gc = groupeDe(cur.ph.id), t = now();
    return '<ol class="ff">' + groupes(P).map(function (g) {
      var etat = g.id === gc ? "cours" : g.fin <= t ? "passe" : "";
      return '<li class="' + etat + '"><span class="ff-h">' + hm(g.debut) + '</span><span class="ff-n">' + esc(g.nom) + "</span></li>";
    }).join("") + "</ol>";
  }
  function accueilHTML(ph, P, avant) {
    var regles = ["Une équipe = un ordinateur, 3 personnes au plus.", "Un code projeté ici ouvre chaque étape.", "Un PDF à la fin de chaque étape.", "Au tirage, chacun peut passer : recruteur, candidat, animateur, commercial.", "Les cartes secrètes ne se montrent pas.", "Les fiches notions donnent le cours pour rédiger."];
    // le programme est dans la frise du haut : pas de doublon ici, pour tout faire tenir sur un écran
    var h = '<div class="af">' +
      '<div class="af-hero"><div class="kick">RDDC 2027 · Bloc 3 · Manager les équipes commerciales · Épreuves E1 et E2</div><h1 class="af-titre">Securitas, agence Est lyonnais</h1><p class="af-sous">Recruter, puis animer : un après-midi pour s\'entraîner aux deux épreuves, sur un même cas.</p>' +
      (avant ? '<p class="af-debut">L\'atelier commence à ' + hm(aHeure(F.debut)) + "</p>" : "") + "</div>" +
      '<div class="af-cartes">' +
      '<section class="af-carte"><p class="lib-sec">Votre mission</p><p>' + esc(D.cas.vous) + '</p><p class="af-avril"><b>En avril, à l\'examen :</b> E1, un entretien de recrutement de 20 minutes ; E2, une réunion d\'équipe de 20 minutes, à trois.</p></section>' +
      '<section class="af-carte"><p class="lib-sec">Les règles</p><ul class="af-regles">' + regles.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul></section>" +
      "</div>" +
      '<div class="af-eq"><p class="lib-sec">Les équipes · choisissez votre numéro sur votre écran</p>' + equipesHTML() + "</div>" +
      '<div class="af-bas' + (avant ? " seul" : "") + '">' + lienHTML() + (avant ? "" : codeBouton(ph.code)) + "</div>" +
      "</div>";
    return h;
  }
  function ecran(ph, x, P) {
    if (ph.type === "avant") return accueilHTML(ph, P, true);
    if (ph.type === "lancement") return accueilHTML(ph, P, false);
    var h = enTete(ph, x);
    if (ph.type === "travail" || ph.type === "marge") {
      h += '<div class="f-grille"><div>' + listeCons(ph, "Ce que vous faites") + (ph.type === "marge" ? '<p class="f-grand">En avance : missions bonus (onglet « + » de vos écrans), 20 points chacune.</p>' : "") + "</div><div>" + compteHTML(x) +
        (ph.id === "prepr" ? '<p><button type="button" class="btn grand" data-bn>📰 Afficher la Breaking news</button></p>' : "") + notionsBoutons(ph) + "</div></div>";
    } else if (ph.type === "tirage") {
      if (ph.rep) h += '<div class="f-grille"><div>' + repriseHTML(ph.rep) + '</div><div class="f-droite">' + codeBouton(ph.code) + listeCons(ph, "Ensuite") + "</div></div>" + tirageHTML(ph.ev);
      else h += listeCons(ph) + tirageHTML(ph.ev) + codeBouton(ph.code);
    } else if (ph.type === "scene") {
      h += '<div class="f-grille scene"><div><div class="f-chrono" data-fin="' + x.fin + '"></div>' + listeCons(ph) + "</div><div>" + tirageHTML(ph.ev) + "</div></div>";
    } else if (ph.type === "verdict" || ph.type === "questions") {
      h += '<div class="f-grille"><div>' + listeCons(ph, "Ce que vous faites") + "</div><div>" + compteHTML(x) + notionsBoutons(ph) + "</div></div>";
    } else if (ph.type === "reprise") {
      h += '<p class="f-grand">Je reprends la main : 2 ou 3 questions, puis le code de la suite.</p><div class="f-grille"><div>' + repriseHTML(ph.ev) + '</div><div class="f-droite">' + codeBouton(ph.code) + '<div class="f-panneau no-proj"><p class="lib-sec">Points de scène</p>' + sceneHTML() + "</div>" + notionsBoutons(ph) + "</div></div>";
    } else if (ph.type === "pause") {
      h = '<div class="f-pause"><p class="kick">Pause obligatoire</p><p class="fp-t">Reprise à ' + hm(aHeure(D.plan.pause_fin)) + '</p><p class="f-pause-c" data-fin="' + x.fin + '"></p><p class="fp-n">Vos écrans gardent votre travail. Au retour : tirage de la réunion n° 1.</p></div>';
    } else if (ph.type === "palmares") {
      h += '<div class="f-grille"><div>' + listeCons(ph) + palmaresHTML() + '</div><div><div class="f-panneau no-proj"><p class="lib-sec">Points de scène</p>' + sceneHTML() + "</div></div></div>";
    } else if (ph.type === "debrief") {
      h += debriefHTML();
    } else if (ph.type === "fin") {
      h += '<p class="f-grand">Merci à tous. Pensez à envoyer votre PDF final à ' + esc(D.email) + ".</p>";
    }
    return h;
  }
  function lienHTML() {
    var u = location.href.replace(/formateur\.html.*$/, "").replace(/[?#].*$/, "");
    return '<div class="f-lien"><span class="lib-sec">Le lien des équipes</span><b>' + esc(u) + "</b></div>";
  }
  function equipesHTML() {
    if (!F.equipes.length) return '<p class="note no-proj">Équipes pas encore formées : onglet « Équipes ».</p>';
    return '<div class="f-eqs">' + F.equipes.map(function (e, i) { return '<div class="f-eq"><span class="f-eq-n">Équipe ' + (i + 1) + '</span><span class="f-eq-m">' + e.map(function (n) { return '<span class="' + (present(n) ? "" : "absent") + '">' + esc(n) + "</span>"; }).join("") + "</span></div>"; }).join("") + "</div>";
  }
  function repriseHTML(id) {
    var R = (Fs.reprises || {})[id] || [];
    return '<ol class="rp">' + R.map(function (q, i) {
      var cle = id + "_" + i, vu = F.revele[cle], rep = q.r;
      if (rep === "PROFIL") rep = profilReponse(id);
      if (rep === "COMMERCIAUX") rep = commerciauxReponse(id);
      return '<li><p class="rp-q">' + esc(q.q) + "</p>" + (vu ? '<div class="rp-r">' + rep + "</div>" : '<p class="no-proj-btn"><button type="button" class="btn petit" data-rev="' + cle + '">Révéler la réponse attendue</button></p>') + "</li>";
    }).join("") + "</ol>";
  }
  function profilReponse(ev) {
    var t = F.tirages[ev];
    if (!t) return "<p>Pas de tirage enregistré pour cet entretien.</p>";
    var i = t.cand.profil, Z = Fs.profils[i];
    return "<p><b>" + esc(D.profils[i].nom) + " : " + esc(D.cas_particuliers[Fs.cas_profil[i]]) + ".</b> " + esc(Z.secret) + "</p><p><b>Le bon réflexe :</b> " + esc(Z.reflexe) + "</p>";
  }
  function commerciauxReponse(ev) {
    var t = F.tirages[ev];
    if (!t) return "<p>Pas de tirage enregistré pour cette réunion.</p>";
    var niv = ev === "r1" ? "n1" : "n2";
    return "<ul>" + t.acteurs.map(function (a) { return "<li><b>" + esc(nomPerso(a.perso)) + "</b> (" + esc(a.nom) + ") : " + esc((Fs.commerciaux[a.perso] || {})[niv]) + "</li>"; }).join("") + (t.absents.length ? "<li>Non joués : " + esc(t.absents.map(nomPerso).join(", ")) + " : les animateurs en ont-ils parlé ?</li>" : "") + "</ul>";
  }
  function palmaresHTML() {
    if (!F.equipes.length) return "";
    var h = '<div class="palm-saisie no-proj">' + F.equipes.map(function (e, i) { return '<label>Équipe ' + (i + 1) + ' : points de l\'ordinateur <input type="number" min="0" data-pc="' + (i + 1) + '" value="' + esc(F.pc[i + 1] || "") + '"></label>'; }).join("") + "</div>";
    h += '<p><button type="button" class="btn pri geant" data-palm>🏆 Révéler le classement</button></p><div id="palm"></div>';
    return h;
  }
  function revelerPalmares() {
    var l = F.equipes.map(function (e, i) { var pc = +F.pc[i + 1] || 0, sc = F.scene[i + 1] || 0; return { i: i, pc: pc, sc: sc, t: pc + sc }; }).sort(function (a, b) { return b.t - a.t; });
    var z = $("#palm"); if (!z) return;
    z.innerHTML = '<ol class="palm"></ol>';
    var ol = $("ol", z), k = l.length - 1;
    // du dernier au premier, une équipe toutes les 0,8 s, chacune ajoutée au-dessus
    (function suivant() {
      if (k < 0 || !document.body.contains(ol)) return;
      var x = l[k], li = document.createElement("li");
      li.innerHTML = '<span class="pm-r">' + (k + 1) + '</span><b>Équipe ' + (x.i + 1) + '</b> <span class="pm-n">' + esc(F.equipes[x.i].join(", ")) + '</span><span class="pm-t">' + x.t + ' pts</span><span class="pm-d">' + x.pc + " + " + x.sc + " de scène</span>";
      if (k === 0) li.className = "premier";
      ol.insertBefore(li, ol.firstChild); k--;
      setTimeout(suivant, 800);
    })();
  }
  function debriefHTML() {
    return '<div class="lecons">' + D.debrief.lecons.map(function (l, i) { return '<div class="lecon"><span class="lc-n">' + (i + 1) + "</span><b>" + esc(l[0]) + "</b><p>" + esc(l[1]) + "</p></div>"; }).join("") + "</div>" +
      '<h2 class="h-sec mt">En avril, la semaine des épreuves</h2><table class="cc"><tbody>' + D.debrief.avril.map(function (r) { return "<tr><td><b>" + esc(r[0]) + "</b></td><td>" + esc(r[1]) + "</td><td>" + esc(r[2]) + "</td></tr>"; }).join("") + "</tbody></table>";
  }
  function majHaut() {
    var P = plan(), cur = courante(P), t = now(), suiv = null;
    for (var i = 0; i < P.tout.length; i++) if (P.tout[i].debut > t) { suiv = P.tout[i]; break; }
    $("#h-heure").textContent = hms(t);
    $("#h-phase").textContent = cur.ph.nom;
    var r = cur.fin - t;
    $("#h-reste").textContent = r > 0 ? C.mmss(r) : "";
    $("#h-reste").classList.toggle("urgent", r < 60000 && r > 0);
    $("#h-suiv").textContent = suiv ? "Ensuite, à " + hm(suiv.debut) + " : " + suiv.ph.nom : "";
    $$("[data-fin]").forEach(function (el) { var f = +el.getAttribute("data-fin"), rr = f - t; el.textContent = rr > 0 ? C.mmss(rr) : "Temps écoulé"; el.classList.toggle("urgent", rr < 60000); });
    // changement de phase : on redessine
    if (majHaut.der !== cur.ph.id) { majHaut.der = cur.ph.id; if (!apercu) { rendreSansHaut(); } }
    // la Breaking news à 15 minutes de la préparation de réunion
    if (cur.ph.id === "prepr" && cur.ph.bn && !F.bnvu && t - cur.debut >= cur.ph.bn * 60000) { F.bnvu = true; sauver(); montrerBN(); }
  }
  function rendreSansHaut() { var P = plan(), cur = courante(P); $("#f-vue").innerHTML = ecran(cur.ph, cur, P); majCadre(P, cur); }

  /* ---------- Superpositions : notion, code, Breaking news ---------- */
  function over(html, cls) {
    var o = document.createElement("div");
    o.className = "over " + (cls || ""); o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true");
    o.innerHTML = '<div class="over-boite">' + html + '<p class="no-proj-btn"><button type="button" class="btn pri" data-fermer>Fermer</button></p></div>';
    document.body.appendChild(o); $("[data-fermer]", o).focus();
    function fermer() { o.remove(); }
    o.addEventListener("click", function (ev) { if (ev.target === o || ev.target.hasAttribute("data-fermer")) fermer(); });
    o.addEventListener("keydown", function (ev) { if (ev.key === "Escape") fermer(); });
  }
  function notionCarte(n) {
    var N = D.notions[n];
    var h = '<div class="kick">' + esc(N.ref) + (N.dec ? " · notion découverte en avance" : "") + "</div><h2>" + esc(N.titre) + '</h2><div class="nt-bloc"><span class="nt-lab">En clair</span><p>' + esc(N.clair) + "</p></div>";
    if (N.tableau) h += '<table class="cc"><thead><tr>' + N.tableau[0].map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" + N.tableau.slice(1).map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
    return h + '<div class="nt-bloc"><span class="nt-lab">Exemple</span><p>' + esc(N.ex) + '</p></div><div class="nt-bloc phrase"><span class="nt-lab">La phrase à compléter</span><p>' + esc(N.phrase) + "</p></div>";
  }
  function montrerBN() {
    over('<div class="bk-bandeau grand">BREAKING NEWS</div><h2>« ' + esc(D.bn.titre) + " »</h2><p>" + esc(D.bn.texte) + '</p><p class="bk-q"><b>Sur vos écrans :</b> ' + esc(D.bn.question) + "</p>", "f-bn");
  }

  /* ---------- Événements ---------- */
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("button"); if (!b || !Fs) return;
    if (b.hasAttribute("data-apercu")) { var id = b.getAttribute("data-apercu"); apercu = id && id !== courante(plan()).ph.id ? id : null; rendre(); return; }
    if (b.hasAttribute("data-notion")) { over(notionCarte(b.getAttribute("data-notion")), "f-notion"); return; }
    if (b.hasAttribute("data-code")) { var n = +b.getAttribute("data-code"); F.codes[n] = now(); sauver(); over('<p class="kick">Code de la suite n° ' + n + '</p><p class="code-geant">' + esc(Fs.codes[n - 1]) + '</p><p class="f-grand">Tapez-le dans le cadre noir « Le formateur reprend la main », en bas de votre écran.</p>', "f-code"); return; }
    if (b.hasAttribute("data-rev")) { F.revele[b.getAttribute("data-rev")] = true; sauver(); rendre(); return; }
    if (b.hasAttribute("data-tirer")) { var e = b.getAttribute("data-tirer"); if (F.tirages[e] && !confirm("Refaire le tirage ? Le précédent sera remplacé.")) return; if (e[0] === "e") tirerEntretien(e); else tirerReunion(e); return; }
    if (b.hasAttribute("data-sc")) { var k = b.getAttribute("data-sc"); F.scene[k] = (F.scene[k] || 0) + +b.getAttribute("data-n"); sauver(); $$(".sc-zone").forEach(function (z) { z.outerHTML = sceneHTML(); }); return; }
    if (b.id === "c-plan") { F.tiroir = !F.tiroir; sauver(); rendre(); return; }
    if (b.hasAttribute("data-palm")) { revelerPalmares(); return; }
    if (b.hasAttribute("data-bn")) { montrerBN(); return; }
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

  /* ---------- Onglets : atelier, équipes, notions, réglages ---------- */
  function onglet(id) {
    $$("[data-onglet]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-onglet") === id)); });
    $$(".onglet").forEach(function (o) { o.hidden = o.id !== "o-" + id; });
    if (id === "equipes") rendreEquipes();
    if (id === "notions") $("#o-notions").innerHTML = '<h1 class="f-titre">Les notions du cours</h1><div class="f-notions grandes">' + Object.keys(D.notions).map(function (n) { var N = D.notions[n]; return '<button type="button" class="btn' + (N.dec ? " dec" : "") + '" data-notion="' + n + '">' + esc(N.titre) + '<small>' + esc(N.ref) + "</small></button>"; }).join("") + "</div>";
    if (id === "reglages") rendreReglages();
    if (id === "atelier") rendre();
  }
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
  setInterval(function () { if (Fs && !$("#appli").hidden && !$("#o-atelier").hidden) majHaut(); }, VIT > 1 ? 250 : 1000);
  window.RDS_F = { etat: function () { return F; }, plan: plan, courante: function () { return courante(plan()); } };
})();
