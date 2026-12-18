const version='12.7.0';
const base='https://www.gstatic.com/firebasejs/'+version+'/';
export async function connect(config){
  const [appSdk,authSdk,fs]=await Promise.all([
    import(base+'firebase-app.js'), import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')
  ]);
  const app=appSdk.initializeApp(config);
  const auth=authSdk.initializeAuth(app,{persistence:authSdk.inMemoryPersistence});
  const db=fs.getFirestore(app);
  const record=uid=>fs.doc(db,'bdc_candidatas',uid), details=uid=>fs.doc(db,'bdc_detalhes',uid), history=uid=>fs.doc(db,'bdc_historicos',uid);
  const coreKeys=["personal", "endereco", "foto", "pecas", "maquinas", "perfil", "tempoFaixa", "tempoAnos", "consentDados", "consentContato"];
  const iso=t=>t?.toDate?.().toISOString()||'';
  async function role(){
    if(!auth.currentUser || auth.currentUser.isAnonymous) throw new Error('Acesso negado.');
    const s=await fs.getDocFromServer(fs.doc(db,'bdc_administradores',auth.currentUser.uid));
    if(!s.exists()||s.data().ativo!==true) throw new Error('Acesso negado.');
    return auth.currentUser;
  }
  return {
    async submit(form){
      if(auth.currentUser && !auth.currentUser.isAnonymous) throw new Error('Encerre a sessão administrativa.');
      const user=auth.currentUser || (await authSdk.signInAnonymously(auth)).user;
      const code='CUR-'+user.uid;
      const main={},extra={},hist={};for(const [k,v] of Object.entries(form)){(coreKeys.includes(k)?main:['empregos','referencias'].includes(k)?hist:extra)[k]=v;}
      const batch=fs.writeBatch(db);
      batch.set(record(user.uid),{...main,code,status:'Novo cadastro',favorito:false,anotacoes:[],avaliacao:{},createdAt:fs.serverTimestamp(),updatedAt:fs.serverTimestamp()});
      batch.set(details(user.uid),extra);batch.set(history(user.uid),hist);await batch.commit();
      await authSdk.signOut(auth).catch(()=>{});
      return code;
    },
    async login(email,password){
      if(auth.currentUser) await authSdk.signOut(auth);
      await authSdk.signInWithEmailAndPassword(auth,email,password);
      try{await role();}catch(e){await authSdk.signOut(auth);throw e;}
    },
    async logout(){await authSdk.signOut(auth);},
    email(){return auth.currentUser?.email||'';},
    async list(){
      await role();
      const snap=await fs.getDocsFromServer(fs.query(fs.collection(db,'bdc_candidatas'),fs.orderBy('createdAt','desc')));
      const other=await fs.getDocsFromServer(fs.collection(db,'bdc_detalhes'));const indexed=new Map(other.docs.map(d=>[d.id,d.data()]));
      const past=await fs.getDocsFromServer(fs.collection(db,'bdc_historicos'));const histories=new Map(past.docs.map(d=>[d.id,d.data()]));
      return snap.docs.map(doc=>({...indexed.get(doc.id),...histories.get(doc.id),...doc.data(),id:doc.id,createdAt:iso(doc.data().createdAt),updatedAt:iso(doc.data().updatedAt)}));
    },
    async update(c,patch){
      await role();
      await fs.updateDoc(record(c.id),{...patch,updatedAt:fs.serverTimestamp()});
      return {...patch,updatedAt:new Date().toISOString()};
    },
    async remove(c){await role();const batch=fs.writeBatch(db);batch.delete(record(c.id));batch.delete(details(c.id));batch.delete(history(c.id));await batch.commit();}
  };
}
