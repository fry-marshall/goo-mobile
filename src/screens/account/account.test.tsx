describe('10. My account — AccountScreen', () => {
  it.todo('shows the initial, the first name (or company name) and the number');
  it.todo('shows "Mes gains" only when has_vehicles');
  it.todo(
    'shows the orange card "Ajoutez votre pièce d\'identité" (or "Ajoutez votre registre de commerce") on top while it is not sent',
  );
  it.todo('shows "À ajouter", "Envoyée" or "Vérifiée" from the API');
  it.todo(
    'asks for confirmation, then signs out: clears the token, PIN and biometrics, calls POST /auth/logout with the push token and stops realtime',
  );
});
