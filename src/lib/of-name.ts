/** "de Koffi", but "d'Awa": the French elision before a vowel or a mute h. */
export function ofName(name: string): string {
  return /^[aeiouyhàâéèêëîïôöùûü]/i.test(name.trim()) ? `d'${name}` : `de ${name}`;
}
