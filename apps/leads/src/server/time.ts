/**
 * Heure de la requête en cours (ms). Un Server Component est rendu une seule fois par requête :
 * la valeur est donc stable pendant le rendu, contrairement à un composant client.
 */
export function requestTime(): number {
  return Date.now();
}
