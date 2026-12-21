#!/usr/bin/env python3
"""Convert the WordPress/Elementor export in test/ into static content for the React app.

Inputs : test/extracted/*.json (produced from the SQL dump) and test/public_html (uploads, theme assets)
Outputs: public/content/*.html, public/wp-content/uploads/**, public/vendor/litho/**, src/data/site.json
"""
import html
import json
import os
import re
import shutil
import urllib.parse
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'test')
EXTRACTED = os.path.join(SRC, 'extracted')
WP = os.path.join(SRC, 'public_html')
PUBLIC = os.path.join(ROOT, 'public')
CONTENT_DIR = os.path.join(PUBLIC, 'content')
DATA_FILE = os.path.join(ROOT, 'src', 'data', 'site.json')

HOME_ID = 81214
HEADER_ID = 6923
FOOTER_ID = 77797
MENU_TERM_ID = 109
EXTRA_PAGE_IDS = {3, 23, 105}
MIN_REAL_PAGE_ID = 77000
PLACEHOLDER_PAGE_IDS = {80703, 80704, 80705, 80706, 80707, 31662, 31663, 31664, 31665}
SITE_HOST_RE = r'https?://(?:www\.)?devasunlimited\.com'


def load(name):
    with open(os.path.join(EXTRACTED, name), encoding='utf-8') as f:
        return json.load(f)


posts = load('posts.json')
by_id = {p['ID']: p for p in posts}
meta = {}
for m in load('postmeta_all.json'):
    meta.setdefault(m['post_id'], {})[m['meta_key']] = m['meta_value']
term_rels = load('term_relationships.json')
options = load('options.json')


def esc(s):
    return html.escape(str(s or ''), quote=True)


# ---------------------------------------------------------------- CSS helpers

def dim(v):
    if isinstance(v, dict):
        size = v.get('size')
        if size in (None, ''):
            return None
        return f"{size}{v.get('unit') or 'px'}"
    if v in (None, ''):
        return None
    return f'{v}px' if isinstance(v, (int, float)) else str(v)


def box(v):
    if not isinstance(v, dict):
        return None
    unit = v.get('unit') or 'px'
    parts = [v.get(k) for k in ('top', 'right', 'bottom', 'left')]
    if all(p in (None, '') for p in parts):
        return None
    return ' '.join(f"{p or 0}{unit}" if str(p or 0) != '0' else '0' for p in parts)


def typography(s, prefix='typography_'):
    css = {}
    fam = s.get(prefix + 'font_family')
    if fam:
        css['font-family'] = f"'{fam}', sans-serif"
    for key, prop in (('font_size', 'font-size'), ('line_height', 'line-height'), ('letter_spacing', 'letter-spacing')):
        d = dim(s.get(prefix + key))
        if d:
            css[prop] = d
    for key, prop in (('font_weight', 'font-weight'), ('text_transform', 'text-transform'), ('font_style', 'font-style')):
        if s.get(prefix + key):
            css[prop] = s[prefix + key]
    return css


def responsive_typography(s, prefix='typography_'):
    out = {}
    for dev in ('tablet', 'mobile'):
        css = {}
        for key, prop in (('font_size', 'font-size'), ('line_height', 'line-height'), ('letter_spacing', 'letter-spacing')):
            d = dim(s.get(f'{prefix}{key}_{dev}'))
            if d:
                css[prop] = d
        if css:
            out[dev] = css
    return out


def background(s, prefix='background_'):
    css = {}
    kind = s.get(prefix + 'background')
    if kind == 'classic':
        if s.get(prefix + 'color'):
            css['background-color'] = s[prefix + 'color']
        img = s.get(prefix + 'image')
        if isinstance(img, dict) and img.get('url'):
            css['background-image'] = f"url('{img['url']}')"
            css['background-size'] = s.get(prefix + 'size') or 'cover'
            css['background-position'] = s.get(prefix + 'position') or 'center center'
            css['background-repeat'] = s.get(prefix + 'repeat') or 'no-repeat'
    elif kind == 'gradient':
        a = s.get(prefix + 'color') or 'transparent'
        b = s.get(prefix + 'color_b') or 'transparent'
        angle = dim(s.get(prefix + 'gradient_angle')) or '180deg'
        css['background-image'] = f'linear-gradient({angle}, {a}, {b})'
    return css


def style_attr(css):
    return '; '.join(f'{k}: {v}' for k, v in css.items() if v not in (None, ''))


class Page:
    """Collects element-scoped CSS rules while rendering one document."""

    def __init__(self):
        self.rules = []

    def add(self, el_id, css, media=None, sub=''):
        if not css:
            return
        rule = f'.el-{el_id}{sub}{{{style_attr(css)}}}'
        self.rules.append((media, rule))

    def add_responsive(self, el_id, s, mapping, sub=''):
        """mapping: setting base name -> (css prop, converter)."""
        for dev, media in (('tablet', '(max-width: 1024px)'), ('mobile', '(max-width: 767px)')):
            css = {}
            for key, (prop, conv) in mapping.items():
                v = conv(s.get(f'{key}_{dev}'))
                if v:
                    css[prop] = v
            self.add(el_id, css, media, sub)

    def css(self):
        base = [r for m, r in self.rules if not m]
        out = ''.join(base)
        for media in ('(max-width: 1024px)', '(max-width: 767px)'):
            rules = [r for m, r in self.rules if m == media]
            if rules:
                out += f'@media {media}{{{"".join(rules)}}}'
        return out


# ---------------------------------------------------------------- widgets

def link_href(link):
    if isinstance(link, dict):
        return link.get('url') or ''
    return link or ''


def link_attrs(link):
    href = link_href(link)
    if not href:
        return ''
    attrs = f' href="{esc(href)}"'
    if isinstance(link, dict) and link.get('is_external'):
        attrs += ' target="_blank" rel="noopener"'
    return attrs


def icon_html(icon):
    if isinstance(icon, dict):
        value = icon.get('value')
        if isinstance(value, dict) and value.get('url'):
            return f'<img class="el-icon-img" src="{esc(value["url"])}" alt="">'
        if isinstance(value, str) and value:
            return f'<i class="{esc(value)}" aria-hidden="true"></i>'
    return ''


def heading_tag(size, default='h2'):
    return size if size in ('h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'span', 'p') else default


def w_html(s, el, pg):
    return s.get('html', '')


def w_text_editor(s, el, pg):
    css = typography(s)
    if s.get('text_color'):
        css['color'] = s['text_color']
    if s.get('align'):
        css['text-align'] = s['align']
    pg.add(el['id'], css)
    for dev, c in responsive_typography(s).items():
        pg.add(el['id'], c, '(max-width: 1024px)' if dev == 'tablet' else '(max-width: 767px)')
    return f'<div class="el-text">{s.get("editor", "")}</div>'


def w_heading(s, el, pg):
    tag = heading_tag(s.get('header_size'))
    css = typography(s)
    if s.get('title_color'):
        css['color'] = s['title_color']
    if s.get('align'):
        css['text-align'] = s['align']
    pg.add(el['id'], css, sub=' .el-heading-title')
    for dev, c in responsive_typography(s).items():
        pg.add(el['id'], c, '(max-width: 1024px)' if dev == 'tablet' else '(max-width: 767px)', ' .el-heading-title')
    title = s.get('title', '')
    if link_href(s.get('link')):
        title = f'<a{link_attrs(s.get("link"))}>{title}</a>'
    return f'<{tag} class="el-heading-title">{title}</{tag}>'


def w_litho_heading(s, el, pg):
    tag = heading_tag(s.get('litho_header_size'))
    css = typography(s, 'litho_typography_')
    color = s.get('litho_title_color_color')
    if color:
        css['color'] = color
    if s.get('litho_heading_align') or s.get('align'):
        css['text-align'] = s.get('litho_heading_align') or s.get('align')
    pg.add(el['id'], css, sub=' .el-heading-title')
    sec = s.get('litho_secondary_title')
    sec_css = typography(s, 'litho_secondary_typography_')
    if s.get('litho_secondary_title_color_color'):
        sec_css['color'] = s['litho_secondary_title_color_color']
    pg.add(el['id'], sec_css, sub=' .el-heading-secondary')
    inner = s.get('litho_title', '')
    if sec:
        inner += f' <span class="el-heading-secondary">{sec}</span>'
    return f'<{tag} class="el-heading-title">{inner}</{tag}>'


def button_markup(el, pg, s, text, link, prefix=''):
    css = typography(s, prefix + 'typography_')
    bg = s.get(prefix + 'background_color') or s.get(prefix + 'background_color_color')
    if bg:
        css['background-color'] = bg
    color = s.get(prefix + 'button_text_color') or s.get(prefix + 'button_text_color_color')
    if color:
        css['color'] = color
    radius = box(s.get(prefix + 'border_radius')) or box(s.get(prefix + 'button_border_radius'))
    if radius:
        css['border-radius'] = radius
    pad = box(s.get(prefix + 'text_padding'))
    if pad:
        css['padding'] = pad
    if s.get(prefix + 'border_border'):
        css['border-style'] = s[prefix + 'border_border']
        css['border-width'] = box(s.get(prefix + 'border_width')) or '1px'
        css['border-color'] = s.get(prefix + 'border_color') or 'currentColor'
    pg.add(el['id'], css, sub=' .el-button')
    hover = {}
    hb = s.get(prefix + 'button_background_hover_color') or s.get(prefix + 'hover_color_color')
    if hb:
        hover['background-color'] = hb
    if s.get(prefix + 'hover_color') and isinstance(s.get(prefix + 'hover_color'), str):
        hover['color'] = s[prefix + 'hover_color']
    pg.add(el['id'], hover, sub=' .el-button:hover')
    align = s.get(prefix + 'align') or s.get('align')
    wrap_css = {}
    if align in ('left', 'center', 'right'):
        wrap_css['text-align'] = align
    elif align == 'justify':
        pg.add(el['id'], {'display': 'block', 'text-align': 'center'}, sub=' .el-button')
    pg.add(el['id'], wrap_css)
    if s.get('align_mobile') in ('left', 'center', 'right'):
        pg.add(el['id'], {'text-align': s['align_mobile']}, '(max-width: 767px)')
    icon = icon_html(s.get(prefix + 'selected_icon'))
    return f'<a class="el-button"{link_attrs(link) or " role=button"}>{icon}<span>{text}</span></a>'


def w_button(s, el, pg):
    return button_markup(el, pg, s, s.get('text', 'Click here'), s.get('link'))


def w_litho_button(s, el, pg):
    return button_markup(el, pg, s, s.get('litho_text', 'Click here'), s.get('litho_link'), 'litho_')


def w_image(s, el, pg):
    img = s.get('image') or {}
    url = img.get('url')
    if not url:
        return ''
    css = {}
    for key, prop in (('width', 'width'), ('height', 'height'), ('space', 'max-width')):
        d = dim(s.get(key))
        if d:
            css[prop] = d
    if s.get('object-fit'):
        css['object-fit'] = s['object-fit']
    radius = box(s.get('image_border_radius'))
    if radius:
        css['border-radius'] = radius
    pg.add(el['id'], css, sub=' img')
    pg.add_responsive(el['id'], s, {'width': ('width', dim), 'height': ('height', dim), 'space': ('max-width', dim)}, ' img')
    if s.get('align'):
        pg.add(el['id'], {'text-align': s['align']})
    tag = f'<img src="{esc(url)}" alt="{esc(img.get("alt"))}" loading="lazy" decoding="async">'
    if s.get('link_to') == 'custom' and link_href(s.get('link')):
        tag = f'<a{link_attrs(s.get("link"))}>{tag}</a>'
    elif s.get('link_to') == 'file':
        tag = f'<a href="{esc(url)}" target="_blank" rel="noopener">{tag}</a>'
    caption = s.get('caption') if s.get('caption_source') == 'custom' else ''
    if caption:
        tag = f'<figure>{tag}<figcaption>{caption}</figcaption></figure>'
    return tag


def w_spacer(s, el, pg):
    h = dim(s.get('space')) or '50px'
    pg.add(el['id'], {'height': h}, sub=' .el-spacer')
    pg.add_responsive(el['id'], s, {'space': ('height', dim)}, ' .el-spacer')
    return '<div class="el-spacer"></div>'


def w_divider(s, el, pg):
    css = {'border-top-style': s.get('style') or 'solid', 'border-top-width': dim(s.get('weight')) or '1px',
           'border-top-color': s.get('color') or '#ddd', 'width': dim(s.get('width')) or '100%'}
    pg.add(el['id'], css, sub=' .el-divider')
    gap = dim(s.get('gap'))
    if gap:
        pg.add(el['id'], {'padding': f'{gap} 0'})
    if s.get('align') == 'center':
        pg.add(el['id'], {'margin': '0 auto'}, sub=' .el-divider')
    return '<div class="el-divider"></div>'


def w_shortcode(s, el, pg):
    return s.get('shortcode', '')


def w_social_icons(s, el, pg):
    items = []
    for it in s.get('social_icon_list') or []:
        items.append(f'<a class="el-social-icon"{link_attrs(it.get("link"))} target="_blank" rel="noopener">{icon_html(it.get("social_icon"))}</a>')
    if s.get('align'):
        pg.add(el['id'], {'justify-content': {'left': 'flex-start', 'right': 'flex-end'}.get(s['align'], 'center')}, sub=' .el-social')
    return f'<div class="el-social">{"".join(items)}</div>'


def w_icon_box(s, el, pg, prefix=''):
    icon = icon_html(s.get(prefix + 'selected_icon'))
    title = s.get(prefix + 'title_text', '')
    desc = s.get(prefix + 'description_text', '')
    css = {}
    if s.get(prefix + 'title_color'):
        css['color'] = s[prefix + 'title_color']
    css.update(typography(s, prefix + 'title_typography_'))
    pg.add(el['id'], css, sub=' .el-iconbox-title')
    if s.get(prefix + 'description_color'):
        pg.add(el['id'], {'color': s[prefix + 'description_color']}, sub=' .el-iconbox-desc')
    icol = s.get(prefix + 'icon_color_color') or s.get('primary_color')
    if icol:
        pg.add(el['id'], {'color': icol}, sub=' .el-iconbox-icon')
    isz = dim(s.get(prefix + 'icon_size'))
    if isz:
        pg.add(el['id'], {'font-size': isz}, sub=' .el-iconbox-icon')
    pos = s.get(prefix + 'position') or s.get('position') or 'top'
    tag = heading_tag(s.get(prefix + 'title_size'), 'h3')
    if link_href(s.get(prefix + 'link')):
        title = f'<a{link_attrs(s.get(prefix + "link"))}>{title}</a>'
    return (f'<div class="el-iconbox el-iconbox-{esc(pos)}">'
            f'<div class="el-iconbox-icon">{icon}</div>'
            f'<div class="el-iconbox-body"><{tag} class="el-iconbox-title">{title}</{tag}>'
            f'<div class="el-iconbox-desc">{desc}</div></div></div>')


def youtube_id(url):
    m = re.search(r'(?:youtu\.be/|v=|embed/|shorts/)([\w-]{11})', url or '')
    return m.group(1) if m else None


def w_video(s, el, pg):
    vt = s.get('video_type') or 'youtube'
    if vt == 'youtube':
        vid = youtube_id(s.get('youtube_url'))
        if vid:
            return f'<div class="el-video"><iframe src="https://www.youtube.com/embed/{vid}" loading="lazy" allowfullscreen allow="autoplay; encrypted-media"></iframe></div>'
    if vt == 'vimeo':
        m = re.search(r'vimeo\.com/(\d+)', s.get('vimeo_url') or '')
        if m:
            return f'<div class="el-video"><iframe src="https://player.vimeo.com/video/{m.group(1)}" loading="lazy" allowfullscreen></iframe></div>'
    if vt == 'hosted':
        url = (s.get('hosted_url') or {}).get('url')
        if url:
            return f'<div class="el-video"><video src="{esc(url)}" controls playsinline></video></div>'
    return ''


def w_gallery(s, el, pg):
    imgs = s.get('wp_gallery') or []
    cols = s.get('gallery_columns') or 4
    pg.add(el['id'], {'grid-template-columns': f'repeat({cols}, 1fr)'}, sub=' .el-gallery')
    return '<div class="el-gallery">' + ''.join(
        f'<a href="{esc(i.get("url"))}" target="_blank" rel="noopener"><img src="{esc(i.get("url"))}" alt="" loading="lazy"></a>'
        for i in imgs if i.get('url')) + '</div>'


TEXT_KEY_RE = re.compile(r'(title|subtitle|heading|name|position|content|description|text|label|price|duration)$')
SKIP_KEY_RE = re.compile(r'(typography|color|size|border|padding|margin|align|width|height|spacing|_id$|style|shadow|position_|tag|icon_|hover|_link$|_url$)')


def generic_fields(d):
    """Pull out images, text and links from an arbitrary settings dict/repeater item."""
    imgs, texts, links = [], [], []
    for k, v in d.items():
        if k.startswith('_') or 'breakpoint' in k:
            continue
        if isinstance(v, dict):
            if v.get('url') and re.search(r'\.(png|jpe?g|webp|gif|svg|avif)(\?|$)', v['url'], re.I):
                imgs.append(v['url'])
            elif v.get('url') and ('link' in k or 'url' in k):
                links.append(v)
        elif isinstance(v, str) and v.strip() and TEXT_KEY_RE.search(k) and not SKIP_KEY_RE.search(k):
            if 'button' in k:
                texts.append(('button', v))
            elif 'title' in k and 'sub' not in k:
                texts.append(('title', v))
            else:
                texts.append(('text', v))
    return imgs, texts, links


def generic_card(d):
    imgs, texts, links = generic_fields(d)
    href = link_href(links[0]) if links else ''
    parts = [f'<img src="{esc(u)}" alt="" loading="lazy">' for u in imgs[:1]]
    for kind, t in texts:
        if kind == 'title':
            parts.append(f'<h3 class="el-card-title">{t}</h3>')
        elif kind == 'button':
            parts.append(f'<a class="el-button"{link_attrs(links[0]) if links else ""}>{t}</a>')
        else:
            parts.append(f'<div class="el-card-text">{t}</div>')
    body = ''.join(parts)
    if href and not any(k == 'button' for k, _ in texts):
        body = f'<a class="el-card-link" href="{esc(href)}">{body}</a>'
    return f'<div class="el-card">{body}</div>' if body else ''


def w_generic(s, el, pg):
    repeaters = [v for k, v in s.items() if isinstance(v, list) and v and all(isinstance(i, dict) for i in v)
                 and not k.startswith('_') and 'breakpoint' not in k]
    if repeaters:
        cards = ''.join(generic_card(i) for i in max(repeaters, key=len))
        return f'<div class="el-cards el-cards-{esc(el.get("widgetType"))}">{cards}</div>'
    return generic_card(s)


def w_blog_list(s, el, pg):
    return '<!--BLOG_LIST-->'


def w_contact_form(s, el, pg):
    return '[contact-form]'


WIDGETS = {
    'html': w_html,
    'text-editor': w_text_editor,
    'heading': w_heading,
    'litho-heading': w_litho_heading,
    'button': w_button,
    'litho-button': w_litho_button,
    'litho-button-gradient': w_litho_button,
    'image': w_image,
    'spacer': w_spacer,
    'divider': w_divider,
    'litho-separator': w_divider,
    'shortcode': w_shortcode,
    'social-icons': w_social_icons,
    'icon-box': w_icon_box,
    'litho-icon-box': lambda s, el, pg: w_icon_box(s, el, pg, 'litho_'),
    'video': w_video,
    'image-gallery': w_gallery,
    'litho-blog-list': w_blog_list,
    'litho-contact-form': w_contact_form,
}


# ---------------------------------------------------------------- layout

def spacing_css(s):
    css = {}
    if box(s.get('padding')):
        css['padding'] = box(s.get('padding'))
    if box(s.get('margin')):
        css['margin'] = box(s.get('margin'))
    return css


SPACING_MAP = {'padding': ('padding', box), 'margin': ('margin', box)}


def render_widget(el, pg):
    s = el.get('settings') or {}
    if isinstance(s, list):
        s = {}
    wt = el.get('widgetType')
    fn = WIDGETS.get(wt, w_generic)
    inner = fn(s, el, pg)
    if not inner:
        return ''
    css = {}
    if box(s.get('_padding')):
        css['padding'] = box(s.get('_padding'))
    if box(s.get('_margin')):
        css['margin'] = box(s.get('_margin'))
    css.update(background(s, '_background_'))
    if s.get('_element_width') == 'auto':
        css['width'] = 'auto'
    elif s.get('_element_width') == 'initial' and dim(s.get('_element_custom_width')):
        css['width'] = dim(s.get('_element_custom_width'))
    pg.add(el['id'], css)
    pg.add_responsive(el['id'], s, {'_padding': ('padding', box), '_margin': ('margin', box)})
    hide = ' '.join(f'el-hide-{d}' for d in ('desktop', 'tablet', 'mobile') if s.get(f'hide_{d}'))
    eid = f' id="{esc(s["_element_id"])}"' if s.get('_element_id') else ''
    cls = f' {esc(s["_css_classes"])}' if s.get('_css_classes') else ''
    return f'<div{eid} class="el-widget el-w-{esc(wt)} el-{el["id"]} {hide}{cls}">{inner}</div>'


FLEX_JUSTIFY = {'flex-start': 'flex-start', 'center': 'center', 'flex-end': 'flex-end', 'space-between': 'space-between',
                'space-around': 'space-around', 'space-evenly': 'space-evenly'}


def render_container(el, pg, depth):
    s = el.get('settings') or {}
    if isinstance(s, list):
        s = {}
    css = spacing_css(s)
    css.update(background(s))
    direction = s.get('flex_direction') or 'column'
    inner_css = {'display': 'flex', 'flex-direction': direction}
    if s.get('flex_justify_content'):
        inner_css['justify-content'] = s['flex_justify_content']
    if s.get('flex_align_items'):
        inner_css['align-items'] = s['flex_align_items']
    if s.get('flex_wrap'):
        inner_css['flex-wrap'] = s['flex_wrap']
    gap = s.get('flex_gap')
    if isinstance(gap, dict) and gap.get('size') not in (None, ''):
        inner_css['gap'] = f"{gap.get('size')}{gap.get('unit') or 'px'}"
    elif isinstance(gap, dict) and gap.get('column') not in (None, ''):
        inner_css['gap'] = f"{gap.get('row') or 0}{gap.get('unit') or 'px'} {gap.get('column')}{gap.get('unit') or 'px'}"
    if dim(s.get('width')):
        css['width'] = dim(s.get('width'))
        css['max-width'] = '100%'
    if dim(s.get('min_height')):
        css['min-height'] = dim(s.get('min_height'))
    if s.get('border_border'):
        css['border-style'] = s['border_border']
        css['border-width'] = box(s.get('border_width')) or '1px'
        css['border-color'] = s.get('border_color') or '#ddd'
    if box(s.get('border_radius')):
        css['border-radius'] = box(s.get('border_radius'))
    pg.add(el['id'], css)
    pg.add_responsive(el['id'], s, {**SPACING_MAP, 'width': ('width', dim)})
    for dev, media in (('tablet', '(max-width: 1024px)'), ('mobile', '(max-width: 767px)')):
        if s.get(f'flex_direction_{dev}'):
            pg.add(el['id'], {'flex-direction': s[f'flex_direction_{dev}']}, media, ' > .el-con-inner')
    boxed = (s.get('content_width') or 'boxed') == 'boxed' and depth == 0
    if boxed:
        inner_css['max-width'] = dim(s.get('boxed_width')) or '1140px'
        inner_css['margin'] = '0 auto'
    pg.add(el['id'], inner_css, sub=' > .el-con-inner')
    children = ''.join(render_element(c, pg, depth + 1) for c in el.get('elements') or [])
    eid = f' id="{esc(s["_element_id"])}"' if s.get('_element_id') else ''
    tag = 'section' if depth == 0 else 'div'
    return f'<{tag}{eid} class="el-container el-{el["id"]}"><div class="el-con-inner">{children}</div></{tag}>'


def render_section(el, pg, depth):
    s = el.get('settings') or {}
    if isinstance(s, list):
        s = {}
    css = spacing_css(s)
    css.update(background(s))
    if dim(s.get('custom_height')) and s.get('height') == 'min-height':
        css['min-height'] = dim(s.get('custom_height'))
    pg.add(el['id'], css)
    pg.add_responsive(el['id'], s, SPACING_MAP)
    inner_css = {}
    if s.get('layout') != 'full_width':
        inner_css['max-width'] = dim(s.get('content_width')) or '1140px'
    pg.add(el['id'], inner_css, sub=' > .el-sec-inner')
    if s.get('content_position') == 'middle':
        pg.add(el['id'], {'align-items': 'center'}, sub=' > .el-sec-inner')
    children = ''.join(render_element(c, pg, depth + 1) for c in el.get('elements') or [])
    eid = f' id="{esc(s["_element_id"])}"' if s.get('_element_id') else ''
    return f'<section{eid} class="el-section el-{el["id"]}"><div class="el-sec-inner">{children}</div></section>'


def render_column(el, pg, depth):
    s = el.get('settings') or {}
    if isinstance(s, list):
        s = {}
    size = s.get('_inline_size') or s.get('_column_size') or 100
    css = {'width': f'{size}%'}
    css.update(background(s))
    pg.add(el['id'], css)
    if s.get('_inline_size_tablet'):
        pg.add(el['id'], {'width': f"{s['_inline_size_tablet']}%"}, '(max-width: 1024px)')
    pg.add(el['id'], spacing_css(s), sub=' > .el-col-inner')
    pg.add_responsive(el['id'], s, SPACING_MAP, ' > .el-col-inner')
    if s.get('content_position') in ('center', 'middle'):
        pg.add(el['id'], {'justify-content': 'center'}, sub=' > .el-col-inner')
    children = ''.join(render_element(c, pg, depth + 1) for c in el.get('elements') or [])
    return f'<div class="el-column el-{el["id"]}"><div class="el-col-inner">{children}</div></div>'


def render_element(el, pg, depth=0):
    t = el.get('elType')
    if t == 'widget':
        return render_widget(el, pg)
    if t == 'container':
        return render_container(el, pg, depth)
    if t == 'section':
        return render_section(el, pg, depth)
    if t == 'column':
        return render_column(el, pg, depth)
    return ''


def wpautop(text):
    if re.search(r'<(p|div|section|h\d|ul|ol|table)\b', text or '', re.I):
        return text
    paras = [p.strip() for p in re.split(r'\n\s*\n', text or '') if p.strip()]
    return ''.join(f'<p>{p.replace(chr(10), "<br>")}</p>' for p in paras)


def render_post_body(pid):
    p = by_id[pid]
    ed = meta.get(pid, {}).get('_elementor_data')
    data = []
    if ed:
        try:
            data = json.loads(ed)
        except json.JSONDecodeError:
            data = []
    if data:
        pg = Page()
        body = ''.join(render_element(e, pg) for e in data)
        css = pg.css()
        return (f'<style>{css}</style>' if css else '') + f'<div class="el-root">{body}</div>'
    return f'<div class="wp-content">{wpautop(p.get("post_content") or "")}</div>'


# ---------------------------------------------------------------- shortcodes / placeholders

FORM_PLACEHOLDER = ('<div class="du-placeholder" data-placeholder="form">'
                    '<strong>Form unavailable in this preview</strong>'
                    '<span>Registration and contact forms are disabled in the static version of the site.</span></div>')


def replace_shortcodes(text):
    text = re.sub(r'\[(fluentform|contact-form-7|contact-form|wpforms|mc4wp_form)\b[^\]]*\]', FORM_PLACEHOLDER, text)
    text = re.sub(r'\[(woocommerce_[a-z_]+|products?|add_to_cart)[^\]]*\]',
                  '<div class="du-placeholder" data-placeholder="shop"><strong>Shop unavailable in this preview</strong></div>', text)
    text = re.sub(r'\[(wpum_[a-z_]+|fluentform_[a-z_]+)[^\]]*\]',
                  '<div class="du-placeholder" data-placeholder="account"><strong>Account features are unavailable in this preview</strong></div>', text)
    return text


# ---------------------------------------------------------------- URLs and assets

copied = set()
missing = set()
UPLOAD_RE = re.compile(SITE_HOST_RE + r'(/wp-content/uploads/[^"\'\s)<>,]+)')
REL_UPLOAD_RE = re.compile(r'(?<![\w/.:])(/wp-content/uploads/[^"\'\s)<>,]+)')


def local_upload(path):
    clean = path.split('?')[0].split('#')[0]
    for candidate in (clean, urllib.parse.unquote(clean)):
        src = os.path.join(WP, candidate.lstrip('/'))
        if os.path.isfile(src):
            dst = os.path.join(PUBLIC, candidate.lstrip('/'))
            if candidate not in copied:
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                if not os.path.exists(dst) or os.path.getsize(dst) != os.path.getsize(src):
                    shutil.copy2(src, dst)
                copied.add(candidate)
            return path
    missing.add(clean)
    return None


def rewrite_urls(text):
    def up(m):
        local = local_upload(m.group(1))
        return local if local else m.group(0)

    text = UPLOAD_RE.sub(up, text)
    text = REL_UPLOAD_RE.sub(lambda m: m.group(1) if local_upload(m.group(1)) else 'https://devasunlimited.com' + m.group(1), text)
    text = re.sub(SITE_HOST_RE + r'(/[^"\'\s<>]*)?', lambda m: m.group(1) or '/', text)
    return text


def finalize(text):
    return rewrite_urls(replace_shortcodes(text))


# ---------------------------------------------------------------- selection + routes

def decode_slug(slug):
    return urllib.parse.unquote(slug or '')


def strip_tags(s):
    s = re.sub(r'<(style|script)\b.*?</\1>', ' ', s or '', flags=re.S | re.I)
    s = re.sub(r'<!--.*?-->', ' ', s, flags=re.S)
    s = re.sub(r'<[^>]+>', ' ', s)
    return re.sub(r'\s+', ' ', html.unescape(s)).strip()


def thumb_url(pid):
    tid = meta.get(pid, {}).get('_thumbnail_id')
    try:
        att = meta.get(int(tid), {}).get('_wp_attached_file')
    except (TypeError, ValueError):
        att = None
    if not att:
        return None
    path = '/wp-content/uploads/' + att
    return path if local_upload(path) else 'https://devasunlimited.com' + path


def first_image(body):
    m = re.search(r'<img\b[^>]*\bsrc="([^"]+)"', body)
    return html.unescape(m.group(1)) if m else None


def is_demo(p):
    blob = (meta.get(p['ID'], {}).get('_elementor_data') or '') + (p.get('post_content') or '')
    return 'themezaa.com/demo-images' in blob or 'orem ipsum' in blob


def select_pages():
    out = []
    for p in posts:
        if p['post_status'] != 'publish':
            continue
        if p['post_type'] == 'post' and not is_demo(p):
            out.append(p)
        elif p['post_type'] == 'page' and (p['ID'] >= MIN_REAL_PAGE_ID or p['ID'] in EXTRA_PAGE_IDS or p['ID'] in PLACEHOLDER_PAGE_IDS):
            out.append(p)
    return out


def route_for(p):
    if p['ID'] == HOME_ID:
        return '/'
    slug = decode_slug(p['post_name']) or str(p['ID'])
    if p['post_type'] == 'post':
        d = datetime.strptime(p['post_date'], '%Y-%m-%d %H:%M:%S')
        return f'/{d:%Y/%m/%d}/{slug}/'
    return f'/{slug}/'


def build_menu(routes_by_id):
    ids = [r['object_id'] for r in term_rels if r['term_taxonomy_id'] == MENU_TERM_ID]
    items = sorted((by_id[i] for i in ids if i in by_id), key=lambda p: p['menu_order'])
    nodes = {}
    for it in items:
        m = meta.get(it['ID'], {})
        kind, obj = m.get('_menu_item_type'), m.get('_menu_item_object_id')
        title = it['post_title']
        url = m.get('_menu_item_url') or ''
        if kind == 'post_type':
            target = by_id.get(int(obj))
            title = title or (target or {}).get('post_title', '')
            url = routes_by_id.get(int(obj), '/')
        elif kind == 'taxonomy':
            title = title or 'Blog'
            url = '/blog/'
        url = rewrite_urls(url)
        if url == '/home-page-new/':
            url = '/'
        nodes[it['ID']] = {'id': it['ID'], 'title': html.unescape(title), 'url': url,
                           'parent': int(m.get('_menu_item_menu_item_parent') or 0), 'children': []}
    roots = []
    for n in nodes.values():
        (nodes[n['parent']]['children'] if n['parent'] in nodes else roots).append(n)
    for n in nodes.values():
        n.pop('parent')
    return roots


def blog_list_html(entries):
    cards = []
    for e in entries[:9]:
        img = f'<img src="{esc(e["thumb"])}" alt="" loading="lazy">' if e.get('thumb') else ''
        cards.append(f'<a class="el-card el-card-link" href="{esc(e["path"])}">{img}'
                     f'<h3 class="el-card-title">{esc(e["title"])}</h3><div class="el-card-text">{esc(e["excerpt"])}</div></a>')
    return f'<div class="el-cards">{"".join(cards)}</div>'


def copy_vendor():
    src = os.path.join(WP, 'wp-content/themes/litho/assets')
    dst = os.path.join(PUBLIC, 'vendor/litho')
    shutil.copytree(os.path.join(src, 'fonts'), os.path.join(dst, 'fonts'), dirs_exist_ok=True,
                    ignore=shutil.ignore_patterns('icomoon*'))
    os.makedirs(os.path.join(dst, 'css'), exist_ok=True)
    shutil.copy2(os.path.join(WP, 'wp-includes/js/jquery/jquery.min.js'), os.path.join(PUBLIC, 'vendor/jquery.min.js'))
    for css in ('font-awesome.min.css', 'et-line-icons.css', 'feather-icons.css', 'themify-icons.css', 'simple-line-icons.css'):
        shutil.copy2(os.path.join(src, 'css', css), os.path.join(dst, 'css', css))


def main():
    os.makedirs(CONTENT_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(DATA_FILE), exist_ok=True)
    copy_vendor()

    selected = select_pages()
    routes_by_id = {p['ID']: route_for(p) for p in selected}
    bodies = {}
    entries = []
    for p in selected:
        pid = p['ID']
        body = finalize(render_post_body(pid)) if pid not in PLACEHOLDER_PAGE_IDS else ''
        bodies[pid] = body
        entries.append({
            'id': pid,
            'type': p['post_type'],
            'path': routes_by_id[pid],
            'title': html.unescape(p['post_title'] or '').strip(),
            'date': p['post_date'][:10],
            'excerpt': (html.unescape(p.get('post_excerpt') or '') or strip_tags(body))[:180],
            'thumb': (thumb_url(pid) or first_image(body)) if p['post_type'] == 'post' else None,
            'placeholder': pid in PLACEHOLDER_PAGE_IDS,
        })

    blog = sorted((e for e in entries if e['type'] == 'post'), key=lambda e: e['date'], reverse=True)
    blog_html = blog_list_html(blog)
    for pid, body in bodies.items():
        if pid in PLACEHOLDER_PAGE_IDS:
            continue
        with open(os.path.join(CONTENT_DIR, f'{pid}.html'), 'w', encoding='utf-8') as f:
            f.write(body.replace('<!--BLOG_LIST-->', blog_html))

    with open(os.path.join(CONTENT_DIR, 'footer.html'), 'w', encoding='utf-8') as f:
        f.write(finalize(render_post_body(FOOTER_ID)))

    header = json.loads(meta[HEADER_ID]['_elementor_data'])
    logo = rewrite_urls(header[0]['elements'][0]['elements'][0]['settings']['litho_site_logo']['url'])

    entries.sort(key=lambda e: (e['type'] != 'page', e['path']))
    site = {
        'name': 'Devas Unlimited',
        'tagline': options.get('blogdescription', ''),
        'logo': logo,
        'homeId': HOME_ID,
        'menu': build_menu(routes_by_id),
        'aliases': {'/home-page-new/': '/', '/category/blog/': '/blog/'},
        'entries': entries,
    }
    with open(DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(site, f, ensure_ascii=False, indent=1)

    print(f'pages: {sum(e["type"] == "page" for e in entries)}, posts: {len(blog)}')
    print(f'assets copied: {len(copied)}, missing (left pointing to live site): {len(missing)}')


if __name__ == '__main__':
    main()
