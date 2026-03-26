const admin = require('firebase-admin');
const path = require('path');

let credential;
try {
  let serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!serviceAccount) throw new Error('Missing FIREBASE_SERVICE_ACCOUNT_JSON');

  if (serviceAccount.trim().startsWith('{')) {
    serviceAccount = JSON.parse(serviceAccount);
    credential = admin.credential.cert(serviceAccount);
  } else {
    const serviceAccountPath = path.resolve(__dirname, '../../', serviceAccount);
    credential = admin.credential.cert(require(serviceAccountPath));
  }

  admin.initializeApp({
    credential: credential,
  });

  console.log('[Firebase] Admin SDK initialized successfully');
} catch (error) {
  console.error('[Firebase] Initialization Error:', error.message);
}

module.exports = admin;
