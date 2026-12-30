// Sign-in and saved data through Firebase. Loaded only when fb.json holds a project config.
const V='https://www.gstatic.com/firebasejs/13.5.1/firebase-';
export async function start(cfg,providers){
  const [A,U,F]=await Promise.all([import(V+'app.js'),import(V+'auth.js'),import(V+'firestore-lite.js')]);
  const app=A.initializeApp(cfg),auth=U.getAuth(app),db=F.getFirestore(app);
  await auth.authStateReady();
  const make={google:()=>new U.GoogleAuthProvider,facebook:()=>new U.FacebookAuthProvider,apple:()=>new U.OAuthProvider('apple.com')};
  const kind=u=>({'google.com':'google','facebook.com':'facebook','apple.com':'apple'})[u.providerData[0]?.providerId]||'google';
  const user=()=>{const u=auth.currentUser;return u?{id:u.uid,name:u.displayName||u.providerData[0]?.displayName||'Noor Huda',provider:kind(u),email:u.email||'',photo:u.photoURL||''}:null};
  const ref=()=>F.doc(db,'saves',auth.currentUser.uid),R=(status,o={})=>({ok:status<300,status,json:async()=>o});
  const api={
    me:async()=>R(200,{user:user(),providers}),
    get:async()=>{const d=await F.getDoc(ref());return R(200,d.exists()?{v:d.data().v,data:JSON.parse(d.data().body)}:{v:0,data:null})},
    data:async b=>{const r=ref();return F.runTransaction(db,async t=>{const d=await t.get(r),v=d.exists()?d.data().v:0;if(v!==b.v&&(v||b.v===0))return R(409);t.set(r,{v:v+1,body:JSON.stringify(b.data)});return R(200,{v:v+1})})},
    logout:async()=>{await U.signOut(auth);return R(200)},
    delete:async()=>{const u=auth.currentUser;if(Date.now()-Date.parse(u.metadata.lastSignInTime)>24e4)await U.reauthenticateWithPopup(u,make[kind(u)]());await F.deleteDoc(ref());await U.deleteUser(u);return R(200)}
  };
  return {
    call:async(p,b)=>p!='me'&&!auth.currentUser?R(401):api[p](b),
    login:async p=>{try{await U.signInWithPopup(auth,make[p]());return 'ok'}catch(e){return /popup-closed|cancelled|user-cancel/.test(e.code)?'cancel':e.code=='auth/account-exists-with-different-credential'?'other':e.code=='auth/popup-blocked'?'popup':'fail'}}
  };
}
