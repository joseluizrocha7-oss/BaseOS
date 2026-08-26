# -*- coding: utf-8 -*-
import io, sys, os, glob

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

base_dir = r"C:\Users\josel\Documents\A virada\Santa Saude\sites\lp-amil-sp"

# Coletar todos os arquivos HTML e templates
files_to_update = []
for root, dirs, files in os.walk(base_dir):
    for f in files:
        if f.endswith('.html') or f.endswith('.mjs'):
            files_to_update.append(os.path.join(root, f))

print(f"Total de arquivos encontrados: {len(files_to_update)}")

replacements = [
    # Variável CSS
    ("--yelum-yellow: #fec810;", "--amil-blue: #0077c8; --amil-blue-lt: #38bdf8;"),
    ("--yelum-yellow:", "--amil-blue:"),
    ("var(--yelum-yellow)", "var(--amil-blue)"),
    
    # Pill button text color
    (".y-pill-btn { background: var(--yelum-yellow); color: var(--yelum-dark);", ".y-pill-btn { background: #0077c8; color: #ffffff;"),
    (".y-pill-btn { background: var(--amil-blue); color: var(--yelum-dark);", ".y-pill-btn { background: #0077c8; color: #ffffff;"),
    
    # Links e destaques em texto no fundo escuro
    (".y-nav-link:hover, .y-nav-link.active { color: var(--yelum-yellow); }", ".y-nav-link:hover, .y-nav-link.active { color: #38bdf8; }"),
    (".breadcrumb a { color: var(--yelum-yellow); }", ".breadcrumb a { color: #38bdf8; }"),
    (".page-title span { color: var(--yelum-yellow); }", ".page-title span { color: #38bdf8; }"),
    (".y-foot-links a:hover { color: var(--yelum-yellow); }", ".y-foot-links a:hover { color: #38bdf8; }"),
    
    # Cores diretas #fec810
    ("color:#fec810", "color:#38bdf8"),
    ("color: #fec810", "color: #38bdf8"),
    ("background:#fec810", "background:#0077c8"),
    ("background: #fec810", "background: #0077c8"),
    ("border-bottom: 3px solid #fec810", "border-bottom: 3px solid #0077c8"),
    ("border-top: 3px solid #fec810", "border-top: 3px solid #0077c8"),
    
    # 404
    (".cod{font-family:Sora,sans-serif;font-weight:800;font-size:76px;color:#fec810;", ".cod{font-family:Sora,sans-serif;font-weight:800;font-size:76px;color:#0077c8;"),
    (".primario{background:#fec810;color:#17181c}", ".primario{background:#0077c8;color:#ffffff}"),
    (".links a:hover{color:#fec810}", ".links a:hover{color:#38bdf8}"),
]

alterados = 0
for filepath in files_to_update:
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
        
        novo_content = content
        for r_from, r_to in replacements:
            novo_content = novo_content.replace(r_from, r_to)
        
        if novo_content != content:
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(novo_content)
            alterados += 1
            rel_path = os.path.relpath(filepath, base_dir)
            print(f"✓ Atualizado: {rel_path}")
    except Exception as e:
        print(f"Erro em {filepath}: {e}")

print(f"\n✨ {alterados} arquivos atualizados com sucesso para a paleta Azul Amil!")
