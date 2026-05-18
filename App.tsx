import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';

type Post = { id: string; user_id: string; content: string; created_at: string };

export default function App() {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [posts, setPosts] = useState<Post[]>([]);
  const [content, setContent] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setUserId(data.session?.user.id ?? null); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setUserId(s?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!ready) return;
    supabase.from('posts').select('*').order('created_at', { ascending: false }).then(({ data }) => setPosts((data as Post[]) ?? []));
    const channel = supabase.channel('posts-live').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, p => setPosts(prev => [p.new as Post, ...prev])).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [ready]);

  const login = async () => {
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
    setStatus(error ? error.message : 'Проверь почту и открой ссылку входа.');
  };

  const logout = async () => { await supabase.auth.signOut(); };

  const publish = async () => {
    if (!userId || !content.trim()) return;
    const { error } = await supabase.from('posts').insert({ user_id: userId, content: content.trim() });
    if (error) return setStatus(error.message);
    setContent('');
  };

  if (!ready) return <div className='app'><div className='main'>Загрузка...</div></div>;
  if (!userId) return (<div className='app' style={{ justifyContent: 'center', padding: 16 }}><div className='card'><div className='title'>Nyx</div><div className='small'>Открывается и на телефоне, и у другого человека по ссылке после деплоя.</div><input className='input' value={email} onChange={e => setEmail(e.target.value)} placeholder='email' style={{ marginTop: 12 }} /><button className='btn' onClick={login} style={{ width: '100%', marginTop: 12 }}>Войти по почте</button>{status && <div className='small' style={{ marginTop: 10 }}>{status}</div>}</div></div>);
  return (<div className='app'><div className='top'><div className='brand'>Nyx</div><button className='btn' onClick={logout}>Выйти</button></div><div className='main'><div className='card'><div className='title'>Новый пост</div><textarea className='textarea' value={content} onChange={e => setContent(e.target.value)} placeholder='Что нового?' /><button className='btn' onClick={publish} style={{ width: '100%', marginTop: 12 }}>Опубликовать</button>{status && <div className='small' style={{ marginTop: 10 }}>{status}</div>}</div><div className='stack'>{posts.map(p => <div key={p.id} className='card'>{p.content}</div>)}</div></div><div className='nav'><button className='active'>Feed</button></div></div>);
}
