// État réactif du son : les composants qui lisent `son.actif` se mettent à jour seuls.
export const etat = $state({ actif: false });
