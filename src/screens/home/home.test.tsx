describe('1. Opening and visitor home — HomeScreen', () => {
  it.todo(
    'when the location is refused, says "Voitures libres à Abidjan" without an error message, with "Voir les plus proches de moi" asking again',
  );
  it.todo('with a location, shows the number of free cars from the API (50 km) and the area');
  it.todo('shows a free cars count that matches the list (50 km radius)');
  it.todo(
    'for a visitor, shows the rounds Se connecter, Code de la route and Aide, without "Mettre ma voiture"',
  );
  it.todo(
    'never shows a visitor a button that needs an account, except "Se connecter" and "Demander" on a car page',
  );
  it.todo('"Aide" opens WhatsApp, or the browser when WhatsApp is not installed');
  it.todo(
    'signed in, the banner shows the most urgent thing: keys today > requests to answer > to pay > paid > in progress > request sent > free cars',
  );
  it.todo('shows "+ 2 autres locations · Voir" when there are other rentals');
  it.todo('the Locations round shows to pay + to answer, from the API (F5, D-021)');
  it.todo(
    'groups the rentals into "À faire", "À venir" and "Terminées", with photo, sentence, state and amount from the API',
  );
});
