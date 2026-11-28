import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight, BookOpen, Check, ChevronDown, Compass, Feather,
  HeartHandshake, LockKeyhole, LogIn, LogOut, Menu, MessageCircle,
  Plus, Shield, Sparkles, Users, X,
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'

const starterPosts = [
  {
    id: 'welcome',
    title: 'A place for deliberate living',
    content: 'Welcome to the Order. This is a space for thoughtful conversation, steady progress, and mutual respect. Introduce yourself and tell us what brought you here.',
    author: 'The Founders',
    date: 'Community notice',
  },
  {
    id: 'principles',
    title: 'What does austere mean to you?',
    content: 'Austere is not about having less for its own sake. It can mean making room for what matters. Share a habit, practice, or principle that helps you stay focused.',
    author: 'Community team',
    date: 'Discussion',
  },
]

function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState(starterPosts)
  const [view, setView] = useState('home')
  const [authMode, setAuthMode] = useState('login')
  const [authOpen, setAuthOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [postTitle, setPostTitle] = useState('')
  const [postContent, setPostContent] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!supabase) return
    let alive = true
    supabase.auth.getSession().then(({ data }) => {
      if (alive) setSession(data.session)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })
    return () => {
      alive = false
      listener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!supabase || !session?.user) {
      setProfile(null)
      return
    }
    let alive = true
    async function loadMemberData() {
      const [{ data: member }, { data: communityPosts }, { data: members }] = await Promise.all([
        supabase.from('profiles').select('id, username, role').eq('id', session.user.id).maybeSingle(),
        supabase.from('posts').select('id, title, content, created_at, user_id').order('created_at', { ascending: false }).limit(30),
        supabase.from('profiles').select('id, username'),
      ])
      if (!alive) return
      setProfile(member)
      if (communityPosts) {
        const names = new Map((members || []).map((person) => [person.id, person.username]))
        setPosts(communityPosts.map((post) => ({
          ...post,
          author: names.get(post.user_id) || 'Member',
          date: new Date(post.created_at).toLocaleDateString(),
        })))
      }
    }
    loadMemberData()
    return () => { alive = false }
  }, [session])

  const isAdmin = profile?.role === 'admin'
  const memberName = profile?.username || session?.user?.email?.split('@')[0] || 'Member'
  const visiblePosts = useMemo(() => posts, [posts])

  async function handleAuth(event) {
    event.preventDefault()
    if (!supabase) {
      setNotice('Connect your Supabase project first. Follow the setup guide in README.md.')
      return
    }
    setBusy(true)
    setNotice('')
    try {
      if (authMode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { username: username.trim() } },
        })
        if (error) throw error
        setNotice('Account created. Check your email if confirmation is enabled, then sign in.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        setAuthOpen(false)
      }
    } catch (error) {
      setNotice(error.message || 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSignOut() {
    await supabase?.auth.signOut()
    setView('home')
    setNotice('You have signed out.')
  }

  async function handleCreatePost(event) {
    event.preventDefault()
    if (!supabase || !session) return
    setBusy(true)
    setNotice('')
    const { error } = await supabase.from('posts').insert({
      user_id: session.user.id,
      title: postTitle.trim(),
      content: postContent.trim(),
    })
    if (error) setNotice(error.message)
    else {
      setPostTitle('')
      setPostContent('')
      setNotice('Your post has been published.')
      const [{ data }, { data: members }] = await Promise.all([
        supabase.from('posts').select('id, title, content, created_at, user_id').order('created_at', { ascending: false }).limit(30),
        supabase.from('profiles').select('id, username'),
      ])
      if (data) {
        const names = new Map((members || []).map((person) => [person.id, person.username]))
        setPosts(data.map((post) => ({ ...post, author: names.get(post.user_id) || 'Member', date: new Date(post.created_at).toLocaleDateString() })))
      }
    }
    setBusy(false)
  }

  async function handleDeletePost(id) {
    if (!supabase || !isAdmin) return
    const { error } = await supabase.from('posts').delete().eq('id', id)
    if (error) setNotice(error.message)
    else {
      setPosts((current) => current.filter((post) => post.id !== id))
      setNotice('Post removed.')
    }
  }

  function navigate(nextView) {
    setView(nextView)
    setMobileOpen(false)
    setNotice('')
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={() => navigate('home')}>
          <span className="brand-mark"><Compass size={21} /></span>
          <span className="brand-name">THE HOLY ORDER <i>OF AUSTERE</i></span>
        </a>
        <button className="mobile-toggle icon-button" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu">
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav className={mobileOpen ? 'nav-links open' : 'nav-links'}>
          <button className={view === 'home' ? 'nav-link active' : 'nav-link'} onClick={() => navigate('home')}>The Commons</button>
          <button className={view === 'principles' ? 'nav-link active' : 'nav-link'} onClick={() => navigate('principles')}>Our principles</button>
          {session && <button className={view === 'dashboard' ? 'nav-link active' : 'nav-link'} onClick={() => navigate('dashboard')}>My space</button>}
          {isAdmin && <button className={view === 'admin' ? 'nav-link active' : 'nav-link'} onClick={() => navigate('admin')}>Admin</button>}
        </nav>
        <div className="header-actions">
          {session ? (
            <>
              <span className="member-chip"><span className="online-dot" />{memberName}</span>
              <button className="button button-outline button-small" onClick={handleSignOut}><LogOut size={15} /> Sign out</button>
            </>
          ) : (
            <button className="button button-primary button-small" onClick={() => { setAuthMode('login'); setAuthOpen(true) }}>Enter the Order <ArrowRight size={15} /></button>
          )}
        </div>
      </header>

      <main>
        {view === 'home' && (
          <>
            <section className="hero">
              <div className="hero-copy">
                <div className="eyebrow"><span /> A COMMUNITY OF INTENTION</div>
                <h1>Live with purpose.<br /><em>Stand together.</em></h1>
                <p className="hero-text">A considered space for people who value discipline, curiosity, and the quiet strength of a community built on shared principles.</p>
                <div className="hero-actions">
                  <button className="button button-primary" onClick={() => { setAuthMode('signup'); setAuthOpen(true) }}>Become a member <ArrowRight size={16} /></button>
                  <button className="text-button" onClick={() => navigate('principles')}>Discover our principles <ArrowRight size={15} /></button>
                </div>
                <div className="hero-note"><Shield size={15} /> Thoughtful conversation. Mutual respect. Shared growth.</div>
              </div>
              <div className="hero-art" aria-label="Abstract architectural illustration">
                <div className="art-glow" />
                <div className="art-ring ring-one" /><div className="art-ring ring-two" />
                <div className="art-core"><Compass size={76} strokeWidth={0.8} /></div>
                <div className="art-caption"><span>EST. IN PRINCIPLE</span><b>DISCIPLINE · FELLOWSHIP · PURPOSE</b></div>
              </div>
            </section>
            <section className="values-strip">
              <div><Feather /><span><b>Deliberate living</b><small>Choose what matters.</small></span></div>
              <div><HeartHandshake /><span><b>True fellowship</b><small>Grow alongside others.</small></span></div>
              <div><BookOpen /><span><b>Shared learning</b><small>Stay curious and humble.</small></span></div>
            </section>
            <section className="content-section">
              <div className="section-heading">
                <div><div className="eyebrow">FROM THE COMMONS</div><h2>Latest conversations</h2></div>
                {session && <button className="button button-outline" onClick={() => navigate('dashboard')}><Plus size={16} /> Write a post</button>}
              </div>
              {!isSupabaseConfigured && <div className="setup-banner"><Sparkles size={18} /><span><b>Your community is taking shape.</b> Connect Supabase to enable accounts, member posts, and the live community feed.</span></div>}
              <div className="post-grid">
                {visiblePosts.map((post) => <article className="post-card" key={post.id}>
                  <div className="post-meta"><span className="post-tag">COMMUNITY NOTE</span><span>{post.date}</span></div>
                  <h3>{post.title}</h3><p>{post.content}</p>
                  <div className="post-author"><span className="avatar">{(post.author || 'M').slice(0, 1).toUpperCase()}</span><span>{post.author}</span><MessageCircle size={15} /></div>
                </article>)}
              </div>
            </section>
          </>
        )}

        {view === 'principles' && (
          <section className="page-section narrow">
            <div className="eyebrow">WHAT GUIDES US</div><h1 className="page-title">Principles before <em>prestige.</em></h1>
            <p className="lead">The Order is a community, not a hierarchy of worth. We aim to make a little more room for clarity, character, and meaningful connection.</p>
            <div className="principle-list">
              <div><span>01</span><section><h3>Discipline with compassion</h3><p>Consistency matters, but people matter more. We encourage one another without shame or coercion.</p></section></div>
              <div><span>02</span><section><h3>Curiosity without ego</h3><p>Ask honest questions, share what you learn, and make space for perspectives beyond your own.</p></section></div>
              <div><span>03</span><section><h3>Fellowship through respect</h3><p>Disagreement is welcome. Harassment, intimidation, and demeaning treatment are not.</p></section></div>
            </div>
          </section>
        )}

        {view === 'dashboard' && (
          <section className="page-section">
            <div className="eyebrow">MEMBER AREA</div><h1 className="page-title">Your space, <em>{memberName}.</em></h1>
            <p className="lead">Share a thought with the community or catch up on recent conversations.</p>
            <div className="dashboard-grid">
              <form className="panel compose-panel" onSubmit={handleCreatePost}>
                <h2><Plus size={19} /> Start a conversation</h2>
                <label>Post title<input value={postTitle} onChange={(e) => setPostTitle(e.target.value)} maxLength={100} required placeholder="What is on your mind?" /></label>
                <label>Your message<textarea value={postContent} onChange={(e) => setPostContent(e.target.value)} maxLength={5000} required rows={5} placeholder="Share something thoughtful..." /></label>
                <button className="button button-primary" disabled={busy || !isSupabaseConfigured}>Publish to the Commons <ArrowRight size={16} /></button>
              </form>
              <aside className="panel member-panel"><div className="member-avatar">{memberName.slice(0, 1).toUpperCase()}</div><h2>{memberName}</h2><p>{session?.user?.email}</p><span className="role-pill">{isAdmin ? 'Administrator' : 'Community member'}</span><div className="member-divider" /><p className="member-hint">A good community is built one considered contribution at a time.</p></aside>
            </div>
          </section>
        )}

        {view === 'admin' && (
          <section className="page-section">
            <div className="eyebrow">STEWARD CONSOLE</div><h1 className="page-title">Community <em>administration.</em></h1>
            {!isAdmin ? <div className="setup-banner"><LockKeyhole size={18} /> Administrator access is required.</div> : <>
              <p className="lead">Review the public conversation and remove posts that violate the community guidelines.</p>
              <div className="admin-stats"><div className="panel"><Users /><span>Community posts</span><b>{posts.length}</b></div><div className="panel"><Shield /><span>Your access</span><b>Administrator</b></div></div>
              <div className="panel admin-list"><h2>Recent posts</h2>{posts.map((post) => <div className="admin-row" key={post.id}><div><b>{post.title}</b><small>By {post.author} · {post.date}</small></div><button className="button button-danger button-small" onClick={() => handleDeletePost(post.id)}>Remove</button></div>)}</div>
            </>}
          </section>
        )}
      </main>

      <footer className="footer"><a className="brand footer-brand" href="#" onClick={() => navigate('home')}><span className="brand-mark"><Compass size={18} /></span><span className="brand-name">THE HOLY ORDER <i>OF AUSTERE</i></span></a><span>Built on intention. Sustained by fellowship.</span><span>© {new Date().getFullYear()} The Holy Order of Austere</span></footer>

      {notice && <div className="toast" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss"><X size={15} /></button></div>}

      {authOpen && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setAuthOpen(false) }}>
        <section className="auth-modal">
          <button className="modal-close icon-button" onClick={() => setAuthOpen(false)} aria-label="Close"><X /></button>
          <div className="modal-symbol"><Compass size={27} /></div><div className="eyebrow">YOUR PLACE IN THE COMMONS</div>
          <h2>{authMode === 'signup' ? 'Join the community.' : 'Welcome back.'}</h2><p>{authMode === 'signup' ? 'Create an account and take part in the conversation.' : 'Sign in to continue your journey with the Order.'}</p>
          <form onSubmit={handleAuth}>
            {authMode === 'signup' && <label>Display name<input value={username} onChange={(e) => setUsername(e.target.value)} required minLength={2} maxLength={30} placeholder="How should we address you?" /></label>}
            <label>Email address<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" /></label>
            <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} placeholder="At least 8 characters" /></label>
            <button className="button button-primary full-button" disabled={busy || !isSupabaseConfigured}>{busy ? 'Please wait…' : authMode === 'signup' ? 'Create account' : 'Sign in'} <ArrowRight size={16} /></button>
          </form>
          {!isSupabaseConfigured && <p className="form-note">Authentication becomes available after Supabase is connected.</p>}
          <div className="auth-switch">{authMode === 'signup' ? 'Already a member?' : 'New to the community?'} <button onClick={() => setAuthMode(authMode === 'signup' ? 'login' : 'signup')}>{authMode === 'signup' ? 'Sign in' : 'Create an account'}</button></div>
        </section>
      </div>}
    </div>
  )
}

export default App
