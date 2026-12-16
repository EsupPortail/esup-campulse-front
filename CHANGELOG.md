# Changelog

## 2.0.2 (décembre 2026)

- Ajout d'un bandeau des échéances de commission dans la soumission de projet, avec les échéances affichées dans
  chaque étape du formulaire
- Amélioration de l'affichage du récapitulatif de soumission (objectifs en texte enrichi, tableau de fonds partagé)
- Ouverture des projets brouillons dans la vue de soumission, avec possibilité de les supprimer
- Liste de tous les fonds de commission affichée, les fonds non disponibles étant désactivés
- Accès à toutes les commissions et validation d'adresse en différé
- Ajout d'un retour visuel de chargement dans toutes les étapes de la soumission de projet
- Refonte de la section projets du tableau de bord avec un avertissement sur les bilans en retard
- Ajout de filtres et bascules d'affichage des projets côté étudiant (dont le filtre sur les bilans en retard),
  connectés à l'API
- Ajout d'un champ « informations complémentaires » sur les commissions
- Tableau du statut de la charte ajouté au détail de projet
- Éditeur de texte enrichi
- Consolidation de l'ensemble des QDialog en un composant GlobalDialog unique

## 2.0.1 (novembre 2026)

- Refonte UI/UX du tableau de bord manager : gestion de projets

## 2.0.0 (novembre 2026)

- Refactorisation, montées de version

## 1.6.6 (septembre 2026)

- Correction au niveau de la soumission de projet : une association "site" peut postuler à tous les fonds

## 1.6.5 (septembre 2026)

- Refonte de la route des commentaires de projet

## 1.6.4 (septembre 2026)

- Correction d'un bug empêchant la soumission d'un document de charte

## 1.6.3 (septembre 2026)

- Correction d'un défaut d'affichage du statut de la charte dans l'interface

## 1.6.2 (septembre 2026)

- Correction d'un bug persistant au niveau du téléchargement du budget prévisionnel.

## 1.6.1 (septembre 2026)

- Une composante devient liée à un établissement (chartes).

## 1.6.0 (septembre 2026)

- Les montants demandés dans le cadre des demandes de financement doivent être supérieurs à zéro.
- Ajout d'un nouveau statut pour les chartes : DRAFT_PROCESSED.
- Les associations doivent être actives pour qu'on puisse s'y inscrire.
- Une composante devient liée à un établissement.
- Les projets n'ont désormais plus qu'une catégorie (support conservé pour les anciens projets).
- Le commentaire devient obligatoire pour renvoyer un bilan pour modification.

## 1.5.0 (juillet 2026)

- Correction d'un bug dans la recherche avancée de l'annuaire
- Intégration des champs de recherche de l'annuaire dans l'URL
- Suppression de Gravitee pour l'environnement de test
- Ajout d'un garde-fou pour éviter l'ajout d'un rôle de membre d'association incomplet à un étudiant

## 1.4.5 (juillet 2026)

- Page de maintenance activable depuis le script de déploiement
- Correction de l'accès d'un président à l'ensemble des projets de son association

## 1.4.4 (juin 2026)

- Correction d'un ID de fond manquant au niveau du déplacement d'un projet dans une nouvelle commission

## 1.4.3 (juin 2026)

### Corrections (Bug Fixes)

- Récupération de `institutionComponents` et `activityFields` pour la vue `signCharter`
- Correction de la recherche dans l'annuaire (gestion des cas où les institutions, les composants ou les domaines
  d'activité sont indéfinis)
- Correction de l'utilisation de `isPublic` au lieu de `isSite` dans la boîte de dialogue de modification du paramètre
  `isSite`
- Les fonds de la commission sont désormais obligatoires pour soumettre un projet
-

### Améliorations de l'expérience utilisateur (UX)

- Le commentaire est désormais obligatoire lors du renvoi ou du rejet d'un projet
- Le commentaire est obligatoire lors de l'attribution de 0€ à un projet
- Le nom du projet est désormais limité à 99 caractères ou moins
- Un projet avec 0€ est désormais marqué comme annulé par le fonds

### Changements liés à l'API

- Nouveau filtre 'toPostponeProject' sur la route GET de la commission
-

### Refactoring

- Rafraîchissement du projet et de toutes ses données après l'attribution de fonds

## 1.4.2 (juin 2026)

- Correction d'un bug persistant au niveau du déplacement de projet dans une nouvelle commission
- Ajout d'une traduction manquante : rôle d'un membre d'association dans la délégation de présidence
- Correction de messages liés dans i18n

## 1.4.1 (juin 2026)

- Correction de la typo au niveau du message d'erreur lorsqu'on tente de créer un compte local avec une adresse mail
  rattachée au domaine de l'établissement
- Les étudiants CASifiés n'ont plus à renseigner de justificatifs de scolarité dans leur espace personnel
- Ajout du champ "acronym" sur le POST d'un nouveau document
- Correction de la création et de l'édition de commission

## 1.4.0 (juin 2026)

- Optimisation de le gestion des refresh tokens

## 1.3.7 (juin 2026)

- Correction du module de déplacement de projet dans une nouvelle commission
- Correction du module de création de compte CAS abandonnée
- Correction du filtre sur le contenu de l'annuaire

## 1.3.6 (mai 2026)

- Ajout d'un fallback au cas où la composante et le domaine d'activité manquent lors de la signature d'une charte

## 1.3.5 (avril 2026)

- Correction d'un bug qui empêchait la soumission de documents en cas de modification (chartes et projets)

## 1.3.4 (avril 2026)

- Correction des labels de composantes et domaines d'activité, dans le cas où le chargement est différé

## 1.3.3 (avril 2026)

- Correction du titre des objectifs d'un projet
- Correction des labels de composantes et domaines d'activité dans la signature des chartes
- Ajout d'un fallback en cas de projet non possédé dans la liste côté étudiant

## 1.3.2 (avril 2026)

- Correction du responsable de projet dans un projet d'association manquant
- Les étudiants peuvent uniquement voir les projets des associations dont ils sont membres et validés
- Ajout d'un Dockerfile pour lancer le front avec Docker

## 1.3.1 (avril 2026)

- Correction d'un problème de réactivité dans l'affichage des contenus de la page d'accueil

## 1.3.0-cleanup (avril 2026)

- Supprimer le processType CHARTER_ASSOCIATION_INSTITUTION
- Ajouter la désinfection DOM pour v-html
- L'identifiant de l'association devient l'identifiant utilisateur dans les routes userAssociations
- Correction : amountAllAudience doit être supérieur à 0
- Corriger le problème de flexbox sur la vue contact
- Refactoriser les règles des dates de mise à jour des commissions dans les propriétés calculées
- Refactoriser la mise à jour réactive du modèle en ligne dans la modification des commissions
- Un seul document sur deux est désormais nécessaire pour la gestion et l'inscription des utilisateurs
- Corriger updateUserAssociations
- CharterDate devient maintenant la date d'expiration de la charte
- Corriger la condition loadCasUser pour déclencher le POST
- Changer le statut du projet "archivé" en "terminé"
- Corriger l'affichage des champs d'adresse dans l'édition de l'association
- Utiliser l'acronyme de l'association ou le nom tronqué dans la gestion des utilisateurs
- La route de téléchargement de documents prend désormais l'ID utilisateur et est privée
- La propriété isMultiple des documents devient maxUploads
- Refactoriser l'ajout d'un utilisateur en tant que gestionnaire
- Optimiser les composables
- Nettoyer la logique du code
- Corriger la redirection vers la connexion après la déconnexion via l'intercepteur axios
- Ajouter une condition sur le téléchargement du fichier budget
- Refactoriser la récupération de l'association (suppression des sous-informations)
- Refactoriser user / userManagement / userAssociations
- Supprimer les requêtes publiques pour l'association d'utilisateur et l'inscription de groupe
- Refactoriser la route /users/associations
- Mettre à jour les types des liens d'association utilisateur
- Refactoriser l'inscription CAS
- Refactoriser le GET userAssociations
- Refactoriser l'inscription locale de l'utilisateur
- Supprimer les statistiques de la page d'accueil
- Supprimer le code de pagination inutile ou défectueux
- Ajouter l'attribut data-test au tableau de gestion des chartes
- Ajouter des attributs data-test pour la gestion des chartes
- Affichage conditionnel des noms de fonds et d'associations sur la vue d'inscription
- Ajouter des attributs data-test pour les tests E2E
- Configurer Sonarqube pour le projet
- Refactoriser la fonction getContents et ajouter des conditions pour les contenus manquants

## 1.2.8 (mai 2025)

- Inverser l'ordre des onglets de commission dans la gestion des projets

## 1.2.7 (mai 2025)

- Le coût individuel dans un projet peut être inférieur à 10

## 1.2.6 (avril 2025)

- Vérifier si socialNetworks est un array

## 1.2.5 (avril 2025)

- Retrait d'une commande obsolète et dernières références à Opaline

## 1.2.4 (avril 2025)

- Retrait du copyright des images en dur dans le thème

## 1.2.3 (novembre 2024)

- Ajout de Sentry sur démo
- Ajout de Matomo sur démo
- Mise à jour majeure des dépendances avec npm
- Correction de bug sur la vérification de la longueur du nom des documents soumis
- Renommer la recherche LDAP
- Correction de bug sur la variable d'environnement "open_ldap"

## 1.2.2 (octobre 2024)

### Fonctionnalités

- Débrayage de la fonctionnalité de création de compte par un gestionnaire depuis le LDAP
- Page de maintenance automatique

### Evolutions

- Renommage de CHARTE_SITE_ALSACE en CHARTE_SITE

### Corrections de bugs

- *Navigation* guard et intercepteur Axios vérifiant l'expiration des tokens
- Refactorisation de FormDocumentUploads pour clarifier les règles

### Configuration

- Correction des hosts de démo (ajout de root@)

## 1.2.1 (juillet 2024)

### Evolutions

- Mise à jour de la configuration des URL CAS pour permettre de l'étendre aux établissements du SaaS
- Mise à jour des textes liés au RGPD

## 1.2.0 (Q3 2024)

### Evolutions

- Déplacement des variables CSS personnalisables dans un fichier dédié
- Configuration pour le déploiement de l'instance démo (Apache)
- Lissage des locales pour les rendre plus neutres en vue des futurs déploiements

### Corrections de bugs

- Correction de l'affichage du statut de la charte Site Alsace
- Limite de caractères sur le nom des fichiers pouvant être soumis avec un projet

## 1.1.0 (Q2 2024)

### Fonctionnalités

- Possibilité de modifier les paragraphes de contenu du site par un MANAGER_GENERAL.

### Corrections de bugs

- Correction de la redirection automatique Logout > Login après expiration des tokens
- Placement du bouton "Revenir en haut" corrigé sur mobile.
- Statut de la charte Site Alsace corrigé dans l'interface de gestion des chartes.

### Autres changements

- Changement du terme "Validé, en attente de commission" par "En attente d'attribution".
- Changement du type de validation de la charte Site Alsace.

## 1.0.0 (16 Novembre 2023)

- Stabilisation initiale de l'application.
