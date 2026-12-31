export type HelpArticle = { id: string; title: string; body: string[] }
export type HelpTopic = { slug: string; title: string; summary: string; articles: HelpArticle[] }

/** Chaque réponse décrit ce que le site fait réellement : à relire quand un parcours change. */
export const helpTopics: HelpTopic[] = [
  {
    slug: 'rechercher',
    title: 'Chercher un bien',
    summary: 'Filtres, carte, favoris et recherches enregistrées',
    articles: [
      {
        id: 'filtres',
        title: 'Affiner les résultats',
        body: [
          'Sur la page Explorer, choisissez d’abord louer ou acheter, puis le type de bien. Le bouton Filtres ajoute la ville, le budget, le nombre de pièces, la surface et les équipements.',
          'Le budget s’entend par mois pour une location et au total pour un achat.',
        ],
      },
      {
        id: 'favoris',
        title: 'Garder un bien en favori',
        body: [
          'Touchez le cœur d’une annonce : elle s’ajoute à la page Mes favoris, dans le menu du compte.',
          'Les favoris et les recherches enregistrées restent dans le navigateur que vous utilisez. Vous ne les retrouverez pas sur un autre appareil.',
        ],
      },
      {
        id: 'ecrire',
        title: 'Écrire au propriétaire ou à l’agent',
        body: [
          'Sur la page du bien, touchez la carte Votre contact, puis Écrire dans la messagerie. Depuis une réservation, choisissez Écrire au propriétaire.',
          'Les réponses arrivent dans la page Messages. Un chiffre à côté de Messages indique celles que vous n’avez pas lues.',
        ],
      },
      {
        id: 'titre-verifie',
        title: 'Ce que veut dire « Titre vérifié »',
        body: ['Le titre du bien a été confronté au cadastre et une visite a été réalisée par nos équipes.'],
      },
    ],
  },
  {
    slug: 'reserver',
    title: 'Réserver un séjour',
    summary: 'Dates, prix, confirmation et annulation',
    articles: [
      {
        id: 'etapes',
        title: 'Comment se passe une réservation',
        body: [
          'Choisissez vos dates sur la page du bien, puis demandez le devis. Nous vérifions que le logement est libre avant d’afficher le prix.',
          'Quand vous réservez, les dates vous sont gardées quinze minutes. La réservation est confirmée une fois que le propriétaire a validé votre paiement. Sans confirmation, les dates sont rouvertes à tous.',
        ],
      },
      {
        id: 'prix',
        title: 'Ce que comprend le prix',
        body: [
          'Le devis additionne les nuits, les frais de ménage et les voyageurs supplémentaires s’il y en a, puis des frais de service de 5 %.',
          'Le dépôt de garantie, quand le propriétaire en demande un, est indiqué à part. Il est remboursable.',
        ],
      },
      {
        id: 'paiement',
        title: 'Payer son séjour',
        body: ['Aucun paiement n’est prélevé sur le site. Vous réglez directement avec le propriétaire, qui valide ensuite la réservation.'],
      },
      {
        id: 'annuler',
        title: 'Annuler une réservation',
        body: [
          'Ouvrez la réservation depuis votre tableau de bord, puis choisissez Annuler la réservation. C’est possible tant que le séjour n’a pas commencé.',
          'Pour un remboursement, voyez directement avec le propriétaire.',
        ],
      },
      {
        id: 'avis',
        title: 'Laisser un avis',
        body: ['Une fois le séjour terminé, ouvrez la réservation et choisissez Donner mon avis. Il paraît sur la page du bien avec votre nom.'],
      },
    ],
  },
  {
    slug: 'acheter',
    title: 'Acheter un bien',
    summary: 'Offre, réponse du vendeur et frais',
    articles: [
      {
        id: 'offre',
        title: 'Faire une offre',
        body: [
          'Sur la page du bien, choisissez Faire une offre. Indiquez votre montant, la date limite de réponse et vos conditions, puis vérifiez avant d’envoyer.',
          'La réponse du vendeur s’affiche dans votre tableau de bord.',
        ],
      },
      {
        id: 'frais',
        title: 'Les frais de notaire',
        body: ['Ils s’ajoutent au prix du bien. Le site les estime à 5 % pour vous donner un ordre de grandeur. Le montant exact vous est donné par le notaire.'],
      },
    ],
  },
  {
    slug: 'publier',
    title: 'Publier et gérer ses biens',
    summary: 'Annonces, demandes reçues et virements',
    articles: [
      {
        id: 'annonce',
        title: 'Mettre un bien en ligne',
        body: ['Connectez-vous, choisissez Publier une annonce et suivez les étapes. Des photos nettes et une description précise aident les visiteurs à se décider.'],
      },
      {
        id: 'modifier',
        title: 'Modifier ou retirer une annonce',
        body: ['Dans le tableau de bord, ouvrez vos biens puis l’annonce à changer. Vous pouvez la passer hors ligne sans la supprimer.'],
      },
      {
        id: 'valider',
        title: 'Valider le paiement d’un voyageur',
        body: ['Ouvrez la réservation depuis votre tableau de bord et choisissez Valider le paiement dans les quinze minutes. Le même écran sert à enregistrer l’arrivée puis le départ.'],
      },
      {
        id: 'virement',
        title: 'Recevoir ses revenus',
        body: ['Ajoutez votre compte bancaire et vos pièces dans votre dossier, puis demandez un virement depuis le tableau de bord. Notre équipe vous répond.'],
      },
    ],
  },
  {
    slug: 'compte',
    title: 'Votre compte',
    summary: 'Connexion, code et mot de passe',
    articles: [
      {
        id: 'creer',
        title: 'Créer un compte',
        body: ['Ouvrez le menu en haut à droite, choisissez Se connecter ou s’inscrire, puis Créer un compte. Il vous faut une adresse e-mail.'],
      },
      {
        id: 'code',
        title: 'Se connecter sans mot de passe',
        body: ['Saisissez votre adresse e-mail et continuez : nous vous envoyons un code à six chiffres. S’il n’arrive pas, regardez dans les courriers indésirables avant d’en demander un autre.'],
      },
      {
        id: 'mot-de-passe',
        title: 'Changer un mot de passe oublié',
        body: ['Dans la fenêtre de connexion, choisissez Mot de passe oublié. Vous recevrez un code par e-mail pour en définir un nouveau.'],
      },
    ],
  },
]
