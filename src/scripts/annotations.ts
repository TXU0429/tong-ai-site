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
	function renderAuth(): void {
		if (!authEl) return;
		if (user) {
			const name = (user.email || '').split('@')[0] || '已登录';
			authEl.innerHTML = `
				<div class="annotations-user">
					<span>已登录：${escapeHtml(name)}</span>
					<button type="button" id="annotations-logout" class="annotations-link">退出</button>
				</div>`;
			document.getElementById('annotations-logout')?.addEventListener('click', onLogout);
		} else {
			authEl.innerHTML = `
				<div class="annotations-auth-tabs">
					<button type="button" data-mode="login" class="${authMode === 'login' ? 'active' : ''}">登录</button>
					<button type="button" data-mode="signup" class="${authMode === 'signup' ? 'active' : ''}">注册</button>
				</div>
				<form id="annotations-auth-form" class="annotations-auth-form">
					<input id="annotations-email" type="email" placeholder="邮箱" autocomplete="email" required />
					<input id="annotations-password" type="password" placeholder="密码（至少 6 位）" autocomplete="current-password" required />
					<button type="submit" class="annotations-btn">${authMode === 'login' ? '登录' : '注册并登录'}</button>
					<p class="annotations-hint" id="annotations-auth-error"></p>
				</form>`;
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
		const email = (document.getElementById('annotations-email') as HTMLInputElement).value.trim();
		const password = (document.getElementById('annotations-password') as HTMLInputElement).value;
		const errEl = document.getElementById('annotations-auth-error');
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

	async function onLogout(): Promise<void> {
		await supabase.auth.signOut();
	}

	// ---------- 提交 / 删除 ----------
	async function onSubmit(): Promise<void> {
		if (!user || !pending) return;
		const textarea = document.getElementById('annotations-body') as HTMLTextAreaElement | null;
		const body = textarea?.value.trim();
		if (!body) return;
		const authorName = (user.email || '').split('@')[0] || '匿名';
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
