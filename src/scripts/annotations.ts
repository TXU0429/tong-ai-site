import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../consts';

interface AnnotationRow {
	id: string;
	page_path: string;
	quote: string;
	prefix: string | null;
	suffix: string | null;
	body: string;
	user_id: string;
	author_name: string | null;
	created_at: string;
}

interface Options {
	contentSelector: string;
}

interface PendingSelection {
	quote: string;
	prefix: string;
	suffix: string;
}

export function initAnnotations(opts: Options): void {
	// 未配置 Supabase 时直接退出，不影响站点其它功能。
	if (
		!SUPABASE_URL ||
		!SUPABASE_ANON_KEY ||
		SUPABASE_URL.startsWith('__') ||
		SUPABASE_ANON_KEY.startsWith('__')
	) {
		return;
	}

	const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
	const pagePath = location.pathname.replace(/\/$/, '') || '/';
	const contentElement = document.querySelector<HTMLElement>(opts.contentSelector);
	if (!contentElement) return;
	const content: HTMLElement = contentElement;

	const panel = document.getElementById('annotations-panel');
	const toggle = document.getElementById('annotations-toggle');
	const closeBtn = document.getElementById('annotations-close');
	const authEl = document.getElementById('annotations-auth');
	const composerEl = document.getElementById('annotations-composer');
	const listEl = document.getElementById('annotations-list');
	const tooltip = document.getElementById('annotation-tooltip');
	const tooltipBtn = document.getElementById('annotation-add');

	let user: User | null = null;
	let pending: PendingSelection | null = null;
	let annotations: AnnotationRow[] = [];
	let authMode: 'login' | 'signup' = 'login';

	function escapeHtml(s: string): string {
		return s.replace(
			/[&<>"']/g,
			(c) =>
				({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
					c
				] as string,
		);
	}

	// ---------- 高亮（定位 + 划线） ----------
	function wrapRange(range: Range, id: string): void {
		const mark = document.createElement('mark');
		mark.className = 'annotation-highlight';
		mark.dataset.id = id;
		mark.title = '点击查看留言';
		try {
			range.surroundContents(mark);
		} catch {
			const frag = range.extractContents();
			mark.appendChild(frag);
			range.insertNode(mark);
		}
	}

	function findRange(root: HTMLElement, a: AnnotationRow): Range | null {
		const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
		const nodes: Text[] = [];
		let n: Node | null;
		while ((n = walker.nextNode())) {
			const t = n as Text;
			if (t.nodeValue && t.nodeValue.length) nodes.push(t);
		}
		if (!nodes.length) return null;

		const full = nodes.map((t) => t.nodeValue as string).join('');
		const quote = a.quote;
		let idx = full.indexOf(quote);
		if (idx === -1 && a.prefix) {
			const p = full.indexOf(a.prefix + quote);
			if (p !== -1) idx = p + a.prefix.length;
		}
		if (idx === -1 && a.suffix) {
			const s = full.indexOf(quote + a.suffix);
			if (s !== -1) idx = s;
		}
		if (idx === -1) return null;

		const end = idx + quote.length;
		let startNode: Text | null = null;
		let startOffset = 0;
		let endNode: Text | null = null;
		let endOffset = 0;
		let pos = 0;
		for (const t of nodes) {
			const len = (t.nodeValue as string).length;
			if (startNode === null && pos + len > idx) {
				startNode = t;
				startOffset = idx - pos;
			}
			if (pos + len >= end) {
				endNode = t;
				endOffset = end - pos;
				break;
			}
			pos += len;
		}
		if (!startNode || !endNode) return null;

		const range = document.createRange();
		range.setStart(startNode, startOffset);
		range.setEnd(endNode, endOffset);
		return range;
	}

	function renderHighlights(): void {
		for (const a of annotations) {
			if (document.querySelector(`mark.annotation-highlight[data-id="${a.id}"]`)) continue;
			const range = findRange(content, a);
			if (range) wrapRange(range, a.id);
		}
	}

	// ---------- 面板渲染 ----------
	function displayName(u: User): string {
		const meta = (u.user_metadata || {}) as Record<string, unknown>;
		const n = meta.user_name ?? meta.full_name ?? meta.preferred_username ?? meta.name;
		if (typeof n === 'string' && n.trim()) return n.trim();
		return (u.email || '').split('@')[0] || '已登录';
	}

	function renderAuth(): void {
		if (!authEl) return;
		if (user) {
			authEl.innerHTML = `
				<div class="annotations-user">
					<span>已登录：${escapeHtml(displayName(user))}</span>
					<button type="button" id="annotations-logout" class="annotations-link">退出</button>
				</div>`;
			document.getElementById('annotations-logout')?.addEventListener('click', onLogout);
		} else {
			authEl.innerHTML = `
				<button type="button" id="annotations-github-login" class="annotations-btn annotations-github">
					<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>
					用 GitHub 登录
				</button>
				<div class="annotations-divider"><span>或</span></div>
				<div class="annotations-auth-tabs">
					<button type="button" data-mode="login" class="${authMode === 'login' ? 'active' : ''}">邮箱登录</button>
					<button type="button" data-mode="signup" class="${authMode === 'signup' ? 'active' : ''}">邮箱注册</button>
				</div>
				<form id="annotations-auth-form" class="annotations-auth-form">
					<input id="annotations-email" type="email" placeholder="邮箱" autocomplete="email" required />
					<input id="annotations-password" type="password" placeholder="密码（至少 6 位）" autocomplete="current-password" required />
					<button type="submit" class="annotations-btn">${authMode === 'login' ? '登录' : '注册'}</button>
					<p class="annotations-hint" id="annotations-auth-error"></p>
				</form>`;
			document.getElementById('annotations-github-login')?.addEventListener('click', onGitHubLogin);
			document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((b) =>
				b.addEventListener('click', () => {
					authMode = b.dataset.mode === 'signup' ? 'signup' : 'login';
					renderAuth();
				}),
			);
			document.getElementById('annotations-auth-form')?.addEventListener('submit', onAuthSubmit);
		}
	}

	function renderComposer(): void {
		if (!composerEl) return;
		if (!user) {
			composerEl.innerHTML = '<p class="annotations-hint">登录后即可给文字留言。</p>';
			return;
		}
		if (!pending) {
			composerEl.innerHTML = '<p class="annotations-hint">选中正文里的一段文字，点「划线留言」。</p>';
			return;
		}
		composerEl.innerHTML = `
			<div class="annotations-quote">「${escapeHtml(pending.quote)}」</div>
			<textarea id="annotations-body" rows="3" placeholder="写下你的留言…"></textarea>
			<div class="annotations-composer-actions">
				<button type="button" id="annotations-cancel" class="annotations-link">取消</button>
				<button type="button" id="annotations-submit" class="annotations-btn">发布</button>
			</div>`;
		document.getElementById('annotations-cancel')?.addEventListener('click', () => {
			pending = null;
			renderComposer();
		});
		document.getElementById('annotations-submit')?.addEventListener('click', onSubmit);
	}

	function renderList(): void {
		if (!listEl) return;
		if (!annotations.length) {
			listEl.innerHTML = '<p class="annotations-hint">本页还没有留言，来写下第一条吧。</p>';
			return;
		}
		listEl.innerHTML = annotations
			.map((a) => {
				const name = a.author_name || '匿名';
				const time = new Date(a.created_at).toLocaleString('zh-CN');
				const own = user && a.user_id === user.id;
				return `
					<div class="annotations-item" data-id="${a.id}">
						<div class="annotations-item-quote">「${escapeHtml(a.quote)}」</div>
						<div class="annotations-item-body">${escapeHtml(a.body)}</div>
						<div class="annotations-item-meta">
							<span>${escapeHtml(name)} · ${time}</span>
							${own ? `<button type="button" class="annotations-link annotations-delete" data-id="${a.id}">删除</button>` : ''}
						</div>
					</div>`;
			})
			.join('');
		document.querySelectorAll<HTMLButtonElement>('.annotations-delete').forEach((b) =>
			b.addEventListener('click', () => onDelete(b.dataset.id || '')),
		);
	}

	// ---------- 数据 ----------
	async function loadAnnotations(): Promise<void> {
		const { data, error } = await supabase
			.from('annotations')
			.select('*')
			.eq('page_path', pagePath)
			.order('created_at', { ascending: true });
		if (error) {
			console.error('加载留言失败:', error.message);
			return;
		}
		annotations = (data || []) as AnnotationRow[];
		renderList();
		renderHighlights();
	}

	// ---------- 登录 ----------
	async function onAuthSubmit(e: Event): Promise<void> {
		e.preventDefault();
		const emailEl = document.getElementById('annotations-email') as HTMLInputElement | null;
		const passwordEl = document.getElementById('annotations-password') as HTMLInputElement | null;
		const errEl = document.getElementById('annotations-auth-error');
		const email = emailEl?.value.trim() || '';
		const password = passwordEl?.value || '';
		if (!email || password.length < 6) {
			if (errEl) errEl.textContent = '请填写邮箱，密码至少 6 位。';
			return;
		}
		const result =
			authMode === 'login'
				? await supabase.auth.signInWithPassword({ email, password })
				: await supabase.auth.signUp({ email, password });
		if (result.error) {
			if (errEl) errEl.textContent = result.error.message;
			return;
		}
		// signUp 在关闭邮箱确认时直接返回 session；否则提示查收邮件。
		if (!result.data.session) {
			if (errEl) errEl.textContent = '注册成功，请查收确认邮件后再登录。';
			return;
		}
	}

	// ---------- GitHub OAuth 登录 ----------
	async function onGitHubLogin(): Promise<void> {
		const { error } = await supabase.auth.signInWithOAuth({
			provider: 'github',
			options: { redirectTo: window.location.href },
		});
		if (error) {
			console.error('GitHub 登录失败:', error.message);
		}
	}

	async function onLogout(): Promise<void> {
		await supabase.auth.signOut();
	}

	// ---------- 提交 / 删除 ----------
	async function onSubmit(): Promise<void> {
		if (!user || !pending) return;
		const textarea = document.getElementById('annotations-body') as HTMLTextAreaElement | null;
		const body = textarea?.value.trim();
		if (!body) return;
		const authorName = displayName(user);
		const { error } = await supabase.from('annotations').insert({
			page_path: pagePath,
			quote: pending.quote,
			prefix: pending.prefix,
			suffix: pending.suffix,
			body,
			user_id: user.id,
			author_name: authorName,
		});
		if (error) {
			console.error('发布留言失败:', error.message);
			return;
		}
		pending = null;
		await loadAnnotations();
		renderComposer();
	}

	async function onDelete(id: string): Promise<void> {
		if (!id) return;
		await supabase.from('annotations').delete().eq('id', id);
		await loadAnnotations();
	}

	// ---------- 选中文字 ----------
	function hideTooltip(): void {
		if (tooltip) tooltip.hidden = true;
	}

	function showTooltip(rect: DOMRect): void {
		if (!tooltip) return;
		tooltip.hidden = false;
		const left = Math.min(Math.max(rect.left, 8), window.innerWidth - 120);
		const top = rect.bottom + 8;
		tooltip.style.left = `${left}px`;
		tooltip.style.top = `${top}px`;
	}

	function contextAround(range: Range, before: number, after: number): { prefix: string; suffix: string } {
		const root = content;
		const pre = document.createRange();
		pre.selectNodeContents(root);
		pre.setEnd(range.startContainer, range.startOffset);
		const prefix = pre.toString().slice(-before);
		const post = document.createRange();
		post.selectNodeContents(root);
		post.setStart(range.endContainer, range.endOffset);
		const suffix = post.toString().slice(0, after);
		return { prefix, suffix };
	}

	function onMouseUp(): void {
		window.setTimeout(() => {
			const sel = window.getSelection();
			if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
				hideTooltip();
				return;
			}
			const range = sel.getRangeAt(0);
			const text = sel.toString().replace(/\s+/g, ' ').trim();
			if (text.length < 2 || text.length > 500) {
				hideTooltip();
				return;
			}
			if (!content.contains(range.commonAncestorContainer)) {
				hideTooltip();
				return;
			}
			const ctx = contextAround(range, 30, 30);
			pending = { quote: text, prefix: ctx.prefix, suffix: ctx.suffix };
			showTooltip(range.getBoundingClientRect());
		}, 0);
	}

	function onTooltipAdd(): void {
		if (!pending) return;
		hideTooltip();
		openPanel();
		if (!user) {
			renderAuth();
			renderComposer();
			return;
		}
		renderComposer();
		const ta = document.getElementById('annotations-body') as HTMLTextAreaElement | null;
		ta?.focus();
	}

	// ---------- 面板开关 ----------
	function openPanel(): void {
		panel?.classList.add('open');
	}
	function closePanel(): void {
		panel?.classList.remove('open');
	}

	// ---------- 高亮点击 ----------
	function onHighlightClick(e: MouseEvent): void {
		const target = e.target as HTMLElement;
		const mark = target.closest<HTMLElement>('mark.annotation-highlight');
		if (!mark?.dataset.id) return;
		const id = mark.dataset.id;
		openPanel();
		const item = document.querySelector(`.annotations-item[data-id="${id}"]`);
		item?.scrollIntoView({ behavior: 'smooth', block: 'center' });
		item?.classList.add('flash');
		window.setTimeout(() => item?.classList.remove('flash'), 1500);
	}

	// ---------- 初始化 ----------
	toggle?.addEventListener('click', () => {
		if (panel?.classList.contains('open')) closePanel();
		else openPanel();
	});
	closeBtn?.addEventListener('click', closePanel);
	tooltipBtn?.addEventListener('click', onTooltipAdd);
	document.addEventListener('mouseup', onMouseUp);
	document.addEventListener('scroll', hideTooltip, true);
	document.addEventListener('click', onHighlightClick);

	supabase.auth.onAuthStateChange((_event, session) => {
		user = session?.user ?? null;
		renderAuth();
		renderComposer();
		renderList();
	});

	supabase.auth.getSession().then(({ data }) => {
		user = data.session?.user ?? null;
		renderAuth();
		renderComposer();
		renderList();
	});

	loadAnnotations();
}
