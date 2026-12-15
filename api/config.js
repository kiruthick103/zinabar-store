import { isFirebaseConfigured, isAdminEmailConfigured, isPasswordConfigured } from "../lib/auth.js";

export async function GET() {
  const firebase = isFirebaseConfigured()
    ? {
        apiKey: process.env.FIREBASE_API_KEY,
        authDomain: process.env.FIREBASE_AUTH_DOMAIN || `${process.env.FIREBASE_PROJECT_ID}.firebaseapp.com`,
        projectId: process.env.FIREBASE_PROJECT_ID,
        appId: process.env.FIREBASE_APP_ID || ""
      }
    : null;

  return Response.json(
    {
      firebase,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID || "rzp_test_XXXXXXXXXXXX",
      adminGoogleEnabled: Boolean(firebase && isAdminEmailConfigured()),
      adminPasswordEnabled: isPasswordConfigured()
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}