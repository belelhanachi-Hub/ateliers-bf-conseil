/* Securitas, agence Est lyonnais : recruter, puis animer.
 * Atelier RDDC 2027, Bloc 3 (épreuves E1 « Recruter et former » et E2 « Réunion d'équipe »).
 * Contenu public. Les cartes secrètes (candidats, commerciaux), les réponses du quiz et les codes
 * sont dans js/secret.js (brouillés). Les réponses attendues du formateur sont chiffrées avec son code.
 * Agence, équipe, candidats et chiffres : fictifs, créés pour l'exercice.
 */
(function () {
  "use strict";

  /* ---------- Les notions de cours (séances 1 à 9 ; « découverte » = vu plus tard dans l'année) ---------- */
  var NOTIONS = {
    brief: { titre: "Le brief RH : recruter avec les RH", ref: "Séance 3 · C3.1",
      clair: "Avant de recruter, le manager partage avec le service RH le besoin (pourquoi ce poste, quel profil) et vérifie les règles : la procédure, la fourchette de rémunération, les questions autorisées. Le jury coche : « le candidat partage avec le service RH et dispose des données sur les besoins et des politiques RH à jour ».",
      ex: "Securitas crée un 7e poste de chargé d'affaires pour couvrir le Nord-Isère. Fiche de poste, fourchette (30 à 34 k€ de fixe + variable) et grille d'entretien sont validées avec la RH avant le premier candidat.",
      phrase: "« Ce recrutement répond à [besoin]. Avec le service RH, nous avons validé [fiche de poste, fourchette, grille] ; la décision sera prise ensemble sous [délai]. »" },
    structure: { titre: "L'entretien structuré", ref: "Séance 4 · C3.1",
      clair: "Un entretien préparé à l'avance : les mêmes questions pour tous les candidats, notées sur la même grille, validée par les RH. On compare des réponses, pas des impressions.",
      ex: "Google a abandonné les questions pièges (« combien de balles de golf dans un avion ? ») : elles ne prédisaient pas la réussite dans le poste.",
      phrase: "« J'ai posé à chaque candidat les mêmes [3] questions, notées de 0 à 3 sur la grille validée par les RH. »" },
    trame: { titre: "La trame : 20 minutes à l'examen, 8 aujourd'hui", ref: "Séance 4 · C3.1 · Kit Jour J",
      clair: "La trame est le déroulé minute par minute. Elle évite d'oublier une étape ou de manquer de temps. Gardez toujours la conclusion : c'est elle qui montre que vous respectez la procédure.",
      tableau: [["Examen (20 min)", "Aujourd'hui (8 min)", "Ce que vous faites"], ["0 - 2", "0 - 1", "Accueil, cadre et déroulé"], ["2 - 4", "1 - 2", "Le poste, l'équipe, l'entreprise"], ["4 - 12", "2 - 5", "Questions STAR sur vos critères"], ["12 - 15", "5 - 6", "Mini mise en situation : « vendez-moi… »"], ["15 - 18", "6 - 7", "Rémunération, questions du candidat"], ["18 - 20", "7 - 8", "Conclusion : délai et suite du processus"]],
      phrase: "« Nous avons [8] minutes : je vous présente le poste, je vous pose [3] questions sur votre parcours, puis vous me posez les vôtres. »" },
    star: { titre: "La méthode STAR", ref: "Séance 4 · C3.1",
      clair: "Une question STAR fait raconter un exemple vécu : la Situation, la Tâche, l'Action, le Résultat. Une question par critère. Pas de chiffre au R : relancez une fois.",
      ex: "Critère prospection : « Racontez-moi la dernière fois que vous avez ouvert un nouveau client sans recommandation. » Relance : « Combien d'appels pour combien de rendez-vous ? Et vous, personnellement ? »",
      phrase: "« Racontez-moi une fois où vous avez [situation liée au critère]. Qu'avez-vous fait, vous ? Avec quel résultat, en chiffres ? »" },
    interdit: { titre: "Avez-vous le droit de demander ça ?", ref: "Séance 4 · C3.1",
      clair: "Une question doit avoir un lien direct avec le poste (Code du travail, art. L1221-6). On ne décide jamais sur l'âge, la famille, la grossesse, la santé, le handicap, l'origine, la religion, les opinions ou l'engagement syndical (art. L1132-1). Si le candidat en parle de lui-même : on ne rebondit pas, on ne note pas, on recentre sur le poste.",
      ex: "« Avez-vous le permis B ? » : autorisée pour un poste itinérant. « Êtes-vous lié par une clause de non-concurrence ? » : autorisée. « Qui garde vos enfants pendant les tournées ? » : interdite, même posée gentiment.",
      phrase: "« Merci de me le dire ; cela ne change rien à l'examen de votre candidature. Ce qui compte pour le poste, c'est [compétence]. Revenons à… »" },
    biais: { titre: "3 biais qui faussent un entretien", ref: "Séance 4 · C3.1",
      clair: "Un biais est un raccourci du cerveau. 1. La première impression : on décide en 2 minutes, puis on cherche à se donner raison (parade : noter des faits, décider à la fin). 2. L'effet de halo : un point brillant fait oublier le reste (parade : une note par critère). 3. Le clone : on préfère celui qui nous ressemble (parade : la même grille pour tous).",
      ex: "« 120 % de l'objectif, n° 1 de la région » sur un CV : c'est le halo. On relance : « Vous, personnellement, quel résultat ? »",
      phrase: "« Pour éviter l'effet de halo, j'ai noté chaque critère séparément, avec une preuve entendue. »" },
    salaire: { titre: "Parler salaire sans se piéger", ref: "Séance 4 · C3.1",
      clair: "Annoncez la fourchette validée par la RH et présentez la rémunération globale : fixe, variable, avantages. Ne promettez rien hors de la politique de rémunération : « je dois valider avec les RH ». Le jury coche : « les politiques de rémunération et de recrutement sont respectées ».",
      ex: "Chargé d'affaires Securitas (fictif) : 30 à 34 k€ de fixe + variable jusqu'à 12 k€ + véhicule, téléphone, titres-restaurant.",
      phrase: "« La rémunération du poste est de [fixe], plus un variable jusqu'à [montant] et [avantages] ; au-delà, je dois en parler avec le service RH. »" },
    grille: { titre: "La grille de décision : une note = une preuve", ref: "Séance 4 · C3.1 · Kit Jour J",
      clair: "Un tableau : une ligne par critère, une note de 0 à 3, et la preuve entendue pendant l'entretien. Sans preuve, la note ne vaut rien. La grille sert ensuite à rédiger le compte rendu (écrit, partie I).",
      tableau: [["Critère", "Preuve entendue", "Note"], ["Prospection", "« 40 appels par jour, 6 rendez-vous par semaine »", "0 à 3"], ["Conseil technique", "A expliqué un audit de site, étape par étape", "0 à 3"], ["Rigueur de suivi", "CRM rempli chaque soir, relance à J+7", "0 à 3"]],
      phrase: "« Je retiens [prénom] parce que [preuve 1] et [preuve 2]. Ma réserve : [point]. À vérifier avec les RH : [références, clause, date d'arrivée]. »" },
    apres: { titre: "Après l'entretien : décider avec les RH", ref: "Séance 4 · C3.1 · Écrit partie I",
      clair: "Le manager transmet au service RH la grille, sa décision argumentée, ses réserves et ce qu'il faut vérifier. Il a annoncé au candidat le délai de réponse, et tous les candidats reçoivent une réponse. À l'écrit (partie I) : compte rendu de la simulation et justification du choix.",
      ex: "« Décision : second entretien. Preuves : 2 ouvertures de comptes racontées en STAR. Réserve : résultats chiffrés flous. À vérifier : références, avec l'accord du candidat. »",
      phrase: "« Je transmets aux RH : ma grille, ma décision ([retenu / non retenu / second entretien]), ma réserve et [point à vérifier]. J'ai annoncé une réponse sous [délai]. »" },
    handicap: { titre: "Handicap : recruter sans discriminer", ref: "Découverte · C3.9 (séances 12 et 13)", dec: true,
      clair: "Le candidat n'a pas à révéler son handicap. S'il en parle, on parle compétences et aménagements (« mesures appropriées » : matériel, organisation, horaires), avec le référent handicap (obligatoire dès 250 salariés) et la médecine du travail. Écarter un candidat à cause de son handicap est une discrimination.",
      ex: "Une valise de démonstration de 15 kg ? La question devient : « De quoi auriez-vous besoin pour faire vos démonstrations ? » (chariot, valise allégée, démonstration sur tablette).",
      phrase: "« Merci de nous en parler. Ce qui compte, c'est [compétence] ; pour [contrainte], nous étudierons avec notre référent handicap [aménagement possible]. »" },
    ressources: { titre: "Identifier les ressources", ref: "Séance 8 · C3.2 · Kit Jour J",
      clair: "Les ressources, c'est ce dont l'équipe dispose : des personnes, des compétences, des outils. On les liste avant de répartir les tâches. C'est le premier critère de C3.2.",
      ex: "Agence Est lyonnais : 6 chargés d'affaires, 1 assistante ADV, 1 poste à créer. Compétences : prospection, conseil technique, suivi. Outils : CRM, agenda partagé, tableau de bord.",
      phrase: "« L'équipe compte [n] personnes. Compétences requises : [3]. Outils : [3]. »" },
    forces: { titre: "Le tableau forces → tâches", ref: "Séance 8 · C3.2 · Kit Jour J",
      clair: "Une ligne par membre de l'équipe : son point fort, son point faible, et la tâche qu'on lui confie en conséquence. Personne ne doit manquer dans votre tableau.",
      ex: "Le meilleur vendeur n'a pas forcément les grands comptes : on regarde aussi la marge, la satisfaction et le suivi.",
      phrase: "« Je confie [tâche] à [prénom] parce que [force], et je compense [faiblesse] par [action]. »" },
    abc: { titre: "Segmenter les comptes : A, B, C", ref: "Séance 8 · C3.2",
      clair: "Classer les clients en 3 groupes selon ce qu'ils peuvent rapporter. A : grands comptes à fort potentiel (visite chaque mois, un senior). B : comptes moyens à développer (chaque trimestre, un confirmé). C : petits comptes et prospection (téléphone d'abord, un junior).",
      ex: "Plateformes logistiques de Saint-Priest : comptes A. Commerces de Meyzieu : comptes C, prospectés au téléphone puis en tournée.",
      phrase: "« Les comptes A sont confiés à [prénom], les B à [prénom], la conquête des C à [prénom]. »" },
    raci: { titre: "Qui fait quoi : la matrice RACI", ref: "Séance 8 · C3.2 · Kit Jour J",
      clair: "Pour chaque tâche : qui Réalise, qui Approuve (décide et rend des comptes), qui est Consulté avant, qui est Informé après. La règle : un seul A par tâche ; si deux personnes décident, personne ne décide.",
      ex: "Appel d'offres d'une plateforme logistique : le chargé d'affaires rédige (R), le directeur commercial valide le prix (A), le technicien donne son avis sur l'installation (C), l'ADV est informée (I).",
      phrase: "« Pour [tâche], [prénom] réalise, je valide, [prénom] est consulté et [prénom] est informé. »" },
    outils: { titre: "Les familles d'outils et leurs usages", ref: "Séance 9 · C3.5 · Kit Jour J",
      clair: "Une équipe en réseau a besoin d'outils pour s'organiser, partager et suivre ses résultats. À l'épreuve, citez chaque outil avec son usage : un outil sans usage ne rapporte rien.",
      tableau: [["Famille", "Exemples", "Usage dans l'équipe"], ["Gestion des tâches", "Trello, Planner, Notion", "Qui fait quoi, pour quand"], ["Calendrier partagé", "Outlook, Google Agenda", "Rendez-vous, tournées, absences"], ["Partage de fichiers", "SharePoint, Google Drive", "Offres, modèles, argumentaires"], ["Tableau de bord", "CRM, Power BI", "Résultats de l'équipe, à jour"], ["Espace d'échange", "Teams, Slack", "Questions, victoires, bonnes pratiques"]],
      phrase: "« Nous suivons les tâches dans [outil], l'agenda dans [outil], les fichiers dans [outil], les résultats dans [outil]. »" },
    rituels: { titre: "Les 4 rituels de l'équipe", ref: "Séance 9 · C3.5",
      clair: "Sans rituel, pas de rythme ; sans rythme, pas de performance collective. Chaque jour, le brief (10 min). Chaque semaine, la réunion d'équipe (30 min) et le one-to-one (tête-à-tête). Chaque mois, le bilan (1 h).",
      ex: "Les pièges : un brief qui dure 30 minutes, une réunion en monologue du manager, un one-to-one annulé dès qu'il y a une urgence.",
      phrase: "« Chaque semaine, un membre partage une bonne pratique dans [canal] ; chaque [jour], je vois [prénom] en one-to-one. »" },
    reunion: { titre: "Réussir une réunion", ref: "Séance 9 · C3.5",
      clair: "Avant : ordre du jour et documents envoyés la veille. Début : objectif, durée, tour de table. Pendant : une question à quelqu'un toutes les 5 minutes, chacun a la parole. Fin : qui fait quoi, pour quand. Après : compte rendu déposé le jour même. En visio : 30 minutes au plus, caméra allumée.",
      ex: "Celui qui se tait : on l'interroge par son prénom et on lui confie un point de l'ordre du jour ; s'il décroche, on en parle en tête-à-tête.",
      phrase: "« Notre réunion dure [15] minutes : [objectif]. [Prénom] présente les résultats, [prénom] les objectifs, [prénom] l'organisation. On termine par qui fait quoi. »" },
    charte: { titre: "La charte numérique de l'équipe", ref: "Séance 9 · C3.5 · Kit Jour J",
      clair: "La liste des règles que l'équipe se donne pour ses outils : quel canal, quel délai de réponse, quelles limites. Elle s'écrit ensemble et se relit chaque trimestre. Le droit à la déconnexion est inscrit dans le Code du travail : le manager montre l'exemple.",
      ex: "Urgent : téléphone. Courant : messagerie d'équipe. Officiel : courriel. CRM saisi le jour même. Aucune réponse attendue le soir, le week-end, en congé.",
      phrase: "« Nos règles : [canal par sujet], réponse sous [délai], CRM [quand], pas de message [quand]. »" },
    kpi: { titre: "Lire un tableau de résultats", ref: "Découverte · C3.8 (séances 15 à 18)", dec: true,
      clair: "Taux d'atteinte = réalisé ÷ objectif × 100. Écart = réalisé − objectif (négatif si en dessous). Taux de transformation = contrats signés ÷ devis émis × 100. Un indicateur seul ne suffit pas : croisez le volume (CA), l'efficacité (transformation), la qualité (satisfaction, résiliations) et la rigueur (CRM à jour).",
      ex: "Un chargé d'affaires à 90 k€ pour 100 k€ d'objectif : 90 ÷ 100 × 100 = 90 % ; écart : 90 − 100 = −10 k€. 9 contrats pour 30 devis : 9 ÷ 30 × 100 = 30 %.",
      phrase: "« [Prénom] atteint [x] % de son objectif (écart de [y] k€). Son point fort : [indicateur] ; son point de vigilance : [indicateur]. Action : [action]. »" },
    smart: { titre: "Fixer et répartir les objectifs", ref: "Découverte · C3.7 (séance 14)", dec: true,
      clair: "Un objectif SMART : Spécifique, Mesurable, Atteignable, Réaliste, Temporellement défini. L'objectif collectif se décompose en objectifs individuels selon une clé expliquée : potentiel du secteur, historique, ancienneté, montée en puissance d'une recrue. La somme des objectifs individuels fait l'objectif collectif, et on explique le lien avec la stratégie de l'entreprise.",
      ex: "La direction veut développer les abonnements de télésurveillance : une part de l'objectif de chacun porte sur les abonnements, pas seulement sur le chiffre d'affaires.",
      phrase: "« L'objectif de l'agence est de [x] k€ parce que [stratégie]. Il se répartit ainsi, selon [clé] : [prénom] [y] k€… »" },
    grow: { titre: "Accompagner un collaborateur : GROW", ref: "Séances 2 et 6 · C3.4",
      clair: "4 questions pour faire avancer quelqu'un en tête-à-tête. Goal : quel est ton objectif ? Reality : où en es-tu, concrètement ? Options : que pourrais-tu essayer ? Will : que fais-tu, et quand ? Le manager pose les questions, le collaborateur trouve ses réponses.",
      ex: "Une recrue à 65 % de son objectif : on ne l'expose pas en réunion. En one-to-one : GROW, puis un binôme avec un senior et un point chaque semaine.",
      phrase: "« Avec [prénom], en one-to-one : objectif [G], situation [R], pistes [O], engagement [W] pour le [date]. »" },
    inclusion: { titre: "Un cadre de travail inclusif", ref: "Découverte · C3.9 (séances 12 et 13)", dec: true,
      clair: "Chacun doit pouvoir suivre et contribuer. On adapte la réunion (une personne parle à la fois, un support écrit, des sous-titres en visio, un compte rendu). Le cas individuel se traite en tête-à-tête, jamais devant le groupe. On s'appuie sur le référent handicap. On valorise chaque contribution et on prévoit des temps conviviaux.",
      ex: "Une collaboratrice malentendante : sous-titres activés en visio, parole distribuée, compte rendu écrit envoyé le jour même ; l'aménagement se décide avec elle, en tête-à-tête.",
      phrase: "« Pour que chacun puisse contribuer, nous [règle de réunion] ; pour [situation], nous voyons avec [référent handicap / la personne] [aménagement]. »" },
    delicat: { titre: "Animer : 5 situations délicates", ref: "Découverte · C3.4 et C3.9 (séances 10 à 13)", dec: true,
      clair: "Le sceptique : on reconnaît le fait, puis on explique le pourquoi et les moyens. Le silencieux : on le sollicite par son prénom, on lui confie un point. Celui qui monopolise ou s'oppose : « on le note, on y revient en fin de réunion ». Le cas personnel : « on en parle tous les deux après la réunion ». Le talent qui veut partir : on le valorise et on ouvre un entretien individuel.",
      ex: "« Marc, tu as raison, tes clients industriels ferment. C'est pour ça que ton objectif porte sur les abonnements, et que tu auras les contacts entrants de ta zone. »",
      phrase: "« [Prénom], tu as raison sur [fait]. Voici pourquoi [décision], et voici avec quels moyens : [moyen]. »" },
    grilleE2: { titre: "Comment le jury lit la grille", ref: "Séance 1 · E1 et E2",
      clair: "Ni note sur 20, ni moyenne. Chaque critère est noté de 0 à 3 : 0 non démontré, 1 insuffisant, 2 satisfaisant, 3 transférable. Un critère est atteint au niveau 2 ou 3. Une compétence est acquise si 75 % de ses critères sont atteints. Aucune compétence ne se rattrape sur une autre.",
      ex: "C3.8 a 3 critères : il en faut 3 sur 3 au niveau 2 (75 % de 3 = 2,25, donc 3). C3.9 a 4 critères : il en faut 3.",
      phrase: "« Sur [compétence], [x] critères sur [y] sont atteints : la compétence est [acquise / non acquise]. »" }
  };

  /* ---------- Les étapes côté équipes ---------- */
  var ETAPES = [
    { id: "accueil", nom: "Accueil", court: "Accueil", duree: 10 },
    { id: "prep", nom: "Préparer l'entretien", court: "Préparer", duree: 15, num: 1, notions: ["brief", "structure", "trame", "star", "interdit", "salaire", "biais", "grille", "handicap"] },
    { id: "e1", nom: "Entretien n° 1", court: "Entretien 1", duree: 17, num: 2, notions: ["grille", "star", "interdit", "biais", "salaire", "handicap", "apres", "trame"] },
    { id: "e2", nom: "Entretien n° 2", court: "Entretien 2", duree: 18, num: 3, notions: ["grille", "star", "interdit", "biais", "salaire", "handicap", "apres", "trame"] },
    { id: "ana", nom: "Tableau d'analyse des résultats", court: "Analyse", duree: 30, num: 4, notions: ["kpi", "ressources", "forces", "abc", "smart"] },
    { id: "prepr", nom: "Préparer la réunion", court: "Préparer", duree: 30, num: 5, notions: ["reunion", "ressources", "forces", "smart", "kpi", "outils", "rituels", "charte", "raci", "grow", "inclusion", "delicat", "grilleE2"] },
    { id: "r1", nom: "Réunion n° 1", court: "Réunion 1", duree: 27, num: 6, notions: ["delicat", "reunion", "inclusion", "grow", "grilleE2", "smart"] },
    { id: "r2", nom: "Réunion n° 2", court: "Réunion 2", duree: 28, num: 7, notions: ["delicat", "reunion", "inclusion", "grow", "grilleE2", "smart"] },
    { id: "bilan", nom: "Bilan et envoi", court: "Bilan", duree: 10, num: 8, notions: ["grilleE2"] }
  ];

  /* ---------- Le plan du formateur (heure réelle) ----------
   * Bloc A : du début à 15h00 ; pause fixe 15h00-15h20 ; bloc B : 15h20-16h30.
   * duree : minutes prévues ; min : minimum si l'on prend du retard ; prio : ordre de compression (1 = d'abord).
   * code : n° du code de la suite à donner pendant cette phase.
   */
  var PLAN = {
    debut: "13:00", pause_debut: "15:00", pause_fin: "15:20", fin: "16:30",
    blocA: [
      { id: "lanc", nom: "Présentation du jeu", type: "lancement", duree: 10, min: 7, prio: 4, code: 1 },
      { id: "prep", nom: "Préparer l'entretien", type: "travail", etape: "prep", duree: 15, min: 11, prio: 2 },
      { id: "e1t", nom: "Entretien n° 1 · tirage et lecture du CV", type: "tirage", ev: "e1", duree: 2, min: 1, prio: 5, code: 2 },
      { id: "e1j", nom: "Entretien n° 1 · l'entretien", type: "scene", ev: "e1", duree: 8, min: 7, prio: 9, chrono: 8 },
      { id: "e1v", nom: "Entretien n° 1 · verdict des équipes", type: "verdict", ev: "e1", duree: 4, min: 3, prio: 6 },
      { id: "e1r", nom: "Entretien n° 1 · reprise en main", type: "reprise", ev: "e1", duree: 3, min: 2, prio: 7, code: 3 },
      { id: "e2t", nom: "Entretien n° 2 · tirage et lecture du CV", type: "tirage", ev: "e2", duree: 2, min: 1, prio: 5 },
      { id: "e2j", nom: "Entretien n° 2 · l'entretien", type: "scene", ev: "e2", duree: 8, min: 7, prio: 9, chrono: 8 },
      { id: "e2v", nom: "Entretien n° 2 · verdict des équipes", type: "verdict", ev: "e2", duree: 4, min: 3, prio: 6 },
      { id: "e2r", nom: "Entretien n° 2 · reprise en main", type: "reprise", ev: "e2", duree: 4, min: 2, prio: 7, code: 4 },
      { id: "ana", nom: "Tableau d'analyse des résultats", type: "travail", etape: "ana", duree: 28, min: 22, prio: 1, absorbe: true },
      { id: "anar", nom: "Analyse · reprise en main", type: "reprise", ev: "ana", duree: 2, min: 1, prio: 7, code: 5 },
      { id: "prepr", nom: "Préparer la réunion", type: "travail", etape: "prepr", duree: 30, min: 24, prio: 1, bn: 15, absorbe: true }
    ],
    blocB: [
      { id: "point", nom: "Point formateur et tirage de la réunion n° 1", type: "tirage", ev: "r1", rep: "point", duree: 5, min: 4, prio: 5, code: 6 },
      { id: "r1j", nom: "Réunion n° 1 · la réunion", type: "scene", ev: "r1", duree: 15, min: 12, prio: 9, chrono: 15 },
      { id: "r1q", nom: "Réunion n° 1 · questions du jury", type: "questions", ev: "r1", duree: 5, min: 3, prio: 3 },
      { id: "r1v", nom: "Réunion n° 1 · verdict des équipes", type: "verdict", ev: "r1", duree: 4, min: 2, prio: 6 },
      { id: "r1r", nom: "Réunion n° 1 · reprise en main", type: "reprise", ev: "r1", duree: 3, min: 2, prio: 7, code: 7 },
      { id: "r2t", nom: "Réunion n° 2 · tirage et installation", type: "tirage", ev: "r2", duree: 2, min: 1, prio: 5 },
      { id: "r2j", nom: "Réunion n° 2 · la réunion", type: "scene", ev: "r2", duree: 15, min: 12, prio: 9, chrono: 15 },
      { id: "r2q", nom: "Réunion n° 2 · questions du jury", type: "questions", ev: "r2", duree: 5, min: 3, prio: 3 },
      { id: "r2v", nom: "Réunion n° 2 · verdict des équipes", type: "verdict", ev: "r2", duree: 3, min: 2, prio: 6 },
      { id: "r2r", nom: "Réunion n° 2 · reprise en main", type: "reprise", ev: "r2", duree: 3, min: 2, prio: 7, code: 8 },
      { id: "palm", nom: "Palmarès et envoi du PDF final", type: "palmares", duree: 5, min: 3, prio: 4, absorbe: true },
      { id: "debr", nom: "Débrief du formateur", type: "debrief", duree: 5, min: 5, prio: 99 }
    ]
  };

  /* ---------- Le cas ---------- */
  var CAS = {
    entreprise: "Securitas est un groupe suédois de services de sécurité, fondé en 1934 et présent en France. Auprès des professionnels, il propose notamment la télésurveillance, la vidéoprotection, les alarmes anti-intrusion et le contrôle d'accès, avec des offres dédiées aux PME.",
    source: "Source : securitas.fr et securite.securitas.fr, consultés le 3 décembre 2026.",
    agence: "L'agence Est lyonnais (fictive) est installée à Saint-Priest. Son secteur : Saint-Priest, Chassieu, Genas, Bron, Meyzieu, Décines, Vénissieux, Corbas et le Nord-Isère. Ses clients : commerces, artisans, PME, sites logistiques et industriels. Elle vend deux choses : l'installation (alarme, caméras, contrôle d'accès), payée une fois, et l'abonnement de télésurveillance, payé chaque mois. Le chiffre d'affaires d'une année dépend donc aussi des clients qu'on garde : une résiliation, c'est un abonnement perdu.",
    vous: "Vous êtes le directeur commercial de l'agence, arrivé le mois dernier. Votre équipe : 6 chargés d'affaires et Nadia Perret, assistante ADV (devis, contrats, plannings d'installation). Deux missions cet après-midi : recruter un 7e chargé d'affaires pour couvrir le Nord-Isère, puis animer la réunion de rentrée du 4e trimestre.",
    fictif: "Agence, équipe, candidats et chiffres sont fictifs, créés pour l'exercice. Les informations sur le groupe Securitas sont réelles et sourcées."
  };

  var POSTE = {
    titre: "Chargé(e) d'affaires sécurité électronique · clientèle TPE et PME · CDI",
    rubriques: [
      ["Pourquoi ce poste", "Création de poste : le Nord-Isère est mal couvert (45 minutes de l'agence) et la direction veut développer les abonnements de télésurveillance."],
      ["Missions", "Prospecter les commerces et PME du secteur (12 rendez-vous par semaine) ; réaliser l'audit de sécurité sur site ; construire l'offre (alarme, vidéo, contrôle d'accès et abonnement) ; négocier et signer ; suivre son portefeuille et limiter les résiliations ; saisir chaque action dans le CRM le jour même."],
      ["Rattachement", "Le directeur commercial de l'agence. Travaille avec les techniciens installateurs et l'assistante ADV."],
      ["Conditions", "Itinérant (Est lyonnais et Nord-Isère), véhicule de service, permis B indispensable. Démonstrations avec une valise de matériel (environ 15 kg). Un jour de télétravail possible pour l'administratif."],
      ["Rémunération", "Fixe de 30 000 à 34 000 € brut par an, plus un variable jusqu'à 12 000 € (contrats signés et abonnements), véhicule, téléphone, titres-restaurant. Fourchette validée par la DRH : aucun engagement hors fourchette sans son accord."],
      ["Profil", "3 critères prioritaires : la prospection (aller chercher le client), le conseil technique (comprendre un besoin de sécurité), la rigueur de suivi (CRM, relances). Appréciés : la résilience et le sens du service. Formation interne de 4 semaines prévue (produits et réglementation)."]
    ],
    criteres: ["Prospection", "Conseil technique", "Rigueur de suivi", "Résilience", "Sens du service"]
  };

  var BRIEF_RH = [
    "Entretien structuré : les mêmes questions pour tous les candidats, notées sur la grille commune.",
    "Le manager mène l'entretien ; la décision se prend avec la RH, sous 48 heures, à partir de la grille.",
    "Aucune question sur l'âge, la famille, la grossesse, la santé, l'origine, la religion, l'engagement syndical ou politique (Code du travail, art. L1132-1 et L1221-6).",
    "Rémunération : annoncer la fourchette ; aucune promesse en dehors.",
    "Handicap : comme toute entreprise d'au moins 250 salariés, Securitas a un référent handicap. Les aménagements s'étudient avec lui et la médecine du travail.",
    "Après l'entretien : annoncer au candidat le délai de réponse (une semaine au plus). Les références ne se vérifient qu'avec l'accord du candidat."
  ];

  /* ---------- Les 6 candidats : la partie publique (le CV) ---------- */
  var PROFILS = [
    { nom: "Sacha Girard", age: 34, titre: "Chef d'équipe électricien courants faibles · 10 ans d'expérience",
      parcours: ["2016-2026 · Chef d'équipe, installateur d'alarmes et de vidéoprotection (Vénissieux) : pose et mise en service chez des commerçants et des PME ; encadre 3 techniciens.", "2013-2016 · Électricien, entreprise générale du bâtiment."],
      chiffres: "Ses clients le recommandent : 3 contrats de maintenance signés grâce à lui en 2025.",
      formation: "Bac pro électricité ; formation d'installateur alarme et vidéoprotection ; habilitation électrique.",
      plus: "Connaît les alarmes, les caméras et le contrôle d'accès « de l'intérieur ». Permis B.",
      motivation: "« Je connais les produits ; je veux maintenant conseiller le client avant la pose. »" },
    { nom: "Charlie Ferrand", age: 29, titre: "Chargé(e) de clientèle télécoms professionnels · 5 ans",
      parcours: ["2022-2026 · Chargé(e) de clientèle PME, opérateur télécom national (Lyon) : « 120 % de l'objectif en 2025, n° 1 de la région, 300 clients signés en un an ».", "2020-2022 · Conseiller(ère) de vente, boutique d'un opérateur."],
      chiffres: "120 % de l'objectif, n° 1 de la région, 300 clients signés en un an.",
      formation: "BTS NDRC (négociation et digitalisation de la relation client).",
      plus: "CRM Salesforce au quotidien, prospection téléphonique, permis B.",
      motivation: "« Je veux vendre un produit plus technique, avec un vrai conseil. »" },
    { nom: "Maxime Haddad", age: 38, titre: "Technico-commercial(e) sécurité incendie · 8 ans",
      parcours: ["2018-2026 · Technico-commercial(e), distributeur d'extincteurs et de détection incendie (Villeurbanne) : 102 % de l'objectif en moyenne sur 3 ans, 140 clients PME suivis.", "2014-2018 · Technicien(ne) de maintenance incendie."],
      chiffres: "102 % de l'objectif en moyenne sur 3 ans ; 140 clients PME suivis.",
      formation: "BTS électrotechnique.",
      plus: "Audit de site, réglementation des établissements recevant du public, démonstrations client. Permis B.",
      motivation: "« La sécurité électronique, c'est la suite logique de l'incendie : mêmes clients, nouveaux besoins. »" },
    { nom: "Dominique Petit", age: 45, titre: "Responsable d'agence, installateur régional d'alarmes · 15 ans",
      parcours: ["2019-2026 · Responsable d'agence (12 personnes), installateur régional d'alarmes (Villefranche-sur-Saône).", "2011-2019 · Chargé(e) d'affaires sécurité, même entreprise."],
      chiffres: "Agence à 2,1 M€ de chiffre d'affaires ; 4 grands comptes signés en 2024.",
      formation: "Master management des entreprises.",
      plus: "Management, grands comptes, négociation. Permis B.",
      motivation: "« Revenir au terrain, dans un grand groupe. »" },
    { nom: "Morgan Leroy", age: 31, titre: "Attaché(e) commercial(e) B2B, fournitures et services aux entreprises · 6 ans",
      parcours: ["2020-2026 · Attaché(e) commercial(e), distributeur de fournitures de bureau (secteur Est lyonnais) : 210 clients, 98 % de l'objectif en 2025.", "2018-2020 · Assistant(e) commercial(e)."],
      chiffres: "210 clients en portefeuille ; 98 % de l'objectif en 2025.",
      formation: "Bachelor commerce et développement commercial.",
      plus: "Tournées organisées, fidélisation, CRM. Connaît les zones d'activités de Saint-Priest et de Chassieu. Permis B.",
      motivation: "« Mes clients me parlent de plus en plus de cambriolages : je veux leur apporter une vraie solution. »" },
    { nom: "Alex Blanc", age: 40, titre: "Chargé(e) d'affaires télésurveillance · 12 ans",
      parcours: ["2014-2026 · Chargé(e) d'affaires, société nationale de télésurveillance, secteur Est lyonnais : portefeuille de 180 clients professionnels à Saint-Priest, Chassieu et Genas.", "2010-2014 · Commercial(e) terrain, matériel de bureau."],
      chiffres: "180 clients professionnels en portefeuille, sur notre secteur.",
      formation: "BTS management commercial opérationnel.",
      plus: "Connaît parfaitement le secteur et la concurrence. Permis B.",
      motivation: "« Rejoindre le leader, avec des moyens. »" }
  ];

  /* Démasquez le cas particulier : l'ordre est volontairement différent de celui des profils */
  var CAS_PARTICULIERS = [
    "Des prétentions salariales hors de la fourchette",
    "Une reconversion : aucune expérience de la vente",
    "Une clause de non-concurrence chez un concurrent",
    "Une situation de handicap à prendre en compte",
    "La vie de famille évoquée spontanément",
    "Des résultats gonflés sur le CV"
  ];

  /* ---------- Le quiz de préparation (réponses dans secret.js) ---------- */
  var QUIZ = [
    { id: "q1", enonce: "« Quel âge avez-vous ? »", options: ["Autorisée", "Interdite"] },
    { id: "q2", enonce: "« Avez-vous le permis B ? » (poste itinérant)", options: ["Autorisée", "Interdite"] },
    { id: "q3", enonce: "« Avez-vous des enfants ? Qui les garde quand vous êtes en tournée ? »", options: ["Autorisée", "Interdite"] },
    { id: "q4", enonce: "« Êtes-vous lié(e) par une clause de non-concurrence ? »", options: ["Autorisée", "Interdite"] },
    { id: "q5", enonce: "« Avez-vous des problèmes de santé ? »", options: ["Autorisée", "Interdite"] },
    { id: "q6", enonce: "« Pourquoi avez-vous quitté votre dernier poste après 5 mois ? »", options: ["Autorisée", "Interdite"] },
    { id: "q7", enonce: "Entretien de 8 minutes : qui doit parler le plus ?", options: ["Le recruteur", "Moitié-moitié", "Le candidat, environ 70 %"] },
    { id: "q8", enonce: "Le candidat dit : « On a fait 120 % de l'objectif. » Que faites-vous ?", options: ["Je note 3 sur 3 en prospection", "Je relance : « Vous, personnellement, quel résultat ? »", "Je passe à la question suivante"] },
    { id: "q9", enonce: "Le candidat demande 45 000 € de fixe. Vous répondez :", options: ["« D'accord, je vais voir ce que je peux faire. »", "« Le fixe du poste va de 30 à 34 k€, plus un variable jusqu'à 12 k€ ; au-delà, je dois voir avec les RH. »", "« On en reparlera après l'embauche. »"] }
  ];

  /* ---------- L'équipe (tableau d'analyse) ---------- */
  var EQUIPE = [
    { id: "gerard", nom: "Gérard Martin", age: 58, anc: "22 ans d'agence", secteur: "Saint-Priest et Corbas (sites logistiques)", obj: 150, ca: 162, devis: 60, contrats: 18, crm: 35, satisf: 7.8, resil: 1,
      note: "Le premier en chiffre d'affaires ; connaît tous les clients du secteur. Saisit peu le CRM." },
    { id: "ines", nom: "Inès Benali", age: 31, anc: "5 ans", secteur: "Bron et Vaulx-en-Velin (commerces et PME)", obj: 130, ca: 143, devis: 40, contrats: 18, crm: 90, satisf: 8.6, resil: 0,
      note: "Très efficace en rendez-vous ; a demandé une formation aux grands comptes l'an dernier, sans réponse." },
    { id: "yanis", nom: "Yanis Morel", age: 24, anc: "2 mois (période d'essai)", secteur: "Meyzieu et Décines (commerces)", obj: 80, ca: 52, devis: 40, contrats: 6, crm: 95, satisf: 7.2, resil: 0,
      note: "Arrivé en août ; objectif réduit pour sa montée en puissance. Beaucoup de devis, peu de signatures." },
    { id: "sabrina", nom: "Sabrina Lopez", age: 42, anc: "12 ans", secteur: "Chassieu et Genas (PME, zones d'activités)", obj: 120, ca: 114, devis: 40, contrats: 15, crm: 85, satisf: 9.1, resil: 0,
      note: "La meilleure satisfaction client. Malentendante et appareillée : elle l'a dit à l'équipe." },
    { id: "marc", nom: "Marc Dubois", age: 47, anc: "15 ans", secteur: "Vénissieux et zone industrielle de Corbas", obj: 140, ca: 112, devis: 56, contrats: 14, crm: 70, satisf: 6.4, resil: 4,
      note: "4 résiliations ce trimestre : des clients industriels ferment ou réduisent leurs sites." },
    { id: "chloe", nom: "Chloé Fabre", age: 35, anc: "6 ans", secteur: "Nord-Isère (Crémieu, Pont-de-Chéruy)", obj: 110, ca: 99, devis: 30, contrats: 12, crm: 80, satisf: 8.4, resil: 1,
      note: "Secteur à 45 minutes de l'agence ; télétravail 2 jours par semaine. Peu présente aux réunions." }
  ];
  var OBJ_T4 = 780; // annoncé par la Breaking news

  var BN = {
    titre: "La direction régionale fixe l'objectif du 4e trimestre : 780 k€",
    texte: "La direction régionale (fictive) de Securitas annonce l'objectif de l'agence Est lyonnais pour le 4e trimestre : 780 k€, contre 730 k€ au 3e trimestre (+7 %). Priorité : les abonnements de télésurveillance, qui fidélisent les clients. Elle demande que chaque chargé d'affaires connaisse son objectif individuel dès la réunion de rentrée.",
    question: "Répartissez les 780 k€ entre les 6 chargés d'affaires (rubrique 3 ci-dessous) et écrivez ici votre clé de répartition en une ou deux phrases."
  };

  /* ---------- Les commerciaux de la réunion : partie publique ---------- */
  var ROLES_REUNION = ["yanis", "sabrina", "gerard", "marc", "ines", "chloe"]; // ordre de priorité au tirage (réunion n° 1)
  var ROLES_REUNION_2 = ["yanis", "sabrina", "gerard", "chloe", "marc", "ines"]; // réunion n° 2 : un autre commercial reste « en rendez-vous »

  /* ---------- Grilles ---------- */
  var GRILLE_E1_OBS = [
    "Le recruteur présente le poste et l'entreprise, en cohérence avec le besoin partagé avec les RH",
    "Les questions portent sur le poste : STAR, une par critère, avec relances",
    "La politique de rémunération est respectée : fourchette annoncée, aucune promesse hors fourchette",
    "La procédure RH est respectée : questions autorisées, grille, suite et délai annoncés",
    "La décision s'appuie sur des preuves entendues, pas sur une impression"
  ];
  var GRILLE_E2 = [
    { c: "C3.2", nom: "Répartir les tâches selon les forces de chacun", crit: ["Les ressources (effectif, compétences, outils) sont identifiées", "Chacun reçoit des tâches adaptées à ses forces et faiblesses"] },
    { c: "C3.5", nom: "Animer une équipe en réseau avec le numérique", crit: ["Des outils (tâches, agenda partagé, fichiers, tableau de bord) organisent le travail", "Les informations et les bonnes pratiques sont partagées", "Les échanges sont facilités dans un espace collaboratif"] },
    { c: "C3.7", nom: "Piloter les objectifs individuels et collectifs", crit: ["Les objectifs sont reliés à la stratégie de l'entreprise", "Les objectifs sont décomposés en individuels et collectifs"] },
    { c: "C3.8", nom: "Contrôler la performance par des indicateurs", crit: ["Les outils de reporting et leur périodicité sont présentés", "Les données de performance sont analysées", "Les écarts sont identifiés et des actions correctives proposées"] },
    { c: "C3.4", nom: "Accompagner chaque membre individuellement", crit: ["Attentif aux besoins individuels : il clarifie attentes et préoccupations", "Il connaît forces, faiblesses et motivations, et recommande des actions adaptées", "Il encourage la collaboration et l'entraide (rituels, temps d'équipe)"] },
    { c: "C3.9", nom: "Inclure : diversité, handicap, esprit d'équipe", crit: ["Un cadre où chacun est respecté et valorisé", "Une réponse adaptée au handicap (référent handicap si besoin)", "Les synergies entre les membres sont favorisées", "L'esprit d'équipe est entretenu (temps conviviaux)"] }
  ];
  var CHECK_REUNION = [
    "L'objectif et la durée de la réunion sont annoncés",
    "Un tour de table ouvre la réunion",
    "Les résultats du T3 sont présentés avec des chiffres",
    "Les objectifs du T4 sont annoncés et expliqués",
    "Chaque commercial présent est sollicité au moins une fois",
    "Les situations individuelles sont renvoyées en tête-à-tête",
    "Le support est utilisé",
    "Conclusion : qui fait quoi, pour quand",
    "La durée de 15 minutes est respectée"
  ];
  var AUTOEVAL = [
    ["C3.1", "Recruter avec le service RH"], ["C3.2", "Répartir les tâches selon les forces"], ["C3.4", "Accompagner chaque membre"],
    ["C3.5", "Animer une équipe en réseau"], ["C3.7", "Piloter les objectifs"], ["C3.8", "Contrôler la performance"], ["C3.9", "Inclure : diversité, handicap, esprit d'équipe"]
  ];

  /* ---------- Missions bonus ---------- */
  var RACI_TACHES = ["Visite et audit des 3 bâtiments", "Rédaction de l'offre technique", "Prix et remise", "Planning d'installation", "Envoi de l'offre au client"];
  var RACI_ACTEURS = ["Gérard (chargé d'affaires)", "Inès (chargée d'affaires)", "Nadia (ADV)", "Technicien", "Directeur commercial"];

  /* ---------- Le débrief du formateur ---------- */
  var DEBRIEF = {
    lecons: [
      ["Recruter", "Une note = une preuve. On décide avec les RH, dans le respect du droit et de la fourchette, et on annonce la suite au candidat."],
      ["Piloter", "Des chiffres aux objectifs, des objectifs aux tâches : chaque objectif individuel s'explique, chaque écart appelle une action."],
      ["Animer", "Chacun compte : on donne la parole à tous, le cas individuel se traite en tête-à-tête, l'inclusion se prépare avant la réunion."]
    ],
    avril: [["Lun. 05/04", "E1 · jeu de rôle", "Individuel · 2 h : cas 1 h 10, tirage du CV, préparation 30 min, entretien 20 min"], ["Mar. 06/04", "E1 · écrit", "Individuel · 2 h : recrutement, compétences, réseaux"], ["Mer. 07/04", "E2 · écrit", "Par 3 maximum · 3 h 30 : document de synthèse"], ["08 ou 09/04", "E2 · oral", "Par 3 maximum · 30 min : réunion 20 min + questions 10 min"]]
  };

  window.RDS = {
    prefixe: "rdds1:",
    email: "belel.hanachi@esara-lyon.fr",
    logo: "https://cdn.brandfetch.io/domain/securitas.com/h/160/theme/light/fallback/404/type/logo?c=1idDD5c2Jt3Qs3CL95u",
    mention: "Les marques et logos cités appartiennent à leurs titulaires. Usage d'illustration pédagogique, sans lien avec l'entreprise citée. Agence, équipe, candidats et chiffres sont fictifs.",
    notions: NOTIONS, etapes: ETAPES, plan: PLAN, cas: CAS, poste: POSTE, brief_rh: BRIEF_RH,
    profils: PROFILS, cas_particuliers: CAS_PARTICULIERS, quiz: QUIZ, equipe: EQUIPE, obj_t4: OBJ_T4, bn: BN,
    roles_reunion: ROLES_REUNION, roles_reunion_2: ROLES_REUNION_2, grille_e1: GRILLE_E1_OBS, grille_e2: GRILLE_E2, check_reunion: CHECK_REUNION, autoeval: AUTOEVAL,
    raci_taches: RACI_TACHES, raci_acteurs: RACI_ACTEURS, debrief: DEBRIEF
  };
})();
