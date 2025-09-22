// Import the functions you need from the SDKs you need
import { initializeApp, getApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAnalytics, isSupported } from "firebase/analytics";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC0NHsCMpSh39WN1LUcU1EDo4jOOhl_TZ0",
  authDomain: "datamag-73c49.firebaseapp.com",
  databaseURL: "https://datamag-73c49-default-rtdb.firebaseio.com",
  projectId: "datamag-73c49",
  storageBucket: "datamag-73c49.firebasestorage.app",
  messagingSenderId: "681068504543",
  appId: "1:681068504543:web:043c1a83b6f8ef3255506a",
  measurementId: "G-P5RHXT6L8H"
};

// Initialize Firebase
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);

const analytics = isSupported().then(yes => yes ? getAnalytics(app) : null);

export { app, db, analytics };
