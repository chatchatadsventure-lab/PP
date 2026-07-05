// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyB4TmbzzJJQPFOhQsnZbVtp3-PTdiubS9w",
  authDomain: "notification-se-cf8e6.firebaseapp.com",
  projectId: "notification-se-cf8e6",
  storageBucket: "notification-se-cf8e6.firebasestorage.app",
  messagingSenderId: "328436045477",
  appId: "1:328436045477:web:e180f1d2ebd587f7ee1f4c",
  measurementId: "G-TZL9TTEEFH"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

