// Type declarations for optional Firebase native modules
// These modules are dynamically imported and may not be installed
declare module '@react-native-firebase/app' {
  const firebase: any;
  export default firebase;
}

declare module '@react-native-firebase/auth' {
  const auth: any;
  export default auth;
}

declare module '@react-native-firebase/firestore' {
  const firestore: any;
  export default firestore;
}
